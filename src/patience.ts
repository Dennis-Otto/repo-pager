/**
 * What mostly ends by itself, which the pager gives a moment before it says a word.
 * Two things: the first attempt of a release workflow that failed, whose failed jobs
 * the bot of the checks of the blueprint runs again within seconds, and a release
 * pull request that goes out by itself, such as one with auto-merge on, or that
 * somebody may want at once (src/releases.ts). Both used to notify, and seconds or
 * minutes later their message said that nothing was left to do (decision 0362).
 *
 * What is given a moment is a note in the storage of the Durable Object, without a
 * write of Workers KV, and the schedule looks at it once its time is over: a rerun
 * that passed and a release that merged end without a word, and whatever still
 * waits then shows as it would have at once.
 */
import { errorOf } from "./broken.ts";
import { addEntry } from "./bundles.ts";
import { SUBREQUESTS } from "./deliveries.ts";
import type { WorkflowRun } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { apply, type Context } from "./pager.ts";
import { finishedRun } from "./rules-runs.ts";
import type { Apart } from "./schedule.ts";
import type { Signal } from "./signals.ts";
import { itemId, keys } from "./store.ts";
import { type Alarm, type Broke, type Entry, isClosed } from "./things.ts";
import { failedOf, jobsOf, RERUN_FOR, WAIT } from "./workflows.ts";

/** The key of what is given a moment, in the storage of the Durable Object. */
export const HELD = "held";

/** The most that is kept, the newest: a day of a fleet brings a few. */
const MAX_HELD = 50;

/** The calls to the network that one of them takes: its run or pull request, and its message. */
const LOOK = 16;

type Failing = Extract<Signal, { type: "failing" }>;

type Check = Extract<Signal, { type: "release-check" }>;

/** A signal that is given a moment, by the name of what it is about, until a time. */
export interface Held {
  name: string;
  until: number;
  /** When a failure came, whose rerun may take RERUN_FOR; none in a note from before it. */
  since?: number;
  /** What a release pull request is given it for, so that the same reason twice starts it once. */
  why?: string;
  signal: Failing | Check;
}

async function held(context: Context): Promise<Held[]> {
  return (await context.local.get<Held[]>(HELD)) ?? [];
}

/** Keep one, in the place of the one with its name. */
async function keep(context: Context, one: Held): Promise<void> {
  const others = (await held(context)).filter(({ name }) => name !== one.name);
  await context.local.put<Held[]>(HELD, [...others, one].slice(-MAX_HELD));
}

/**
 * Let one go, whose end came or which shows now; a write only when it was there. With
 * a time, only the one that waits until then goes, not one that a look at it kept anew.
 */
async function letGo(
  context: Context,
  name: string,
  until?: number,
): Promise<void> {
  const all = await held(context);
  const left = all.filter(
    (each) =>
      each.name !== name || (until !== undefined && each.until !== until),
  );
  if (left.length < all.length) {
    await context.local.put<Held[]>(HELD, left);
  }
}

/** The name of the failure of a workflow of a release. */
function failureName({ repo, key }: { repo: string; key: string }): string {
  return `${repo} ${key}`;
}

/**
 * The run of a release workflow whose failure is given a moment, for a pass of the
 * workflow that may belong to it (releasePassed() of src/bundles.ts).
 */
export async function heldRun(
  context: Context,
  of: { repo: string; key: string },
): Promise<number | undefined> {
  const name = failureName(of);
  const found = (await held(context)).find((each) => each.name === name);
  return (found?.signal as Failing | undefined)?.run;
}

/** A failure that a pass ended before it showed. */
export function endFailure(
  context: Context,
  of: { repo: string; key: string },
): Promise<void> {
  return letGo(context, failureName(of));
}

/** The entry of a failure in the open alarm of its repository, if that lists it already. */
async function listed(
  context: Context,
  signal: Failing,
): Promise<Entry | undefined> {
  const known = (await context.store.get(
    await itemId(keys.alarm(signal.repo)),
  )) as Alarm | null;
  return known === null || isClosed(known)
    ? undefined
    : known.entries.find((entry) => entry.key === signal.key);
}

/**
 * What broke the run of a release, as the message of any other workflow says it: the
 * jobs that failed, the first error, and the change after which it failed first, which
 * a later failure keeps. Nothing for any other failure, which names no attempt of a run.
 */
async function brokeBy(
  context: Context,
  signal: Failing,
  known: Entry | undefined,
): Promise<{ broke?: Broke }> {
  const { repo, installation, run, attempt, sha, change } = signal;
  if (run === undefined || attempt === undefined) {
    return {};
  }
  const jobs = failedOf(
    (await jobsOf(context, { repo, installation, run, attempt })) ?? [],
  );
  const since =
    known?.broke?.change ??
    (change === undefined || sha === undefined
      ? undefined
      : { title: change, sha });
  return {
    broke: {
      jobs,
      ...(await errorOf(context, signal, jobs)),
      ...(since === undefined ? {} : { change: since }),
    },
  };
}

/**
 * A failure that is an entry of the alarm of its repository: at once, unless it is
 * that of the first attempt of a release workflow, which waits for its rerun as
 * that of any other workflow does. One that the alarm lists already changes there.
 */
export async function failing(
  context: Context,
  signal: Failing,
): Promise<string> {
  const known = await listed(context, signal);
  if (signal.attempt === 1 && signal.waited !== true && known === undefined) {
    const name = failureName(signal);
    const waits = (await held(context)).find((each) => each.name === name);
    await keep(context, {
      name,
      // The bot of the bot-health bot may name the same run a second time.
      until: waits?.until ?? context.now() + WAIT,
      since: waits?.since ?? context.now(),
      signal,
    });
    return "a release that failed waits for its rerun";
  }
  const outcome = await addEntry(
    context,
    "alarm",
    signal.repo,
    signal.installation,
    {
      key: signal.key,
      label: context.t.phrase(signal.label),
      url: signal.url,
      ...(signal.run === undefined ? {} : { run: signal.run }),
      ...(signal.upload === undefined ? {} : { upload: signal.upload }),
      ...(await brokeBy(context, signal, known)),
    },
  );
  if (signal.attempt !== undefined) {
    await endFailure(context, signal);
  }
  return outcome;
}

/** The name of a release pull request, or of a run of its checks that failed. */
function releaseName(
  repo: string,
  number: number | undefined,
  suite?: number,
): string {
  return `${repo}#${number}${suite === undefined ? "" : ` ${suite}`}`;
}

/**
 * Give a release pull request the time for what it is waiting for, why, before the
 * schedule looks at it again: once per reason, unless this is that look.
 */
export async function giveTime(
  context: Context,
  signal: Check,
  why: string,
  within: number,
): Promise<void> {
  const { repo, installation, numbers, suite } = signal;
  const name = releaseName(repo, numbers[0], suite);
  const known = (await held(context)).find((each) => each.name === name);
  if (known?.why === why && signal.waited !== true) {
    return;
  }
  await keep(context, {
    name,
    until: context.now() + within,
    why,
    signal: {
      type: "release-check",
      repo,
      installation,
      numbers,
      ...(suite === undefined ? {} : { suite }),
    },
  });
}

/** What a release pull request is given time for now, or undefined. */
export async function givenTimeFor(
  context: Context,
  repo: string,
  number: number,
): Promise<string | undefined> {
  const name = releaseName(repo, number);
  return (await held(context)).find((each) => each.name === name)?.why;
}

/** A release pull request that waits for nothing any more, such as one that shows now. */
export function noMoreTime(
  context: Context,
  repo: string,
  number: number,
  suite?: number,
): Promise<void> {
  return letGo(context, releaseName(repo, number, suite));
}

/** The run of a failure as its newest attempt stands, or null when GitHub can't tell. */
async function runOf(
  context: Context,
  signal: Failing,
): Promise<WorkflowRun | null> {
  try {
    return await context.github.workflowRun(
      signal.installation,
      signal.repo,
      signal.run as number,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error(
      "The run of a release that failed can't be read:",
      error.message,
    );
    return null;
  }
}

/** Look at one whose time is over: it shows now, ended by itself, or gets a moment more. */
async function look(context: Context, one: Held): Promise<void> {
  const { signal } = one;
  if (signal.type === "failing") {
    const run = await runOf(context, signal);
    const running = run !== null && run.status !== "completed";
    const since = one.since ?? context.now();
    if (running && context.now() - since < RERUN_FOR) {
      await keep(context, { ...one, since, until: context.now() + WAIT });
      return;
    }
    // The run as it ended last, whose event may not have come; the failure as it came
    // for a rerun that doesn't end.
    const now =
      run === null || running
        ? null
        : finishedRun(
            run,
            { repo: signal.repo, installation: signal.installation },
            "",
          );
    if (now === null) {
      await apply(context, { ...signal, waited: true });
    } else if ("signal" in now && now.signal.type === "failing") {
      await apply(context, { ...now.signal, waited: true });
    }
  } else {
    await apply(context, { ...signal, waited: true });
  }
  await letGo(context, one.name, one.until);
}

/**
 * Look at what had its moment, as far as the calls of this run of the schedule
 * reach; one that fails, such as since Telegram refuses its message, is looked at
 * again in the next run.
 */
export async function lookAtHeld(
  context: Context,
  apart: Apart,
): Promise<string[]> {
  for (const one of await held(context)) {
    if (one.until > context.now()) {
      continue;
    }
    if (SUBREQUESTS - context.subrequests() < LOOK) {
      break;
    }
    await apart(one.name, () => look(context, one));
  }
  return [];
}
