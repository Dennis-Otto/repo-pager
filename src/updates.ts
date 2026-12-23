/**
 * The updates of Telegram: a pressed button, or a text of the maintainer. Only the
 * chat whose id TELEGRAM_CHAT_ID names is served, and only its own user; every
 * other update is dropped without an answer. An answer to a text goes into the
 * thread that the text came from, and a text in the topic of a thing goes to the
 * control repository with that thing. /status answers with the health of the
 * pager (src/status.ts), /open with what still waits for the maintainer
 * (src/open.ts), /releases with every release that could go out
 * (src/release-list.ts), and /clear offers to delete the topics of what is done
 * (src/clear.ts). A text in the topic of an open question of an agent is its answer,
 * in the maintainer's own words.
 */
import { answerDecision, deleteTopic, offers, press } from "./actions.ts";
import { callbackData, type Press, parsePress } from "./buttons.ts";
import { askToClear, CLEAR, clearDone } from "./clear.ts";
import { cut } from "./content.ts";
import { GitHubError, NoAnswer } from "./github-errors.ts";
import { named } from "./named.ts";
import { open } from "./open.ts";
import { type Context, refresh, show } from "./pager.ts";
import { letGo, parseListed, releases } from "./release-list.ts";
import { html } from "./render.ts";
import { status } from "./status.ts";
import type { PendingEdit } from "./store.ts";
import {
  type Keyboard,
  REACTIONS,
  TelegramError,
  threadOf,
} from "./telegram.ts";
import { answering, type Decision, type Item, MAX_ANSWER } from "./things.ts";
import { about } from "./topics.ts";
import { noteJob } from "./waiting.ts";

/**
 * The fields of a message of Telegram that carry what the pager can't read: a
 * photo, a file, a voice message and the like. Their words, if any, come in
 * `caption`. A service message, such as a topic that the maintainer renamed,
 * has none of them, and stays without an answer.
 */
const UNREAD = [
  "photo",
  "document",
  "voice",
  "audio",
  "video",
  "video_note",
  "animation",
  "sticker",
  "location",
  "venue",
  "contact",
  "poll",
  "dice",
  "story",
  "paid_media",
  "checklist",
] as const;

/**
 * The key of the album of the maintainer that the pager dealt with last, in the
 * storage of the Durable Object: Telegram sends each photo or file of an album as a
 * message of its own, with the words of the album below one of them alone.
 */
export const ALBUM = "album";

interface Message extends Partial<Record<(typeof UNREAD)[number], unknown>> {
  message_id: number;
  chat?: { id?: number };
  from?: { id?: number };
  text?: string;
  /** The words below a photo, a file or a voice message, which has no text. */
  caption?: string;
  /** The album that a photo or a file belongs to, whose parts come one by one. */
  media_group_id?: string;
  reply_to_message?: { message_id?: number; text?: string; caption?: string };
  /** The words of the message above that the maintainer picked for his reply. */
  quote?: { text?: string; is_manual?: boolean };
  /** The thread that the message came from, in Threaded Mode. */
  message_thread_id?: number;
  /** Set as well in a thread; the id alone decides, as threadOf() says. */
  is_topic_message?: boolean;
  /** The service message of a topic that the maintainer opened. */
  forum_topic_created?: object;
}

/**
 * The message whose button was pressed, with its topic and its buttons; of one that
 * Telegram no longer hands to the bot, such as a very old one, only its id.
 */
interface Pressed {
  message_id?: number;
  message_thread_id?: number;
  reply_markup?: { inline_keyboard?: Keyboard };
}

/** A press of a button of the pager. */
interface Query {
  id: string;
  from?: { id?: number };
  data?: string;
  message?: Pressed;
}

export interface Update {
  update_id?: number;
  message?: Message;
  callback_query?: Query;
}

/** The longest draft that a message shows whole, so "Send" posts what it showed. */
export const MAX_DRAFT = 3000;

/*
 * MAX_TEXT and MAX_REPLY keep the contract of the control repository: they are
 * `text` and `reply` of `MAX` in pager/core.mjs of repo-pager-control-template,
 * whose job refuses a longer text without an answer, so a change of one side
 * changes the other.
 */

/** The longest free text that the control repository takes. */
export const MAX_TEXT = 4000;

/** The most of the message that a free text answers which goes along with it. */
export const MAX_REPLY = 1000;

/** The answer to a pressed button: a short note, or an alert that waits for "OK". */
type Answer = (text: string, alert: boolean) => Promise<void>;

/**
 * A pressed button. Every press gets an answer, or Telegram shows the button's
 * loading state until it gives up and the maintainer can't tell whether the press
 * acted: a press whose handling fails before its answer, such as on an edit that
 * Telegram refuses or a write of Workers KV, gets an alert that says so, and its
 * error goes on to the log of the route.
 */
async function pressed(context: Context, query: Query): Promise<string> {
  let answered = false;
  const answer: Answer = async (text, alert) => {
    // The press is dealt with by now, whatever becomes of its answer.
    answered = true;
    try {
      await context.telegram.answer(query.id, text, alert);
    } catch (error) {
      if (!(error instanceof TelegramError)) {
        throw error;
      }
      // Telegram takes no answer to a press that waited too long, such as behind a run
      // of the schedule. What the message shows then says what the press did, and why
      // it did nothing comes as a message.
      console.warn(`Telegram ${error.method}: ${error.description}`);
      if (alert) {
        await context.telegram.say(html(text), threadOf(query.message ?? {}));
      }
    }
  };
  try {
    return await act(context, query, answer);
  } catch (error) {
    if (!answered) {
      await quietly(answer(context.t("answer.failed"), true));
    }
    throw error;
  }
}

async function act(
  context: Context,
  query: Query,
  answer: Answer,
): Promise<string> {
  if (query.data === CLEAR) {
    return clear(context, query, answer);
  }
  const listed = parseListed(query.data ?? "");
  if (listed !== null) {
    const { reply, said } = await letGo(context, listed);
    await answer(reply.text, reply.alert);
    if (said !== null && query.message?.message_id !== undefined) {
      await context.telegram.amend(
        query.message.message_id,
        said.text,
        said.keyboard,
      );
    }
    return `release: ${reply.text}`;
  }
  const parsed = parsePress(query.data ?? "");
  if (parsed === null) {
    await answer(context.t("answer.unknown"), true);
    return "an unknown button";
  }
  const item = await context.store.get(parsed.id);
  const { action } = parsed;
  const message = query.message ?? {};
  if (action === "delete") {
    const reply = await deleteTopic(context, item, {
      message: message.message_id,
      thread: threadOf(message),
    });
    await answer(reply.text, reply.alert);
    // A topic that went took the message of the button with it.
    if (reply.alert && reply.again !== true) {
      await takeOff(context, item, message, true, []);
    }
    return `${action}: ${reply.text}`;
  }
  // 🗑 Delete topic stays below a message whose other buttons are over: it deletes
  // the topic of the message, whatever became of the thing.
  const kept = (message.reply_markup?.inline_keyboard ?? [])
    .map((row) =>
      row.filter(
        (button) => parsePress(button.callback_data)?.action === "delete",
      ),
    )
    .filter((row) => row.length > 0);
  if (item === null) {
    await answer(context.t("answer.gone"), true);
    await takeOff(context, item, message, true, kept);
    return "a button of a thing that is gone";
  }
  const reply = await press(context, item, { ...parsed, action });
  await answer(reply.text, reply.alert);
  // The message of a thing whose topic went by 🗑 Delete topic went with it.
  if (
    item.cleared !== true &&
    !(reply.alert && repeatable(item, parsed, query.data))
  ) {
    await takeOff(context, item, message, reply.alert, kept);
  }
  return `${action}: ${reply.text}`;
}

/**
 * The button of /clear: delete the topics of what is done, and say in the message
 * of the button how many went, with the button again while some are left. When the
 * message went with one of those topics, the answer of the press says it alone.
 */
async function clear(
  context: Context,
  query: Query,
  answer: Answer,
): Promise<string> {
  const { text, keyboard, refused } = await clearDone(context);
  await answer(text, refused);
  const message = query.message?.message_id;
  if (message !== undefined) {
    await context.telegram.amend(message, text, keyboard);
  }
  return `clear: ${text}`;
}

/**
 * Take the buttons that act no more off the message of a press. A button of another
 * message than the thing's own, such as that of a proposal of the control
 * repository, a notice or a message that the thing moved on from, acts once, so the
 * buttons of that message go, all but those of keep. The thing's own message, which
 * a press that acted changed already, shows the thing as it is now after one that
 * was refused.
 */
async function takeOff(
  context: Context,
  item: Item | null,
  { message_id: message }: Pressed,
  refused: boolean,
  keep: Keyboard,
): Promise<void> {
  if (message === undefined) {
    return;
  }
  if (message !== item?.messageId) {
    await context.telegram.clear(message, keep);
  } else if (refused) {
    await refresh(context, item, message);
  }
}

/**
 * Whether a button that was refused can still act with the next press: its thing
 * offers exactly what the button says. So it does when GitHub refused the press or
 * gave no answer in time, whose answer asks for another press, but not when the
 * thing moved on, such as a release to another head. Each option of an open question
 * acts, whichever its button names.
 */
function repeatable(
  item: Item,
  { action }: Press,
  data: string | undefined,
): boolean {
  return (
    offers(item, action) &&
    (action === "choose" || callbackData(action, item) === data)
  );
}

/**
 * Wait for a call of Telegram that tells the maintainer about a failure, and let
 * its own error go: the error that matters is the first one, which the route logs,
 * and Telegram may well be what failed.
 */
async function quietly(call: Promise<void>): Promise<void> {
  try {
    await call;
  } catch {
    // The first error goes to the log; this one says nothing new.
  }
}

/**
 * The new text of a draft, in reply to a prompt of ✏️ Edit. The prompt goes once the
 * message of the draft shows the text: when Telegram fails before that, the prompt
 * still waits, so that the text, written again in reply to it as chat.failed asks,
 * is the draft and no free text for Claude.
 */
async function edited(
  context: Context,
  message: Message,
  text: string,
  { item: itemId, prompt }: PendingEdit,
): Promise<string> {
  const thread = threadOf(message);
  const over = async () => {
    await context.store.clearPendingEdit(prompt);
    await context.telegram.remove(prompt);
  };
  const item = await context.store.get(itemId);
  if (
    item?.kind !== "contribution" ||
    !["draft", "drafting"].includes(item.state)
  ) {
    await over();
    await context.telegram.say(context.t("edit.gone"), thread);
    return "an edit of a draft that is gone";
  }
  if (text.length > MAX_DRAFT) {
    await over();
    await context.telegram.say(
      context.t("edit.tooLong", { length: text.length, max: MAX_DRAFT }),
      thread,
    );
    return "an edit that is too long";
  }
  item.draft = text;
  item.draftVersion += 1;
  item.state = "draft";
  item.note = null;
  // The draft is the maintainer's own now: no draft of the control repository
  // replaces it, not even that of a job which still runs, such as one for a newer
  // comment of a discussion, so the pager waits for none.
  item.ownDraft = true;
  delete item.jobStarted;
  delete answering(item)?.redraft;
  await show(context, item, true);
  await over();
  await context.telegram.remove(message.message_id);
  return "draft edited";
}

/**
 * A text in the topic of an open question of an agent: its answer, in the
 * maintainer's own words, saved where a button saves its option, so that the agent
 * reads it alike. The text gets 👍 once it is saved, and 😢 when GitHub refuses it,
 * which leaves the question open for another text or a button.
 */
async function answerInWords(
  context: Context,
  message: Message,
  text: string,
  item: Decision,
): Promise<string> {
  const thread = threadOf(message);
  if (text.length > MAX_ANSWER) {
    await context.telegram.say(
      context.t("decision.tooLong", { length: text.length, max: MAX_ANSWER }),
      thread,
    );
    return "an answer that is too long";
  }
  try {
    await answerDecision(context, item, null, text);
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    // A save that got no answer in time may still have landed, so the text
    // doesn't say that GitHub refused it.
    await context.telegram.say(
      error instanceof NoAnswer
        ? context.t("decision.noAnswer")
        : context.t("decision.notSaved", { detail: html(error.detail) }),
      thread,
    );
    await context.telegram.react(message.message_id, REACTIONS.failed);
    return "an answer that GitHub refused";
  }
  await context.telegram.react(message.message_id, REACTIONS.answered);
  return "an answer in words";
}

/**
 * How far the handling of a text got: once it has reached a run of the control
 * repository, a later failure must not tell the maintainer to write it again,
 * which would start a second run of Claude, since the answer of the first can
 * still come.
 */
interface Progress {
  sent: boolean;
}

/**
 * What a free text answers, if anything, as much of it as the control repository
 * takes: the message that it replies to, or its caption, since a picture of the
 * visual check has no text. The words that the maintainer picked in it come first,
 * quoted, since they may be far below what is sent of a long message.
 */
function answeredBy(message: Message): string {
  const replied = message.reply_to_message;
  const whole = (replied?.text ?? replied?.caption)?.trim() ?? "";
  const picked =
    message.quote?.is_manual === true ? (message.quote.text?.trim() ?? "") : "";
  const quoted = picked === "" ? "" : `> ${picked.replace(/\n/g, "\n> ")}`;
  return cut(
    [quoted, whole].filter((part) => part !== "").join("\n\n"),
    MAX_REPLY,
  );
}

/**
 * Send a free text to the workflow of the control repository. Returns whether it
 * went, "uncertain" when GitHub gave no answer in time, whose run may have started
 * all the same, or "nowhere" when the app isn't installed there; any refusal of
 * GitHub throws.
 */
async function toRun(
  context: Context,
  message: Message,
  text: string,
  item: Item | null,
): Promise<"went" | "uncertain" | "nowhere"> {
  const repo = context.settings.controlRepository;
  const installation = await context.github.installation(repo);
  if (installation === null) {
    return "nowhere";
  }
  // The message that the text answers, if any, says what "it" is, and so does
  // the thing whose topic the text came from: the control repository reads both
  // as data, as everything else. A topic that the maintainer opened, and
  // General, have no thing: the text starts a conversation of its own.
  const answered = answeredBy(message);
  try {
    await context.github.dispatch(installation, repo, "pager-text", {
      text,
      message: message.message_id,
      ...(answered === "" ? {} : { reply: answered }),
      ...(item === null
        ? {}
        : { thing: about(item, context.now(), context.t) }),
      // The pager takes a proposal to hold a release back, to run its checks again and to
      // fix what stops it, which one from before that refuses with the whole answer: the
      // control repository brings none to a pager that doesn't say so.
      releases: true,
      language: context.t.language,
    });
  } catch (error) {
    if (error instanceof NoAnswer) {
      return "uncertain";
    }
    throw error;
  }
  return "went";
}

async function freeText(
  context: Context,
  message: Message,
  text: string,
  item: Item | null,
  progress: Progress,
): Promise<string> {
  const thread = threadOf(message);
  // The control repository would refuse a longer text in a run that fails without
  // an answer, so the text would show 👀 for an hour and then 😢 without a reason:
  // the pager says so at once and sends nothing, as for a draft that is too long.
  if (text.length > MAX_TEXT) {
    await context.telegram.say(
      context.t("chat.tooLong", { length: text.length, max: MAX_TEXT }),
      thread,
    );
    return "free text that is too long";
  }
  let sent: "went" | "uncertain" | "nowhere";
  const since = context.now();
  try {
    sent = await toRun(context, message, text, item);
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    // GitHub refused it, so it reached no run: the text says why, as an answer in
    // words does, and waits for no answer.
    await context.telegram.say(
      context.t("chat.notSent", { detail: html(error.detail) }),
      thread,
    );
    await context.telegram.react(message.message_id, REACTIONS.failed);
    return "free text that GitHub refused";
  }
  if (sent === "nowhere") {
    const repo = html(context.settings.controlRepository);
    await context.telegram.say(context.t("chat.noControl", { repo }), thread);
    return "free text without a control repository";
  }
  progress.sent = true;
  await context.telegram.react(message.message_id, REACTIONS.taken);
  // Its answer turns the 👀 into 👍, or the schedule into 😢 when none comes; the
  // answer goes into the thread that the text came from, which the store keeps.
  await context.store.ask(message.message_id, context.now(), thread);
  await noteJob(context, {
    event: "pager-text",
    since,
    text: { message: message.message_id, thread },
  });
  if (sent === "uncertain") {
    // The text waits for its answer as any other, rather than being written again
    // at once, which could start a second run of Claude.
    await context.telegram.say(context.t("chat.noAnswer"), thread);
    return "free text that may have been sent";
  }
  return "free text sent";
}

/** Remember the album that a message belongs to, if any, so that its other parts stay quiet. */
async function noteAlbum(
  context: Context,
  album: string | undefined,
): Promise<void> {
  if (album !== undefined) {
    await context.local.put(ALBUM, album);
  }
}

/** Handle one update of Telegram; returns what happened, for the log of the test. */
export async function handleUpdate(
  context: Context,
  update: Update,
): Promise<string> {
  const chat = context.settings.chatId;
  const query = update.callback_query;
  if (query !== undefined) {
    if (query.from?.id !== chat) {
      return "a button of a stranger";
    }
    return pressed(context, query);
  }
  const message = update.message;
  if (message === undefined) {
    return "an update without a message";
  }
  if (message.chat?.id !== chat || message.from?.id !== chat) {
    return "a message of a stranger";
  }
  if (message.forum_topic_created !== undefined) {
    // Its texts come with the id of the topic, and their answers go into it.
    return "a topic of the maintainer";
  }
  // Telegram puts the words of a photo or a file into its caption, never into
  // its text: they go on as a text does.
  const text = (message.text ?? message.caption)?.trim() ?? "";
  const album = message.media_group_id;
  if (text === "") {
    if (UNREAD.every((field) => message[field] === undefined)) {
      return "a message without text";
    }
    if (
      album !== undefined &&
      (await context.local.get<string>(ALBUM)) === album
    ) {
      // The words of its album went on already, or the answer for it came.
      return "a further part of an album";
    }
    // A photo, a file or a voice message without words would get no reaction
    // at all and look like a dead pager: the answer says what it reads.
    await context.telegram.say(context.t("chat.textOnly"), threadOf(message));
    await noteAlbum(context, album);
    return "a message without words";
  }
  const progress: Progress = { sent: false };
  try {
    await noteAlbum(context, album);
    return await written(context, message, text, progress);
  } catch (error) {
    if (progress.sent) {
      // The text reached its run, whose answer can still come and turn its
      // reaction into 👍: no 😢 and no "write it again", only the log of the route.
      throw error;
    }
    // Every text gets a reaction: one whose handling fails gets 😢 and a message
    // in its thread that says so, and its error goes on to the log of the route.
    await quietly(context.telegram.react(message.message_id, REACTIONS.failed));
    await quietly(
      context.telegram.say(context.t("chat.failed"), threadOf(message)),
    );
    throw error;
  }
}

/**
 * The first message of the pager, the answer to /start and /help, with what
 * becomes of a done topic on this instance (DONE_TOPIC_HOURS).
 */
function help(context: Context): string {
  const { t } = context;
  const hours = context.settings.doneTopicHours;
  let done = t("chat.helpKeep");
  if (hours === 0) {
    done = t("chat.helpClearNow");
  } else if (hours === 1) {
    done = t("chat.helpClearHour");
  } else if (hours !== null) {
    done = t("chat.helpClear", { hours: t.number(hours) });
  }
  return `${t("chat.help")}\n\n${done}`;
}

/** A text of the maintainer: a command, a new draft, an answer in words or free text. */
async function written(
  context: Context,
  message: Message,
  text: string,
  progress: Progress,
): Promise<string> {
  if (/^\/(start|help)\b/.test(text)) {
    await context.telegram.say(help(context), threadOf(message));
    return "help";
  }
  if (/^\/status\b/.test(text)) {
    // Read-only: the health of the pager, as the control repository asks for it.
    await context.telegram.say(await status(context), threadOf(message));
    return "status";
  }
  if (/^\/open\b/.test(text)) {
    // Read-only: the things that still offer a button, from their records.
    await context.telegram.say(await open(context), threadOf(message));
    return "open";
  }
  if (/^\/releases\b/.test(text)) {
    const found = await releases(context);
    await context.telegram.say(found.text, threadOf(message), found.keyboard);
    return "releases";
  }
  if (/^\/clear\b/.test(text)) {
    const asked = await askToClear(context);
    await context.telegram.say(asked.text, threadOf(message), asked.keyboard);
    return "clear";
  }
  // A reply to a prompt of ✏️ Edit is the new text of the draft that prompt asked
  // for, however many prompts wait.
  const replyTo = message.reply_to_message?.message_id;
  const pending =
    replyTo === undefined ? null : await context.store.pendingEdit(replyTo);
  if (pending !== null) {
    return edited(context, message, text, pending);
  }
  const thread = threadOf(message);
  const item = thread === null ? null : await context.store.byTopic(thread);
  if (item?.kind === "decision" && item.state === "open") {
    return answerInWords(context, message, text, item);
  }
  // Outside the topic of a thing, a text may still name one, or answer a message that
  // does.
  const about =
    item ??
    (await named(context, text)) ??
    (await named(context, answeredBy(message)));
  return freeText(context, message, text, about, progress);
}
