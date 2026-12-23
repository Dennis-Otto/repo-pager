/**
 * What stops a release: a check that it needs and that failed in its rerun too, on the
 * head of its pull request (src/releases.ts).
 */
import { errorOf } from "./broken.ts";
import type { PullRequest, WorkflowRun } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { type Context, show } from "./pager.ts";
import { giveTime, noMoreTime } from "./patience.ts";
import { baseOf, type Check, type Look, release } from "./releases.ts";
import { FAILED, isRequired } from "./rules.ts";
import type { Stop } from "./things.ts";
import { failedOf, jobsOf, WAIT } from "./workflows.ts";

/** The attempt of a run, from 1 on. */
function attemptOf(run: WorkflowRun): number {
  return Number(run.run_attempt ?? 1);
}

/** Whether two stops name the same jobs: the same failure, on another head. */
function sameJobs(one: Stop | undefined, other: Stop): boolean {
  const names = (stop: Stop) =>
    stop.jobs
      .map((job) => job.name)
      .sort()
      .join("\n");
  return one !== undefined && names(one) === names(other);
}

/**
 * A run of the checks of a release pull request that failed. Once its rerun didn't
 * help, a check that the release needs stops it: that notifies when somebody wants the
 * release, since it doesn't go out then, and only edits its message otherwise. Returns
 * null when the failure stops nothing.
 */
export async function stop(
  look: Look,
  suite: number,
  wanted: boolean,
): Promise<string | null> {
  const { context, signal, number, sha, same, shown } = look;
  const { installation, repo } = signal;
  if (!wanted && shown === null) {
    return null;
  }
  const run = await context.github.runOfSuite(installation, repo, suite);
  if (run === null || run.head_sha !== sha) {
    return null;
  }
  const reruns = run.status !== "completed";
  if (!reruns && !FAILED.has(run.conclusion ?? "")) {
    return null;
  }
  const attempt = attemptOf(run);
  if (reruns || (attempt === 1 && signal.waited !== true)) {
    await giveTime(context, signal, "rerun", WAIT);
    return "a check failed, which waits for its rerun";
  }
  const failed = failedOf(
    (await jobsOf(context, {
      installation,
      repo,
      run: Number(run.id),
      attempt,
    })) ?? [],
  );
  const required = await requiredOf(context, signal, look.pull);
  if (
    required.length > 0 &&
    failed.length > 0 &&
    !failed.some(({ name }) => isRequired(name, required))
  ) {
    return null;
  }
  await noMoreTime(context, repo, number, suite);
  const item = await release(look, "stopped");
  const known =
    same?.state === "stopped" && same.sha === sha ? same.stopped : undefined;
  if (known?.runs.includes(Number(run.id)) === true) {
    return "stopped by that run already";
  }
  const now = await stopOf(context, look, run, failed, known);
  const news = wanted && known === undefined && !sameJobs(item.stopped, now);
  item.stopped = { ...now, ...(wanted ? { wanted } : {}) };
  if (wanted) {
    item.wantedAt ??= context.now();
    item.snoozedUntil = null;
  }
  await show(context, item, news && item.messageId !== null, !news);
  return `stopped by run ${run.id} of ${repo}#${number}`;
}

/** What stops a release: the run that failed, with those that failed on its head before. */
async function stopOf(
  context: Context,
  { signal, sha }: Look,
  run: WorkflowRun,
  failed: Stop["jobs"],
  known: Stop | undefined,
): Promise<Stop> {
  const id = Number(run.id);
  if (known !== undefined) {
    const others = known.jobs.filter(
      (job) => !failed.some(({ name }) => name === job.name),
    );
    return {
      ...known,
      runs: [...new Set([...known.runs, id])],
      jobs: [...others, ...failed],
    };
  }
  return {
    sha,
    runs: [id],
    url: `${run.html_url}/attempts/${attemptOf(run)}`,
    jobs: failed,
    ...(await errorOf(context, signal, failed)),
  };
}

/** The checks that the rules of the base of a release require, or none when GitHub doesn't tell. */
export async function requiredOf(
  context: Context,
  { installation, repo }: Check,
  pull: PullRequest,
): Promise<string[]> {
  try {
    return await context.github.requiredChecks(
      installation,
      repo,
      baseOf(pull),
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(`The required checks of ${repo}: ${error.message}`);
    return [];
  }
}
