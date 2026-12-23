/**
 * Once a week, what has waited for the maintainer for longer than the days of
 * WAITING_DAYS: a contribution that nobody answered sinks below the topics of a busy
 * week, and nothing brings it up again. A list as that of /open, in one message that
 * notifies, on Monday morning, which is the end of the quiet hours or eight o'clock.
 * Off unless the instance sets the days, and nothing is said when nothing waits so long.
 */
import { morningOf, nextAt } from "./later.ts";
import { list, waiting } from "./open.ts";
import type { Context } from "./pager.ts";

const HOUR = 60 * 60_000;

const DAY = 24 * HOUR;

/** The key of the next Monday morning, in the storage of the Durable Object. */
export const WEEKLY = "weekly";

/** The first Monday morning after a time, in the time zone of the pager. */
export function mondayAfter(
  now: number,
  settings: Pick<Context["settings"], "quietHours" | "timeZone">,
): number {
  const { timeZone } = settings;
  const morning = morningOf(settings.quietHours);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
  });
  let at = nextAt(now + 60_000, morning, timeZone);
  while (weekday.format(at) !== "Mon") {
    // From an hour later on, so that a night in which the clocks change skips no day.
    at = nextAt(at + HOUR, morning, timeZone);
  }
  return at;
}

/**
 * Tell what waits for more than the days of the instance, once its Monday morning has
 * come. The first run after the days were set only notes the next one. The note goes
 * last, so that a message that Telegram refuses comes with the next run. It costs one
 * list and a read of each open thing a week.
 */
export async function tellWeekly(context: Context): Promise<void> {
  const { waitingDays } = context.settings;
  if (waitingDays === undefined) {
    return;
  }
  const next = await context.local.get<number>(WEEKLY);
  const now = context.now();
  if (next !== undefined && now >= next) {
    const items = (await waiting(context)).filter(
      (item) =>
        (item.snoozedUntil === null || item.snoozedUntil <= now) &&
        // A record from before the pager kept when a thing opened is older than that.
        now - (item.openedAt ?? 0) >= waitingDays * DAY,
    );
    if (items.length > 0) {
      const title = context.t("open.week", {
        days: waitingDays,
        count: items.length,
      });
      await context.telegram.send(list(context, title, items), []);
    }
  }
  if (next === undefined || now >= next) {
    await context.local.put(WEEKLY, mondayAfter(now, context.settings));
  }
}
