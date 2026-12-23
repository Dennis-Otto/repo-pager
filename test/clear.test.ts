// /clear: a question first, how many done things still have a topic, and one press
// that deletes their topics, those of ignored things and of earlier versions of a
// release included, and never the topic of a thing that still waits.
import { afterEach, describe, expect, it, vi } from "vitest";

import { CLEAR, MAX_CLEARED } from "../src/clear.ts";
import { SUBREQUESTS } from "../src/deliveries.ts";
import { itemId, keys } from "../src/store.ts";
import { texts } from "../src/texts.ts";
import type { Contribution, Item, Release } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  CHAT,
  json,
  REPO,
  refused,
  START,
  type World,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const t = texts("en");
const BUTTON = [[{ text: "🗑 Delete them", callback_data: CLEAR }]];

const calls = (w: World, method: string) =>
  w.net.telegram(method).map((call) => call.body);

/** The threads of the topics that the pager asked Telegram to delete. */
const deleted = (w: World) =>
  calls(w, "deleteForumTopic").map((body) => body.message_thread_id);

/** Write /clear in the chat, and return the answer. */
async function ask(w: World, thread?: number) {
  const outcome = await handleUpdate(w.context, {
    message: {
      message_id: 500,
      chat: { id: CHAT },
      from: { id: CHAT },
      text: "/clear",
      ...(thread === undefined ? {} : { message_thread_id: thread }),
    },
  });
  expect(outcome).toBe("clear");
  return calls(w, "sendMessage").at(-1);
}

/** Press the button of the answer, and return what the message says then. */
async function press(w: World, message: number | null = 600) {
  await handleUpdate(w.context, {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data: CLEAR,
      ...(message === null ? {} : { message: { message_id: message } }),
    },
  });
  return {
    answer: calls(w, "answerCallbackQuery").at(-1),
    message: calls(w, "editMessageText").at(-1),
  };
}

/** An issue in topic number, done a minute after the one before. */
async function issue(
  w: World,
  number: number,
  over: Partial<Contribution> = {},
): Promise<Contribution> {
  const item: Contribution = {
    id: await itemId(keys.contribution(REPO, number)),
    repo: REPO,
    installation: 9,
    kind: "contribution",
    state: "done",
    number,
    pull: false,
    title: "It breaks",
    url: `https://github.com/${REPO}/issues/${number}`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    messageId: number,
    note: null,
    snoozedUntil: null,
    topic: { thread: number, name: "topic" },
    doneAt: START + number * 60_000,
    ...over,
  };
  await w.context.store.put(item);
  return item;
}

/** An open release in topic 90, whose versions before were done in others. */
async function release(w: World, threads: number[]): Promise<Release> {
  const item: Release = {
    id: await itemId(keys.release(REPO)),
    repo: REPO,
    installation: 9,
    kind: "release",
    state: "ready",
    number: 30,
    version: "1.3.0",
    sha: "abc",
    url: `https://github.com/${REPO}/pull/30`,
    messageId: 90,
    note: null,
    snoozedUntil: null,
    topic: { thread: 90, name: "topic" },
    formers: threads.map((thread) => ({ thread, doneAt: START })),
  };
  await w.context.store.put(item);
  return item;
}

const stored = (w: World, item: Item) => w.context.store.get(item.id);

describe("/clear", () => {
  it("only asks, with how many done things still have a topic", async () => {
    const w = await world();
    await issue(w, 12);
    await issue(w, 13, { state: "ignored" });
    const waiting = { state: "new" } as const;
    const open = await issue(w, 14, waiting);
    delete open.doneAt;
    await w.context.store.put(open);
    expect(await ask(w, 77)).toMatchObject({
      text: t("clear.ask", { count: 2 }),
      message_thread_id: 77,
      reply_markup: { inline_keyboard: BUTTON },
    });
    expect(deleted(w)).toEqual([]);
  });

  it("says so when nothing is left, without a button", async () => {
    const w = await world();
    expect(await ask(w)).toMatchObject({
      text: t("clear.none"),
      reply_markup: { inline_keyboard: [] },
    });
  });

  it("deletes them at one press, the longest done first, and keeps what waits", async () => {
    const w = await world();
    const ignored = await issue(w, 13, { state: "ignored" });
    const done = await issue(w, 12);
    const next = await release(w, [80, 81]);
    // It opened again since the list was written.
    const open = await issue(w, 14, { state: "new" });
    const { answer, message } = await press(w);
    expect(answer).toMatchObject({
      text: "🧹 Topics deleted: 4.",
      show_alert: false,
    });
    expect(message).toMatchObject({
      message_id: 600,
      text: "🧹 Topics deleted: 4.",
      reply_markup: { inline_keyboard: [] },
    });
    expect(deleted(w)).toEqual([80, 81, 12, 13]);
    for (const item of [ignored, done]) {
      expect(await stored(w, item)).toMatchObject({
        topic: null,
        cleared: true,
      });
    }
    const { formers: _formers, ...rest } = next;
    expect(await stored(w, next)).toEqual(rest);
    expect(await stored(w, open)).toEqual(open);
    // A second press finds none left.
    expect((await press(w)).answer?.text).toBe("🧹 Topics deleted: 0.");
  });

  it("deletes the topic of a done release with those of its versions before, at one write", async () => {
    const w = await world();
    const done = await release(w, [80]);
    done.state = "published";
    done.doneAt = START;
    await w.context.store.put(done);
    const put = vi.spyOn(w.context.store, "put");
    expect((await press(w)).answer?.text).toBe("🧹 Topics deleted: 2.");
    expect(put).toHaveBeenCalledTimes(1);
    expect(await stored(w, done)).toMatchObject({ cleared: true });
    expect(await stored(w, done)).not.toHaveProperty("formers");
    // And of one without any before it.
    const { formers: _formers, ...only } = done;
    await w.context.store.put({
      ...only,
      topic: { thread: 91, name: "topic" },
      doneAt: START,
    });
    expect((await press(w)).answer?.text).toBe("🧹 Topics deleted: 1.");
    expect(deleted(w)).toEqual([80, 90, 91]);
  });

  it("offers the rest again when there are more than one press takes", async () => {
    const w = await world();
    w.context.subrequests = () => 0;
    const threads = Array.from(
      { length: MAX_CLEARED + 1 },
      (_, at) => 100 + at,
    );
    const next = await release(w, threads);
    await issue(w, 12);
    const { message } = await press(w);
    expect(message).toMatchObject({
      text: `🧹 Topics deleted: ${MAX_CLEARED}.\nDone things that still have one: 2.`,
      reply_markup: { inline_keyboard: BUTTON },
    });
    expect((await stored(w, next)) as Release).toMatchObject({
      formers: [{ thread: 100 + MAX_CLEARED }],
    });
    expect((await press(w)).answer?.text).toBe("🧹 Topics deleted: 2.");
  });

  it("stays within the calls of a request, those of its answer included", async () => {
    const w = await world();
    await issue(w, 12);
    await issue(w, 13);
    w.context.subrequests = () => SUBREQUESTS - 3 + deleted(w).length;
    const { message } = await press(w);
    expect(deleted(w)).toEqual([12]);
    expect(message?.text).toContain("Done things that still have one: 1.");
  });

  it("stops at a refusal of Telegram, keeps what went, and can go on later", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await world();
    const next = await release(w, [80, 81]);
    const done = await issue(w, 12);
    const telegram = { refuses: 81 };
    w.net.on("POST", /\/deleteForumTopic$/, (call) =>
      call.body.message_thread_id === telegram.refuses
        ? json({ ok: false, error_code: 429, description: "Too Many" }, 429)
        : undefined,
    );
    const { answer, message } = await press(w);
    expect(answer).toMatchObject({ show_alert: true });
    expect(message).toMatchObject({
      text: "🧹 Topics deleted: 1.\n😢 Telegram refused the next one. Try again later.\nDone things that still have one: 2.",
      reply_markup: { inline_keyboard: BUTTON },
    });
    expect(await stored(w, next)).toMatchObject({ formers: [{ thread: 81 }] });
    expect(await stored(w, done)).toEqual(done);
    // The topic of a thing itself, refused, leaves the thing as it is, too.
    telegram.refuses = 12;
    await press(w);
    expect(deleted(w)).toEqual([80, 81, 81, 12]);
    expect(await stored(w, done)).toEqual(done);
  });

  it("answers also when its own message went with a topic, or has none", async () => {
    const w = await world();
    await issue(w, 12);
    w.net.on("POST", /\/editMessageText$/, () =>
      refused("Bad Request: MESSAGE_ID_INVALID"),
    );
    expect((await press(w)).answer?.text).toBe("🧹 Topics deleted: 1.");
    expect((await press(w, null)).answer?.text).toBe("🧹 Topics deleted: 0.");
    expect(calls(w, "editMessageText")).toHaveLength(1);
  });

  it("passes over a record that expired since the list, and one whose topic went", async () => {
    const w = await world();
    const { id } = await issue(w, 12);
    const cleared = await issue(w, 13, { topic: null });
    vi.spyOn(w.context.store, "done").mockResolvedValue([id, "i0", cleared.id]);
    expect((await press(w)).message?.text).toBe("🧹 Topics deleted: 1.");
    expect(deleted(w)).toEqual([12]);
    expect(await stored(w, cleared)).toEqual(cleared);
  });

  it("asks and answers within the 200 characters of a press, in every language", () => {
    for (const language of ["en", "de"] as const) {
      const words = texts(language);
      const longest = [
        words("clear.done", { count: MAX_CLEARED }),
        words("clear.refused"),
        words("clear.left", { left: 1000 }),
      ].join("\n");
      expect(longest.length).toBeLessThanOrEqual(200);
    }
  });
});
