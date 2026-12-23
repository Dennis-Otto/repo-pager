/**
 * The jobs of the control repository that wait for a runner of GitHub. A job takes a
 * few minutes at most, but on a busy evening GitHub keeps it in its queue for longer
 * than that, and the chat then said nothing until the answer came. So the pager looks
 * two minutes after it sent a job, by an alarm of its Durable Object, whether GitHub
 * has a runner for it, and says it once when it hasn't: below the text that waits, or
 * in the message of the thing whose draft or fix does. It looks again every two
 * minutes for a while, since a later job of the same run may be the one that waits.
 *
 * GitHub is asked for the runs alone, which any control repository has, so this needs
 * nothing of its workflow. What waits is a note in the storage of the Durable Object,
 * without a write of Workers KV until the pager has something to say about a thing.
 */
import { describe } from "./context.ts";
import { type Context, show } from "./pager.ts";
import type { Thread } from "./telegram.ts";
import { beforeJob } from "./things.ts";

const MINUTE = 60_000;

/** How long after a job went the pager looks for the first time, and between two looks. */
export const LOOK_EVERY = 2 * MINUTE;

/** How long the pager looks after a job: whatever waits longer than that is told by then. */
export const LOOKS_FOR = 20 * MINUTE;

/** How long the pager keeps the message about a text that waits, which goes with its answer. */
const KEEP_TOLD = 24 * 60 * MINUTE;

/** The most jobs that the note keeps, the newest. */
const MAX_JOBS = 50;

/** The key of the jobs in the storage of the Durable Object. */
export const SENT = "sentJobs";

/** A job that went to the control repository. */
export interface SentJob {
  /** Its event, by which its run is titled. */
  event: "pager-text" | "pager-draft" | "pager-fix";
  /** When it went, in milliseconds since 1970: its run is no older. */
  since: number;
  /** The thing that waits for it, for a draft or a fix. */
  item?: string;
  /** The text of the maintainer that waits for it, and the thread of the chat that it came from. */
  text?: { message: number; thread: Thread };
  /** The message that says that the text waits, once it went. */
  told?: number;
}

async function sent(context: Context): Promise<SentJob[]> {
  return (await context.local.get<SentJob[]>(SENT)) ?? [];
}

/** Have the Durable Object call back at a time, unless it does so before. */
async function wakeAt(context: Context, at: number): Promise<void> {
  const { local } = context;
  const set = await local.getAlarm();
  if (set === null || set > at) {
    await local.setAlarm(at);
  }
}

/** Look after a job that just went. */
export async function noteJob(context: Context, job: SentJob): Promise<void> {
  const others = (await sent(context)).filter(
    (each) => each.item === undefined || each.item !== job.item,
  );
  await context.local.put(SENT, [...others, job].slice(-MAX_JOBS));
  await wakeAt(context, job.since + LOOK_EVERY);
}

/** The answer to a text came: the message that said that it waits goes. */
export async function textAnswered(
  context: Context,
  message: number,
): Promise<void> {
  const jobs = await sent(context);
  const answered = jobs.filter((job) => job.text?.message === message);
  if (answered.length === 0) {
    return;
  }
  await context.local.put(
    SENT,
    jobs.filter((job) => !answered.includes(job)),
  );
  for (const { told } of answered) {
    if (told !== undefined) {
      await context.telegram.remove(told);
    }
  }
}

/** Say that a job waits: in the message of its thing, in place, or below its text. */
async function tell(context: Context, job: SentJob): Promise<SentJob | null> {
  if (job.text !== undefined) {
    const { thread } = job.text;
    const minutes = Math.round((context.now() - job.since) / MINUTE);
    const told = await context.telegram.send(
      context.t("chat.waits", { minutes }),
      [],
      thread,
      null,
      true,
    );
    return { ...job, told };
  }
  const item = await context.store.get(job.item as string);
  // The thing may have gone on since: a draft that came, or an end on GitHub.
  if (
    item !== null &&
    beforeJob(item) !== undefined &&
    item.jobStarted !== undefined
  ) {
    item.waits = item.jobStarted;
    await show(context, item);
  }
  return null;
}

/**
 * Look at one job: what is left of it for the next look, or null when its answer
 * came, it was told or it is too old.
 */
async function look(context: Context, job: SentJob): Promise<SentJob | null> {
  const age = context.now() - job.since;
  if (job.told !== undefined) {
    return age < KEEP_TOLD ? job : null;
  }
  if (age > LOOKS_FOR + LOOK_EVERY / 2) {
    return null;
  }
  const repo = context.settings.controlRepository;
  const installation = await context.github.installation(repo);
  if (installation === null) {
    return null;
  }
  const waits = await context.github.waitsForRunner(
    installation,
    repo,
    job.event,
    job.since,
  );
  return waits ? tell(context, job) : job;
}

/**
 * Look at each job that the pager waits for, when the alarm of the Durable Object
 * rings. One that fails, such as since GitHub can't be reached, is looked at again
 * with the next look, and costs the others nothing.
 */
export async function lookAtJobs(context: Context): Promise<void> {
  const left: SentJob[] = [];
  for (const job of await sent(context)) {
    try {
      const next = await look(context, job);
      if (next !== null) {
        left.push(next);
      }
    } catch (error) {
      console.warn(
        `Whether a job waits for a runner is unknown: ${describe(error)}`,
      );
      left.push(job);
    }
  }
  await context.local.put(SENT, left);
  if (left.some((job) => job.told === undefined)) {
    await wakeAt(context, context.now() + LOOK_EVERY);
  }
}
