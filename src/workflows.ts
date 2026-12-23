/**
 * A workflow that fails on the default branch: what each of its runs that ended means,
 * and the part of the schedule for one whose failure isn't shown yet. The failure of a
 * first attempt waits, unseen, for the rerun that the bot of the
 * checks of the blueprint makes of the tests and of a release. Once WAIT of
 * src/workflows.ts is over, the pager reads the run: a rerun that still runs gets
 * another WAIT, one that passed ends the thing unseen, and so does a newer run that
 * is on its way, such as that of the push with the fix, for an hour at most. Any other
 * failure shows now, as a new message, which notifies.
 */
import { isLate, openNow } from "./contributions.ts";
import { SUBREQUESTS } from "./deliveries.ts";
import type { RunJob, WorkflowRun } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { apply, base, type Context, show } from "./pager.ts";
import { FAILED } from "./rules.ts";
import { finishedRun } from "./rules-runs.ts";
import type { Signal } from "./signals.ts";
import { itemId, keys } from "./store.ts";
import { isClosed, type Job, type Workflow } from "./things.ts";
import { showFailing } from "./together.ts";

/** How long a failure waits for newer runs of its workflow at most, in milliseconds. */
export const NEWER_FOR = 60 * 60_000;

/**
 * The most calls to the network that one workflow takes in the schedule: its run,
 * the newest run of its workflow and a token for them, the errors of its job and
 * theirs, and for its message a new topic with its check, the message and their
 * fallbacks, and the name of the topic.
 */
export const SETTLE = 11;

/**
 * How long a failure waits for a rerun of it that doesn't end, in milliseconds, such as
 * one that waits for an approval that nobody knows of. A job of GitHub Actions takes six
 * hours at most.
 */
export const RERUN_FOR = 6 * 60 * 60_000;

/** Whether the schedule has the calls left for one more workflow; the rest waits for its next run. */
export function canSettle(context: Context): boolean {
  return SUBREQUESTS - context.subrequests() >= SETTLE;
}

/**
 * Whether a newer run of the workflow is on its way, which will say more than the one
 * that failed: that of the next push, which may bring the fix. An hour after the first
 * failure the pager waits for no more of them, since a busy day always has one.
 */
async function newerRuns(context: Context, item: Workflow): Promise<boolean> {
  if (context.now() - item.since >= NEWER_FOR) {
    return false;
  }
  try {
    return await context.github.newerRun(
      item.installation,
      item.repo,
      item.path,
      item.branch,
      item.run,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error(
      "The newest run of a workflow that fails can't be read:",
      error.message,
    );
    return false;
  }
}

/**
 * A workflow whose failure waited for a rerun: returns whether it showed now. A
 * run that GitHub can't tell about shows as it failed.
 */
export async function settle(
  context: Context,
  item: Workflow,
): Promise<boolean> {
  let run: WorkflowRun | null = null;
  try {
    run = await context.github.workflowRun(
      item.installation,
      item.repo,
      item.run,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error(
      "The run of a workflow that fails can't be read:",
      error.message,
    );
  }
  const attempt = run?.run_attempt;
  const again =
    Number.isSafeInteger(attempt) && (attempt as number) > item.attempt
      ? run
      : null;
  if (again !== null && again.status !== "completed") {
    if (context.now() - item.last < RERUN_FOR) {
      item.snoozedUntil = context.now() + WAIT;
      await context.store.put(item);
      return false;
    }
  } else if (again !== null) {
    // A rerun that ended, whose event the pager didn't get.
    item.attempt = attempt as number;
    if (again.conclusion === "success") {
      item.state = "recovered";
      item.snoozedUntil = null;
      await context.store.put(item);
      return false;
    }
    item.url = again.html_url ?? item.url;
  }
  if (await newerRuns(context, item)) {
    item.snoozedUntil = context.now() + WAIT;
    await context.store.put(item);
    return false;
  }
  item.state = "failing";
  item.snoozedUntil = null;
  delete item.relapsed;
  await showFailing(context, item, true);
  return true;
}

/**
 * How long the failure of a first attempt of a workflow waits for a rerun before
 * it shows, in milliseconds. The bot of the checks of the blueprint runs the
 * failed jobs of the tests and of a release once more within minutes, and a rerun
 * that passes needs no page: the schedule, every 15 minutes, shows the failure 10
 * to 25 minutes after it, unless a rerun runs or passed by then.
 */
export const WAIT = 10 * 60_000;

/**
 * How soon after it was green a workflow that fails again is one that comes and goes,
 * and how long it then gets to end by itself before it shows, in milliseconds. The
 * maintainer saw its last failure a few hours ago, so the next one is news only when
 * it stays.
 */
export const RELAPSE = 12 * 60 * 60_000;

export const RELAPSE_WAIT = 60 * 60_000;

/** The most jobs that failed that the message of a workflow names. */
export const MAX_JOBS = 5;

type Ran = Extract<Signal, { type: "workflow" }>;

/** Whether a run, by its id and its attempt, is newer than the one that a workflow knows. */
function isNewer(signal: Ran, known: Workflow): boolean {
  return (
    signal.run > known.run ||
    (signal.run === known.run && signal.attempt > known.attempt)
  );
}

/** The jobs of an attempt of a run, or null when GitHub doesn't list them. */
export async function jobsOf(
  context: Context,
  signal: Pick<Ran, "installation" | "repo" | "run" | "attempt">,
): Promise<RunJob[] | null> {
  try {
    return await context.github.jobs(
      signal.installation,
      signal.repo,
      signal.run,
      signal.attempt,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error("The jobs of a run can't be read:", error.message);
    return null;
  }
}

/** The jobs of a run that failed, as many as a message names. */
export function failedOf(jobs: readonly RunJob[]): Job[] {
  return jobs
    .filter((job) => FAILED.has(job.conclusion))
    .slice(0, MAX_JOBS)
    .map(({ name, url, step }) => ({
      name,
      url,
      ...(step === undefined ? {} : { step }),
    }));
}

/**
 * A run of a workflow that failed on the default branch. The first failure since
 * the workflow last passed opens its thing: at once when it is a rerun that
 * failed too, and otherwise unseen, until WAIT is over and the schedule shows it.
 * Each later failure edits the message in place, with how often and when it
 * failed, and a failed rerun of a thing that waits shows it at once, which
 * notifies. One that was green a few hours ago waits for an hour instead, reruns
 * included. An ignored workflow stays quiet until it passes, and a run that the thing
 * knows, or an older one, changes nothing.
 */
export async function workflowFailed(
  context: Context,
  signal: Ran,
): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (known !== null && !isNewer(signal, known)) {
    return "workflow knows the run";
  }
  if (known?.state === "ignored") {
    return "workflow ignored";
  }
  const now = context.now();
  const fresh = known === null || isClosed(known);
  const greenAt = known?.greenAt;
  const relapsed = greenAt !== undefined && now - greenAt < RELAPSE;
  const item: Workflow = fresh
    ? {
        ...base(id, signal.repo, signal.installation),
        kind: "workflow",
        state: "waiting",
        path: signal.path,
        name: signal.name,
        branch: signal.branch,
        run: signal.run,
        attempt: signal.attempt,
        url: signal.url,
        jobs: [],
        count: 0,
        since: now,
        last: now,
        snoozedUntil: now + (relapsed ? RELAPSE_WAIT : WAIT),
        ...(greenAt === undefined ? {} : { greenAt }),
        ...(signal.change === undefined || signal.sha === undefined
          ? {}
          : { change: { title: signal.change, sha: signal.sha } }),
        ...(relapsed ? { relapsed } : {}),
        // A workflow that fails again keeps its topic, as a bundle does, which
        // shows it green, and goes at its time, until this failure shows.
        topic: known?.topic ?? null,
        ...(known?.doneAt === undefined ? {} : { doneAt: known.doneAt }),
      }
    : known;
  if (fresh || signal.run > item.run) {
    item.count += 1;
  }
  const failed = failedOf((await jobsOf(context, signal)) ?? []);
  Object.assign(item, {
    name: signal.name,
    run: signal.run,
    attempt: signal.attempt,
    url: signal.url,
    jobs: failed,
    last: now,
    // A note of a rerun that was cancelled is over with the next failure; that of a fix
    // stays, since its pull request may still wait to be merged.
    note: item.note === context.t("note.rerunCancelled") ? null : item.note,
    ...(signal.sha === undefined ? {} : { sha: signal.sha }),
  });
  const waiting = item.state === "waiting";
  if (waiting && (signal.attempt === 1 || item.relapsed === true)) {
    await context.store.put(item);
    return "workflow waiting";
  }
  // A fix that is still under way keeps its state; one that answered didn't help here.
  if (item.state !== "fixing" || item.jobStarted === undefined) {
    item.state = "failing";
  }
  item.snoozedUntil = null;
  await showFailing(context, item, waiting);
  return waiting ? "workflow failing" : "workflow updated";
}

/**
 * A run of a workflow that GitHub cancelled on the default branch, by hand or by
 * the concurrency group of its workflow: it ends a rerun of 🔁 Rerun without a
 * result, so the thing fails again, with its buttons and a note, edited in place.
 * Any other cancelled run, such as one of a thing that waits, which the schedule
 * reads (src/workflows.ts), or a newer run than the one that runs again, changes
 * nothing.
 */
export async function workflowCancelled(
  context: Context,
  signal: Ran,
): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (
    known?.state !== "rerunning" ||
    signal.run !== known.run ||
    signal.attempt <= known.attempt
  ) {
    return "workflow run cancelled";
  }
  known.state = "failing";
  known.attempt = signal.attempt;
  known.note = context.t("note.rerunCancelled");
  await show(context, known);
  return "workflow rerun cancelled";
}

/**
 * A run of a workflow that passed on the default branch: it ends the thing of the
 * workflow when it is a rerun of the run that failed, or a newer run in which no
 * job that failed ran without passing. A newer run that skipped such a job, as a
 * workflow of bots that runs one job per event does, ends nothing; a job that it
 * doesn't list at all is gone from the workflow. A thing that waits ends unseen,
 * and an ignored one is green again.
 */
export async function workflowPassed(
  context: Context,
  signal: Ran,
): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (known === null || known.state === "recovered") {
    return "no failing workflow";
  }
  if (!isNewer(signal, known)) {
    return "workflow knows the run";
  }
  if (signal.run > known.run && known.jobs.length > 0) {
    const jobs = await jobsOf(context, signal);
    // A run whose jobs can't be read can't tell: the thing stays as it is.
    const again =
      jobs === null ||
      known.jobs.some((job) =>
        jobs.some(
          (each) => each.name === job.name && each.conclusion !== "success",
        ),
      );
    if (again) {
      return "workflow still failing";
    }
  }
  const waiting = known.state === "waiting";
  Object.assign(known, {
    state: "recovered",
    run: signal.run,
    attempt: signal.attempt,
    snoozedUntil: null,
    note: null,
    // One that passed before it showed was never news, unless it comes and goes.
    ...(waiting && known.relapsed !== true ? {} : { greenAt: context.now() }),
  });
  delete known.relapsed;
  delete known.along;
  delete known.error;
  delete known.jobStarted;
  if (waiting) {
    await context.store.put(known);
    return "workflow passed before it showed";
  }
  await show(context, known);
  return "workflow recovered";
}

/**
 * An issue of the bot-health bot about a workflow that fails on the default
 * branch: the pager reads the run that it names and takes it as the end of that
 * run, so that a failure whose event came changes nothing, and one that the pager
 * missed pages now, also one that hung until its time limit. Without a run that it can read, the issue is an entry of the
 * alarm, as before the pager paged workflows.
 */
export async function health(
  context: Context,
  signal: Extract<Signal, { type: "health" }>,
): Promise<string> {
  const { repo, installation, opened } = signal;
  if (
    opened !== undefined &&
    isLate(context, opened.time) &&
    (await openNow(context, signal, opened.number)) === null
  ) {
    return "a bot-failure issue closed since";
  }
  let run: WorkflowRun | null = null;
  if (signal.run !== undefined) {
    try {
      run = await context.github.workflowRun(installation, repo, signal.run);
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.error(
        "The run of an issue of the bot-health bot can't be read:",
        error.message,
      );
    }
  }
  if (run === null) {
    return apply(context, { repo, installation, ...signal.fallback });
  }
  // The bot names a cancelled run only when GitHub stopped a job of it at its
  // time limit, as a job behind Harden-Runner can hang (bot_health.py): that is a
  // run that timed out, though GitHub calls it cancelled.
  const ended =
    run.status === "completed" && run.conclusion === "cancelled"
      ? { ...run, conclusion: "timed_out" }
      : run;
  const outcome = finishedRun(ended, { repo, installation }, signal.branch);
  return "signal" in outcome
    ? apply(context, outcome.signal)
    : `the run of the issue: ${outcome.ignored}`;
}

/**
 * A check suite of GitHub Actions that ended, where its run can mean something:
 * the pager reads the run, which says what it means, as its own event said when
 * the pager read that. A call that fails leaves the event failed, so the schedule
 * has GitHub deliver it again (src/deliveries.ts).
 */
export async function suiteEnded(
  context: Context,
  signal: Extract<Signal, { type: "suite" }>,
): Promise<string> {
  const { repo, installation } = signal;
  const run = await context.github.runOfSuite(installation, repo, signal.suite);
  if (run === null) {
    return "a check suite without its run";
  }
  const outcome = finishedRun(run, { repo, installation }, signal.branch);
  return "signal" in outcome
    ? apply(context, outcome.signal)
    : `the run of the check suite: ${outcome.ignored}`;
}
