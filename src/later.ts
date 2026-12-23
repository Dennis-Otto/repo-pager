/**
 * When ⏰ Later brings a thing back: after the hours of LATER_HOURS, or, by the two
 * buttons that its press adds, in the morning or in a week. The morning is the end
 * of the maintainer's quiet hours, or eight o'clock, in the time zone of the pager.
 */
import { minuteOfDay, type QuietHours } from "./quiet-hours.ts";
import type { Settings } from "./settings.ts";

/** The buttons that put a thing aside: ⏰ Later itself, and the moments that its press adds. */
export type Moment = "later" | "morning" | "week";

const MINUTE = 60 * 1000;

const HOUR = 60 * MINUTE;

const DAY = 24 * HOUR;

/** The morning of a pager without quiet hours, in minutes since midnight. */
export const MORNING = 8 * 60;

/** The end of quiet hours that counts as a morning: from four o'clock to noon. */
const EARLIEST = 4 * 60;

const LATEST = 12 * 60;

/** How far away the morning is at least: at six o'clock, "in the morning" means tomorrow. */
export const MORNING_AWAY = 3 * HOUR;

/** From when on "in a week" takes the next morning: half a day before the week is over. */
export const WEEK_AWAY = 6.5 * DAY;

/**
 * The morning of the maintainer, in minutes since midnight: the end of his quiet
 * hours, when messages notify again, unless they end at another time of the day,
 * such as those of a night shift or of a nap.
 */
export function morningOf(quietHours: QuietHours | undefined): number {
  const end = quietHours?.to ?? MORNING;
  return end >= EARLIEST && end <= LATEST ? end : MORNING;
}

/**
 * The first moment from the minute of after on at which it is so many minutes past
 * midnight in a time zone, also over a night in which its clocks change, for any
 * time of the day but the hour around midnight.
 */
export function nextAt(
  after: number,
  minute: number,
  timeZone: string,
): number {
  const wait = (minute - minuteOfDay(after, timeZone) + 24 * 60) % (24 * 60);
  const at = Math.floor(after / MINUTE) * MINUTE + wait * MINUTE;
  // By as much as the clocks were changed on the way, that is too late or too early.
  return at - (minuteOfDay(at, timeZone) - minute) * MINUTE;
}

/** When a button that puts a thing aside at now brings it back. */
export function backAt(
  moment: Moment,
  now: number,
  settings: Pick<Settings, "laterHours" | "quietHours" | "timeZone">,
): number {
  if (moment === "later") {
    return now + settings.laterHours * HOUR;
  }
  return nextAt(
    now + (moment === "week" ? WEEK_AWAY : MORNING_AWAY),
    morningOf(settings.quietHours),
    settings.timeZone,
  );
}
