// QUIET_HOURS: the hours in which every message comes silently, in the time zone of
// the pager, and the one message after them that lists what still waits.
import { describe, expect, it } from "vitest";

import { Memory } from "../src/context.ts";
import { apply } from "../src/pager.ts";
import {
  cameIn,
  isQuiet,
  MAX_NOTED,
  minuteOfDay,
  NIGHT,
  type Night,
  noteQuiet,
  quietHoursOf,
} from "../src/quiet-hours.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Signal } from "../src/signals.ts";
import { handleUpdate } from "../src/updates.ts";
import { CHAT, REPO, type World, withTopics, world } from "./helpers.ts";

const HOUR = 60 * 60 * 1000;
/** 23:00 in Berlin, in winter time. */
const NIGHTFALL = Date.parse("2026-11-04T22:00:00Z");
const HOURS = { from: 22 * 60, to: 7 * 60 };

function issue(number: number): Signal {
  return {
    type: "contribution",
    repo: REPO,
    installation: 9,
    number,
    pull: false,
    title: `Issue ${number}`,
    url: `https://github.com/${REPO}/issues/${number}`,
    author: "octocat",
  };
}

async function atNight(topics = true): Promise<World> {
  const w = await world({
    quietHours: HOURS,
    timeZone: "Europe/Berlin",
    userToken: null,
  });
  if (topics) {
    withTopics(w.net);
  }
  w.clock.now = NIGHTFALL;
  return w;
}

/** The texts of the messages sent since the last look, each with whether it notifies. */
function sent(w: World): [string, boolean][] {
  const calls = w.net.telegram("sendMessage");
  w.net.calls = [];
  return calls.map((call) => [
    String(call.body.text).split("\n")[0] ?? "",
    call.body.disable_notification !== true,
  ]);
}

describe("the hours of QUIET_HOURS", () => {
  it("are two times of the day, none when it is empty", () => {
    expect(quietHoursOf(undefined)).toBeNull();
    expect(quietHoursOf("  ")).toBeNull();
    expect(quietHoursOf("22:00-07:00")).toEqual(HOURS);
    expect(quietHoursOf(" 22 – 7 ")).toEqual(HOURS);
    expect(quietHoursOf("0:30-24:00")).toEqual({ from: 30, to: 0 });
    for (const wrong of [
      "22:00",
      "22:00-",
      "-7",
      "22-7-9",
      "22:60-7",
      "25-7",
      "24:30-7",
      "7-7",
      "0-24",
      "10pm-7am",
      "at night",
    ]) {
      expect(quietHoursOf(wrong), wrong).toBeUndefined();
    }
  });

  it("follow the clock of the time zone, over midnight and in summer time", () => {
    const at = (time: string) => Date.parse(time);
    expect(minuteOfDay(at("2026-07-01T22:05:00Z"), "Europe/Berlin")).toBe(5);
    const quiet = (time: string, hours = HOURS) =>
      isQuiet(hours, at(time), "Europe/Berlin");
    // 21:59 and 22:00, 06:59 and 07:00 in winter, and the same in summer.
    expect(quiet("2026-11-04T20:59:00Z")).toBe(false);
    expect(quiet("2026-11-04T21:00:00Z")).toBe(true);
    expect(quiet("2026-11-05T05:59:00Z")).toBe(true);
    expect(quiet("2026-11-05T06:00:00Z")).toBe(false);
    expect(quiet("2026-07-01T19:59:00Z")).toBe(false);
    expect(quiet("2026-07-01T20:00:00Z")).toBe(true);
    // Within one day.
    const noon = { from: 12 * 60, to: 14 * 60 };
    expect(quiet("2026-11-04T10:59:00Z", noon)).toBe(false);
    expect(quiet("2026-11-04T11:00:00Z", noon)).toBe(true);
    expect(quiet("2026-11-04T13:00:00Z", noon)).toBe(false);
    expect(isQuiet(undefined, at("2026-11-04T23:00:00Z"), "UTC")).toBe(false);
  });

  it("keep the newest of what came, each once", async () => {
    const local = new Memory();
    for (let message = 1; message <= MAX_NOTED + 1; message += 1) {
      await noteQuiet(local, { message, thread: null });
    }
    await noteQuiet(local, { message: 5, thread: 900 });
    await noteQuiet(local, { message: 6, thread: 900 });
    const night = (await local.get<Night>(NIGHT)) as Night;
    expect(night.messages).toHaveLength(MAX_NOTED);
    expect(night.messages.slice(-2)).toEqual([5, 6]);
    expect(night.messages[0]).toBe(2);
    expect(night.threads).toEqual([900]);
  });
});

describe("a message in the quiet hours", () => {
  it("comes silently, and once more as a line of one message after them", async () => {
    const w = await atNight();
    await apply(w.context, issue(12));
    await apply(w.context, issue(2));
    await apply(w.context, issue(3));
    expect(sent(w)).toEqual([
      [expect.stringContaining("New issue"), false],
      [expect.stringContaining("New issue"), false],
      [expect.stringContaining("New issue"), false],
    ]);
    // One of them was closed in the night, and one was seen and put aside.
    await apply(w.context, {
      type: "contribution-done",
      repo: REPO,
      installation: 9,
      number: 3,
      reason: "closed",
    });
    const ids = await w.context.store.unclosed();
    const items = await Promise.all(ids.map((id) => w.context.store.get(id)));
    const second = items.find(
      (item) => item?.kind === "contribution" && item.number === 2,
    );
    w.clock.now = NIGHTFALL + 7 * HOUR;
    await handleUpdate(w.context, {
      callback_query: {
        id: "1",
        from: { id: CHAT },
        data: `later:${second?.id}`,
      },
    });
    // Still quiet: a run of the schedule says nothing.
    await runSchedule(w.context);
    expect(sent(w)).toEqual([]);

    w.clock.now = NIGHTFALL + 8 * HOUR;
    await runSchedule(w.context);
    const [morning] = w.net.telegram("sendMessage");
    expect(morning?.body.disable_notification).toBeUndefined();
    expect(morning?.body.text).toBe(
      [
        "🌅 <b>Came in your quiet hours, and still waits for you: 1</b>",
        "",
        `<b><a href="https://github.com/${REPO}">${REPO}</a></b>`,
        `<a href="https://github.com/${REPO}/issues/12">🙋 demo#12 Issue 12</a>`,
      ].join("\n"),
    );
    // Once, and what comes by day notifies.
    sent(w);
    w.clock.now += HOUR / 4;
    await runSchedule(w.context);
    expect(sent(w)).toEqual([]);
    await apply(w.context, issue(20));
    expect(sent(w)).toEqual([[expect.stringContaining("New issue"), true]]);
  });

  it("ends without a word when nothing is left, and names no older thing", async () => {
    const w = await atNight(false);
    w.clock.now = NIGHTFALL - 3 * HOUR;
    await apply(w.context, issue(1));
    w.clock.now = NIGHTFALL;
    await apply(w.context, issue(2));
    await apply(w.context, {
      type: "contribution-done",
      repo: REPO,
      installation: 9,
      number: 2,
      reason: "closed",
    });
    expect(await w.context.local.get(NIGHT)).toEqual({
      messages: [101],
      threads: [],
    });
    sent(w);
    w.clock.now = NIGHTFALL + 8 * HOUR;
    await runSchedule(w.context);
    expect(sent(w)).toEqual([]);
    expect(await w.context.local.get(NIGHT)).toBeNull();
  });

  it("names a thing of before whose news came in its topic", async () => {
    const w = await atNight();
    w.clock.now = NIGHTFALL - 3 * HOUR;
    await apply(w.context, issue(1));
    w.clock.now = NIGHTFALL;
    await apply(w.context, {
      type: "comment",
      repo: REPO,
      installation: 9,
      number: 1,
      pull: false,
      title: "Issue 1",
      url: `https://github.com/${REPO}/issues/1#issuecomment-5`,
      author: "hubot",
      comment: 5,
    });
    sent(w);
    w.clock.now = NIGHTFALL + 8 * HOUR;
    await runSchedule(w.context);
    expect(sent(w)).toEqual([
      ["🌅 <b>Came in your quiet hours, and still waits for you: 1</b>", true],
    ]);
  });

  it("is an answer to the maintainer, which is silent and no news", async () => {
    const w = await atNight();
    await handleUpdate(w.context, {
      message: {
        message_id: 1,
        chat: { id: CHAT },
        from: { id: CHAT },
        text: "/open",
      },
    });
    expect(sent(w)).toEqual([
      [expect.stringContaining("Nothing waits"), false],
    ]);
    expect(await w.context.local.get(NIGHT)).toBeUndefined();
  });

  it("is an album, which notes the message that it answers", async () => {
    const w = await atNight();
    const photo = {
      bytes: new Uint8Array([1]),
      type: "image/png" as const,
      caption: "a",
    };
    await w.context.telegram.album([photo], 900, 7, false);
    await w.context.telegram.album([photo], 901, 8, true);
    await w.context.telegram.album([photo], 902, null, false);
    expect(
      w.net.telegram("sendPhoto").map((call) => call.body.disable_notification),
    ).toEqual(["true", "true", "true"]);
    expect(await w.context.local.get(NIGHT)).toEqual({
      messages: [7],
      threads: [900],
    });
  });

  it("belongs to a thing by its message or its topic alone", () => {
    const night: Night = { messages: [7], threads: [900] };
    const thing = { messageId: null, topic: null };
    const came = (extra: object) =>
      cameIn(night, { ...thing, ...extra } as Parameters<typeof cameIn>[1]);
    expect(came({})).toBe(false);
    expect(came({ messageId: 7 })).toBe(true);
    expect(came({ messageId: 8, topic: { thread: 901, name: "x" } })).toBe(
      false,
    );
    expect(came({ messageId: 8, topic: { thread: 900, name: "x" } })).toBe(
      true,
    );
  });
});
