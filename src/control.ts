/**
 * What the control repository sends back: a draft of a reply, a note on a thing or
 * for the chat, an answer that proposes one action of the allowlist, or the end of
 * a job that failed. Its workflow signs each request with CONTROL_SECRET, over the
 * time and the body, and the pager takes a request for five minutes only. What it
 * says is shown, escaped, and never run: an action needs a button of the
 * allowlist, which a proposal only offers, and the maintainer presses. An answer to
 * a text of the maintainer turns the 👀 on that text into 👍, or 😢 when no answer
 * came to be, and goes into the thread that the text came from. A job of a thing
 * that ends without a change may propose one action of its thing, such as 🔁 Rerun
 * after an outage of GitHub, which comes as a proposal in the thing's topic. It
 * also forwards what the maintainer's own agents send it: a question whose options
 * are buttons, whose answer the pager saves in the control repository, the end of
 * a question that the agent no longer needs, and the report of a run, whose topic
 * goes with 🗑 Delete topic and after the hours of the instance. The notes of a
 * release come back in the language of the pager, and edit its message in place
 * (src/translations.ts). Once a day, it asks for the health of the pager
 * (src/health.ts), and any body may name the day on which PAGER_FIX_TOKEN expires,
 * for its reminder (src/tokens.ts).
 */
import {
  allowed,
  callbackData,
  type Labeled,
  label,
  labelFor,
} from "./buttons.ts";
import { MAX_NOTE_LINES } from "./content.ts";
import { describe } from "./context.ts";
import { digestOf, verifySignature } from "./crypto.ts";
import { health } from "./health.ts";
import { noteLimit } from "./limits.ts";
import { type Context, draftOrWhyNot, show } from "./pager.ts";
import { html, link, securityPage } from "./render.ts";
import {
  answering,
  beforeJob,
  type Contribution,
  type Decision,
  type Item,
  isClosed,
  itemId,
  keys,
  MAX_OPTION,
  MAX_QUESTION,
  type Report,
} from "./store.ts";
import { type Keyboard, REACTIONS, type Thread } from "./telegram.ts";
import type { Texts } from "./texts.ts";
import { learnTokens, tokensOf } from "./tokens.ts";
import {
  noticeBelow,
  postBelow,
  postInNewTopic,
  REPORT_COLOR,
} from "./topics.ts";
import { checked, notesKey, translates } from "./translations.ts";
import { MAX_DRAFT } from "./updates.ts";
import { footer, type Usage, usageOf } from "./usage.ts";
import { textAnswered } from "./waiting.ts";

/** How old a signed request of the control repository may be, in seconds. */
export const WINDOW = 300;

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
  fix: ["alarm", "alert", "workflow"],
  rerun: ["alarm", "workflow"],
  later: LATER,
  ignore: [...LATER, "workflow"],
};

/** A reply to the person of a contribution that comes with the answer to a text about it. */
interface Drafted {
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

function parse(body: string): Message | null {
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

/**
 * A note below a thing, with the footer of Claude on a line of its own; the
 * pictures of the chat (test/chat.test.ts) show a fix's note with it.
 */
export function noted(
  text: string,
  usage: Usage | undefined,
  t: Texts,
): string {
  const line = footer(usage, t);
  return line === null ? text : `${text}\n${line}`;
}

/**
 * The end of a text of the maintainer that a chat answer answers: its 👀 becomes 👍
 * when the answer came, or 😢 when none came to be, and it waits no longer. A late
 * answer, after the schedule gave up on it, still turns it into 👍. The answer is in
 * the chat by then, and the control repository sends a body again after a 500: so
 * neither a reaction nor a record that fails, such as over the daily limit of
 * Workers KV, fails the request, or the same answer would come three times.
 */
async function settle(
  context: Context,
  message: Message,
  answered: boolean,
): Promise<void> {
  const asked = message.message;
  if (asked === undefined) {
    return;
  }
  const reaction = answered ? REACTIONS.answered : REACTIONS.failed;
  for (const step of [
    () => context.telegram.react(asked, reaction),
    () => context.store.settle([asked]),
    () => textAnswered(context, asked),
  ]) {
    try {
      await step();
    } catch (error) {
      console.error(
        `The text ${asked} that was answered isn't settled: ${describe(error)}`,
      );
      await noteLimit(context, error);
    }
  }
}

/**
 * The thread of the chat that an answer goes into: that of the text of the
 * maintainer that it answers, which the store keeps while the text waits and for a
 * day after the schedule gave up on it. An answer to no text, such as one of a job
 * started by hand, and one to a text that went before the pager knew threads, go
 * into the main view.
 */
async function threadFor(context: Context, message: Message): Promise<Thread> {
  return message.message === undefined
    ? null
    : context.store.thread(message.message);
}

/**
 * Whether the headers of a request name a fresh time and a signature, without which
 * no body can prove that it comes from the control repository.
 */
export function stamped(headers: Headers, now: number): boolean {
  const stamp = headers.get("x-pager-timestamp") ?? "";
  return (
    /^\d+$/.test(stamp) &&
    Math.abs(now / 1000 - Number(stamp)) <= WINDOW &&
    digestOf(headers.get("x-pager-signature")) !== null
  );
}

/** Whether a request carries a fresh signature of the control repository. */
export async function signed(
  secret: string,
  headers: Headers,
  body: string,
  now: number,
): Promise<boolean> {
  return (
    stamped(headers, now) &&
    (await verifySignature(
      secret,
      `${headers.get("x-pager-timestamp")}.${body}`,
      headers.get("x-pager-signature"),
    ))
  );
}

/** The key of the thing that a proposal names, as the store keeps it. */
function keyOf(target: Target): string {
  switch (target.kind) {
    case "contribution":
      return keys.contribution(target.repo, target.number);
    case "workflow":
      return keys.workflow(target.repo, target.path);
    default:
      return keys[target.kind](target.repo);
  }
}

/** A link to the thing on GitHub, named as the maintainer knows it. */
function whereIs(item: Item, t: Texts): string {
  switch (item.kind) {
    case "contribution":
    case "release":
      return link(`${item.repo}#${item.number}`, item.url);
    case "alarm":
      return link(item.repo, `https://github.com/${item.repo}/actions`);
    case "workflow":
      // The run that failed last, whose failed jobs 🔁 Rerun runs again.
      return link(
        t("proposal.workflow", { name: item.name, repo: item.repo }),
        item.url,
      );
    default:
      return link(
        t("proposal.security", { repo: item.repo }),
        securityPage(item.repo),
      );
  }
}

/** What a proposal shows: its answer, the action and the thing that it acts on. */
export interface Proposal {
  text: string;
  action: Labeled;
  target: Target;
  usage?: Usage;
}

/**
 * The message of an answer that proposes one action: the answer, and either the
 * action with the thing that it acts on and a single ✅ Confirm button, whose data
 * is that of the thing's own button, or why there is no button, when the pager
 * doesn't know the thing or the thing no longer offers the action. The pictures of
 * the chat (test/chat.test.ts) show it as the pager sends it.
 */
export function proposalMessage(
  message: Proposal,
  item: Item | null,
  t: Texts,
): { text: string; keyboard: Keyboard } {
  const lines = [`🤖 ${html(message.text, MAX_DRAFT)}`];
  const { target } = message;
  const named = html(labelFor(t, message.action, item));
  let keyboard: Keyboard = [];
  if (item === null) {
    const text = t("proposal.notShown", {
      kind: t(`kind.${target.kind}`),
      repo: html(target.repo),
      label: named,
    });
    lines.push(`<i>${text}</i>`);
  } else if (!allowed(item).includes(message.action)) {
    const text = t("proposal.notOffered", {
      thing: whereIs(item, t),
      label: named,
    });
    lines.push(`<i>${text}</i>`);
  } else {
    // A Merge names the version that its button merges, as the release's own message does.
    const version = item.kind === "release" ? ` ${html(item.version, 50)}` : "";
    lines.push(`👉 ${named}${version}: ${whereIs(item, t)}`);
    keyboard = [
      [
        {
          text: t("button.confirm"),
          callback_data: callbackData(message.action, item),
        },
      ],
    ];
  }
  const line = footer(message.usage, t);
  if (line !== null) {
    lines.push(`<i>${html(line)}</i>`);
  }
  return { text: lines.join("\n\n"), keyboard };
}

/**
 * An answer that proposes one action: a message of its own in the thread given,
 * with a single ✅ Confirm button. A press runs it only while the thing still
 * offers it, as any press does, and then the button goes. Returns whether the
 * message got its button.
 */
async function propose(
  context: Context,
  message: Proposal,
  item: Item | null,
  thread: Thread,
): Promise<boolean> {
  const { text, keyboard } = proposalMessage(message, item, context.t);
  const topic = item?.topic ?? null;
  if (item !== null && topic !== null && thread === topic.thread) {
    // In the thing's topic, which opens anew with the thing's own message first
    // when the maintainer deleted it.
    await postBelow(context, item, text, keyboard);
  } else {
    await context.telegram.send(text, keyboard, thread);
  }
  return keyboard.length > 0;
}

/**
 * A question of an agent: a thing of its own, in a topic of its own, whose options
 * are its buttons. The same id again, such as an event sent twice, asks nothing
 * new: an open question stays as it is, and an answered one keeps its answer.
 */
async function ask(
  context: Context,
  message: Extract<Message, { type: "ask" }>,
): Promise<Response> {
  const id = await itemId(keys.decision(message.id));
  const known = await context.store.get(id);
  if (known !== null) {
    return known.state === "open"
      ? new Response("asked")
      : new Response("Conflict", { status: 409 });
  }
  // The answer is saved in the control repository, with the app installed there.
  const repo = context.settings.controlRepository;
  const installation = await context.github.installation(repo);
  if (installation === null) {
    return new Response(`The GitHub App isn't installed on ${repo}`, {
      status: 503,
    });
  }
  const decision: Decision = {
    id,
    kind: "decision",
    state: "open",
    repo,
    installation,
    messageId: null,
    note: null,
    snoozedUntil: null,
    ask: message.id,
    question: message.question,
    options: message.options,
    choice: null,
  };
  // A new message, which notifies: an agent waits for the answer.
  await show(context, decision);
  return new Response("asked");
}

/**
 * A question that its agent no longer needs, such as one whose wait gave up: an
 * open one loses its buttons, and its message and topic say that the agent took it
 * back, with its reason. The same id again changes nothing; an answered one keeps
 * its answer, which the agent reads, and one that the pager doesn't know, never
 * asked or forgotten, is no thing of it.
 */
async function withdraw(
  context: Context,
  message: Extract<Message, { type: "withdraw" }>,
): Promise<Response> {
  const known = await context.store.get(
    await itemId(keys.decision(message.id)),
  );
  if (known?.kind !== "decision") {
    return new Response("Not Found", { status: 404 });
  }
  if (known.state !== "open") {
    return known.state === "withdrawn"
      ? new Response("withdrawn")
      : new Response("Conflict", { status: 409 });
  }
  known.state = "withdrawn";
  known.note = message.reason ?? null;
  await show(context, known);
  return new Response("withdrawn");
}

/**
 * The report of a run of an agent: a message in a topic of its own with 🗑 Delete
 * topic, whose small record keeps the topic, never the text, until the button or
 * the schedule after DONE_TOPIC_HOURS deletes it (clearTopic() of src/topics.ts).
 * The button names the record before the message goes, so its id comes from a
 * random value, not from the topic. In the main view, where there is no topic to
 * delete, it goes without a button and keeps nothing, as before. A record that
 * fails to be written after the message went leaves the report in the chat, and
 * its button answers that it is gone: the answer is reported all the same, so
 * that nothing sends the report a second time.
 */
async function report(
  context: Context,
  message: Extract<Message, { type: "report" }>,
): Promise<Response> {
  const { t } = context;
  const name =
    message.title === undefined
      ? t("topic.report")
      : t("topic.reportTitled", { title: message.title });
  const item: Report = {
    id: await itemId(keys.report(crypto.randomUUID())),
    kind: "report",
    state: "done",
    repo: context.settings.controlRepository,
    // A report never acts on GitHub, so it needs no installation of the app.
    installation: 0,
    messageId: null,
    note: null,
    snoozedUntil: null,
  };
  const sent = await postInNewTopic(
    context,
    name,
    REPORT_COLOR,
    t("message.report", { text: html(message.text, MAX_DRAFT) }),
    [
      [
        {
          text: label(t, "delete"),
          callback_data: callbackData("delete", item),
        },
      ],
    ],
  );
  if (sent.topic !== null) {
    item.messageId = sent.message;
    item.topic = sent.topic;
    // Done from the start: its hours run from now.
    item.doneAt = context.now();
    try {
      await context.store.put(item);
    } catch (error) {
      // The log names the failure, never the text or the title of the report.
      console.error(
        `The record of a report in topic ${sent.topic.thread} was not kept: ${describe(error)}`,
      );
    }
  }
  return new Response("reported");
}

/**
 * The notes of a release in the language of the pager: they edit its message in
 * place, which notifies no one, once for the notes that the pager asked for. An
 * answer for notes that changed since, or into a language that the pager no longer
 * speaks, the same answer again and one that doesn't fit the notes change nothing,
 * and the message keeps what it shows.
 */
async function translate(
  context: Context,
  message: Extract<Message, { type: "translation" }>,
): Promise<Response> {
  const item = await context.store.get(message.item);
  if (item?.kind !== "release" || item.notes === undefined) {
    return new Response("Not Found", { status: 404 });
  }
  const asked = item.translation;
  if (
    !translates(asked, message.of, context.t.language) ||
    notesKey(item.notes) !== message.of
  ) {
    return new Response("Conflict", { status: 409 });
  }
  if (asked.lines !== undefined) {
    return new Response("translated");
  }
  const lines = checked(item.notes, message.lines);
  if (lines === null) {
    return new Response("Unprocessable Content", { status: 422 });
  }
  const { of, language, at } = asked;
  item.translation = {
    of,
    language,
    lines,
    ...(at === undefined ? {} : { at }),
  };
  await show(context, item);
  return new Response("translated");
}

/** The answer of a pager without CONTROL_SECRET, which can check no request. */
export function noSecret(): Response {
  return new Response("CONTROL_SECRET isn't set", { status: 503 });
}

/**
 * Handle a request of the control repository: its signature and its form first, and
 * only what it says takes its turn after the changes before it.
 */
export async function handleControl(
  context: Context,
  request: Request,
): Promise<Response> {
  const secret = context.settings.controlSecret;
  if (secret === null) {
    return noSecret();
  }
  const body = await request.text();
  if (!(await signed(secret, request.headers, body, context.now()))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const message = parse(body);
  if (message === null) {
    return new Response("Bad Request", { status: 400 });
  }
  return context.exclusive(() => take(context, message));
}

/** Show a draft that the maintainer's own text keeps from being the reply, only to read. */
async function toRead(
  context: Context,
  item: Contribution,
  draft: string,
): Promise<void> {
  await noticeBelow(
    context,
    item,
    context.t("message.otherDraft", {
      thing: html(`${item.repo}#${item.number}`),
      draft: html(draft, MAX_DRAFT),
    }),
  );
}

/**
 * Show the reply that came with the answer to a text about a contribution as its
 * draft, with ✅ Send and ✏️ Edit, below the answer, which notified already, or in the
 * topic of the thing, where it notifies when the text came from elsewhere: also on a
 * thing that is done, which waits for the press then. A draft that the maintainer
 * wrote himself stays, and this one is only to read. The answer is in the chat by now,
 * so a failure goes to the log, or the control repository would send it again.
 */
async function offerReply(
  context: Context,
  { item: id, text }: Drafted,
  thread: Thread,
): Promise<void> {
  try {
    const item = await context.store.get(id);
    if (item?.kind !== "contribution") {
      return;
    }
    if (item.state === "draft" && item.ownDraft === true) {
      await toRead(context, item, text);
      return;
    }
    item.draft = text;
    item.draftVersion += 1;
    item.state = "draft";
    item.note = null;
    delete item.ownDraft;
    delete item.ignoredFrom;
    delete item.jobStarted;
    const here = (item.topic?.thread ?? null) === thread;
    await show(context, item, true, here);
  } catch (error) {
    console.error(
      `The reply that came with an answer isn't shown: ${describe(error)}`,
    );
    await noteLimit(context, error);
  }
}

/** Do what a body of the control repository says. */
async function take(context: Context, message: Message): Promise<Response> {
  if (message.tokens !== undefined) {
    await learnTokens(context, message.tokens);
  }
  if (message.type === "health") {
    return Response.json(await health(context));
  }
  if (message.type === "ask") {
    return ask(context, message);
  }
  if (message.type === "withdraw") {
    return withdraw(context, message);
  }
  if (message.type === "report") {
    return report(context, message);
  }
  if (message.type === "translation") {
    return translate(context, message);
  }
  if (message.type === "proposal") {
    const { target } = message;
    const offered = await propose(
      context,
      message,
      await context.store.get(await itemId(keyOf(target))),
      await threadFor(context, message),
    );
    await settle(context, message, true);
    return new Response(offered ? "proposed" : "said");
  }
  if (message.item === undefined) {
    const line = footer(message.usage, context.t);
    const thread = await threadFor(context, message);
    await context.telegram.say(
      `🤖 ${html(message.text, MAX_DRAFT)}${line === null ? "" : `\n\n<i>${html(line)}</i>`}`,
      thread,
    );
    if (message.type === "note" && message.reply !== undefined) {
      await offerReply(context, message.reply, thread);
    }
    await settle(context, message, message.type !== "failed");
    return new Response("said");
  }
  const item = await context.store.get(message.item);
  if (item === null) {
    return new Response("Not Found", { status: 404 });
  }
  // An answer ends the wait for the job, so the schedule leaves the thing alone.
  delete item.jobStarted;
  if (message.type === "note") {
    item.note = noted(message.text, message.usage, context.t);
    // The note that ends a job, such as a fix with its pull request, is a new
    // message in the thing's topic, which notifies, as its failure is: the
    // maintainer waits for it. Any other note edits the message in place.
    const ends = beforeJob(item) !== undefined;
    await show(context, item, ends);
    return new Response("noted");
  }
  if (
    item.kind === "contribution" &&
    item.state === "draft" &&
    item.ownDraft === true
  ) {
    // The maintainer wrote the draft himself while this job ran: his text stays
    // the reply. The draft of the job only goes into the thing's topic, to read,
    // below its message, and the failure of a job that he needs no more says
    // nothing.
    if (message.type === "draft") {
      await toRead(context, item, message.text);
    }
    return new Response("kept");
  }
  if (
    item.kind === "contribution" &&
    !isClosed(item) &&
    answering(item)?.redraft === true
  ) {
    // A newer comment came while this job ran: its draft, or its failure,
    // belongs to an older message, so it is dropped, and the draft for the
    // newest is asked for. One that was ignored in the meantime stays ignored.
    const failed = await draftOrWhyNot(context, item);
    if (failed !== null) {
      delete answering(item)?.redraft;
      item.state = "new";
    }
    item.note = failed;
    await show(context, item);
    return new Response("dropped");
  }
  if (message.type === "failed") {
    const before = beforeJob(item);
    if (before === undefined) {
      return new Response("Conflict", { status: 409 });
    }
    (item as { state: Item["state"] }).state = before;
    const { action } = message;
    if (
      action !== undefined &&
      (item.kind === "alarm" ||
        item.kind === "alert" ||
        item.kind === "workflow") &&
      allowed(item).includes(action)
    ) {
      // A fix that found an outage of GitHub proposes 🔁 Rerun: the answer comes
      // as a proposal in the thing's topic, with one ✅ Confirm button, which
      // notifies, and the thing gets its buttons back in place.
      item.note = message.text;
      await show(context, item);
      await propose(
        context,
        {
          ...message,
          action,
          target:
            item.kind === "workflow"
              ? { kind: item.kind, repo: item.repo, path: item.path }
              : { kind: item.kind, repo: item.repo },
        },
        item,
        item.topic?.thread ?? null,
      );
      return new Response("proposed");
    }
    item.note = noted(message.text, message.usage, context.t);
    // A new message, which notifies: the maintainer waits for the job, and its
    // button is back, so that it can run again.
    await show(context, item, true);
    return new Response("reopened");
  }
  if (item.kind !== "contribution" || isClosed(item)) {
    return new Response("Conflict", { status: 409 });
  }
  if (message.text.length > MAX_DRAFT) {
    return new Response(`A draft has ${MAX_DRAFT} characters at most`, {
      status: 413,
    });
  }
  item.draft = message.text;
  item.draftVersion += 1;
  item.state = "draft";
  item.note = footer(message.usage, context.t);
  // A new message, which notifies: the maintainer asked for the draft.
  await show(context, item, true);
  return new Response("drafted");
}
