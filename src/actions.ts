/**
 * What each button does, from the allowlist of buttons.ts and nothing else. An
 * action checks again what it acts on, such as the head of a release pull request,
 * and writes only through the few calls of github.ts.
 */
import { putAside } from "./app.ts";
import { allowed, headTag, offersShow, type Press } from "./buttons.ts";
import { cut } from "./content.ts";
import { describe } from "./context.ts";
import { askForDraft } from "./contributions.ts";
import {
  GitHubError,
  NoAnswer,
  NoUserToken,
  UserTokenRefused,
} from "./github-errors.ts";
import { backAt } from "./later.ts";
import { type Context, show, toControl } from "./pager.ts";
import { settledPull } from "./releases.ts";
import { stateOf } from "./render.ts";
import { PASSED, releaseBlocker } from "./rules.ts";
import { SECRET_ENTRY } from "./store.ts";
import type { Thread } from "./telegram.ts";
import {
  type Alarm,
  type Alert,
  answering,
  type Contribution,
  commentOf,
  type Decision,
  type Entry,
  type Item,
  isDone,
  isTopicDone,
  type Release,
  type Reminder,
  type Stop,
  unignored,
  type Workflow,
} from "./things.ts";
import { clearLeftTopic, clearTopic } from "./topics.ts";
import { noteJob } from "./waiting.ts";
import { hold, overtaken, want } from "./wanted.ts";

export interface Reply {
  text: string;
  alert: boolean;
  /** The button can act with the next press, such as once Telegram takes it, so it stays. */
  again?: true;
}

/**
 * The longest label of an entry that a fix sends: the limit of `entries()` in
 * pager/core.mjs of repo-pager-control-template, whose job refuses a longer one
 * without an answer, so a change of one side changes the other.
 */
export const MAX_LABEL = 300;

const done = (text: string): Reply => ({ text, alert: false });

const refused = (text: string): Reply => ({ text, alert: true });

/**
 * Show a thing whose action went through on GitHub, such as a reply that it posted
 * or a fix that it started. Its new state is kept also when the message can't show
 * it, such as when Telegram answers a 429 that asks to wait long or a 5xx, or can't
 * be reached: a second press of a button that the message still shows is then
 * refused as out of date, rather than acting on GitHub twice, the press still gets
 * the answer of its action, and the next change of the thing shows the right
 * message. A thing that the chat didn't show, such as a release of /releases, gets its
 * first message quietly, since its maintainer has just pressed.
 */
export async function acted(context: Context, item: Item): Promise<void> {
  try {
    await show(context, item, false, item.messageId === null);
  } catch (error) {
    console.warn(
      `Telegram shows no change after an action on GitHub: ${describe(error)}; kept the new state`,
    );
    await context.store.put(item);
  }
}

async function merge(
  context: Context,
  item: Release,
  head: number | null,
): Promise<Reply> {
  // A button of another head, such as the Confirm of a proposal for 1.2.3 after the
  // release moved on to 1.3.0 under the same id, never merges what it didn't show.
  if (head !== null && head !== headTag(item.sha)) {
    return refused(context.t("answer.releaseMoved"));
  }
  const pull = await settledPull(
    context,
    item.installation,
    item.repo,
    item.number,
  );
  const over = await overtaken(context, item, pull);
  if (over !== null) {
    return over;
  }
  if (pull.head?.sha !== item.sha) {
    item.state = "updating";
    item.sha = pull.head?.sha ?? "";
    await show(context, item);
    return refused(context.t("answer.releaseChanged"));
  }
  const blocker = releaseBlocker(
    pull,
    pull.base?.repo?.default_branch ?? "main",
  );
  if (blocker !== null) {
    return refused(
      context.t("answer.notMerged", { why: context.t.phrase(blocker) }),
    );
  }
  await context.github.merge(
    item.installation,
    item.repo,
    item.number,
    item.sha,
  );
  item.state = "merging";
  await acted(context, item);
  return done(context.t("answer.merging"));
}

/** The things that 🛠 Start fix gives to the control repository. */
type Fixable = Alarm | Alert | Workflow | Release;

/**
 * What of a thing goes to a fix, each entry by its label and its page. A failing
 * workflow and a check that stops a release go as the alarm that they are, with the
 * attempt that failed as its one entry, so that every control repository can fix it.
 */
function broken(
  context: Context,
  item: Fixable,
): Pick<Entry, "key" | "label" | "url" | "upload">[] {
  if (item.kind === "release") {
    const { url, jobs } = item.stopped as Stop;
    const name = jobs.map((job) => job.name).join(", ") || url;
    const label = context.t("entry.stopped", { version: item.version, name });
    return [{ key: item.version, label, url }];
  }
  if (item.kind !== "workflow") {
    return item.entries;
  }
  const label = context.t("entry.check", {
    name: item.name,
    branch: item.branch,
  });
  return [{ key: item.path, label, url: item.url }];
}

async function fix(context: Context, item: Fixable): Promise<Reply> {
  // A secret that leaked is revoked where it was issued, which no change of the
  // code does, and Claude sees no alert of secret scanning; only a person can
  // upload the social preview, which no API offers. The control repository
  // refuses the whole fix for an entry outside its repository, such as an event
  // of GitHub that failed on the app's Advanced page, or one whose page GitHub
  // didn't name, and for a label that is too long, such as that of an alert with
  // a long description and path: Claude gets the rest, each label cut.
  const repository = `https://github.com/${item.repo}/`;
  const entries = broken(context, item)
    .filter(
      (entry) =>
        !entry.key.startsWith(SECRET_ENTRY) &&
        entry.upload === undefined &&
        entry.url.startsWith(repository),
    )
    .map(({ label, url }) => ({ label: cut(label, MAX_LABEL), url }));
  if (entries.length === 0) {
    return refused(context.t("answer.nothingToFix"));
  }
  const since = context.now();
  const failed = await toControl(context, "pager-fix", {
    item: item.id,
    repo: item.repo,
    kind: item.kind === "alert" ? "alert" : "alarm",
    entries,
  });
  if (failed !== null) {
    return refused(failed);
  }
  item.state = "fixing";
  item.jobStarted = context.now();
  await noteJob(context, { event: "pager-fix", since, item: item.id });
  await acted(context, item);
  return done(context.t("answer.fixing"));
}

/**
 * Run the failed jobs of runs again, as GitHub's "Re-run failed jobs" does, after a
 * look at each: one that still runs, or whose newer attempt runs, and one that passed
 * on a retry stay as they are. Says which started, also when a later one failed, and
 * returns them, with whether one runs.
 */
async function rerunRuns(
  context: Context,
  item: Item,
  runs: Iterable<number>,
  say: (started: ReadonlySet<number>) => Promise<void>,
): Promise<{ started: ReadonlySet<number>; running: boolean }> {
  const started = new Set<number>();
  let running = false;
  try {
    for (const id of runs) {
      const run = await context.github.workflowRun(
        item.installation,
        item.repo,
        id,
      );
      if (run.status !== "completed") {
        running = true;
      } else if (!PASSED.has(run.conclusion ?? "")) {
        await context.github.rerunFailedJobs(item.installation, item.repo, id);
        started.add(id);
      }
    }
  } finally {
    // A run that GitHub started again shows it, also when the next one failed.
    if (started.size > 0) {
      await say(started);
    }
  }
  return { started, running };
}

/**
 * Run the failed jobs of each run that the entries of an alarm name again. The entries
 * of a run that runs again say so, until it fails or passes; a pass closes the issue of
 * the bot-health bot or the failure of the release, which takes the entry out.
 */
async function rerun(context: Context, item: Alarm): Promise<Reply> {
  const runs = new Set(
    item.entries.flatMap((entry) =>
      entry.run === undefined ? [] : [entry.run],
    ),
  );
  const { started, running } = await rerunRuns(
    context,
    item,
    runs,
    async (again) => {
      for (const entry of item.entries) {
        if (entry.run !== undefined && again.has(entry.run)) {
          entry.rerun = true;
        }
      }
      await acted(context, item);
    },
  );
  if (started.size > 0) {
    return done(context.t("answer.rerun"));
  }
  return refused(
    context.t(running ? "answer.rerunRunning" : "answer.rerunPassed"),
  );
}

/**
 * Run the checks again that stopped a release: one that is wanted is on its way again,
 * and any other waits for them. So does one whose runs passed or run already, whose
 * events the pager missed.
 */
async function rerunRelease(context: Context, item: Release): Promise<Reply> {
  const { runs, wanted } = item.stopped as Stop;
  const goesOn = async () => {
    item.state = wanted === true ? "wanted" : "updating";
    delete item.stopped;
    await acted(context, item);
  };
  const { started } = await rerunRuns(context, item, runs, goesOn);
  if (started.size > 0) {
    return done(context.t("answer.rerunRelease"));
  }
  await goesOn();
  return refused(context.t("answer.rerunNone"));
}

/**
 * Run the failed jobs of the newest run that a workflow knows again, after the
 * same look at the run as for an alarm. The message says that they run, until the
 * run fails again, which edits it, passes, which turns it ✅, or is cancelled,
 * which brings its buttons back with a note.
 */
async function rerunWorkflow(context: Context, item: Workflow): Promise<Reply> {
  const run = await context.github.workflowRun(
    item.installation,
    item.repo,
    item.run,
  );
  if (run.status !== "completed") {
    return refused(context.t("answer.rerunRunning"));
  }
  if (PASSED.has(run.conclusion ?? "")) {
    if (run.conclusion === "success") {
      // The event of that pass didn't come, or not yet: the message says it now.
      item.state = "recovered";
      if (Number.isSafeInteger(run.run_attempt)) {
        item.attempt = run.run_attempt as number;
      }
      item.note = null;
      await show(context, item);
    }
    return refused(context.t("answer.rerunPassed"));
  }
  await context.github.rerunFailedJobs(item.installation, item.repo, item.run);
  item.state = "rerunning";
  item.note = null;
  await acted(context, item);
  return done(context.t("answer.rerunWorkflow"));
}

async function draft(context: Context, item: Contribution): Promise<Reply> {
  const failed = await askForDraft(context, item);
  if (failed !== null) {
    return refused(failed);
  }
  await acted(context, item);
  return done(context.t("answer.drafting"));
}

async function assistant(context: Context, item: Contribution): Promise<Reply> {
  try {
    await context.github.issueAssistant(item.repo, item.number);
  } catch (error) {
    // GitHub answers 422 for an input that the workflow doesn't declare, which
    // its detail names, such as 'Unexpected inputs provided: ["override"]'; any
    // other 422 keeps GitHub's own detail, as every refusal of GitHub does.
    if (
      error instanceof GitHubError &&
      error.status === 422 &&
      error.detail.includes('"override"')
    ) {
      return refused(context.t("answer.noOverride", { repo: item.repo }));
    }
    // GitHub answers 404 for a repository without the workflow of the issue
    // assistant, which only a repository of the blueprint has, and for one that
    // GITHUB_USER_TOKEN can't see.
    if (error instanceof GitHubError && error.status === 404) {
      return refused(context.t("answer.noAssistant", { repo: item.repo }));
    }
    throw error;
  }
  item.note = context.t("note.assistant");
  await acted(context, item);
  return done(context.t("answer.assistant"));
}

async function send(
  context: Context,
  item: Contribution,
  version: number | null,
): Promise<Reply> {
  if (version !== item.draftVersion || item.draft === null) {
    return refused(context.t("answer.draftOutdated"));
  }
  // A discussion takes the reply in its thread, as the app; an issue or a pull request a
  // comment in the maintainer's name, which goes into the thread of one in the code.
  if (item.discussion === undefined) {
    const threaded = await context.github.answer(item, item.draft);
    item.note = context.t(threaded ? "note.sentInThread" : "note.sent");
  } else {
    await context.github.reply(
      item.installation,
      item.repo,
      item.discussion,
      item.draft,
    );
    item.note = context.t("note.replied");
  }
  item.state = "sent";
  await acted(context, item);
  return done(context.t("answer.sent"));
}

/**
 * Put a ❤️ on the comment that the thing shows, in the maintainer's name, or as the app
 * in a discussion, as a reply goes: it answers the comment, so the thing is done, and a
 * job that still drafts for it finds it so.
 */
async function heart(
  context: Context,
  item: Contribution,
  version: number | null,
): Promise<Reply> {
  if (version !== headTag(String(commentOf(item)))) {
    // A newer comment came since the message with this button.
    return refused(context.t("answer.outdated"));
  }
  await context.github.heart(item);
  item.state = "done";
  item.note = context.t(
    item.discussion === undefined ? "note.hearted" : "note.heartedAsApp",
  );
  delete item.unanswered;
  delete item.jobStarted;
  delete answering(item)?.redraft;
  await acted(context, item);
  return done(context.t("answer.hearted"));
}

async function edit(context: Context, item: Contribution): Promise<Reply> {
  // The prompt goes into the topic of the draft, or answers its message.
  const prompt = await context.telegram.prompt(
    context.t("edit.prompt", { thing: `${item.repo}#${item.number}` }),
    context.t("edit.placeholder"),
    item.topic?.thread ?? null,
    item.messageId,
  );
  await context.store.setPendingEdit({ item: item.id, prompt });
  return done(context.t("answer.edit"));
}

/**
 * Save the answer to a decision in the control repository, where the agent that
 * asked reads it, and show it: the place of an option and its text, or no place and
 * the maintainer's own words, in the same file, so that the agent reads both alike.
 * When GitHub refuses, it throws, and the question stays open, so that the answer
 * can be saved again.
 */
export async function answerDecision(
  context: Context,
  item: Decision,
  choice: number | null,
  answer: string,
): Promise<void> {
  await context.github.saveAnswer(item.installation, item.repo, item.ask, {
    id: item.ask,
    question: item.question,
    options: item.options,
    choice,
    answer,
    answered: new Date(context.now()).toISOString(),
  });
  item.state = "answered";
  item.choice = choice;
  if (choice === null) {
    item.ownAnswer = answer;
  }
  await acted(context, item);
}

/** Save the option of a decision whose button the maintainer pressed. */
async function choose(
  context: Context,
  item: Decision,
  place: number | null,
): Promise<Reply> {
  const option = item.options[place ?? -1];
  if (place === null || option === undefined) {
    return refused(context.t("answer.unknown"));
  }
  await answerDecision(context, item, place, option);
  return done(context.t("answer.chosen", { option }));
}

/**
 * Bring an ignored thing back, in the state that ✖ Ignore closed it in, edited in
 * place: its buttons come back, its topic loses ✅, and its record no longer
 * expires. A job or a rerun that it waited for is no longer waited for, so it
 * comes back with the button that starts one (unignored()). What GitHub did while
 * it was ignored, the pager didn't follow: the next event of the thing shows it.
 * Only an end on GitHub it remembered (endedIgnored()), so it comes back done.
 */
async function restore(context: Context, item: Item): Promise<Reply> {
  (item as { state: Item["state"] }).state = unignored(item);
  delete item.ignoredFrom;
  delete item.jobStarted;
  await show(context, item);
  return done(context.t("answer.restored"));
}

/**
 * Whether a thing still offers the action of a pressed button: ⬇️ Show of a notice
 * by its own rule, every other button by the allowlist.
 */
export function offers(item: Item, action: Press["action"]): boolean {
  return action === "show" ? offersShow(item) : allowed(item).includes(action);
}

/**
 * Why a button of a thing does nothing any more, by how the thing is now: a second
 * press of a button that acted, or one of a message that the thing moved on from.
 */
function movedOn(context: Context, item: Item): string {
  const state = stateOf(item, context.t);
  if (state !== null) {
    return context.t("answer.movedOn", { state });
  }
  return context.t(isDone(item) ? "answer.doneAlready" : "answer.outdated");
}

/** Where a button was pressed: the message that has it, and the topic of that message. */
export interface Place {
  message: number | undefined;
  thread: Thread;
}

/**
 * 🗑 Delete topic: delete the topic in which it was pressed, with every message of
 * it, whatever became of its thing since, which may be gone (null). Only the topic
 * that the thing has now asks the thing: it stays while the thing is open again. A
 * press where Telegram names no topic, as in the main view or for a message that it
 * no longer hands to the bot, is one in the topic of the thing when it is on the
 * thing's own message, and deletes nothing otherwise, rather than the wrong topic.
 */
export async function deleteTopic(
  context: Context,
  item: Item | null,
  place: Place,
): Promise<Reply> {
  const own = item?.topic?.thread;
  const thread =
    place.thread ?? (place.message === item?.messageId ? own : undefined);
  if (thread === undefined) {
    return refused(context.t("answer.topicUnknown"));
  }
  if (item !== null && thread === own) {
    if (!isTopicDone(item)) {
      return refused(context.t("answer.topicOpen"));
    }
    if (await clearTopic(context, item)) {
      return done(context.t("answer.deleted"));
    }
  } else if (await clearLeftTopic(context, item, thread)) {
    return done(context.t("answer.deleted"));
  }
  return { ...refused(context.t("answer.notDeleted")), again: true };
}

/**
 * What a press says when GitHub refused what it asked for, had no answer in time, or
 * when nothing may act in the maintainer's name. Any other error passes on.
 */
export function refusal(context: Context, error: unknown): Reply {
  if (error instanceof NoUserToken) {
    return refused(context.t("answer.noUserToken"));
  }
  if (error instanceof UserTokenRefused) {
    return refused(context.t("answer.userTokenRefused"));
  }
  // A call that ran past its deadline may have acted all the same.
  if (error instanceof NoAnswer) {
    return refused(context.t("answer.noAnswer"));
  }
  if (error instanceof GitHubError) {
    return refused(context.t("answer.refused", { detail: error.detail }));
  }
  throw error;
}

/**
 * Run the action of a pressed button on its thing, if the thing still offers it:
 * every action but 🗑 Delete topic, which acts on a topic (deleteTopic()).
 */
export async function press(
  context: Context,
  item: Item,
  pressed: Press & { action: Exclude<Press["action"], "delete"> },
): Promise<Reply> {
  if (!offers(item, pressed.action)) {
    return refused(movedOn(context, item));
  }
  try {
    switch (pressed.action) {
      case "show":
        // The thing's message anew at the end of its topic, with its buttons, and
        // quietly, since the maintainer looks at the chat; its state stays, a
        // "Later" too, and its old message goes.
        await show(context, item, true, true);
        return done(context.t("answer.shown"));
      case "later":
      case "morning":
      case "week": {
        const until = backAt(pressed.action, context.now(), context.settings);
        item.snoozedUntil = until;
        await show(context, item);
        return done(
          pressed.action === "later"
            ? context.t("answer.later", { hours: context.settings.laterHours })
            : context.t("message.back", { time: context.t.time(until) }),
        );
      }
      case "ignore":
        // ↩️ Bring back gives the thing this state again.
        item.ignoredFrom = item.state;
        (item as Exclude<Item, Reminder>).state = "ignored";
        item.snoozedUntil = null;
        await show(context, item);
        return done(context.t("answer.ignored"));
      case "restore":
        return await restore(context, item);
      case "done": {
        const reminder = item as Reminder;
        if (reminder.app === true) {
          await putAside(context, reminder);
        } else {
          reminder.state = "done";
          if (reminder.token === undefined) {
            reminder.note = context.t("note.claudeRenewed");
          }
          await show(context, reminder);
        }
        return done(context.t("answer.done"));
      }
      case "merge":
        return item.state === "waits"
          ? await want(context, item as Release, pressed.version)
          : await merge(context, item as Release, pressed.version);
      case "hold":
        return await hold(context, item as Release);
      case "fix":
        return await fix(context, item as Fixable);
      case "rerun":
        switch (item.kind) {
          case "workflow":
            return await rerunWorkflow(context, item);
          case "release":
            return await rerunRelease(context, item);
          default:
            return await rerun(context, item as Alarm);
        }
      case "draft":
        return await draft(context, item as Contribution);
      case "assistant":
        return await assistant(context, item as Contribution);
      case "send":
        return await send(context, item as Contribution, pressed.version);
      case "edit":
        return await edit(context, item as Contribution);
      case "heart":
        return await heart(context, item as Contribution, pressed.version);
      case "choose":
        return await choose(context, item as Decision, pressed.version);
    }
  } catch (error) {
    return refusal(context, error);
  }
}
