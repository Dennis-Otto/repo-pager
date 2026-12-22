/**
 * A pager whose settings are wrong: a secret that isn't set, or a variable of
 * wrangler.jsonc that it can't take, such as LATER_HOURS "four". It serves nothing
 * then, since it would act on a guess, and answers each request with a 503, which
 * has GitHub deliver the events of the last three hours again once it is right. As
 * long as the bot and the chat are known, it says so in the chat all the same: the
 * schedule tells once what is wrong, edits that message as the list changes, and
 * marks it ✅ once the settings are right, and a text or a press of the maintainer
 * gets the list as its answer. Only names go out, never a value.
 */
import { MAX_BODY, wholeBody } from "./body.ts";
import { describe, type Local } from "./context.ts";
import { safeEqual } from "./crypto.ts";
import { html } from "./render.ts";
import { chatOf, type PagerEnv, timeZoneOf, type Wrong } from "./settings.ts";
import { type Fetch, Telegram, threadOf } from "./telegram.ts";
import {
  LANGUAGES,
  type Language,
  languageOf,
  type Texts,
  texts,
} from "./texts.ts";
import type { Update } from "./updates.ts";

/** What the pager needs to reach its maintainer, whatever else is wrong. */
export interface Reach {
  token: string;
  chat: number;
  language: Language;
  timeZone: string;
}

/** The chat of the maintainer, as far as the settings name it, or null without its bot or its id. */
export function reachOf(env: PagerEnv): Reach | null {
  const token = env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
  const chat = chatOf(env.TELEGRAM_CHAT_ID);
  return token === "" || chat === null
    ? null
    : {
        token,
        chat,
        language: languageOf(env.LANGUAGE) ?? LANGUAGES[0],
        timeZone: timeZoneOf(env.TIME_ZONE) ?? "UTC",
      };
}

function chatWith(reach: Reach, fetcher: Fetch): Telegram {
  return new Telegram(reach.token, reach.chat, fetcher);
}

/** What is wrong, one line per setting, and what to do about it. */
function wrongText(t: Texts, wrong: readonly Wrong[]): string {
  const lines = wrong.map(({ name, takes }) =>
    takes === null
      ? t("settings.unset", { name })
      : t("settings.takes", { name, takes: html(t.phrase(takes)) }),
  );
  return t("settings.wrong", { settings: lines.join("\n") });
}

/** The key of what the pager told of its wrong settings, in the storage of the Durable Object. */
export const TOLD = "wrongSettings";

/** The message that told of the wrong settings, and what it says. */
export interface Told {
  message: number;
  text: string;
}

/**
 * Tell the maintainer what is wrong, from the schedule: one message that notifies,
 * edited in place when the list changes, such as while a new instance gets its
 * secrets one by one, and sent anew when he deleted it.
 */
export async function tellWrong(
  reach: Reach,
  wrong: readonly Wrong[],
  local: Local,
  fetcher: Fetch,
): Promise<void> {
  const text = wrongText(texts(reach.language, reach.timeZone), wrong);
  const told = (await local.get<Told | null>(TOLD)) ?? null;
  if (told?.text === text) {
    return;
  }
  const chat = chatWith(reach, fetcher);
  const message =
    told !== null && (await chat.edit(told.message, text, []))
      ? told.message
      : await chat.send(text, []);
  await local.put<Told | null>(TOLD, { message, text });
}

/**
 * The end of what tellWrong() told, with the first run of the schedule whose settings
 * are right: its message says so, in place, which notifies nobody. The note goes
 * first, so that a message that Telegram doesn't edit any more is tried once.
 */
export async function settled(
  local: Local,
  chat: Telegram,
  t: Texts,
): Promise<void> {
  const told = (await local.get<Told | null>(TOLD)) ?? null;
  if (told === null) {
    return;
  }
  await local.put<Told | null>(TOLD, null);
  await chat.edit(told.message, t("settings.right"), []);
}

/**
 * Answer a text of the maintainer with what is wrong, and a press of his with an
 * alert that names the way to it. An update of anybody else gets no answer.
 */
async function answer(
  reach: Reach,
  wrong: readonly Wrong[],
  update: Update,
  fetcher: Fetch,
): Promise<void> {
  const t = texts(reach.language, reach.timeZone);
  const chat = chatWith(reach, fetcher);
  const { callback_query: query, message } = update;
  if (query?.from?.id === reach.chat) {
    await chat.answer(query.id, t("settings.press"), true);
  } else if (
    message?.chat?.id === reach.chat &&
    message.from?.id === reach.chat
  ) {
    await chat.say(wrongText(t, wrong), threadOf(message));
  }
}

/**
 * A request to /telegram while a setting is wrong: an update of Telegram, which its
 * secret header proves, gets its answer in the chat, and a 200, since Telegram would
 * send it again and again otherwise. Without the secret of the webhook, the bot or
 * the chat, nothing can be said, and the answer is the 503 of every other route.
 */
export async function answerWrong(
  env: PagerEnv,
  wrong: readonly Wrong[],
  request: Request,
  fetcher: Fetch,
): Promise<Response> {
  const reach = reachOf(env);
  const secret = env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "";
  if (reach === null || secret === "") {
    return new Response("Service Unavailable", { status: 503 });
  }
  const given = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!safeEqual(given, secret)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const body = await wholeBody(request, MAX_BODY["/telegram"]);
  if (body instanceof Response) {
    return body;
  }
  try {
    const update = JSON.parse(new TextDecoder().decode(body)) as Update;
    await answer(reach, wrong, update, fetcher);
  } catch (error) {
    // Telegram would send the update again until it gets a 200: the log has why.
    console.error("The wrong settings couldn't be told:", describe(error));
  }
  return new Response("ok");
}
