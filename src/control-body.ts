/**
 * The bodies that the control repository sends to /control: the form of each, which a
 * request has to have before src/control.ts acts on it.
 */
import type { Labeled } from "./buttons.ts";
import { MAX_NOTE_LINES } from "./content.ts";
import { MAX_OPTION, MAX_QUESTION } from "./things.ts";
import { tokensOf } from "./tokens.ts";
import { MAX_DRAFT } from "./updates.ts";
import { type Usage, usageOf } from "./usage.ts";

/** The thing that a proposal acts on, named as the control repository knows it. */
export type Target =
  | { kind: "contribution"; repo: string; number: number }
  | { kind: "workflow"; repo: string; path: string }
  | { kind: "alarm" | "alert" | "release"; repo: string };

/** The kinds of thing that ⏰ Later puts aside; a failing workflow has no Later. */
const LATER: readonly Target["kind"][] = [
  "contribution",
  "alarm",
  "alert",
  "release",
];

/** The longest file of a workflow that a proposal names, in characters. */
export const MAX_PATH = 500;

/**
 * The actions that a proposal may carry, and the kinds of thing each acts on.
 * ✅ Send and ✏️ Edit stay with the message of the draft, which shows the text
 * that they post.
 */
export const PROPOSABLE: Partial<Record<Labeled, readonly Target["kind"][]>> = {
  merge: ["release"],
  assistant: ["contribution"],
  draft: ["contribution"],
  hold: ["release"],
  fix: ["alarm", "alert", "workflow", "release"],
  rerun: ["alarm", "workflow", "release"],
  later: LATER,
  ignore: [...LATER, "workflow"],
};

/** A reply to the person of a contribution that comes with the answer to a text about it. */
export interface Drafted {
  item: string;
  text: string;
}

/**
 * A body of the control repository. A note or a failure without an item, and a
 * proposal, answer in the chat; their message names the text of the maintainer that
 * they answer, if any. The failure of a thing's job may propose an action of the
 * allowlist for that thing, such as a fix that found an outage of GitHub.
 */
export type Message = (
  | { type: "draft"; item: string; text: string }
  | { type: "note"; item?: string; text: string; reply?: Drafted }
  | { type: "failed"; item?: string; text: string; action?: Labeled }
  | { type: "proposal"; text: string; action: Labeled; target: Target }
  | { type: "ask"; id: string; question: string; options: string[] }
  | { type: "withdraw"; id: string; reason?: string }
  | { type: "report"; text: string; title?: string }
  | { type: "translation"; item: string; of: string; lines: string[] }
  | { type: "health" }
) & { usage?: Usage; message?: number; tokens?: { fix: string | null } };

type Fields = Partial<Record<string, unknown>>;

/** Whether a value names an action that a proposal may carry. */
function proposable(action: unknown): action is Labeled {
  // Only an own key: "constructor" or "__proto__" would find the prototype's.
  return typeof action === "string" && Object.hasOwn(PROPOSABLE, action);
}

function targetOf(action: unknown, value: unknown): Target | null {
  const kinds = proposable(action) ? PROPOSABLE[action] : undefined;
  const target = value as Fields | null;
  const kind = target?.kind as Target["kind"];
  const repo = target?.repo;
  if (
    kinds === undefined ||
    !kinds.includes(kind) ||
    typeof repo !== "string" ||
    !/^[\w.-]+\/[\w.-]+$/.test(repo)
  ) {
    return null;
  }
  // A contribution takes its number, a workflow its file, and every other kind
  // of thing neither, as one of a repository.
  const number = target?.number;
  const path = target?.path;
  switch (kind) {
    case "contribution":
      return path === undefined &&
        Number.isSafeInteger(number) &&
        (number as number) > 0
        ? { kind, repo, number: number as number }
        : null;
    case "workflow":
      return number === undefined &&
        typeof path === "string" &&
        path !== "" &&
        path.length <= MAX_PATH
        ? { kind, repo, path }
        : null;
    default:
      return number === undefined && path === undefined ? { kind, repo } : null;
  }
}

/** The id of a question: letters, digits, dots, dashes and underscores, as a file name. */
const ASK_ID = /^[A-Za-z0-9][\w.-]{0,63}$/;

/** The most options of a decision, as many as its buttons stay easy to read. */
export const MAX_OPTIONS = 4;

/** The longest title of a report, in characters, which the name of its topic shows whole. */
export const MAX_TITLE = 100;

/** The longest reason why an agent takes a question back, as the note below a thing shows it whole. */
export const MAX_REASON = 500;

/** A text that is no text, or only white space. */
function blank(value: unknown): boolean {
  return typeof value !== "string" || value.trim() === "";
}

/**
 * A question of an agent: an id that names its answer, a question, and two to four
 * options, each different and short enough for its button.
 */
function questionOf(message: Fields): Message | null {
  const { id, question, options } = message;
  if (
    typeof id !== "string" ||
    !ASK_ID.test(id) ||
    blank(question) ||
    (question as string).length > MAX_QUESTION ||
    !Array.isArray(options) ||
    options.length < 2 ||
    options.length > MAX_OPTIONS
  ) {
    return null;
  }
  const named = options.map((option: unknown) =>
    blank(option) ? "" : (option as string).trim(),
  );
  if (
    named.some((option) => option === "" || option.length > MAX_OPTION) ||
    new Set(named).size !== named.length
  ) {
    return null;
  }
  return { type: "ask", id, question: question as string, options: named };
}

/** The end of a question that the agent no longer needs: its id, and why, if it says so. */
function withdrawalOf(message: Fields): Message | null {
  const { id, reason } = message;
  if (typeof id !== "string" || !ASK_ID.test(id)) {
    return null;
  }
  if (reason === undefined) {
    return { type: "withdraw", id };
  }
  return blank(reason) || (reason as string).trim().length > MAX_REASON
    ? null
    : { type: "withdraw", id, reason: (reason as string).trim() };
}

/**
 * The notes of a release in the language of the pager: the release, the key of
 * the notes that the pager asked for, and one line for each line that it sent, at
 * most as many as a message shows; src/translations.ts checks each against its
 * English.
 */
function translationOf(message: Fields): Message | null {
  const { item, of, lines } = message;
  if (
    typeof item !== "string" ||
    typeof of !== "string" ||
    !/^[0-9a-f]{8}$/.test(of) ||
    !Array.isArray(lines) ||
    lines.length === 0 ||
    lines.length > MAX_NOTE_LINES ||
    lines.some((line: unknown) => typeof line !== "string")
  ) {
    return null;
  }
  return { type: "translation", item, of, lines: lines as string[] };
}

/**
 * The reply that comes with an answer, or none: one that doesn't check out, such as
 * one that is too long to post as it is shown, is passed over, so that the answer
 * isn't lost with it.
 */
function draftedOf(value: unknown): { reply?: Drafted } {
  const { item, text } = (value ?? {}) as Fields;
  return typeof item === "string" &&
    !blank(text) &&
    (text as string).length <= MAX_DRAFT
    ? { reply: { item, text: text as string } }
    : {};
}

function shape(message: Fields): Message | null {
  const { type, item, text, action } = message;
  if (type === "ask") {
    return questionOf(message);
  }
  if (type === "translation") {
    return translationOf(message);
  }
  if (type === "withdraw") {
    return withdrawalOf(message);
  }
  if (type === "health") {
    return { type };
  }
  if (typeof text !== "string" || text.trim() === "") {
    return null;
  }
  switch (type) {
    case "draft":
      return typeof item === "string" ? { type, item, text } : null;
    case "note":
      if (item === undefined) {
        return { type, text, ...draftedOf(message.reply) };
      }
      return typeof item === "string" ? { type, item, text } : null;
    case "failed":
      // Only the failure of a thing's job proposes an action, for that thing.
      if (action !== undefined) {
        return typeof item === "string" && proposable(action)
          ? { type, item, text, action }
          : null;
      }
      if (item === undefined) {
        return { type, text };
      }
      return typeof item === "string" ? { type, item, text } : null;
    case "proposal": {
      const target = targetOf(action, message.target);
      return target === null
        ? null
        : { type, text, action: action as Labeled, target };
    }
    case "report": {
      const { title } = message;
      if (title === undefined) {
        return { type, text };
      }
      return blank(title) || (title as string).length > MAX_TITLE
        ? null
        : { type, text, title: (title as string).replace(/\s+/g, " ").trim() };
    }
    default:
      return null;
  }
}

export function parse(body: string): Message | null {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  const fields = (value ?? {}) as Fields;
  const message = shape(fields);
  const usage = usageOf(fields.usage);
  const asked = fields.message;
  if (
    message === null ||
    usage === null ||
    (asked !== undefined &&
      !(Number.isSafeInteger(asked) && (asked as number) > 0))
  ) {
    return null;
  }
  const tokens = tokensOf(fields.tokens);
  return {
    ...message,
    ...(usage === undefined ? {} : { usage }),
    ...(asked === undefined ? {} : { message: asked as number }),
    ...(tokens === undefined ? {} : { tokens }),
  };
}
