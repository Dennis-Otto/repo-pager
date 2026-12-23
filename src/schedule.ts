/**
 * The schedule of the Worker, every 15 minutes: a thing that "Later" put aside
 * comes back as a new message when its time is up, a thing whose job of the
 * control repository didn't answer in time gets its buttons back, a text of the
 * maintainer whose answer didn't come in time gets its 😢, a vulnerability report
 * that still waits in triage on the day before its acknowledgement is due comes
 * again (src/advisories.ts), the reminder of each token of the maintainer comes
 * three weeks before it expires (src/tokens.ts), and one of what the GitHub App
 * lacks for this version (src/app.ts), the menu of Telegram gets the commands of this
 * version (src/commands.ts), what came in the quiet hours and still waits
 * is told once after them (src/open.ts), and once a week what waits for long
 * (src/weekly.ts), a workflow that failed on the
 * default branch and whose rerun didn't help shows (src/workflows.ts), and so does a
 * release that failed for good or that didn't merge by itself (src/patience.ts), a topic
 * whose rename Telegram refused gets its name (src/topics.ts), the topic of a
 * thing that is done goes with its messages once the hours of DONE_TOPIC_HOURS are
 * over (clearTopics()), a release of the
 * pager that didn't go live is told once (src/version.ts), an
 * event of GitHub that the pager failed to handle comes again
 * (src/deliveries.ts), and the topics that were done before this version go,
 * once, a few with each run (src/sweep.ts).
 *
 * Each step, and each thing of a step, goes apart from the others: one that
 * Telegram or GitHub refuses, or that a network that breaks stops, goes to the
 * log and costs only itself, and the run goes on with the next thing and the next
 * step, above all the events that failed, which get their attempts only for three
 * hours. A thing that failed is due again in the next run. A run where nothing
 * failed comes to its end and says so in the storage of the Durable Object; one
 * where something failed notes there what failed last instead. Both are for the
 * check of the pager's health (src/health.ts).
 */
import { remindAdvisories } from "./advisories.ts";
import { checkApp } from "./app.ts";
import { registerCommands } from "./commands.ts";
import { canShow, failedEvents, SUBREQUESTS } from "./deliveries.ts";
import { earlier, idle, noteListed } from "./due.ts";
import { errorOf, FAILED, type Failure, RAN } from "./health.ts";
import { tellNight } from "./open.ts";
import { type Context, show } from "./pager.ts";
import { lookAtHeld } from "./patience.ts";
import type { Pending } from "./store.ts";
import { sweepTopics } from "./sweep.ts";
import { REACTIONS } from "./telegram.ts";
import { beforeJob, type Former, type Item, isTopicDone } from "./things.ts";
import { refreshReminder, remindTokens } from "./tokens.ts";
import { clearTopic, keepFormers, retitle } from "./topics.ts";
import { checkDeployed } from "./version.ts";
import { tellWeekly } from "./weekly.ts";
import { canSettle, settle } from "./workflows.ts";
import { settled } from "./wrong-settings.ts";

const DAY = 24 * 60 * 60 * 1000;

/**
 * How long a text of the maintainer, and a thing whose button started a job, wait
 * for the answer of the control repository, in milliseconds. Its jobs take 40
 * minutes at most (prepare 5, ask 30, answer 5), and the rest is for the queue of
 * GitHub Actions; with the schedule every 15 minutes, the 😢 and the buttons come
 * back between 60 and 75 minutes after the text or the press.
 */
export const ANSWER_WITHIN = 60 * 60 * 1000;

/**
 * How long the pager keeps the thread of a text that it gave up on, in milliseconds,
 * so that an answer that comes late still goes into it.
 */
export const KEEP_LATE = DAY;

/** How long the schedule tries again to rename a topic that Telegram refused to rename. */
export const RENAME_FOR = DAY;

/** The most topics that one run of the schedule tries to rename, each one call to Telegram. */
export const MAX_RENAMES = 5;

/**
 * The most topics of done things that one run of the schedule deletes, each one
 * call to Telegram and one write: the rest goes with the next run.
 */
export const MAX_CLEARS = 10;

/**
 * How long the schedule tries again to delete the topic of a done thing that
 * Telegram refused to delete, after it was due: then the topic stays, with ✅ and
 * its button 🗑 Delete topic.
 */
export const CLEAR_FOR = DAY;

/** How often the schedule runs, in milliseconds, as wrangler.jsonc sets its cron trigger. */
const EVERY = 15 * 60_000;

/**
 * As many of a list as one run takes, from another place of it with each run: a topic
 * that Telegram refuses to rename or to delete is tried for a day, and as many of them
 * as a run takes would hold up every other one that long.
 */
export function inTurn(ids: string[], most: number, now: number): string[] {
  if (ids.length <= most) {
    return ids;
  }
  const start = (Math.floor(now / EVERY) * most) % ids.length;
  return [...ids.slice(start), ...ids.slice(0, start)].slice(0, most);
}

/**
 * Do one thing of a step of the schedule apart from the others, such as the
 * reminder of one token: an error of it goes to the log and is noted, and the
 * step goes on with its next thing. Returns whether the thing went through.
 */
export type Apart = (
  thing: string,
  work: () => Promise<void>,
) => Promise<boolean>;

/**
 * Give up on the texts whose answer didn't come in time: their 👀 becomes 😢, and
 * their thread stays for a day, for an answer that comes late. Returns when the
 * texts that are left next need the schedule, or null when none is left.
 */
async function giveUp(context: Context): Promise<number | null> {
  const { waiting, kept } = await context.store.overdue(
    context.now() - ANSWER_WITHIN,
    context.now() - KEEP_LATE,
    (message) => context.telegram.react(message, REACTIONS.failed),
  );
  return earlier(
    waiting === null ? null : waiting + ANSWER_WITHIN,
    kept === null ? null : kept + KEEP_LATE,
  );
}

/**
 * Bring back the things whose time is up, as far as the calls of this run reach:
 * the rest waits for the next run.
 */
async function bringBack(
  context: Context,
  due: string[],
  apart: Apart,
): Promise<string[]> {
  const done: string[] = [];
  for (const id of due) {
    // A workflow takes no more calls than any other thing.
    if (!canShow(context)) {
      break;
    }
    await apart(`thing ${id}`, async () => {
      const item = await context.store.get(id);
      // The list may lag behind a write: only the record says whether its time is
      // up. A thing that ended or that "Later" put aside again since stays as it is.
      if (
        item === null ||
        item.snoozedUntil === null ||
        item.snoozedUntil > context.now()
      ) {
        return;
      }
      if (item.kind === "workflow") {
        // A failure that waited for its rerun, unless an event showed or ended it
        // since the list; one that no calls are left for waits for the next run.
        if (
          item.state === "waiting" &&
          canSettle(context) &&
          (await settle(context, item))
        ) {
          done.push(id);
        }
        return;
      }
      item.snoozedUntil = null;
      if (item.kind === "reminder" && !(await refreshReminder(context, item))) {
        // Its token was renewed or removed while it was put aside: the reminder of
        // the old day is over, and its message loses its buttons without a page.
        item.state = "done";
        await show(context, item);
        return;
      }
      await showAgain(context, item, done);
    });
  }
  return done;
}

/**
 * Show a thing again in a new message, and count it as shown once that message
 * went, also when what follows it fails, such as the delete of the old one: a
 * later step of the run, such as the reminder of a report, leaves it alone then.
 */
async function showAgain(
  context: Context,
  item: Item,
  done: string[],
): Promise<void> {
  const old = item.messageId;
  try {
    await show(context, item, true);
  } finally {
    if (item.messageId !== old) {
      done.push(item.id);
    }
  }
}

/**
 * Give a thing whose job of the control repository didn't answer within the hour
 * its buttons back, once, as a job that failed does: a new message, which
 * notifies, in the state before its button, with a note that no answer came. An
 * answer that comes later still shows, as a draft or a note. The things that the
 * calls of this run don't reach wait for the next run.
 */
async function noAnswer(
  context: Context,
  waiting: string[],
  apart: Apart,
): Promise<string[]> {
  const done: string[] = [];
  for (const id of waiting) {
    if (!canShow(context)) {
      break;
    }
    await apart(`thing ${id}`, async () => {
      // The list may lag behind a write: only the record says whether it still waits.
      const item = await context.store.get(id);
      const before = item === null ? undefined : beforeJob(item);
      if (
        item === null ||
        before === undefined ||
        (item.jobStarted ?? context.now()) > context.now() - ANSWER_WITHIN
      ) {
        return;
      }
      (item as { state: Item["state"] }).state = before;
      delete item.jobStarted;
      item.note = context.t("note.noAnswer");
      await showAgain(context, item, done);
    });
  }
  return done;
}

/**
 * Rename the topics that Telegram refused to rename, such as after a burst of
 * calls, at most MAX_RENAMES per run and only while the run has calls to the
 * network left, so that the rest waits for the next run: a thing whose rename went through, or that
 * needs none any more, is kept without its mark, and one that Telegram still
 * refuses stays as it is, without a write, until RENAME_FOR is over, when it keeps
 * the old name and the log says so.
 */
async function renameAgain(
  context: Context,
  refused: string[],
  apart: Apart,
): Promise<string[]> {
  const renamed: string[] = [];
  for (const id of inTurn(refused, MAX_RENAMES, context.now())) {
    if (context.subrequests() >= SUBREQUESTS) {
      break;
    }
    await apart(`thing ${id}`, async () => {
      // The list may lag behind a write: only the record says whether it still waits.
      const item = await context.store.get(id);
      const since = item?.renameRefused;
      if (item === null || since === undefined) {
        return;
      }
      if (since <= context.now() - RENAME_FOR) {
        console.warn(
          `Telegram refused to rename topic ${item.topic?.thread} for a day; it keeps its name`,
        );
        delete item.renameRefused;
      } else {
        await retitle(context, item);
        if (item.renameRefused !== undefined) {
          return;
        }
        renamed.push(id);
      }
      await context.store.put(item);
    });
  }
  return renamed;
}

/**
 * Delete the topics of the done things whose hours of DONE_TOPIC_HOURS are over,
 * each with every message of it, at most MAX_CLEARS per run and only while the run
 * has calls to the network left: the rest waits for the next run. The list says
 * which are due without a read of each record, and only a deletion reads and
 * writes one, so that this costs no request of its own. A thing that opened again
 * or lost its topic since keeps its message and loses only its done mark, with one
 * write, so the list stops naming it. A topic that Telegram refuses to
 * delete is tried again with the next run, for CLEAR_FOR, and then stays. The
 * topics that the earlier versions of a release handed over to its record go the
 * same way, before its own.
 */
async function clearTopics(
  context: Context,
  due: string[],
  apart: Apart,
): Promise<string[]> {
  const after = context.store.clearAfter;
  for (const id of inTurn(due, MAX_CLEARS, context.now())) {
    if (after === null || context.subrequests() >= SUBREQUESTS) {
      break;
    }
    await apart(`thing ${id}`, async () => {
      // The list may lag behind a write: only the record says whether it is due.
      const item = await context.store.get(id);
      if (item === null) {
        return;
      }
      let changed = await clearFormers(context, item, after);
      const since = item.doneAt;
      if (since !== undefined && since + after <= context.now()) {
        if (!isTopicDone(item) || (item.topic ?? null) === null) {
          // A done mark that no longer holds goes, or every run would read it again.
          delete item.doneAt;
          changed = true;
        } else if (await clearTopic(context, item)) {
          // Kept by clearTopic(), with what clearFormers() changed.
          return;
        } else if (since + after <= context.now() - CLEAR_FOR) {
          console.warn(
            `Telegram refused to delete topic ${item.topic?.thread} for a day; it stays`,
          );
          delete item.doneAt;
          changed = true;
        }
      }
      if (changed) {
        await context.store.put(item);
      }
    });
  }
  return [];
}

/**
 * Delete the topics that the earlier versions of a release handed over to its
 * record whose hours are over, each with one call to Telegram while the run has
 * calls left, and forget each that went, or that Telegram refused for CLEAR_FOR
 * after it was due. Returns whether the record changed, which the caller writes.
 */
async function clearFormers(
  context: Context,
  item: Item,
  after: number,
): Promise<boolean> {
  if (item.kind !== "release" || item.formers === undefined) {
    return false;
  }
  const kept: Former[] = [];
  for (const former of item.formers) {
    const due = former.doneAt + after;
    if (due > context.now() || context.subrequests() >= SUBREQUESTS) {
      kept.push(former);
    } else if (await context.telegram.removeTopic(former.thread)) {
      // Gone.
    } else if (due <= context.now() - CLEAR_FOR) {
      console.warn(
        `Telegram refused to delete topic ${former.thread} for a day; it stays`,
      );
    } else {
      kept.push(former);
    }
  }
  if (kept.length === item.formers.length) {
    return false;
  }
  keepFormers(item, kept);
  return true;
}

/**
 * One run of the schedule; returns the ids of the things that it showed. The
 * events that failed come last of what can't wait: they take the calls to the network
 * that the steps before them left, and the requests of the events that GitHub delivers again wait
 * only for the little that the run does after it asked for them. Each step runs
 * whatever the steps before it did, and only a run where nothing failed notes its
 * time.
 */
export async function runSchedule(context: Context): Promise<string[]> {
  // While nothing is due, the run reads no record of Workers KV (src/due.ts).
  const listed = context.now();
  const quiet = await idle(context.local, listed);
  const pending: Pending = quiet
    ? { due: [], waiting: [], remind: [], rename: [], clear: [], next: null }
    : await context.store.pending(listed, listed - ANSWER_WITHIN);
  // The texts that wait for their answer are due until the run looked at them.
  let asked: number | null = listed;
  let failed = false;
  const apart: Apart = async (what, work) => {
    try {
      await work();
      return true;
    } catch (error) {
      failed = true;
      const said = errorOf(error);
      console.error(`The schedule failed at ${what}:`, said);
      try {
        await context.local.put<Failure>(FAILED, {
          at: new Date(context.now()).toISOString(),
          what,
          error: said,
        });
      } catch (unnoted) {
        // The storage failing too stops nothing more: the log has the failure, and
        // the run, which notes no time, shows in the check of the control repository.
        console.error(
          `The schedule couldn't note the failure at ${what}:`,
          errorOf(unnoted),
        );
      }
      return false;
    }
  };
  const shown: string[] = [];
  // One step, apart from the others, whose things go apart from each other too.
  const step = (name: string, work: (each: Apart) => Promise<string[]>) =>
    apart(name, async () => {
      shown.push(
        ...(await work((thing, one) => apart(`${name}, ${thing}`, one))),
      );
    });
  await step("the end of the wrong settings", async () => {
    await settled(context.local, context.telegram, context.t);
    return [];
  });
  await step("the things that come back", (each) =>
    bringBack(context, pending.due, each),
  );
  await step("what mostly ends by itself", (each) => lookAtHeld(context, each));
  await step("the things whose job didn't answer", (each) =>
    noAnswer(context, pending.waiting, each),
  );
  await step("the texts without an answer", async () => {
    asked = quiet ? null : await giveUp(context);
    return [];
  });
  // A report that came back from "Later" in this run is reminded of in the next.
  await step("the reminders of vulnerability reports", (each) =>
    remindAdvisories(
      context,
      pending.remind.filter((id) => !shown.includes(id)),
      each,
    ),
  );
  await step("the reminders of the tokens", (each) =>
    remindTokens(context, each),
  );
  await step("what came in the quiet hours", async () => {
    await tellNight(context);
    return [];
  });
  await step("what waits for long", async () => {
    await tellWeekly(context);
    return [];
  });
  await step("the renames of topics", (each) =>
    renameAgain(context, pending.rename, each),
  );
  await step("the topics of done things", (each) =>
    clearTopics(context, pending.clear, each),
  );
  await step("the release of the pager", async () => {
    await checkDeployed(context);
    return [];
  });
  await step("the events that failed", () => failedEvents(context));
  await step("the GitHub App", () => checkApp(context));
  await step("the commands of the bot", async () => {
    await registerCommands(context);
    return [];
  });
  // Last, with the calls that every other step left, and short: the run holds the
  // queue of the Durable Object.
  await step("the topics done before this version", async () => {
    await sweepTopics(context);
    return [];
  });
  if (!quiet) {
    await step("the note of what is due", async () => {
      await noteListed(context.local, listed, earlier(pending.next, asked));
      return [];
    });
  }
  if (!failed) {
    await context.local.put(RAN, context.now());
  }
  return shown;
}
