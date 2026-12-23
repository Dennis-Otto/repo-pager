/**
 * /clear: the topics of everything that is done, gone at one press instead of one
 * 🗑 Delete topic each, such as after a day of releases or after some days away. The
 * text only asks, since the menu of Telegram sends a command at a tap: its answer
 * says how many done things still have a topic, with one button, and that press
 * deletes them as 🗑 does, ignored things included, and never the topic of a thing
 * that still waits. One press stays within the calls that the free plan of Workers
 * allows a request, so a long list takes another.
 */
import { SUBREQUESTS } from "./deliveries.ts";
import type { Context } from "./pager.ts";
import type { Keyboard } from "./telegram.ts";
import { type Former, type Item, isTopicDone } from "./things.ts";
import { clearTopic, keepFormers } from "./topics.ts";

/** The data of the button of /clear, which names no thing, unlike every other. */
export const CLEAR = "clear";

/** The most topics that one press deletes, each one call to Telegram. */
export const MAX_CLEARED = 20;

/** The calls to Telegram that a press still needs after the topics: its answer and its message. */
const AFTER = 2;

/** A message of /clear: its text, and its button while topics are left. */
interface Said {
  text: string;
  keyboard: Keyboard;
}

/** The one button of /clear. */
function button(context: Context): Keyboard {
  return [[{ text: context.t("button.clear"), callback_data: CLEAR }]];
}

/** The answer to /clear: how many done things still have a topic, and the button that deletes them. */
export async function askToClear(context: Context): Promise<Said> {
  const { length: count } = await context.store.done();
  return count === 0
    ? { text: context.t("clear.none"), keyboard: [] }
    : { text: context.t("clear.ask", { count }), keyboard: button(context) };
}

/** What a press of the button of /clear did, for its answer and its message. */
interface Cleared extends Said {
  /** Whether Telegram refused a topic. */
  refused: boolean;
}

/** How a run through the done things stands. */
interface Run {
  deleted: number;
  refused: boolean;
}

/** Whether the run goes on: within its bounds, and as long as Telegram takes it. */
function goesOn(context: Context, run: Run): boolean {
  return (
    !run.refused &&
    run.deleted < MAX_CLEARED &&
    context.subrequests() < SUBREQUESTS - AFTER
  );
}

/**
 * Delete the topics of one done thing: those that the earlier versions of a release
 * left, and its own while it is done. Each that went is forgotten, also when
 * Telegram refuses the next, with one write. Returns whether none is left.
 */
async function clearThing(
  context: Context,
  item: Item,
  run: Run,
): Promise<boolean> {
  const remove = async (work: () => Promise<boolean>) => {
    if (!goesOn(context, run)) {
      return false;
    }
    const gone = await work();
    run.refused = !gone;
    run.deleted += gone ? 1 : 0;
    return gone;
  };
  const before = item.kind === "release" ? (item.formers ?? []) : [];
  const left: Former[] = [];
  for (const former of before) {
    if (!(await remove(() => context.telegram.removeTopic(former.thread)))) {
      left.push(former);
    }
  }
  if (item.kind === "release") {
    keepFormers(item, left);
  }
  const own = isTopicDone(item) && (item.topic ?? null) !== null;
  // clearTopic() keeps the thing, with the topics that went before its own.
  if (own && (await remove(() => clearTopic(context, item)))) {
    return true;
  }
  if (left.length < before.length) {
    await context.store.put(item);
  }
  return !own && left.length === 0;
}

/**
 * Delete the topics of the done things, the button of /clear: what the message says
 * then, with the button again while some are left. A thing that opened again since
 * the list keeps its topic, and a refusal of Telegram, such as too many calls at
 * once, ends the run and leaves the rest as it is.
 */
export async function clearDone(context: Context): Promise<Cleared> {
  const { t } = context;
  const ids = await context.store.done();
  const run: Run = { deleted: 0, refused: false };
  let left = ids.length;
  for (const id of ids) {
    if (!goesOn(context, run)) {
      break;
    }
    // The list may lag behind a write: only the record says whether it is done.
    const item = await context.store.get(id);
    if (item === null || (await clearThing(context, item, run))) {
      left -= 1;
    }
  }
  const lines = [t("clear.done", { count: run.deleted })];
  if (run.refused) {
    lines.push(t("clear.refused"));
  }
  if (left > 0) {
    lines.push(t("clear.left", { left }));
  }
  return {
    text: lines.join("\n"),
    keyboard: left > 0 ? button(context) : [],
    refused: run.refused,
  };
}
