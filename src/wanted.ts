/**
 * 🚀 Release and ✋ Hold back of a release whose checks run only once it is wanted.
 * Wanting a release means GitHub's auto-merge: the release bot of the blueprint then
 * runs the checks, and GitHub merges once they are green, whatever becomes of the chat
 * or the pager.
 *
 * GitHub may refuse that to the app, whose permission for pull requests only reads.
 * The pager asks for no permission more. It carries such a release itself: it starts
 * the release bot, whose run brings the checks, as the app or, for one that takes the
 * word of a person alone, with the GITHUB_USER_TOKEN of 🤖 Assistant again, and merges
 * at the head that is green, as 🔀 Merge always did (decision 0366).
 */
import { acted, type Reply } from "./actions.ts";
import { releaseTag } from "./buttons.ts";
import type { PullRequest } from "./github-answers.ts";
import { GitHubError, NoAnswer, UserTokenRefused } from "./github-errors.ts";
import { type Context, show } from "./pager.ts";
import { giveTime, noMoreTime } from "./patience.ts";
import { settled } from "./release-ends.ts";
import {
  baseOf,
  CARRY_LOOK,
  checksWait,
  isOpenRelease,
  mergesByItself,
  OUT_WITHIN,
  settledPull,
} from "./releases.ts";
import { releaseBlocker, releaseVersion } from "./rules.ts";
import type { Release } from "./things.ts";

/** What GitHub says of auto-merge for a pull request that it could merge now. */
const GREEN = /clean status/i;

const done = (text: string): Reply => ({ text, alert: false });

const refused = (text: string): Reply => ({ text, alert: true });

/** The answer of a release that somebody else merged before the press, whose message says so now, or null. */
export async function overtaken(
  context: Context,
  item: Release,
  pull: PullRequest,
): Promise<Reply | null> {
  if (pull.merged !== true) {
    return null;
  }
  item.state = "merged";
  item.note = null;
  await show(context, item);
  return refused(
    context.t("answer.movedOn", { state: context.t("state.merged") }),
  );
}

/** Turn auto-merge on as the app: whether GitHub took it, or that the release is green already. */
async function turnOn(
  context: Context,
  { installation, repo, number }: Release,
  pull: PullRequest,
): Promise<"on" | "green" | "refused"> {
  try {
    await context.github.autoMerge(
      installation,
      repo,
      String(pull.node_id),
      true,
    );
    return "on";
  } catch (error) {
    if (!(error instanceof GitHubError) || error instanceof NoAnswer) {
      throw error;
    }
    console.warn(
      `GitHub turns no auto-merge on for ${repo}#${number}: ${error.detail}`,
    );
    return GREEN.test(error.detail) ? "green" : "refused";
  }
}

/** Merge a release that is green by now, at the head that is. */
async function mergeNow(
  context: Context,
  item: Release,
  sha: string,
): Promise<Reply> {
  const { installation, repo, number } = item;
  await context.github.merge(installation, repo, number, sha);
  item.state = "merging";
  item.asked = true;
  item.snoozedUntil = null;
  await noMoreTime(context, repo, number);
  await acted(context, item);
  return done(context.t("answer.merging"));
}

/**
 * Carry a release that GitHub merges by itself neither for the app nor yet: its checks
 * start now, unless they run already. Returns false when nothing may start them.
 */
async function takeUp(
  context: Context,
  item: Release,
  pull: PullRequest,
  waits: boolean,
): Promise<boolean> {
  if (waits) {
    try {
      await context.github.startRelease(
        item.installation,
        item.repo,
        baseOf(pull),
      );
    } catch (error) {
      if (
        !(error instanceof GitHubError) ||
        error instanceof NoAnswer ||
        error instanceof UserTokenRefused
      ) {
        throw error;
      }
      console.warn(`GitHub starts no Release of ${item.repo}: ${error.detail}`);
      return false;
    }
    item.started = String(pull.head?.sha);
  }
  item.carried = true;
  return true;
}

/**
 * 🚀 Release: let a release go whose checks wait, after a look at its pull request as it
 * is now. A press for another version than the release has by now releases nothing, one
 * for a release that is out already or on its way says so, and one whose checks are
 * green by now merges at once.
 */
export async function want(
  context: Context,
  item: Release,
  version: number | null,
): Promise<Reply> {
  const { installation, repo, number } = item;
  const pull = await settledPull(context, installation, repo, number);
  const over = await overtaken(context, item, pull);
  if (over !== null) {
    return over;
  }
  const blocker = releaseBlocker(pull, baseOf(pull));
  if (blocker !== null && !isOpenRelease(blocker)) {
    return refused(
      context.t("answer.notMerged", { why: context.t.phrase(blocker) }),
    );
  }
  if (
    (version !== null && version !== releaseTag(item)) ||
    releaseVersion(String(pull.title)) !== item.version
  ) {
    return refused(context.t("answer.releaseMoved"));
  }
  const sha = String(pull.head?.sha);
  const already = mergesByItself(pull);
  if (!already) {
    const waits = await checksWait(context, item, sha);
    if (blocker === null && !waits) {
      return mergeNow(context, item, sha);
    }
    const way = await turnOn(context, item, pull);
    if (way === "green" && !waits) {
      return mergeNow(context, item, sha);
    }
    if (way !== "on" && !(await takeUp(context, item, pull, waits))) {
      return refused(context.t("answer.cantRelease"));
    }
  }
  Object.assign(item, {
    state: "wanted",
    sha,
    asked: true,
    wantedAt: context.now(),
    snoozedUntil: null,
    note: null,
  });
  delete item.stopped;
  await noMoreTime(context, repo, number);
  // Should nothing be heard of it any more, the schedule looks after it.
  await giveTime(
    context,
    { type: "release-check", repo, installation, numbers: [number] },
    "wanted",
    item.carried === true ? CARRY_LOOK : OUT_WITHIN,
  );
  await acted(context, item);
  return done(context.t(already ? "answer.wantedAlready" : "answer.wanted"));
}

/**
 * ✋ Hold back: a release that is on its way waits again. The pager lets go of one that
 * it carries, and has GitHub turn off the auto-merge of any other.
 */
export async function hold(context: Context, item: Release): Promise<Reply> {
  const { installation, repo, number } = item;
  const pull = await context.github.pullRequest(installation, repo, number);
  const over = await overtaken(context, item, pull);
  if (over !== null) {
    return over;
  }
  if (mergesByItself(pull)) {
    try {
      await context.github.autoMerge(
        installation,
        repo,
        String(pull.node_id),
        false,
      );
    } catch (error) {
      if (!(error instanceof GitHubError) || error instanceof NoAnswer) {
        throw error;
      }
      console.warn(
        `GitHub turns no auto-merge off for ${repo}#${number}: ${error.detail}`,
      );
      return refused(context.t("answer.cantHold"));
    }
  }
  item.state = "waits";
  item.note = null;
  settled(item);
  await noMoreTime(context, repo, number);
  await acted(context, item);
  return done(context.t("answer.held"));
}
