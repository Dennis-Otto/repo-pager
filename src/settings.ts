/**
 * The settings of the pager: the variables of wrangler.jsonc and the secrets, which
 * live in Cloudflare only, set with `npx wrangler secret put NAME` as
 * docs/setup.md lists them.
 */
import { MAX_PICTURES } from "./pictures.ts";
import { type QuietHours, quietHoursOf } from "./quiet-hours.ts";
import {
  LANGUAGES,
  type Language,
  languageOf,
  type Phrase,
  type Texts,
} from "./texts.ts";

/** The secrets of the Worker, which `wrangler types` can't know. */
export interface Secrets {
  /** The token of the bot, from @BotFather. */
  TELEGRAM_BOT_TOKEN?: string;
  /** The secret_token of setWebhook, which Telegram sends with every update. */
  TELEGRAM_WEBHOOK_SECRET?: string;
  /** The id of the maintainer's chat with the bot, the only one that is served. */
  TELEGRAM_CHAT_ID?: string;
  /** The secret of the webhook of the GitHub App. */
  GITHUB_WEBHOOK_SECRET?: string;
  /** The App ID of the GitHub App. */
  GITHUB_APP_ID?: string;
  /** The private key of the GitHub App, as GitHub hands it out (PEM). */
  GITHUB_APP_PRIVATE_KEY?: string;
  /** The secret with which the control repository signs what it sends back. */
  CONTROL_SECRET?: string;
  /**
   * A fine-grained token of the maintainer, for the two things that act in their
   * name: a reply that they approved, and the issue assistant past its rule.
   */
  GITHUB_USER_TOKEN?: string;
}

export type PagerEnv = Env & Secrets;

export interface Settings {
  telegramToken: string;
  telegramSecret: string;
  chatId: number;
  githubSecret: string;
  appId: string;
  appKey: string;
  controlSecret: string | null;
  userToken: string | null;
  maintainer: string;
  /**
   * The further owners, such as organizations, whose repositories the pager serves
   * beside those of the maintainer; empty for the maintainer's own alone.
   */
  owners: readonly string[];
  controlRepository: string;
  laterHours: number;
  tokenExpires: string | null;
  /** What CLAUDE_TOKEN_EXPIRES says when that is no day, such as 2027-02-30, which /status tells. */
  tokenExpiresAs?: string;
  /** The language of every text that the pager sends. */
  language: Language;
  /** The time zone of the IANA in which the pager writes each moment, such as Europe/Berlin. */
  timeZone: string;
  /** The pictures that the album of a visual change shows at most, from 0, which sends none, to MAX_PICTURES. */
  pictures: number;
  /**
   * How many hours the topic of a thing that is done stays before the pager
   * deletes it with its messages, from DONE_TOPIC_HOURS: 0 with the next run of the
   * schedule, null when it stays for good.
   */
  doneTopicHours: number | null;
  /** The hours of the day in which no message notifies, from QUIET_HOURS; none when it is empty. */
  quietHours?: QuietHours;
  /** After how many days a thing that waits is told of again, once a week, from WAITING_DAYS; none when it is empty. */
  waitingDays?: number;
}

/**
 * A setting that keeps the pager from serving anything: its name, and what it
 * takes, or null for a secret that isn't set. Never its value.
 */
export interface Wrong {
  name: string;
  takes: Phrase | null;
}

/** The secrets without which the pager can't serve anything. */
export const REQUIRED = [
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_WEBHOOK_SECRET",
  "TELEGRAM_CHAT_ID",
  "GITHUB_WEBHOOK_SECRET",
  "GITHUB_APP_ID",
  "GITHUB_APP_PRIVATE_KEY",
] as const;

/**
 * The login of the maintainer from MAINTAINER_LOGIN, or null when it can't be one,
 * such as an @ or an address in front of it: the pager would then serve none of his
 * repositories, without a word. It allows more than isLogin(), since some old
 * accounts and those of an enterprise have logins that GitHub gives nobody today.
 */
function maintainerOf(value: string | undefined): string | null {
  const login = optional(value);
  return login !== null && /^[a-z\d_-]+$/i.test(login) ? login : null;
}

function optional(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/** Whether a text is a login of GitHub: letters, digits and single hyphens inside, at most 39 characters. */
export function isLogin(value: string): boolean {
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(value);
}

/**
 * The owners of OWNERS, separated by commas or spaces, or null when one of them
 * isn't a login of GitHub.
 */
export function ownersOf(value: string | undefined): string[] | null {
  const owners = (value ?? "").split(/[\s,]+/).filter((owner) => owner !== "");
  return owners.every(isLogin) ? owners : null;
}

/**
 * The time zone of TIME_ZONE, a name of the IANA such as Europe/Berlin, as the
 * runtime knows it: UTC when it is empty, null when the runtime knows no such zone.
 */
export function timeZoneOf(value: string | undefined): string | null {
  const name = value?.trim() ?? "";
  if (name === "") {
    return "UTC";
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: name,
    }).resolvedOptions().timeZone;
  } catch {
    // A RangeError: the runtime knows no zone of that name.
    return null;
  }
}

/**
 * The pictures of an album of PICTURES: a whole number from 0, which sends no
 * album, to MAX_PICTURES, which it is when empty; null for anything else.
 */
export function picturesOf(value: string | undefined): number | null {
  const text = value?.trim() ?? "";
  if (text === "") {
    return MAX_PICTURES;
  }
  const most = Number(text);
  return /^\d+$/.test(text) && most <= MAX_PICTURES ? most : null;
}

/** The most hours that DONE_TOPIC_HOURS keeps the topic of a done thing: two weeks. */
export const MAX_DONE_TOPIC_HOURS = 24 * 14;

/**
 * The hours of DONE_TOPIC_HOURS: null when it is empty, which keeps the topics of
 * done things for good, a number of hours from 0 to MAX_DONE_TOPIC_HOURS, or
 * undefined for anything else.
 */
export function doneTopicHoursOf(
  value: string | undefined,
): number | null | undefined {
  const text = value?.trim() ?? "";
  if (text === "") {
    return null;
  }
  const hours = Number(text);
  return /^\d+(\.\d+)?$/.test(text) && hours <= MAX_DONE_TOPIC_HOURS
    ? hours
    : undefined;
}

/** The most days of WAITING_DAYS: a quarter of a year. */
export const MAX_WAITING_DAYS = 90;

/**
 * The days of WAITING_DAYS: null when it is empty, which tells of nothing again, a
 * whole number from 1 to MAX_WAITING_DAYS, or undefined for anything else.
 */
export function waitingDaysOf(
  value: string | undefined,
): number | null | undefined {
  const text = value?.trim() ?? "";
  if (text === "") {
    return null;
  }
  const days = Number(text);
  return /^\d+$/.test(text) && days >= 1 && days <= MAX_WAITING_DAYS
    ? days
    : undefined;
}

/**
 * What is wrong with each setting, in the words of a catalog: its name, and what it
 * takes, such as "LATER_HOURS (hours, from 1 to 336)", or the name alone of a
 * secret that isn't set.
 */
export function inWords(wrong: readonly Wrong[], t: Texts): string[] {
  return wrong.map(({ name, takes }) =>
    takes === null ? name : `${name} (${t.phrase(takes)})`,
  );
}

/** Whether a value is a day that the calendar has, such as 2026-12-03 and not 2026-02-30. */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

/**
 * The day of CLAUDE_TOKEN_EXPIRES, or null for what names none. A day that the calendar
 * doesn't have, such as 2027-02-30, is the last one of its month, so that the reminder
 * comes too early rather than too late, and a month such as 2027-10 its first: a pager
 * that ran with such a value goes on, and /status says what it reads.
 */
export function expiryDayOf(value: string): string | null {
  if (isDay(value)) {
    return value;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) {
    return null;
  }
  const [year, month] = String(value).split("-").map(Number);
  const last = Date.UTC(year as number, month as number, 0);
  return new Date(Math.min(time, last)).toISOString().slice(0, 10);
}

/** The id of the maintainer's chat, or null when it is missing or no number. */
export function chatOf(value: string | undefined): number | null {
  const text = optional(value);
  const chat = Number(text);
  return text !== null && Number.isSafeInteger(chat) ? chat : null;
}

/**
 * The settings from the environment of the Worker, or what is missing or wrong;
 * never the values.
 */
export function readSettings(
  env: PagerEnv,
): { settings: Settings } | { wrong: Wrong[] } {
  const wrong: Wrong[] = REQUIRED.filter(
    (name) => optional(env[name]) === null,
  ).map((name) => ({ name, takes: null }));
  const takes = (name: string, phrase: Phrase) =>
    wrong.push({ name, takes: phrase });
  const chatId = chatOf(env.TELEGRAM_CHAT_ID);
  if (chatId === null && optional(env.TELEGRAM_CHAT_ID) !== null) {
    takes("TELEGRAM_CHAT_ID", { key: "setting.chat" });
  }
  const laterHours = Number(env.LATER_HOURS);
  if (!(laterHours > 0 && laterHours <= 24 * 14)) {
    takes("LATER_HOURS", { key: "setting.later" });
  }
  const expiresAs = optional(env.CLAUDE_TOKEN_EXPIRES);
  const expires = expiresAs === null ? null : expiryDayOf(expiresAs);
  if (expiresAs !== null && expires === null) {
    takes("CLAUDE_TOKEN_EXPIRES", { key: "setting.expires" });
  }
  const language = languageOf(env.LANGUAGE);
  if (language === null) {
    takes("LANGUAGE", {
      key: "setting.language",
      values: { languages: LANGUAGES.join(", ") },
    });
  }
  const maintainer = maintainerOf(env.MAINTAINER_LOGIN);
  if (maintainer === null) {
    takes("MAINTAINER_LOGIN", { key: "setting.maintainer" });
  }
  const owners = ownersOf(env.OWNERS);
  if (owners === null) {
    takes("OWNERS", { key: "setting.owners" });
  }
  const timeZone = timeZoneOf(env.TIME_ZONE);
  if (timeZone === null) {
    takes("TIME_ZONE", { key: "setting.timeZone" });
  }
  const pictures = picturesOf(env.PICTURES);
  if (pictures === null) {
    takes("PICTURES", {
      key: "setting.pictures",
      values: { max: MAX_PICTURES },
    });
  }
  const doneTopicHours = doneTopicHoursOf(env.DONE_TOPIC_HOURS);
  if (doneTopicHours === undefined) {
    takes("DONE_TOPIC_HOURS", {
      key: "setting.doneTopics",
      values: { max: MAX_DONE_TOPIC_HOURS },
    });
  }
  const quietHours = quietHoursOf(env.QUIET_HOURS);
  if (quietHours === undefined) {
    takes("QUIET_HOURS", { key: "setting.quietHours" });
  }
  const waitingDays = waitingDaysOf(env.WAITING_DAYS);
  if (waitingDays === undefined) {
    takes("WAITING_DAYS", {
      key: "setting.waitingDays",
      values: { max: MAX_WAITING_DAYS },
    });
  }
  if (
    wrong.length > 0 ||
    chatId === null ||
    doneTopicHours === undefined ||
    quietHours === undefined ||
    waitingDays === undefined ||
    language === null ||
    maintainer === null ||
    owners === null ||
    timeZone === null ||
    pictures === null
  ) {
    return { wrong };
  }
  return {
    settings: {
      telegramToken: String(env.TELEGRAM_BOT_TOKEN).trim(),
      telegramSecret: String(env.TELEGRAM_WEBHOOK_SECRET).trim(),
      chatId,
      githubSecret: String(env.GITHUB_WEBHOOK_SECRET).trim(),
      appId: String(env.GITHUB_APP_ID).trim(),
      appKey: String(env.GITHUB_APP_PRIVATE_KEY),
      controlSecret: optional(env.CONTROL_SECRET),
      userToken: optional(env.GITHUB_USER_TOKEN),
      maintainer,
      owners,
      controlRepository: optional(env.CONTROL_REPOSITORY) ?? "",
      laterHours,
      tokenExpires: expires,
      ...(expires === expiresAs ? {} : { tokenExpiresAs: String(expiresAs) }),
      language,
      timeZone,
      pictures,
      doneTopicHours,
      ...(quietHours === null ? {} : { quietHours }),
      ...(waitingDays === null ? {} : { waitingDays }),
    },
  };
}
