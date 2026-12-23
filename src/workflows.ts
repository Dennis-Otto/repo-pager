/**
 * The part of the schedule for a workflow that fails on the default branch: the
 * failure of a first attempt waits, unseen, for the rerun that the bot of the
 * checks of the blueprint makes of the tests and of a release. Once WAIT of
 * src/pager.ts is over, the pager reads the run: a rerun that still runs gets
 * another WAIT, one that passed ends the thing unseen, and so does a newer run that
 * is on its way, such as that of the push with the fix, for an hour at most. Any other
 * failure shows now, as a new message, which notifies.
 */
import { SUBREQUESTS } from "./deliveries.ts";
import { GitHubError, type WorkflowRun } from "./github.ts";
import { type Context, WAIT } from "./pager.ts";
import type { Workflow } from "./store.ts";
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
  if (
    run !== null &&
    Number.isSafeInteger(attempt) &&
    (attempt as number) > item.attempt
  ) {
    if (run.status !== "completed") {
      item.snoozedUntil = context.now() + WAIT;
      await context.store.put(item);
      return false;
    }
    // A rerun that ended, whose event the pager didn't get.
    item.attempt = attempt as number;
    if (run.conclusion === "success") {
      item.state = "recovered";
      item.snoozedUntil = null;
      await context.store.put(item);
      return false;
    }
    item.url = run.html_url ?? item.url;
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
