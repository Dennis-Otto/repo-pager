// WAITING_DAYS: once a week, on Monday morning, one message with what has waited for
// the maintainer for longer than so many days.
import { describe, expect, it, vi } from "vitest";

import { show } from "../src/pager.ts";
import { runSchedule } from "../src/schedule.ts";
import { waitingDaysOf } from "../src/settings.ts";
import type { Contribution, Item } from "../src/things.ts";
import { mondayAfter, WEEKLY } from "../src/weekly.ts";
import { base, START, type World, world } from "./helpers.ts";

const DAY = 24 * 60 * 60_000;
const day = (text: string) => Date.parse(text);

describe("the days of WAITING_DAYS", () => {
  it("are none when empty, a whole number from 1 to 90, or wrong", () => {
    expect(waitingDaysOf(undefined)).toBeNull();
    expect(waitingDaysOf(" ")).toBeNull();
    expect(waitingDaysOf("7")).toBe(7);
    expect(waitingDaysOf("90")).toBe(90);
    for (const wrong of ["0", "91", "1.5", "-1", "a week"]) {
      expect(waitingDaysOf(wrong), wrong).toBeUndefined();
    }
  });
});

describe("the Monday morning", () => {
  it("is eight o'clock, or the end of the quiet hours, in the time zone of the pager", () => {
    const berlin = { timeZone: "Europe/Berlin" };
    // 2026-11-04 is a Wednesday.
    expect(mondayAfter(START, berlin)).toBe(day("2026-11-09T07:00:00Z"));
    expect(
      mondayAfter(START, { ...berlin, quietHours: { from: 1320, to: 390 } }),
    ).toBe(day("2026-11-09T05:30:00Z"));
    // On the Monday itself, the next one; and over the change of the clocks on a Sunday.
    expect(mondayAfter(day("2026-11-09T07:00:00Z"), berlin)).toBe(
      day("2026-11-16T07:00:00Z"),
    );
    expect(mondayAfter(day("2027-03-27T12:00:00Z"), berlin)).toBe(
      day("2027-03-29T06:00:00Z"),
    );
  });
});

describe("what waits for long", () => {
  const issue = (number: number, over: Partial<Contribution> = {}): Item => ({
    ...base(`i00000000000000${number}`),
    kind: "contribution",
    state: "new",
    number,
    pull: false,
    title: `Issue ${number}`,
    url: `https://github.com/Dennis-Otto/demo/issues/${number}`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    messageId: null,
    ...over,
  });
  const told = (w: World) =>
    w.net
      .telegram("sendMessage")
      .map(({ body }) => String(body.text))
      .filter((text) => text.startsWith("📅"));

  it("comes once a week in one message that notifies, and never what is young, put aside or done", async () => {
    const w = await world({ waitingDays: 3 });
    await runSchedule(w.context);
    expect(await w.context.local.get(WEEKLY)).toBe(day("2026-11-09T08:00:00Z"));
    await show(w.context, issue(1));
    await show(w.context, issue(2));
    // A record from before the pager kept when it opened.
    await w.context.store.put(issue(3, { messageId: 7 }));
    await show(w.context, issue(4, { snoozedUntil: START + 30 * DAY }));
    await show(w.context, issue(5, { state: "done" }));
    w.clock.now = day("2026-11-08T12:00:00Z");
    await show(w.context, issue(6));
    const second = (await w.context.store.get(issue(2).id)) as Item;
    expect(second).toMatchObject({ openedAt: START });
    await show(w.context, { ...second, state: "done" } as Item);
    expect(await w.context.store.get(second.id)).not.toHaveProperty("openedAt");
    expect(told(w)).toEqual([]);

    w.clock.now = day("2026-11-09T08:00:00Z");
    await runSchedule(w.context);
    await runSchedule(w.context);
    expect(told(w)).toHaveLength(1);
    expect(told(w)[0]).toContain("Waiting for you for more than 3 days: 2");
    expect(told(w)[0]).toContain("Issue 1");
    expect(told(w)[0]).toContain("Issue 3");
    expect(w.net.telegram("sendMessage").at(-1)?.body).not.toHaveProperty(
      "disable_notification",
    );
    expect(await w.context.local.get(WEEKLY)).toBe(day("2026-11-16T08:00:00Z"));
  });

  it("says nothing when nothing waits so long, and nothing at all without the setting", async () => {
    const w = await world({ waitingDays: 90 });
    await w.context.local.put(WEEKLY, START);
    await show(w.context, issue(1));
    await runSchedule(w.context);
    expect(told(w)).toEqual([]);
    expect(await w.context.local.get(WEEKLY)).toBeGreaterThan(START);
    const off = await world();
    const listed = vi.spyOn(off.context.store, "unclosed");
    await runSchedule(off.context);
    expect(listed).not.toHaveBeenCalled();
    expect(await off.context.local.get(WEEKLY)).toBeUndefined();
  });
});
