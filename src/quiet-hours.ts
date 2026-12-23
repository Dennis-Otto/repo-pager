/**
 * The quiet hours of the maintainer: between two times of the day in his time zone,
 * such as 22:00-07:00, no message of the pager notifies. Each comes at once all the
 * same, with its buttons and in its topic, as Telegram delivers a silent message, so
 * nothing waits and nothing is lost for whoever is awake. What came in that time and
 * still waits for him comes as one message that notifies, from the first run of the
 * schedule after the quiet hours; a night in which nothing came, or whose things are
 * all done by the morning, ends without a word.
 *
 * What came is a note in the storage of the Durable Object: the messages and the
 * topics that would have notified, never what they say.
 */
import type { Local } from "./context.ts";
import type { Hush, Sent } from "./telegram.ts";
import type { Item } from "./things.ts";

/** The quiet hours, each end in minutes since midnight in the time zone of the pager. */
export interface QuietHours {
  /** The first minute that is quiet. */
  from: number;
  /** The first minute that isn't quiet any more; before `from` when midnight lies between. */
  to: number;
}

/** A time of the day, such as 7, 07:00 or 22:30, in minutes since midnight, or null. */
function minutesOf(value: string): number | null {
  const match = /^(\d{1,2})(?::([0-5]\d))?$/.exec(value);
  if (match === null) {
    return null;
  }
  const minutes = Number(match[1]) * 60 + Number(match[2] ?? 0);
  return minutes <= 24 * 60 ? minutes % (24 * 60) : null;
}

/**
 * The quiet hours of QUIET_HOURS, such as 22:00-07:00 or 22-7: null when it is
 * empty, which lets every message notify, or undefined for anything else, and for
 * two equal times, which could mean always or never.
 */
export function quietHoursOf(
  value: string | undefined,
): QuietHours | null | undefined {
  const text = value?.trim() ?? "";
  if (text === "") {
    return null;
  }
  const [from, to, ...rest] = text
    .split(/[-–]/)
    .map((each) => minutesOf(each.trim()));
  return typeof from === "number" &&
    typeof to === "number" &&
    from !== to &&
    rest.length === 0
    ? { from, to }
    : undefined;
}

/** The minutes since midnight of a moment in a time zone of the IANA. */
export function minuteOfDay(at: number, timeZone: string): number {
  const [hour, minute] = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(at)
    .split(":")
    .map(Number) as [number, number];
  return hour * 60 + minute;
}

/** Whether a moment lies in the quiet hours. */
export function isQuiet(
  hours: QuietHours | undefined,
  at: number,
  timeZone: string,
): boolean {
  if (hours === undefined) {
    return false;
  }
  const minute = minuteOfDay(at, timeZone);
  return hours.from < hours.to
    ? minute >= hours.from && minute < hours.to
    : minute >= hours.from || minute < hours.to;
}

/** The key of what came in the quiet hours, in the storage of the Durable Object. */
export const NIGHT = "quietHours";

/** The most messages, and the most topics, that the note keeps: the newest of them. */
export const MAX_NOTED = 200;

/** What came in the quiet hours, silently, and would have notified otherwise. */
export interface Night {
  messages: number[];
  threads: number[];
}

/** A list with a value once, at its end, and at most MAX_NOTED of the newest. */
function withLast(values: readonly number[], value: number): number[] {
  return [...values.filter((each) => each !== value), value].slice(-MAX_NOTED);
}

/** Note a message that came silently, only because of the quiet hours. */
export async function noteQuiet(
  local: Local,
  { message, thread }: Sent,
): Promise<void> {
  const night = await local.get<Night | null>(NIGHT);
  const { messages, threads } = night ?? { messages: [], threads: [] };
  await local.put<Night>(NIGHT, {
    messages: withLast(messages, message),
    threads: thread === null ? threads : withLast(threads, thread),
  });
}

/**
 * What keeps the messages of the pager from notifying in the quiet hours of its
 * settings, and notes each that would have.
 */
export function hushOf(
  settings: { quietHours?: QuietHours; timeZone: string },
  now: () => number,
  note: Hush["note"],
): Hush {
  return {
    now: () => isQuiet(settings.quietHours, now(), settings.timeZone),
    note,
  };
}

/** Whether a thing came, or had news, in the quiet hours: its message, or one in its topic. */
export function cameIn(night: Night, item: Item): boolean {
  const thread = item.topic?.thread;
  return (
    (item.messageId !== null && night.messages.includes(item.messageId)) ||
    (thread !== undefined && night.threads.includes(thread))
  );
}
