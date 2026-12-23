/**
 * The rules of what runs: a check, a run of GitHub Actions by the end of its check suite,
 * and the issue of the bot-health bot that names one. src/rules.ts asks them.
 */

import {
  ACTIONS_APP,
  FAILED,
  isMaintainer,
  PASSED,
  RELEASE_BRANCH,
  RELEASE_WORKFLOWS,
  SOCIAL_PREVIEW,
  VISUAL_WORKFLOW,
} from "./rules.ts";
import { dated } from "./rules-contributions.ts";
import type { DiscussionEnd, Outcome, Payload, Where } from "./signals.ts";

/**
 * The marker in which the bot-health bot keeps the state of its issue, as JSON. Its
 * JSON never holds " -->": the bot writes each "--" of it as "-\u002d", which
 * JSON.parse reads back as "--", so " -->" can only be the end of the marker.
 */
const HEALTH_START = "<!-- bot-health ";

const HEALTH_END = " -->";

/**
 * The state that an issue of the bot-health bot keeps in the marker of its body,
 * such as <!-- bot-health {"attempt": 1, "run": 3, ...} -->; undefined without a
 * marker whose JSON reads. Two searches for text, not a regular expression, so
 * that no body can make it slow.
 */
function healthState(body: string | null | undefined): unknown {
  const text = body ?? "";
  const start = text.indexOf(HEALTH_START);
  const end =
    start < 0 ? -1 : text.indexOf(HEALTH_END, start + HEALTH_START.length);
  if (end < 0) {
    return undefined;
  }
  try {
    return JSON.parse(text.slice(start + HEALTH_START.length, end));
  } catch {
    return undefined;
  }
}

/**
 * The run that an issue of the bot-health bot names: the newest that failed, which
 * the bot writes into the marker of its body at each failure.
 */
export function healthRun(body: string | null | undefined): number | undefined {
  return runId(
    (healthState(body) as { run?: unknown } | null | undefined)?.run,
  );
}

/**
 * Whether an issue of the bot-health bot is the one that asks for an upload of the
 * social preview, by the key social-preview in its marker: GitHub shows another
 * picture than the committed one, and only a person can upload it, so nothing fails.
 */
export function asksForUpload(body: string | null | undefined): boolean {
  return (
    (healthState(body) as { key?: unknown } | null | undefined)?.key ===
    SOCIAL_PREVIEW
  );
}

/** The job of a run of GitHub Actions, as the address of its check run names it. */
const ACTIONS_JOB =
  /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/(\d+)\/job\/\d+$/;

/** The run of GitHub Actions of a check run, by its address, if it is one. */
export function checkRunOf(url: string): number | undefined {
  const job = ACTIONS_JOB.exec(url);
  return job === null ? undefined : runId(Number(job[1]));
}

/** The id of a run of GitHub Actions, or of a comment, when it is one: a positive whole number. */
export function runId(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && (value as number) > 0
    ? (value as number)
    : undefined;
}

/** The field of a run in a signal: none for a failure that names no run. */
export function withRun(run: number | undefined): { run?: number } {
  return run === undefined ? {} : { run };
}

/** A discussion that GitHub dealt with: its thing needs no reply of the pager any more. */
export function ended(
  at: Where,
  found: Payload["discussion"],
  maintainer: string,
  reason: DiscussionEnd,
  time: string | null | undefined,
): Outcome {
  if (isMaintainer(found?.user, maintainer)) {
    return { ignored: "a discussion of the maintainer" };
  }
  return {
    signal: {
      ...at,
      type: "discussion-done",
      number: found?.number ?? 0,
      reason,
      ...dated(time),
    },
  };
}

export function checkRun(payload: Payload, at: Where): Outcome {
  const run = payload.check_run;
  const branch = run?.check_suite?.head_branch ?? "";
  if (payload.action !== "completed") {
    return { ignored: `a check run ${payload.action}` };
  }
  if (branch !== payload.repository?.default_branch) {
    return { ignored: "a check run of another branch" };
  }
  const conclusion = run?.conclusion ?? "";
  if (!FAILED.has(conclusion) && !PASSED.has(conclusion)) {
    return { ignored: `a check run that ended ${conclusion}` };
  }
  const name = run?.name ?? "";
  // A job of GitHub Actions is a part of its workflow run, which pages as a thing
  // of its own, once a rerun can't help any more. The entry of the alarm that a
  // pager before 0.7.0 kept for a job went with the next pass of that job, while
  // the events of jobs came, and a pass now costs no more than its request.
  if (checkRunOf(run?.html_url ?? "") !== undefined) {
    return { ignored: "a job of a workflow, whose run pages" };
  }
  return {
    signal: {
      ...at,
      type: "check",
      name,
      failed: FAILED.has(conclusion),
      branch,
      url: run?.html_url ?? "",
    },
  };
}

/**
 * A check suite that ended. On a branch of a release, its pull request may be
 * ready to merge, whichever app the checks are of, and a run of GitHub Actions that
 * failed may stop it. Of GitHub Actions, it is the
 * end of a run of a workflow, whose run the pager reads only where the run can
 * mean something: on the default branch, a failure, a pass or a cancel, on a tag
 * or another branch without a pull request, a failure or a pass, which may be a
 * run of a release, and on a pull request of the repository itself, a pass at its
 * head, which may be its visual check. Anything else is answered at once, before the store and the
 * Durable Object, since a day of a fleet brings thousands of them.
 */
export function checkSuite(payload: Payload, at: Where): Outcome {
  const suite = payload.check_suite;
  if (payload.action !== "completed") {
    return { ignored: `a check suite ${payload.action}` };
  }
  const branch = suite?.head_branch ?? "";
  if (branch.startsWith(RELEASE_BRANCH)) {
    const numbers = (suite?.pull_requests ?? []).flatMap((pull) =>
      pull.number === undefined ? [] : [pull.number],
    );
    if (numbers.length === 0) {
      return { ignored: "a check suite of no pull request" };
    }
    const failed =
      suite?.app?.slug === ACTIONS_APP && FAILED.has(suite.conclusion ?? "")
        ? runId(suite.id)
        : undefined;
    return {
      signal: {
        ...at,
        type: "release-check",
        numbers,
        ...(failed === undefined ? {} : { suite: failed }),
      },
    };
  }
  if (suite?.app?.slug !== ACTIONS_APP) {
    return { ignored: "a check suite of no release" };
  }
  const id = runId(suite.id);
  if (id === undefined) {
    return { ignored: "a check suite without its id" };
  }
  const conclusion = suite.conclusion ?? "";
  const main = payload.repository?.default_branch ?? "";
  const ran: Outcome = {
    signal: { ...at, type: "suite", suite: id, branch: main },
  };
  // A run that ended and that a rule may read: a failure or a pass. A skipped
  // run means nothing on any branch but costs the most, since a fleet's day is
  // full of runs of workflow_run that skip their jobs.
  const ended = FAILED.has(conclusion) || ENDS.has(conclusion);
  if (main !== "" && branch === main) {
    return ended || conclusion === "cancelled"
      ? ran
      : { ignored: `a workflow run that ended ${conclusion}` };
  }
  const pulls = suite.pull_requests ?? [];
  if (pulls.length === 0 && branch !== "") {
    // A run of a tag, of a release or of a push to another branch: a release
    // workflow, such as the verification of a release published by hand, pages
    // there, which the run itself says. Such runs are few in a fleet whose
    // checks run on pull requests.
    return ended
      ? ran
      : {
          ignored: `a workflow run of another branch that ended ${conclusion}`,
        };
  }
  const sha = suite.head_sha ?? "";
  const atHead = pulls.some((pull) => sha !== "" && pull.head?.sha === sha);
  return conclusion === "success" && atHead
    ? ran
    : { ignored: "a workflow run of a pull request" };
}

/** The passes of a check suite that the pager reads its run for: not a skipped one. */
const ENDS: ReadonlySet<string> = new Set(["success", "neutral"]);

/**
 * The address of the attempt of a run that failed, such as
 * https://github.com/owner/repo/actions/runs/3/attempts/2, which GitHub shows as
 * that attempt. The jobs of a run without its attempt are those of its newest, a
 * rerun that may still run, which a fix would read in place of the failure.
 */
function attemptUrl(run: Payload["workflow_run"]): string {
  const url = run?.html_url ?? "";
  const attempt = run?.run_attempt;
  return url !== "" && Number.isSafeInteger(attempt) && (attempt as number) > 0
    ? `${url}/attempts/${attempt as number}`
    : url;
}

/**
 * A visual check that passed on a pull request of the repository itself, at its
 * head: its artifact may hold pictures that look different. Whose pull request it
 * is, and whether a picture changed, the pager asks GitHub then.
 */
function visualCheck(
  run: NonNullable<Payload["workflow_run"]>,
  at: Where,
): Outcome {
  if (run.conclusion !== "success") {
    return { ignored: `a visual check that ended ${run.conclusion}` };
  }
  const sha = run.head_sha ?? "";
  const pull = (run.pull_requests ?? []).find(
    (each) => sha !== "" && each.head?.sha === sha,
  );
  const id = runId(run.id);
  if (pull?.number === undefined || id === undefined) {
    return { ignored: "a visual check of no pull request of the repository" };
  }
  return {
    signal: {
      ...at,
      type: "pictures",
      number: pull.number,
      sha,
      run: id,
    },
  };
}

/** The events of the runs of a pull request, whose checks show on the pull request itself. */
const PULL_EVENTS: ReadonlySet<string> = new Set([
  "pull_request",
  "pull_request_target",
]);

/** The title of the commit that a push brought, as a field of a signal: none for any other run. */
function changeOf(run: NonNullable<Payload["workflow_run"]>): {
  change?: string;
} {
  const title = (run.head_commit?.message ?? "").split("\n", 1)[0]?.trim();
  return run.event === "push" && title ? { change: title } : {};
}

/**
 * A run of any workflow but those of a release that failed, passed or was
 * cancelled on the default branch of the repository itself, such as one of a
 * push, of a schedule, of a bot or started by hand: a failure is a thing of its
 * workflow, which the pager shows once a rerun can't help any more, a pass may end
 * it, and a cancelled run ends a rerun of 🔁 Rerun without a result. A run of a
 * pull request, of another branch or of a fork, and one that was skipped, mean
 * nothing.
 */
function mainRun(
  run: Payload["workflow_run"],
  at: Where,
  branch: string,
): Outcome {
  if (PULL_EVENTS.has(run?.event ?? "")) {
    return { ignored: "a workflow run of a pull request" };
  }
  if (branch === "" || run?.head_branch !== branch) {
    return { ignored: "a workflow run of another branch" };
  }
  if ((run.head_repository?.full_name ?? at.repo) !== at.repo) {
    return { ignored: "a workflow run of a fork" };
  }
  const conclusion = run.conclusion ?? "";
  const failed = FAILED.has(conclusion);
  const cancelled = conclusion === "cancelled";
  if (!failed && !cancelled && conclusion !== "success") {
    return { ignored: `a workflow run that ended ${conclusion}` };
  }
  const id = runId(run.id);
  const path = run.path ?? "";
  if (id === undefined || path === "") {
    return { ignored: "a workflow run that names no run or no workflow" };
  }
  return {
    signal: {
      ...at,
      type: "workflow",
      path,
      name: run.name || path,
      branch,
      failed,
      ...(cancelled ? { cancelled } : {}),
      run: id,
      attempt: runId(run.run_attempt) ?? 1,
      url: attemptUrl(run),
      ...(run.head_sha === undefined ? {} : { sha: run.head_sha }),
      ...changeOf(run),
    },
  };
}

/**
 * What a run of GitHub Actions that ended means, on a repository with this
 * default branch: as the pager reads the run of a check suite that ended, and
 * the run that an issue of the bot-health bot names. The events of the run
 * itself, workflow_run, the pager no longer reads: they come three times per run,
 * where its check suite comes once.
 */
export function finishedRun(
  run: Payload["workflow_run"],
  at: Where,
  branch: string,
): Outcome {
  const path = run?.path ?? "";
  // A visual check outside a pull request is a workflow like any other.
  if (path === VISUAL_WORKFLOW && run?.event === "pull_request") {
    return visualCheck(run, at);
  }
  if (!RELEASE_WORKFLOWS.has(path) || PULL_EVENTS.has(run?.event ?? "")) {
    return mainRun(run, at, branch);
  }
  const conclusion = run?.conclusion ?? "";
  const key = `workflow:${path}`;
  if (FAILED.has(conclusion)) {
    return {
      signal: {
        ...at,
        type: "failing",
        key,
        label: { key: "entry.release", values: { name: run?.name ?? path } },
        url: attemptUrl(run),
        ...withRun(runId(run?.id)),
        // Without its run, no rerun of it can be read, so it doesn't wait for one.
        ...(runId(run?.id) === undefined
          ? {}
          : { attempt: runId(run?.run_attempt) ?? 1 }),
        ...(run?.head_sha === undefined ? {} : { sha: run.head_sha }),
        ...changeOf(run as NonNullable<typeof run>),
      },
    };
  }
  if (PASSED.has(conclusion)) {
    // A run of a push or of the schedule passes when it finds nothing to
    // release, also while the release of a run that failed is still a draft.
    return {
      signal: {
        ...at,
        type: "recovered",
        key,
        release: {
          ...withRun(runId(run?.id)),
          dispatched: run?.event === "workflow_dispatch",
        },
      },
    };
  }
  return { ignored: `a release run that ended ${conclusion}` };
}
