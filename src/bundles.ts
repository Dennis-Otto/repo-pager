import { GitHubError } from "./github-errors.ts";
import { base, type Context, QUIET, show } from "./pager.ts";
import { endFailure, heldRun } from "./patience.ts";
import { brokeLines, link } from "./render.ts";
import type { Signal } from "./signals.ts";
import { itemId, keys } from "./store.ts";
import { type Alarm, type Alert, type Entry, isClosed } from "./things.ts";
import { noticeBelow } from "./topics.ts";

/** Whether two entries of a bundle show the same, with the same buttons. */
function sameEntry(one: Entry, other: Entry): boolean {
  return (
    one.label === other.label &&
    one.url === other.url &&
    one.run === other.run &&
    one.rerun === other.rerun &&
    one.upload === other.upload &&
    JSON.stringify(one.broke) === JSON.stringify(other.broke)
  );
}

/**
 * What fails anew in a bundle whose fix answered already, such as with its pull
 * request: that fix isn't under way any more and didn't reach this failure, so the
 * bundle is open again, with 🛠 Start fix and 🔁 Rerun. The note of the fix stays,
 * since its pull request may still wait to be merged.
 */
function reopen(known: Alarm | Alert): void {
  if (known.state === "fixing" && known.jobStarted === undefined) {
    known.state = "open";
  }
}

/**
 * Add an entry to the bundle of a repository, or change the one with its key; a
 * closed bundle opens anew. With only, only an entry of an open bundle changes,
 * and nothing opens. An entry that shows the same writes nothing. A changed entry,
 * such as a check that fails again, edits the message in place, which notifies
 * nobody. A new entry of an open bundle is news: the message, edited in place,
 * lists it, a short message below it in its topic notifies, once for the new
 * entries of QUIET, and a snoozed bundle comes back at once.
 */
export async function addEntry(
  context: Context,
  kind: "alarm" | "alert",
  repo: string,
  installation: number,
  entry: Entry,
  only: "change" | null = null,
): Promise<string> {
  const id = await itemId(
    kind === "alarm" ? keys.alarm(repo) : keys.alert(repo),
  );
  const known = (await context.store.get(id)) as Alarm | Alert | null;
  if (known === null || isClosed(known)) {
    if (only === "change") {
      return `no open ${kind}`;
    }
    const item = {
      ...base(id, repo, installation),
      kind,
      state: "open",
      entries: [entry],
      // The bundles of a kind and a repository share one topic.
      topic: known?.topic ?? null,
      noticed: context.now(),
    } as Alarm | Alert;
    // A bundle that opens again gets a new message, which notifies, in the topic
    // that it had; the old one keeps its last state as history.
    await show(context, item);
    return `${kind} opened`;
  }
  const index = known.entries.findIndex((each) => each.key === entry.key);
  const shown = known.entries[index];
  if (shown !== undefined) {
    if (sameEntry(shown, entry)) {
      return `${kind} unchanged`;
    }
    known.entries[index] = entry;
    reopen(known);
    await show(context, known);
    return `${kind} updated`;
  }
  if (only === "change") {
    return `not part of the ${kind}`;
  }
  known.entries.push(entry);
  reopen(known);
  // The new entry needs the maintainer now, not once "Later" brings the bundle back.
  known.snoozedUntil = null;
  // A burst, such as the alerts of a new query of code scanning or a push that
  // breaks a few checks at once, notifies once.
  const now = context.now();
  const last = known.noticed;
  const quiet = last !== undefined && now - last < QUIET;
  if (!quiet) {
    known.noticed = now;
  }
  const sent = await show(context, known);
  if (quiet) {
    return `new entry in the ${kind}, quietly`;
  }
  if (sent) {
    // Its message was gone, such as with a topic that the maintainer deleted, and
    // the new one, which lists the entry, notified already.
    return `new entry in the ${kind}, in a new message`;
  }
  try {
    await noticeBelow(
      context,
      known,
      context.t(
        kind === "alarm" ? "message.newAlarmEntry" : "message.newAlertEntry",
        {
          link: [
            link(entry.label, entry.url),
            ...brokeLines(entry, repo, context.t),
          ].join("\n"),
        },
      ),
    );
  } catch (error) {
    // Such as too many requests at once: the bundle forgets the entry and the
    // notice again, so that GitHub's next delivery of the event finds it new and
    // sends the notice, and no window keeps the entries after it quiet.
    known.entries = known.entries.filter((each) => each.key !== entry.key);
    if (last === undefined) {
      delete known.noticed;
    } else {
      known.noticed = last;
    }
    await context.store.put(known);
    throw error;
  }
  return `new entry in the ${kind}`;
}

/**
 * The entry of an alert of secret scanning in the security message of its
 * repository: the kind of its secret and the file in which it was first found,
 * never the secret. A place that GitHub doesn't show the app, such as before the
 * app may read secret scanning, leaves the entry without its file.
 */
export async function secretEntry(
  context: Context,
  signal: Extract<Signal, { type: "secret-open" }>,
): Promise<Entry> {
  let path: string | undefined;
  try {
    path = await context.github.secretPath(
      signal.installation,
      signal.repo,
      signal.number,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(
      `The place of secret alert ${signal.number} of ${signal.repo}: ${error.message}`,
    );
  }
  const what = signal.what;
  const label =
    path === undefined
      ? context.t(signal.leaked ? "entry.secretPublic" : "entry.secret", {
          what,
        })
      : context.t(signal.leaked ? "entry.secretPublicAt" : "entry.secretAt", {
          what,
          path,
        });
  return { key: signal.key, label, url: signal.url };
}

/** Take an entry out of the bundle; the last one closes it. */
export async function removeEntry(
  context: Context,
  kind: "alarm" | "alert",
  repo: string,
  key: string,
): Promise<string> {
  const id = await itemId(
    kind === "alarm" ? keys.alarm(repo) : keys.alert(repo),
  );
  const known = (await context.store.get(id)) as Alarm | Alert | null;
  if (known === null || isClosed(known)) {
    return `no open ${kind}`;
  }
  const left = known.entries.filter((each) => each.key !== key);
  if (left.length === known.entries.length) {
    return `not part of the ${kind}`;
  }
  known.entries = left;
  if (left.length === 0) {
    known.state = known.kind === "alarm" ? "recovered" : "resolved";
  }
  await show(context, known);
  return left.length === 0 ? `${kind} closed` : `${kind} updated`;
}

/**
 * A release workflow passed. Its entry leaves the alarm only when the pass
 * belongs to the failure: a later attempt of the run that failed, such as one of
 * 🔁 Rerun, a run started by hand, which takes up a release that an earlier run
 * left as a draft, or any pass after which no release of the repository is a
 * draft any more. A run of a push or of the schedule passes as soon as it finds
 * nothing to release, also while the release that failed is still a draft, so
 * such a pass alone keeps the entry. When the releases can't be read, the entry
 * stays as well: the next rerun or run by hand takes it out.
 */
export async function releasePassed(
  context: Context,
  signal: Extract<Signal, { type: "recovered" }>,
  release: { run?: number; dispatched: boolean },
): Promise<string> {
  const known = (await context.store.get(
    await itemId(keys.alarm(signal.repo)),
  )) as Alarm | null;
  const entry =
    known === null || isClosed(known)
      ? undefined
      : known.entries.find((each) => each.key === signal.key);
  // The failure of a first attempt may still wait for its rerun, unseen.
  const waits = await heldRun(context, signal);
  const failed = entry?.run ?? waits;
  const sameRun = failed !== undefined && failed === release.run;
  if (
    (entry !== undefined || waits !== undefined) &&
    !sameRun &&
    !release.dispatched
  ) {
    let draft: boolean;
    try {
      draft = await context.github.draftRelease(
        signal.installation,
        signal.repo,
      );
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.error(
        "The releases of a repository can't be read:",
        error.message,
      );
      return "a pass of a release whose releases can't be read";
    }
    if (draft) {
      return "a pass that leaves a release a draft";
    }
  }
  if (waits !== undefined) {
    await endFailure(context, signal);
  }
  return removeEntry(context, "alarm", signal.repo, signal.key);
}
