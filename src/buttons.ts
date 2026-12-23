/**
 * The allowlist of the buttons: which actions each kind of thing offers in each of
 * its states. The message shows exactly these buttons, and a press runs an action
 * only when the thing, in its state at the time of the press, still offers it, so
 * an old button of a changed message does nothing; 🗑 Delete topic alone acts on the
 * topic that it is in, whatever became of the thing (deleteTopic() of actions.ts).
 */
import { DELIVERY_ENTRY, SECRET_ENTRY } from "./store.ts";
import type { Keyboard } from "./telegram.ts";
import type { Texts } from "./texts.ts";
import {
  type Alarm,
  type Alert,
  type Contribution,
  commentOf,
  type Decision,
  type Entry,
  type Item,
  isDone,
  type Release,
} from "./things.ts";

export const ACTIONS = [
  "merge",
  "hold",
  "assistant",
  "fix",
  "rerun",
  "draft",
  "send",
  "edit",
  "heart",
  "ignore",
  "restore",
  "later",
  "morning",
  "week",
  "done",
  "delete",
  "choose",
  "show",
] as const;

export type Action = (typeof ACTIONS)[number];

/** The actions whose buttons have a label of the catalog: an option of a decision is its own. */
export type Labeled = Exclude<Action, "choose">;

/** The label of a button, in the language of the texts. */
export function label(t: Texts, action: Labeled): string {
  return t(`button.${action}`);
}

/**
 * The label of a button of a thing: what "merge" does to a release whose checks wait is
 * to let it go, and what the GitHub App lacks is added, and not renewed as a token is.
 */
export function labelFor(t: Texts, action: Labeled, item: Item | null): string {
  if (
    action === "merge" &&
    item?.kind === "release" &&
    item.state === "waits"
  ) {
    return t("button.release");
  }
  if (action === "done" && item?.kind === "reminder" && item.app === true) {
    return t("button.doneApp");
  }
  return label(t, action);
}

/** The actions of a contribution in its current state, in the order of its buttons. */
function contribution(item: Contribution): Action[] {
  switch (item.state) {
    case "new":
      return item.pull
        ? ["draft", "later", "ignore"]
        : ["draft", "assistant", "later", "ignore"];
    case "drafting":
      return ["later", "ignore"];
    case "draft":
      return ["send", "edit", "later", "ignore"];
    default:
      return [];
  }
}

/**
 * The actions of a contribution with ❤️ after those that write a reply, while it shows
 * a comment of someone else that waits: a ❤️ on it is all the answer that thanks need.
 * A done one keeps it when the maintainer didn't answer the comment.
 */
function withHeart(item: Contribution, offered: Action[]): Action[] {
  if (
    commentOf(item) === null ||
    (isDone(item) && item.unanswered === undefined)
  ) {
    return offered;
  }
  const at = offered.findIndex((action) =>
    ["later", "ignore"].includes(action),
  );
  return at < 0
    ? [...offered, "heart"]
    : [...offered.slice(0, at), "heart", ...offered.slice(at)];
}

/**
 * Whether 🛠 Start fix has nothing for Claude in an entry of a bundle. In an alarm:
 * an event of GitHub that failed, since Claude sees neither the deliveries on the
 * app's Advanced page nor the logs of the Worker, and the upload of the social
 * preview, which only a person can make, since no API offers it. In a security
 * message: a secret that leaked, which is revoked where it was issued, which no
 * change of the code does, and Claude sees no alert of secret scanning.
 */
function nothingToFix(item: Alarm | Alert, entry: Entry): boolean {
  return item.kind === "alarm"
    ? entry.key.startsWith(DELIVERY_ENTRY) || entry.upload === true
    : entry.key.startsWith(SECRET_ENTRY);
}

/** The actions of an alarm or of the security message of a repository in its current state. */
function bundle(item: Alarm | Alert): Action[] {
  switch (item.state) {
    case "open":
      // 🔁 Rerun where an entry of an alarm names a run that failed: it costs no
      // run of Claude. A bundle whose entries all leave Claude nothing to fix
      // gets no 🛠 Start fix.
      if (
        item.entries.length > 0 &&
        item.entries.every((entry) => nothingToFix(item, entry))
      ) {
        return ["later", "ignore"];
      }
      return item.kind === "alarm" &&
        item.entries.some((entry) => entry.run !== undefined)
        ? ["rerun", "fix", "later", "ignore"]
        : ["fix", "later", "ignore"];
    case "fixing":
      return ["later", "ignore"];
    default:
      return [];
  }
}

/** The actions of a release in its current state. */
function release(item: Release): Action[] {
  switch (item.state) {
    // "merge" lets a release go either way: one that is green merges at once, and one
    // whose checks wait goes out by itself once they are green (src/wanted.ts).
    case "ready":
    case "waits":
      return ["merge", "later", "ignore"];
    case "wanted":
      return ["hold"];
    case "stopped":
      // Without a run that failed, such as one that never got its checks, only GitHub
      // shows what is wrong.
      return item.stopped === undefined
        ? ["hold", "later", "ignore"]
        : ["rerun", "fix", "later", "ignore"];
    case "fixing":
      return ["later", "ignore"];
    default:
      return [];
  }
}

/**
 * The actions that a thing offers in its current state, in the order of its
 * buttons. A thing that is done in a topic of its own offers 🗑 Delete topic, which
 * deletes that topic with every message of it; inTopic says whether the message
 * goes into one, for a message that changes where the thing is. A thing that ⏰ Later
 * put aside offers other moments for its return, until it comes back.
 */
export function allowed(item: Item, inTopic = hasTopic(item)): Action[] {
  const offered = actionsOf(item);
  if (offered.includes("later") && item.snoozedUntil !== null) {
    offered.push(...MOMENTS);
  }
  return isDone(item) && inTopic ? [...offered, "delete"] : offered;
}

/** The other moments of ⏰ Later, which its press adds below the buttons (src/later.ts). */
const MOMENTS = ["morning", "week"] as const satisfies readonly Action[];

function isMoment(action: Action): boolean {
  return (MOMENTS as readonly Action[]).includes(action);
}

/** Whether a thing has a topic of its own now. */
function hasTopic(item: Item): boolean {
  return (item.topic ?? null) !== null;
}

/** The actions of a thing in its current state, other than 🗑 Delete topic. */
function actionsOf(item: Item): Action[] {
  // ↩️ Bring back is all else that an ignored thing offers: a press of ✖ Ignore
  // that slipped, or an issue that turned out to matter, comes back with it.
  if (item.state === "ignored") {
    return ["restore"];
  }
  switch (item.kind) {
    case "contribution":
      // A discussion gets its draft by itself, which it sends, edits or ignores;
      // the issue assistant answers issues only.
      return withHeart(
        item,
        item.discussion === undefined
          ? contribution(item)
          : contribution(item).filter(
              (action) => action !== "later" && action !== "assistant",
            ),
      );
    case "alarm":
    case "alert":
      return bundle(item);
    case "advisory":
      // A report under embargo: what it says stays on GitHub, where it is dealt
      // with, so neither 🛠 Start fix nor a draft of Claude sees it.
      return item.state === "open" ? ["later", "ignore"] : [];
    case "workflow":
      // 🔁 Rerun runs the failed jobs of its newest run again, which costs no
      // run of Claude; one that runs again, or that Claude fixes, waits for its end.
      switch (item.state) {
        case "failing":
          return ["rerun", "fix", "ignore"];
        case "rerunning":
        case "fixing":
          return ["ignore"];
        default:
          return [];
      }
    case "release":
      return release(item);
    case "pictures":
      // Ignore stops the pictures of the pull request; they need nothing else.
      return item.state === "open" ? ["ignore"] : [];
    case "reminder":
      return item.state === "open" ? ["done", "later"] : [];
    case "decision":
      // An agent waits for the answer: it takes no "Later" and no "Ignore".
      return item.state === "open" ? ["choose"] : [];
    case "report":
      // Done from the start: 🗑 Delete topic is all that it offers, in its topic.
      return [];
  }
}

/**
 * A short number for the head commit of a release (32-bit FNV-1a), so that a Merge
 * button names the head that it was offered at, and for a comment, so that ❤️ names
 * the one that its message showed.
 */
export function headTag(sha: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < sha.length; index += 1) {
    hash = Math.imul(hash ^ sha.charCodeAt(index), 0x01000193) >>> 0;
  }
  return hash;
}

/**
 * What a button of a release names, whose press acts only on what its message showed:
 * the head that is green, which merges, or the version of one whose checks wait, since
 * each merge into main gives that one another head.
 */
export function releaseTag(item: Release): number {
  return headTag(item.state === "ready" ? item.sha : item.version);
}

/**
 * The data of a button, at most 64 bytes as Telegram allows: the action, the id of
 * the thing and, for "Send", the version of the draft that the message shows, for
 * "Merge" and "Release" the release that it shows, and for ❤️ the comment; an option of
 * a decision carries its place instead, as options() makes it.
 */
export function callbackData(action: Action, item: Item): string {
  let version = "";
  if (action === "send" && item.kind === "contribution") {
    version = `:${item.draftVersion}`;
  } else if (action === "merge" && item.kind === "release") {
    version = `:${releaseTag(item)}`;
  } else if (action === "heart" && item.kind === "contribution") {
    version = `:${headTag(String(commentOf(item)))}`;
  }
  return `${action}:${item.id}${version}`;
}

export interface Press {
  action: Action;
  id: string;
  version: number | null;
}

/** The action, the thing and the version of a button's data, or null for a stranger's. */
export function parsePress(data: string): Press | null {
  const match = /^([a-z]+):(i[0-9a-f]{15})(?::(\d+))?$/.exec(data);
  const action = ACTIONS.find((name) => name === match?.[1]);
  if (match === null || action === undefined) {
    return null;
  }
  return {
    action,
    id: match[2] as string,
    version: match[3] === undefined ? null : Number(match[3]),
  };
}

/** The buttons of a decision that is open: one option a row, each its own label. */
function options(item: Decision): Keyboard {
  return item.options.map((option, place) => [
    { text: option, callback_data: `choose:${item.id}:${place}` },
  ]);
}

/**
 * Whether ⬇️ Show, the button of a notice below a thing's message, such as that of
 * a new comment, sends the thing's message anew: while the thing is not done, and
 * so neither ignored nor cleared. The thing's own message never shows it, so it is
 * no action of allowed(), and a press of it asks this in place of allowed().
 */
export function offersShow(item: Item): boolean {
  return !isDone(item);
}

/** The keyboard of a notice below a thing's message: ⬇️ Show, which brings that message back. */
export function noticeKeyboard(item: Item, t: Texts): Keyboard {
  return [
    [{ text: label(t, "show"), callback_data: callbackData("show", item) }],
  ];
}

/** 🗑 Delete topic alone, for a message in a topic that its thing left. */
export function deleteKeyboard(item: Item, t: Texts): Keyboard {
  return [
    [{ text: label(t, "delete"), callback_data: callbackData("delete", item) }],
  ];
}

/**
 * The keyboard of a thing: its allowed actions, two buttons a row, and the other
 * moments of ⏰ Later in a row of their own, for a message in a topic of the thing or,
 * without inTopic, in the main view.
 */
export function keyboard(
  item: Item,
  t: Texts,
  inTopic = hasTopic(item),
): Keyboard {
  if (item.kind === "decision" && allowed(item, inTopic).includes("choose")) {
    return options(item);
  }
  const labeled = allowed(item, inTopic).filter(
    (action): action is Labeled => action !== "choose",
  );
  const button = (action: Labeled) => ({
    text: labelFor(t, action, item),
    callback_data: callbackData(action, item),
  });
  const buttons = labeled.filter((action) => !isMoment(action)).map(button);
  const moments = labeled.filter(isMoment).map(button);
  const rows: Keyboard = [];
  for (let index = 0; index < buttons.length; index += 2) {
    rows.push(buttons.slice(index, index + 2));
  }
  return moments.length === 0 ? rows : [...rows, moments];
}
