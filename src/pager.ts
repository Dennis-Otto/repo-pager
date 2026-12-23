/**
 * The pager: what a signal of the rules does to the things that the maintainer
 * sees. One message per thing, in a topic of its own, edited in place as its state
 * changes; a new message, which notifies, only for a new thing, a bundle that
 * opens again, which keeps its topic, a new comment on a discussion, a comment
 * that opens a thing again, the answer of a draft or a fix, and the pictures of a
 * visual change.
 */
import { advisory, advisoryPublished } from "./advisories.ts";
import {
  addEntry,
  releasePassed,
  removeEntry,
  secretEntry,
} from "./bundles.ts";
import { keyboard } from "./buttons.ts";
import { describe, type Local } from "./context.ts";
import {
  activity,
  comment,
  contributionDone,
  contributionEdited,
  discussion,
  discussionDone,
  opened,
} from "./contributions.ts";
import type { GitHub } from "./github.ts";
import { failing } from "./patience.ts";
import {
  afterPush,
  releaseEnded,
  releasePublished,
  releaseState,
} from "./release-ends.ts";
import { releaseCheck } from "./releases.ts";
import { render } from "./render.ts";
import { isRequired } from "./rules.ts";
import type { Settings } from "./settings.ts";
import type { Signal } from "./signals.ts";
import type { Store } from "./store.ts";
import type { Telegram } from "./telegram.ts";
import type { Texts } from "./texts.ts";
import { type Item, isClosed, isDone } from "./things.ts";
import {
  moveIntoTopic,
  noteDone,
  retire,
  retitle,
  sendThing,
} from "./topics.ts";
import { noteRelease } from "./version.ts";
import { pictures, pullClosed } from "./visual.ts";
import {
  health,
  suiteEnded,
  workflowCancelled,
  workflowFailed,
  workflowPassed,
} from "./workflows.ts";

export interface Context {
  settings: Settings;
  store: Store;
  telegram: Telegram;
  github: GitHub;
  /** Every text that goes to the maintainer, in the language of the settings. */
  t: Texts;
  now: () => number;
  /** Wait, such as for GitHub to work out whether a pull request can merge. */
  sleep: (milliseconds: number) => Promise<void>;
  /** Run a change of the state after every change before it, as src/serial.ts does. */
  exclusive: <T>(work: () => Promise<T>) => Promise<T>;
  /** The storage of the Durable Object, for the pager's notes on itself (src/health.ts). */
  local: Local;
  /** How many calls to Telegram and GitHub this request or run made so far. */
  subrequests: () => number;
}

/**
 * How long after a thing notified the maintainer what follows only edits its
 * message, in milliseconds: the comments on an issue or a pull request, and the
 * new entries of an alarm or a security message (decisions 0011 and 0022). A few
 * quick ones notify once.
 */
export const QUIET = 10 * 60_000;

export const DAY = 24 * 60 * 60 * 1000;

/**
 * Whether a thing is past what "Later" put aside: done with, as by an end on
 * GitHub, a sent draft or a bundle whose last entry went, or a release that
 * merges or merged. Its message promises no return then, and the schedule brings
 * nothing back that has moved on. A release that an update took back to ready
 * keeps its "Later", as does every thing that still waits.
 */
function pastLater(item: Item): boolean {
  return (
    isClosed(item) ||
    (item.kind === "release" &&
      (item.state === "merging" || item.state === "merged"))
  );
}

/**
 * Show a thing: edit its message, or send a new one when it has none, when it is
 * gone, or with fresh, which also takes the old one away, as "Later" does when its
 * time is up and ⬇️ Show does: deleted, or without its buttons when Telegram
 * deletes it no more (retire()). A new message goes into the thing's topic, and its first one opens
 * that; the name of the topic follows the thing. An open thing that waits in the
 * main view for its topic, such as one whose topic Telegram refused, moves into a
 * new topic instead of the edit, quietly, and its old message goes. Then keep its
 * state, also when what follows the new message fails, such as the delete of the
 * old one: the record names the message that Telegram shows, so that nothing sends
 * the thing again, with live buttons on two messages. Returns whether a new
 * message went, which notifies, unlike an edit in place or a move, unless it is
 * silent. A thing that is past its "Later" forgets it (pastLater()). A done thing
 * whose topic went with its messages (clearTopic()) shows nothing while it stays
 * done, and is only kept; once it opens again, it opens a new topic.
 */
export async function show(
  context: Context,
  item: Item,
  fresh = false,
  silent = false,
): Promise<boolean> {
  if (pastLater(item)) {
    item.snoozedUntil = null;
  }
  if (isDone(item)) {
    delete item.openedAt;
  } else {
    item.openedAt ??= context.now();
  }
  if (item.cleared === true) {
    if (isDone(item)) {
      await context.store.put(item);
      return false;
    }
    delete item.cleared;
  }
  const text = render(item, context.now(), context.t);
  const buttons = keyboard(item, context.t);
  const old = item.messageId;
  const before = item.topic?.thread;
  let shown = false;
  // The message in the main view that a move into a topic leaves.
  let left: number | null = null;
  if (old !== null && !fresh) {
    let moved: number | null = null;
    try {
      moved = await moveIntoTopic(context, item, text);
    } catch (error) {
      // Such as too many requests at once: the edit in place shows the change, and
      // the next change tries the move again.
      console.warn(
        `Telegram moves no message into a topic: ${describe(error)}; edited in place`,
      );
    }
    if (moved !== null) {
      item.messageId = moved;
      left = old;
    }
    shown = moved !== null || (await context.telegram.edit(old, text, buttons));
  }
  if (!shown) {
    item.messageId = await sendThing(context, item, text, silent);
  }
  try {
    try {
      if (left !== null) {
        await retire(context, left, text);
      } else if (old !== null && fresh) {
        const moved = before !== undefined && before !== item.topic?.thread;
        await retire(context, old, text, moved ? item : null);
      }
    } finally {
      // The name of the topic follows the thing also when the old message stays.
      await retitle(context, item);
    }
  } finally {
    noteDone(context, item);
    await context.store.put(item);
  }
  return !shown;
}

/**
 * Show a thing in its own message, message, as it is now, in place, after a press of
 * a button that it no longer offers, such as after a change that Telegram refused to
 * show: the message has the right buttons again. Nothing is written, since nothing
 * changed, and a refusal of Telegram leaves the message as it is.
 */
export async function refresh(
  context: Context,
  item: Item,
  message: number,
): Promise<void> {
  await context.telegram.amend(
    message,
    render(item, context.now(), context.t),
    keyboard(item, context.t),
  );
}

/**
 * Send a thing to the workflow of the control repository, as an event of its own.
 * Returns why it couldn't go, or null once it went.
 */
export async function toControl(
  context: Context,
  eventType: string,
  payload: Record<string, unknown>,
): Promise<string | null> {
  const repo = context.settings.controlRepository;
  const installation = await context.github.installation(repo);
  if (installation === null) {
    return context.t("answer.notInstalled", { repo });
  }
  // The answers of the control repository to the maintainer come in their language.
  await context.github.dispatch(installation, repo, eventType, {
    ...payload,
    language: context.t.language,
  });
  return null;
}

export function base(id: string, repo: string, installation: number) {
  return {
    id,
    repo,
    installation,
    messageId: null,
    note: null,
    snoozedUntil: null,
    topic: null,
  };
}

/** What a signal does to the things of the maintainer; returns what happened. */
export async function apply(context: Context, signal: Signal): Promise<string> {
  switch (signal.type) {
    case "suite":
      return suiteEnded(context, signal);
    case "contribution":
      return opened(context, signal);
    case "discussion":
      return discussion(context, signal);
    case "discussion-done":
      return discussionDone(context, signal);
    case "comment":
      return comment(context, signal);
    case "activity":
      return activity(context, signal);
    case "edited":
      return contributionEdited(context, signal);
    case "contribution-done":
      return contributionDone(context, signal);
    case "failing":
      return failing(context, signal);
    case "still-failing":
      return addEntry(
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
        },
        "change",
      );
    case "recovered":
      return signal.release === undefined
        ? removeEntry(context, "alarm", signal.repo, signal.key)
        : releasePassed(context, signal, signal.release);
    case "check": {
      const required = await context.github.requiredChecks(
        signal.installation,
        signal.repo,
        signal.branch,
      );
      if (!isRequired(signal.name, required)) {
        return "a check that no rule requires";
      }
      const key = `check:${signal.name}`;
      if (!signal.failed) {
        return removeEntry(context, "alarm", signal.repo, key);
      }
      return addEntry(context, "alarm", signal.repo, signal.installation, {
        key,
        label: context.t("entry.check", {
          name: signal.name,
          branch: signal.branch,
        }),
        url: signal.url,
      });
    }
    case "workflow":
      if (signal.cancelled === true) {
        return workflowCancelled(context, signal);
      }
      return signal.failed
        ? workflowFailed(context, signal)
        : workflowPassed(context, signal);
    case "health":
      return health(context, signal);
    case "alert-open":
      return addEntry(context, "alert", signal.repo, signal.installation, {
        key: signal.key,
        label: context.t.phrase(signal.label),
        url: signal.url,
      });
    case "secret-open": {
      // A late copy of an event from before the alert was resolved would bring
      // it back: an event that doesn't come after the resolution changes nothing.
      const resolved = await context.store.secretResolvedAt(
        signal.repo,
        signal.number,
      );
      if (
        resolved !== null &&
        (signal.time === null || signal.time <= resolved)
      ) {
        return "a secret alert that was resolved since";
      }
      return addEntry(
        context,
        "alert",
        signal.repo,
        signal.installation,
        await secretEntry(context, signal),
      );
    }
    case "secret-closed":
      await context.store.resolveSecret(
        signal.repo,
        signal.number,
        signal.time ?? context.now(),
      );
      return removeEntry(context, "alert", signal.repo, signal.key);
    case "alert-closed":
      return removeEntry(context, "alert", signal.repo, signal.key);
    case "advisory":
      return advisory(context, signal);
    case "advisory-published":
      return advisoryPublished(context, signal);
    case "release-check":
      return releaseCheck(context, signal);
    case "release-updated":
      return releaseState(context, signal.repo, (item) => {
        const next = afterPush(item, signal);
        if (next === null) {
          return null;
        }
        item.state = next;
        item.sha = signal.sha;
        return "release updating";
      });
    case "release-merged":
    case "release-closed":
      return releaseEnded(context, signal);
    case "release-published":
      // A release of the pager's own repository, which the schedule then looks
      // for in the Worker that runs (src/version.ts).
      await noteRelease(context, signal.repo, signal.tag, signal.published);
      return releasePublished(context, signal);
    case "pictures":
      return pictures(context, signal);
    case "pull-closed":
      return pullClosed(context, signal.repo, signal.number, signal.merged);
  }
}
