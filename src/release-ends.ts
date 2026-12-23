/**
 * A release that moves on: its pull request got another head, was merged or closed, or the
 * release is out (src/releases.ts).
 */
import { endedIgnored } from "./contributions.ts";
import { type Context, show } from "./pager.ts";
import { releaseItem } from "./releases.ts";
import { link } from "./render.ts";
import type { Signal } from "./signals.ts";
import { isDone, type Release } from "./things.ts";
import { postBelow } from "./topics.ts";
import { pullClosed } from "./visual.ts";

export async function releaseState(
  context: Context,
  repo: string,
  change: (item: Release) => string | null,
): Promise<string> {
  const known = await releaseItem(context, repo);
  if (known === null) {
    return "no release shown";
  }
  const outcome = change(known);
  if (outcome === null) {
    return "release unchanged";
  }
  await show(context, known);
  return outcome;
}

/**
 * The release pull request merged or closed without a merge: its release says so,
 * and so do its pictures, where they came before the release was ready and have a
 * thing of their own. One closed without a merge has nothing left to merge, so its
 * release is done, until its pull request opens again or the next one is ready; an
 * ignored release remembers that alone, as endedIgnored() says.
 */
export async function releaseEnded(
  context: Context,
  signal: Extract<Signal, { type: "release-merged" | "release-closed" }>,
): Promise<string> {
  const { repo, number } = signal;
  const merged = signal.type === "release-merged";
  const pictured = await pullClosed(context, repo, number, merged);
  const known = await releaseItem(context, repo);
  let outcome: string;
  if (known === null) {
    outcome = "no release shown";
  } else if (known.number !== number) {
    outcome = "release unchanged";
  } else if (!merged && (await endedIgnored(context, known, "note.closed"))) {
    outcome = "ignored release closed";
  } else if (isDone(known) && !(merged && known.state === "done")) {
    outcome = "release unchanged";
  } else {
    const asked = known.asked === true;
    settled(known);
    if (!merged) {
      known.note = context.t("note.closed");
    } else if (known.state === "done") {
      // Closed, opened again and merged before its checks ended.
      known.note = null;
    }
    known.state = merged ? "merged" : "done";
    if (merged && asked) {
      // The chat says when it is out, not only that it is on its way.
      known.asked = true;
    }
    await show(context, known);
    if (!merged && asked) {
      // What the maintainer asked for doesn't happen: that notifies.
      await postBelow(context, known, context.t("message.closedWanted"));
    }
    outcome = merged ? "release merged" : "release closed";
  }
  return pictured === "pictures done" ? `${outcome}, ${pictured}` : outcome;
}

/** A release is over, or starts anew: forget who wanted it and what stopped it. */
export function settled(item: Release): void {
  delete item.wantedAt;
  delete item.asked;
  delete item.carried;
  delete item.started;
  delete item.stopped;
}

/**
 * The state of a release whose pull request got another head, or null when it keeps its
 * own: one that is green waits for its checks again, and one that a check stopped is on
 * its way again. A fix that is still under way ends with its answer.
 */
export function afterPush(
  item: Release,
  { number, sha }: { number: number; sha: string },
): Release["state"] | null {
  if (item.number !== number || item.sha === sha) {
    return null;
  }
  switch (item.state) {
    case "ready":
      return "updating";
    case "fixing":
      if (item.jobStarted !== undefined) {
        return null;
      }
      return item.stopped?.wanted === true ? "wanted" : "updating";
    case "stopped":
      return item.wantedAt !== undefined ? "wanted" : "updating";
    default:
      return null;
  }
}

/**
 * A release that is out: its message says so in place, and a line below it tells the
 * maintainer who wanted it with 🚀 Release, quietly, since nothing is left to do.
 */
export async function releasePublished(
  context: Context,
  signal: Extract<Signal, { type: "release-published" }>,
): Promise<string> {
  const { repo, tag } = signal;
  const item = await releaseItem(context, repo);
  if (item === null) {
    return "no release shown";
  }
  if (tag.replace(/^v/, "") !== item.version || item.state === "published") {
    return "release unchanged";
  }
  const asked = item.asked === true;
  settled(item);
  item.state = "published";
  item.note = null;
  await show(context, item);
  if (asked) {
    const page = `https://github.com/${repo}/releases/tag/${encodeURIComponent(tag)}`;
    const text = context.t("message.out", {
      version: item.version,
      link: link(tag, page),
    });
    await postBelow(context, item, text, [], true);
  }
  return "release published";
}
