// 🗑 Delete topic deletes the topic in which it was pressed, whatever became of its
// thing since: a release that went on to its next version, a thing that the pager
// forgot, one whose topic Telegram lost, or a workflow that failed again and waits
// unseen. Only the topic of a thing that is open again stays, and a press that is
// refused says why, and leaves the message with the buttons that act now.
import { afterEach, describe, expect, it, vi } from "vitest";

import { keyboard } from "../src/buttons.ts";
import { apply, show } from "../src/pager.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Settings } from "../src/settings.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import type { Keyboard } from "../src/telegram.ts";
import { LANGUAGES, texts } from "../src/texts.ts";
import type { Contribution, Item, Release, Workflow } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import { RELAPSE_WAIT } from "../src/workflows.ts";
import {
  CHAT,
  DELETE_TOPIC,
  json,
  type Net,
  REPO,
  refused,
  START,
  type World,
  withDeletedTopic,
  withLostThread,
  withTopics,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const t = texts("en");
const HOUR = 60 * 60 * 1000;
const at = { repo: REPO, installation: 9 };

/** A chat with topics, whose first is 900, on an instance with these settings. */
async function chat(overrides: Partial<Settings> = {}): Promise<World> {
  const w = await world(overrides);
  withTopics(w.net);
  w.context.subrequests = () => 0;
  return w;
}

/** The bodies of the calls of a method of the Bot API. */
const calls = (w: World, method: string) =>
  w.net.telegram(method).map((call) => call.body);

/** The threads of the topics that the pager asked Telegram to delete. */
const deleted = (w: World) =>
  calls(w, "deleteForumTopic").map((body) => body.message_thread_id);

/** Where a button is pressed: its message, the topic that Telegram names, and its keyboard. */
interface Where {
  message?: number;
  thread?: number;
  buttons?: Keyboard;
}

/** Press a button, as the maintainer does; returns the text of its answer. */
async function press(
  w: World,
  data: string,
  { message = 100, thread, buttons }: Where = {},
): Promise<string> {
  await handleUpdate(w.context, {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data,
      message: {
        message_id: message,
        ...(thread === undefined ? {} : { message_thread_id: thread }),
        ...(buttons === undefined
          ? {}
          : { reply_markup: { inline_keyboard: buttons } }),
      },
    },
  });
  return calls(w, "answerCallbackQuery").at(-1)?.text;
}

/** Telegram refuses to delete a topic, until it is told otherwise. */
function refusing(net: Net): { refuses: boolean } {
  const telegram = { refuses: true };
  net.on("POST", /\/deleteForumTopic$/, () =>
    telegram.refuses
      ? json(
          {
            ok: false,
            error_code: 429,
            description: "Too Many Requests: retry after 30",
          },
          429,
        )
      : undefined,
  );
  return telegram;
}

const releaseId = () => itemId(keys.release(REPO));
const release = async (w: World) =>
  (await w.context.store.get(await releaseId())) as Release;

/** The release pull request of a version is ready. */
async function ready(w: World, version: string) {
  w.net.on("GET", `/repos/${REPO}/pulls/30`, () =>
    json({
      number: 30,
      state: "open",
      title: `chore: release ${version}`,
      draft: false,
      mergeable_state: "clean",
      html_url: `https://github.com/${REPO}/pull/30`,
      head: { ref: "release-please--branches--main", sha: version },
      base: { ref: "main", repo: { default_branch: "main" } },
    }),
  );
  expect(
    await apply(w.context, { ...at, type: "release-check", numbers: [30] }),
  ).toBe("#30 ready");
}

/** The release pull request merged, and its version published. */
async function published(w: World, version: string) {
  await apply(w.context, { ...at, type: "release-merged", number: 30 });
  await apply(w.context, { ...at, type: "release-published", tag: version });
}

/** A version published in topic 900 as message 100, and the next one ready in 901. */
async function nextVersion(overrides: Partial<Settings> = {}): Promise<World> {
  const w = await chat(overrides);
  await ready(w, "1.10.16");
  await published(w, "1.10.16");
  await ready(w, "1.11.0");
  expect((await release(w)).topic?.thread).toBe(901);
  return w;
}

describe("🗑 in the topic of an earlier version of a release", () => {
  it("deletes that topic while the next version waits, on an instance that keeps its done topics and on one that clears them", async () => {
    for (const doneTopicHours of [null, 24]) {
      const w = await nextVersion({ doneTopicHours });
      const before = await release(w);
      expect(await press(w, `delete:${before.id}`, { thread: 900 })).toBe(
        "Topic deleted.",
      );
      expect(deleted(w)).toEqual([900]);
      // The next version stays as it is, and only forgets the topic before it.
      const { formers: _formers, ...rest } = before;
      expect(await release(w)).toEqual(rest);
      // The message of the button went with its topic: nothing to clear.
      expect(calls(w, "editMessageReplyMarkup")).toEqual([]);
    }
  });

  it("deletes that topic, not the one of the next version, once that is published as well", async () => {
    const w = await nextVersion();
    await published(w, "1.11.0");
    const { id } = await release(w);
    expect(await press(w, `delete:${id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(deleted(w)).toEqual([900]);
    expect(await release(w)).toMatchObject({
      state: "published",
      topic: { thread: 901 },
    });
    expect(await press(w, `delete:${id}`, { message: 101, thread: 901 })).toBe(
      "Topic deleted.",
    );
    expect(deleted(w)).toEqual([900, 901]);
    expect(await release(w)).toMatchObject({ topic: null, cleared: true });
  });

  it("answers a second press the same way, and writes nothing for it", async () => {
    const w = await nextVersion({ doneTopicHours: 24 });
    const { id } = await release(w);
    await press(w, `delete:${id}`, { thread: 900 });
    w.net.on("POST", /\/deleteForumTopic$/, () =>
      refused("Bad Request: TOPIC_ID_INVALID"),
    );
    const put = vi.spyOn(w.context.store, "put");
    expect(await press(w, `delete:${id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(put).not.toHaveBeenCalled();
    expect((await release(w)).topic?.thread).toBe(901);
  });

  it("goes together with the schedule, whichever comes first", async () => {
    // The press first: the schedule finds nothing more to delete.
    const pressed = await nextVersion({ doneTopicHours: 1 });
    const { id } = await release(pressed);
    await press(pressed, `delete:${id}`, { thread: 900 });
    pressed.clock.now = START + HOUR;
    await runSchedule(pressed.context);
    expect(deleted(pressed)).toEqual([900]);
    // The schedule first: the press finds the topic gone, and says so.
    const scheduled = await nextVersion({ doneTopicHours: 1 });
    scheduled.clock.now = START + HOUR;
    await runSchedule(scheduled.context);
    expect(deleted(scheduled)).toEqual([900]);
    scheduled.net.on("POST", /\/deleteForumTopic$/, () =>
      refused("Bad Request: TOPIC_ID_INVALID"),
    );
    expect(await press(scheduled, `delete:${id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(await release(scheduled)).toMatchObject({
      state: "ready",
      topic: { thread: 901 },
    });
  });

  it("keeps the topic, its button and the record when Telegram refuses, so that the next press works", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await nextVersion({ doneTopicHours: 24 });
    const telegram = refusing(w.net);
    const before = await release(w);
    expect(await press(w, `delete:${before.id}`, { thread: 900 })).toBe(
      "😢 Telegram didn't delete the topic. Try again later.",
    );
    expect(calls(w, "answerCallbackQuery").at(-1)?.show_alert).toBe(true);
    expect(await release(w)).toEqual(before);
    expect(calls(w, "editMessageReplyMarkup")).toEqual([]);
    telegram.refuses = false;
    expect(await press(w, `delete:${before.id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(await release(w)).not.toHaveProperty("formers");
  });

  it("keeps the other topics that wait for the schedule", async () => {
    const w = await nextVersion({ doneTopicHours: 24 });
    await published(w, "1.11.0");
    await ready(w, "1.12.0");
    const { id } = await release(w);
    await press(w, `delete:${id}`, { message: 101, thread: 901 });
    expect(deleted(w)).toEqual([901]);
    expect((await release(w)).formers).toEqual([
      { thread: 900, doneAt: START },
    ]);
  });
});

describe("🗑 in the topic of a thing that the pager forgot", () => {
  it("deletes the topic, and keeps it with its button when Telegram refuses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await chat();
    const data = `delete:${await itemId(keys.report("lost"))}`;
    const telegram = refusing(w.net);
    expect(await press(w, data, { thread: 900 })).toBe(t("answer.notDeleted"));
    expect(calls(w, "editMessageReplyMarkup")).toEqual([]);
    telegram.refuses = false;
    expect(await press(w, data, { thread: 900 })).toBe("Topic deleted.");
    expect(deleted(w)).toEqual([900, 900]);
  });

  it("says how to delete a topic by hand that Telegram doesn't name, and takes the button away", async () => {
    // As for a message so old that Telegram hands the bot only its id.
    const w = await chat();
    const data = `delete:${await itemId(keys.report("lost"))}`;
    expect(await press(w, data)).toBe(t("answer.topicUnknown"));
    expect(deleted(w)).toEqual([]);
    expect(calls(w, "editMessageReplyMarkup")).toHaveLength(1);
  });

  it("stays under the message when another of its buttons finds the thing gone", async () => {
    const w = await chat();
    const id = await itemId(keys.contribution(REPO, 12));
    const remove = { text: "🗑 Delete topic", callback_data: `delete:${id}` };
    expect(
      await press(w, `restore:${id}`, {
        thread: 900,
        buttons: [
          [{ text: "↩️ Bring back", callback_data: `restore:${id}` }, remove],
        ],
      }),
    ).toBe(t("answer.gone"));
    expect(calls(w, "editMessageReplyMarkup")).toEqual([
      {
        chat_id: CHAT,
        message_id: 100,
        reply_markup: { inline_keyboard: [[remove]] },
      },
    ]);
  });
});

function issue(over: Partial<Contribution> = {}): Contribution {
  return {
    id: "i0123456789abcde",
    ...at,
    kind: "contribution",
    state: "done",
    number: 12,
    pull: false,
    title: "It breaks",
    url: `https://github.com/${REPO}/issues/12`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    messageId: 100,
    note: null,
    snoozedUntil: null,
    topic: { thread: 900, name: "✅ 🙋 demo#12 It breaks" },
    ...over,
  };
}

describe("🗑 of a thing that opened again", () => {
  it("is refused in the topic of the open thing, with the reason, and its old message loses it", async () => {
    const w = await chat();
    const item = issue({
      state: "new",
      messageId: 105,
      topic: { thread: 900, name: "🙋 demo#12 It breaks" },
    });
    await w.context.store.put(item);
    expect(
      await press(w, `delete:${item.id}`, {
        thread: 900,
        buttons: DELETE_TOPIC as Keyboard,
      }),
    ).toBe(t("answer.topicOpen"));
    expect(deleted(w)).toEqual([]);
    expect(await w.context.store.get(item.id)).toEqual(item);
    expect(calls(w, "editMessageReplyMarkup")).toEqual([
      {
        chat_id: CHAT,
        message_id: 100,
        reply_markup: { inline_keyboard: [] },
      },
    ]);
  });

  it("shows the thing as it is now when its own message still offered it", async () => {
    const w = await chat();
    const item = issue({ state: "new" });
    await w.context.store.put(item);
    // Telegram names no topic: the thing's own message is in its own.
    expect(await press(w, `delete:${item.id}`)).toBe(t("answer.topicOpen"));
    expect(calls(w, "editMessageText")).toMatchObject([
      {
        message_id: 100,
        reply_markup: { inline_keyboard: keyboard(item, t) },
      },
    ]);
  });

  it("deletes a topic that the thing left, since Telegram didn't find it for a new message", async () => {
    const w = await chat();
    const item = issue({
      state: "new",
      messageId: 105,
      topic: { thread: 901, name: "🙋 demo#12 It breaks" },
    });
    await w.context.store.put(item);
    expect(await press(w, `delete:${item.id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(deleted(w)).toEqual([900]);
    expect(await w.context.store.get(item.id)).toEqual(item);
  });

  it("deletes the topic of an alarm that is green again, by its new message and by its old one", async () => {
    const failing: Signal = {
      ...at,
      type: "failing",
      key: "check:lint",
      label: { key: "entry.bot", values: { title: "Lint fails" } },
      url: `https://github.com/${REPO}/actions/runs/1`,
    };
    const recovered: Signal = { ...at, type: "recovered", key: "check:lint" };
    const w = await chat();
    for (const signal of [failing, recovered, failing]) {
      await apply(w.context, signal);
    }
    const id = await itemId(keys.alarm(REPO));
    // Message 100 says that it was green, 101 that it fails again, in one topic.
    expect(await press(w, `delete:${id}`, { thread: 900 })).toBe(
      t("answer.topicOpen"),
    );
    await apply(w.context, recovered);
    expect(await press(w, `delete:${id}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(deleted(w)).toEqual([900]);
    expect(await w.context.store.get(id)).toMatchObject({ cleared: true });
  });
});

describe("the topic of a workflow that fails again and waits unseen for its rerun", () => {
  const PATH = ".github/workflows/ci.yml";
  const id = () => itemId(keys.workflow(REPO, PATH));
  const workflow = async (w: World) =>
    (await w.context.store.get(await id())) as Workflow;

  function run(over: { run: number; attempt?: number; failed: boolean }) {
    return {
      ...at,
      type: "workflow",
      path: PATH,
      name: "CI",
      branch: "main",
      url: `https://github.com/${REPO}/actions/runs/${over.run}`,
      attempt: 1,
      ...over,
    } as Signal;
  }

  /** CI failed twice and passed, in topic 900, and failed again just now. */
  async function waiting(overrides: Partial<Settings> = {}): Promise<World> {
    const w = await chat(overrides);
    await apply(w.context, run({ run: 1, attempt: 2, failed: true }));
    await apply(w.context, run({ run: 2, failed: false }));
    expect(calls(w, "editMessageText").at(-1)?.reply_markup).toEqual({
      inline_keyboard: DELETE_TOPIC,
    });
    await apply(w.context, run({ run: 3, failed: true }));
    expect((await workflow(w)).state).toBe("waiting");
    return w;
  }

  it("goes with 🗑, as its message says that it is green, and a failure that stays opens a new one", async () => {
    const w = await waiting();
    expect(await press(w, `delete:${await id()}`, { thread: 900 })).toBe(
      "Topic deleted.",
    );
    expect(deleted(w)).toEqual([900]);
    expect(await workflow(w)).toMatchObject({ state: "waiting", topic: null });
    // It was green a moment ago, so it gets an hour.
    w.clock.now = START + RELAPSE_WAIT;
    await runSchedule(w.context);
    expect(await workflow(w)).toMatchObject({
      state: "failing",
      topic: { thread: 901 },
    });
    expect(await workflow(w)).not.toHaveProperty("cleared");
  });

  it("still goes after the hours of the instance when the rerun passes unseen", async () => {
    const w = await waiting({ doneTopicHours: 1 });
    await apply(w.context, run({ run: 3, attempt: 2, failed: false }));
    expect(await workflow(w)).toMatchObject({ state: "recovered" });
    w.clock.now = START + HOUR;
    await runSchedule(w.context);
    expect(deleted(w)).toEqual([900]);
  });

  it("goes after the hours of the instance also while it waits", async () => {
    const w = await waiting({ doneTopicHours: 0 });
    w.clock.now = START + 1;
    await runSchedule(w.context);
    expect(deleted(w)).toEqual([900]);
    expect(await workflow(w)).toMatchObject({ state: "waiting", topic: null });
  });
});

describe("a message without a topic", () => {
  it("offers no 🗑 once Telegram keeps a done thing out of its topic", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await world();
    withDeletedTopic(w.net, 900, [100]);
    const item = issue();
    await show(w.context, item);
    expect(item).toMatchObject({ topic: null, messageId: 100 });
    expect(calls(w, "sendMessage").at(-1)).toMatchObject({
      reply_markup: { inline_keyboard: [] },
    });
  });

  it("loses a 🗑 that an earlier version left there, with the way to do it by hand", async () => {
    const w = await chat();
    const item = issue({ topic: null });
    await w.context.store.put(item);
    expect(await press(w, `delete:${item.id}`)).toBe(t("answer.topicUnknown"));
    expect(deleted(w)).toEqual([]);
    expect(calls(w, "editMessageText")).toMatchObject([
      { message_id: 100, reply_markup: { inline_keyboard: [] } },
    ]);
  });

  it("offers 🗑 once a done thing gets a topic of its own", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await chat();
    withLostThread(w.net, 899);
    w.net.on("POST", /\/editMessageText$/, () =>
      refused("Bad Request: message to edit not found"),
    );
    const item = issue({ topic: null });
    await show(w.context, item);
    expect(item.topic?.thread).toBe(900);
    expect(calls(w, "sendMessage").at(-1)).toMatchObject({
      message_thread_id: 900,
      reply_markup: { inline_keyboard: DELETE_TOPIC },
    });
  });
});

describe("a press that is refused", () => {
  /** The states that a button can meet, and what its refusal says. */
  const cases: [Item["state"], string][] = [
    ["sent", "Nothing done, since this moved on: ✅ Sent."],
    [
      "drafting",
      "Nothing done, since this moved on: ✍️ The control repository drafts a reply…",
    ],
    ["draft", "Nothing done: this moved on, as its message shows now."],
  ];

  it("says how the thing is now, and shows it with the buttons that act", async () => {
    for (const [state, text] of cases) {
      const w = await chat();
      const item = issue({
        state: state as Contribution["state"],
        draft: "Hi",
      });
      await w.context.store.put(item);
      const put = vi.spyOn(w.context.store, "put");
      expect(await press(w, `draft:${item.id}`, { thread: 900 })).toBe(text);
      expect(calls(w, "editMessageText")).toMatchObject([
        {
          message_id: 100,
          reply_markup: { inline_keyboard: keyboard(item, t) },
        },
      ]);
      expect(put).not.toHaveBeenCalled();
    }
  });

  it("names a thing that is done without a word of its own", async () => {
    const w = await nextVersion();
    await published(w, "1.11.0");
    expect(
      await press(w, `later:${await releaseId()}`, {
        message: 101,
        thread: 901,
      }),
    ).toBe("Nothing done: this is done already.");
  });

  it("answers all the same when Telegram takes no edit", async () => {
    const w = await chat();
    const item = issue({ state: "sent" });
    await w.context.store.put(item);
    w.net.on("POST", /\/editMessageText$/, () =>
      refused("Bad Request: message can't be edited"),
    );
    expect(await press(w, `draft:${item.id}`, { thread: 900 })).toContain(
      "✅ Sent.",
    );
  });

  it("passes on an error of the network of that edit, after its answer", async () => {
    const w = await chat();
    const item = issue({ state: "sent" });
    await w.context.store.put(item);
    w.net.on("POST", /\/editMessageText$/, () => {
      throw new TypeError("fetch failed");
    });
    await expect(press(w, `draft:${item.id}`, { thread: 900 })).rejects.toThrow(
      "fetch failed",
    );
    expect(calls(w, "answerCallbackQuery")).toHaveLength(1);
  });

  it("leaves 🗑 under an older message whose other button is over", async () => {
    // Version 1.10.16 was ignored in topic 900, and 1.11.0 came in 901.
    const w = await nextVersion();
    const id = await releaseId();
    const remove = { text: "🗑 Delete topic", callback_data: `delete:${id}` };
    await press(w, `restore:${id}`, {
      thread: 900,
      buttons: [
        [{ text: "↩️ Bring back", callback_data: `restore:${id}` }, remove],
      ],
    });
    expect(calls(w, "editMessageReplyMarkup").at(-1)?.reply_markup).toEqual({
      inline_keyboard: [[remove]],
    });
  });

  it("fits every such answer into the 200 characters of Telegram, in every language", () => {
    for (const language of LANGUAGES) {
      const words = texts(language);
      for (const key of [
        "answer.topicOpen",
        "answer.topicUnknown",
        "answer.gone",
        "answer.doneAlready",
        "answer.outdated",
      ] as const) {
        expect(words(key).length, `${language} ${key}`).toBeLessThanOrEqual(
          200,
        );
      }
    }
  });
});
