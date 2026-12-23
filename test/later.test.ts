// ⏰ Later and the moments that its press adds: the next morning, which is the end of
// the quiet hours or eight o'clock, and a week, each in the time zone of the pager,
// also over a night in which its clocks change.
import { describe, expect, it } from "vitest";

import { allowed, keyboard } from "../src/buttons.ts";
import {
  backAt,
  MORNING,
  MORNING_AWAY,
  morningOf,
  nextAt,
  WEEK_AWAY,
} from "../src/later.ts";
import { runSchedule } from "../src/schedule.ts";
import { LANGUAGES, texts } from "../src/texts.ts";
import type { Contribution, Item, Release } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import { base, CHAT, REPO, START, type World, world } from "./helpers.ts";

const ID = "i0123456789abcde";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const BERLIN = "Europe/Berlin";

const issue: Contribution = {
  ...base(ID),
  kind: "contribution",
  state: "new",
  number: 12,
  pull: false,
  title: "It breaks",
  url: `https://github.com/${REPO}/issues/12`,
  author: "octocat",
  draft: null,
  draftVersion: 0,
};

/** A moment in the time zone of the test, without its zone. */
const moment = (at: number) =>
  texts("en", BERLIN).time(at).replace(/ \S+$/, "");

describe("the morning", () => {
  it("is the end of the quiet hours, or eight o'clock", () => {
    expect(morningOf(undefined)).toBe(MORNING);
    expect(morningOf({ from: 22 * 60, to: 6 * 60 + 30 })).toBe(6 * 60 + 30);
    expect(morningOf({ from: 22 * 60, to: 4 * 60 })).toBe(4 * 60);
    expect(morningOf({ from: 0, to: 12 * 60 })).toBe(12 * 60);
    // A night shift, a nap and a late evening end at no morning.
    expect(morningOf({ from: 8 * 60, to: 16 * 60 })).toBe(MORNING);
    expect(morningOf({ from: 12 * 60, to: 13 * 60 })).toBe(MORNING);
    expect(morningOf({ from: 20 * 60, to: 0 })).toBe(MORNING);
  });

  it("is the next one, unless that is only hours away", () => {
    const next = (now: string) =>
      moment(
        backAt("morning", Date.parse(now), { laterHours: 4, timeZone: BERLIN }),
      );
    // Three in the afternoon, and half past one at night, in Berlin.
    expect(next("2026-11-04T14:00:00Z")).toBe("2026-11-05 at 08:00");
    expect(next("2026-11-05T00:30:59Z")).toBe("2026-11-05 at 08:00");
    // At five it is still this morning, a minute later the next.
    expect(next("2026-11-05T04:00:00Z")).toBe("2026-11-05 at 08:00");
    expect(next("2026-11-05T04:01:00Z")).toBe("2026-11-06 at 08:00");
  });

  it("comes at its time also when the clocks change in the night before", () => {
    const at = (after: string) =>
      new Date(nextAt(Date.parse(after), MORNING, BERLIN)).toISOString();
    expect(at("2027-03-27T20:00:00Z")).toBe("2027-03-28T06:00:00.000Z");
    expect(at("2026-10-24T20:00:00Z")).toBe("2026-10-25T07:00:00.000Z");
    // Any other night.
    expect(at("2026-11-04T20:00:00Z")).toBe("2026-11-05T07:00:00.000Z");
  });

  it("is within its bounds at any hour of a year, in time zones around the world", () => {
    const zones = ["UTC", BERLIN, "America/New_York", "Australia/Lord_Howe"];
    for (const timeZone of [...zones, "Asia/Kathmandu"]) {
      const settings = { laterHours: 4, timeZone };
      const { time } = texts("en", timeZone);
      for (let hour = 0; hour < 366 * 24; hour += 47) {
        const now = START + hour * HOUR + 17 * 60_000;
        const morning = backAt("morning", now, settings);
        const week = backAt("week", now, settings);
        for (const at of [morning, week]) {
          expect(time(at)).toContain(" at 08:00 ");
        }
        expect(morning - now).toBeGreaterThanOrEqual(MORNING_AWAY);
        expect(morning - now).toBeLessThanOrEqual(MORNING_AWAY + DAY + HOUR);
        expect(week - now).toBeGreaterThanOrEqual(WEEK_AWAY);
        expect(week - now).toBeLessThanOrEqual(WEEK_AWAY + DAY + HOUR);
      }
    }
  });
});

/** Press a button of the thing's own message. */
async function press(w: World, action: string) {
  await handleUpdate(w.context, {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data: `${action}:${ID}`,
      message: { message_id: 7 },
    },
  });
  return w.net.telegram("answerCallbackQuery").at(-1)?.body;
}

/** The labels of the buttons that the thing's message shows now. */
const labels = (w: World): string[][] =>
  w.net
    .telegram("editMessageText")
    .at(-1)
    ?.body.reply_markup.inline_keyboard.map((row: { text: string }[]) =>
      row.map((button) => button.text),
    );

describe("the moments below a thing that is put aside", () => {
  it("come with the press of ⏰ Later, in a row of their own, and bring it back at theirs", async () => {
    const w = await world({
      timeZone: BERLIN,
      quietHours: { from: 22 * 60, to: 7 * 60 },
    });
    await w.context.store.put(issue);
    expect(allowed(issue)).not.toContain("morning");
    expect((await press(w, "later"))?.text).toBe("Back in 4 h.");
    const own = [
      ["✍️ Draft a reply", "🤖 Assistant again"],
      ["⏰ Later", "✖ Ignore"],
    ];
    const moments = ["⏰ In the morning", "⏰ In a week"];
    expect(labels(w)).toEqual([...own, moments]);
    // Nine in the morning in Berlin: the next one, at the end of the quiet hours.
    expect(await press(w, "morning")).toMatchObject({
      text: "⏰ Back on 2026-11-05 at 07:00 GMT+1.",
      show_alert: false,
    });
    expect(await press(w, "week")).toMatchObject({
      text: "⏰ Back on 2026-11-11 at 07:00 GMT+1.",
    });
    expect(w.net.telegram("editMessageText").at(-1)?.body.text).toContain(
      "⏰ Back on 2026-11-11 at 07:00 GMT+1.",
    );
    expect(labels(w)).toEqual([...own, moments]);
    // And the hours again, for a slip.
    await press(w, "later");
    const until = Date.parse("2026-11-04T12:00:00Z");
    expect((await w.context.store.get(ID))?.snoozedUntil).toBe(until);
    w.clock.now = until;
    expect(await runSchedule(w.context)).toEqual([ID]);
    const back = (await w.context.store.get(ID)) as Item;
    expect(keyboard(back, texts("en")).flat()).toHaveLength(4);
  });

  it("are refused on a thing that isn't put aside, or no longer waits", async () => {
    const w = await world();
    await w.context.store.put(issue);
    expect((await press(w, "week"))?.text).toBe(texts("en")("answer.outdated"));
    await w.context.store.put({ ...issue, state: "sent" });
    expect((await press(w, "morning"))?.text).toContain("✅ Sent.");
    expect((await w.context.store.get(ID))?.snoozedUntil).toBeNull();
  });

  it("keep a row of their own below an odd number of buttons, in every language", () => {
    const release: Release = {
      ...base(ID),
      kind: "release",
      state: "ready",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
      snoozedUntil: START,
    };
    for (const language of LANGUAGES) {
      const t = texts(language);
      expect(
        keyboard(release, t).map((row) => row.map((button) => button.text)),
      ).toEqual([
        [t("button.merge"), t("button.later")],
        [t("button.ignore")],
        [t("button.morning"), t("button.week")],
      ]);
    }
    // A discussion and a workflow have no ⏰ Later, so neither has its moments.
    expect(
      allowed({ ...issue, discussion: { node: "D_1" }, snoozedUntil: START }),
    ).not.toContain("week");
  });
});
