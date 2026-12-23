/**
 * The context of each request and of each run of the schedule: the settings, the
 * state, the two APIs and the texts of its language, which the tests make with a
 * simulated network and clock, and the storage of the Durable Object. It counts
 * the calls to the network, which the free plan of Workers allows 50 of per
 * request, and gives each its deadline.
 */
import { DEADLINES, type Deadlines } from "./deadlines.ts";
import { noteSoon } from "./due.ts";
import { GitHub } from "./github.ts";
import { GitHubError } from "./github-errors.ts";
import { limitOf } from "./limits.ts";
import type { Context } from "./pager.ts";
import { hushOf, noteQuiet } from "./quiet-hours.ts";
import type { PagerEnv, Settings } from "./settings.ts";
import { Store } from "./store.ts";
import { type Fetch, Telegram, TelegramError } from "./telegram.ts";
import { texts } from "./texts.ts";

/**
 * The storage of the one Durable Object, for the few small values that change
 * often, such as the time of the schedule's last run: in Workers KV, they would
 * take the writes of its free plan, 1000 a day, from the things.
 */
export interface Local {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  /** When the alarm of the Durable Object rings (src/waiting.ts), or null when none is set. */
  getAlarm(): Promise<number | null>;
  setAlarm(at: number): Promise<void>;
}

/** A storage in memory, outside the Durable Object, as in the tests. */
export class Memory implements Local {
  private readonly values = new Map<string, unknown>();
  private alarm: number | null = null;

  async getAlarm(): Promise<number | null> {
    return this.alarm;
  }

  async setAlarm(at: number): Promise<void> {
    this.alarm = at;
  }

  async get<T>(key: string): Promise<T | undefined> {
    // A copy, as the storage of a Durable Object hands out: a change of the
    // value changes nothing until it is put.
    const value = this.values.get(key);
    return value === undefined ? undefined : structuredClone(value as T);
  }

  async put<T>(key: string, value: T): Promise<void> {
    this.values.set(key, structuredClone(value));
  }
}

/** The context of a request: the settings, the state, the two APIs and the texts. */
export function makeContext(
  settings: Settings,
  env: PagerEnv,
  fetcher: Fetch = (input, init) => fetch(input, init),
  now: () => number = Date.now,
  sleep: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
  exclusive: Context["exclusive"] = (work) => work(),
  local: Local = new Memory(),
  deadlines: Deadlines = DEADLINES,
): Context {
  let subrequests = 0;
  // Each call ends at its deadline: the download of an artifact brings its own.
  const counted: Fetch = (input, init) => {
    subrequests += 1;
    return fetcher(input, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(deadlines.api),
    });
  };
  return {
    settings,
    store: new Store(
      env.PAGER,
      (at) => noteSoon(local, at, now()),
      settings.doneTopicHours === null
        ? null
        : settings.doneTopicHours * 60 * 60 * 1000,
      sleep,
    ),
    telegram: new Telegram(
      settings.telegramToken,
      settings.chatId,
      counted,
      undefined,
      hushOf(settings, now, (sent) => noteQuiet(local, sent)),
    ),
    github: new GitHub(
      settings.appId,
      settings.appKey,
      settings.userToken,
      counted,
      now,
      deadlines.download,
    ),
    t: texts(settings.language, settings.timeZone),
    now,
    sleep,
    exclusive,
    local,
    subrequests: () => subrequests,
  };
}

/** What a log may say of an error: the answers of the APIs, never more. */
export function describe(error: unknown): string {
  if (error instanceof GitHubError || error instanceof TelegramError) {
    return error.message;
  }
  const limit = limitOf(error);
  if (limit !== null) {
    return `the daily limit of the free plan of Cloudflare: ${limit}`;
  }
  return error instanceof Error ? error.name : "unknown error";
}
