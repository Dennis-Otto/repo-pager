// A comment that came after the work was done: thanks need a ❤️ at most, and a further
// question must not look done, whoever marked an answer meanwhile. And the reply that
// comes with the answer to a text in the topic of a contribution, which waits for one
// press as the draft of the thing, also when that was done.
import { afterEach, describe, expect, it, vi } from "vitest";

import { allowed, callbackData, headTag } from "../src/buttons.ts";
import { handleControl } from "../src/control.ts";
import { hmacHex } from "../src/crypto.ts";
import { apply } from "../src/pager.ts";
import { render } from "../src/render.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import { texts } from "../src/texts.ts";
import type { Contribution, IssueComment } from "../src/things.ts";
import { about } from "../src/topics.ts";
import { handleUpdate, MAX_DRAFT } from "../src/updates.ts";
import {
  base,
  CHAT,
  json,
  REPO,
  START,
  type World,
  withControl,
  withTopics,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const t = texts("en");
const at = { repo: REPO, installation: 9 };
const PAGE = `https://github.com/${REPO}`;

const calls = (w: World, method: string) =>
  w.net.telegram(method).map((call) => call.body);

/** The labels of the buttons of a message that went to Telegram. */
const labels = (body: {
  reply_markup: { inline_keyboard: { text: string }[][] };
}): string[] =>
  body.reply_markup.inline_keyboard.flat().map((button) => button.text);

/** A chat with topics, whose control repository takes every job. */
async function chat(): Promise<World> {
  const w = await world();
  withTopics(withControl(w.net)).on(
    "POST",
    "/repos/Dennis-Otto/control/dispatches",
    () => new Response(null, { status: 204 }),
  );
  return w;
}

const jobs = (w: World) => w.net.github("/dispatches").length;

const thing = async (w: World, number: number) =>
  (await w.context.store.get(
    await itemId(keys.contribution(REPO, number)),
  )) as Contribution;

/** Press a button of the thing's own message; returns the answer. */
async function press(w: World, item: Contribution, data: string) {
  await handleUpdate(w.context, {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data,
      message: { message_id: item.messageId as number },
    },
  });
  return calls(w, "answerCallbackQuery").at(-1);
}

const opened: Signal = {
  ...at,
  type: "discussion",
  number: 31,
  title: "How do I start?",
  url: `${PAGE}/discussions/31`,
  author: "octocat",
  node: "D_1",
};

/** The asker says thank you below the maintainer's reply. */
const thanked: Signal = {
  ...opened,
  url: `${PAGE}/discussions/31#discussioncomment-7`,
  comment: "DC_7",
  excerpt: "Hello, many thanks for that!",
  time: START + 1000,
};

/** And marks that reply as the answer, two seconds later. */
const marked: Signal = {
  ...at,
  type: "discussion-done",
  number: 31,
  reason: "answered",
  answer: "DC_5",
  time: START + 3000,
};

describe("a discussion whose answer someone marks", () => {
  it("still waits with the comment that came just before the mark, and says both", async () => {
    const w = await chat();
    await apply(w.context, thanked);
    expect(await apply(w.context, marked)).toBe(
      "an answer was marked, and a comment still waits",
    );
    const waiting = await thing(w, 31);
    // Its draft is on its way, and comes as any other.
    expect(waiting).toMatchObject({ state: "drafting", jobStarted: START });
    const shown = calls(w, "editMessageText").at(-1);
    expect(shown.text).toContain("<i>✅ An answer was marked on GitHub.</i>");
    expect(shown.text).toContain(
      "<blockquote>Hello, many thanks for that!</blockquote>",
    );
    expect(shown.text).not.toContain("✅ Done.");
    expect(labels(shown)).toEqual(["❤️ React", "✖ Ignore"]);
    expect(calls(w, "editForumTopic")).toEqual([]);
    // The same event again leaves the same.
    await apply(w.context, marked);
    expect(await thing(w, 31)).toEqual(waiting);
  });

  it("is done when the maintainer marked it, when the comment is the answer, and without a comment", async () => {
    for (const [first, mark] of [
      [thanked, { ...marked, own: true }],
      [thanked, { ...marked, answer: "DC_7" }],
      [opened, marked],
    ] as [Signal, Signal][]) {
      const w = await chat();
      await apply(w.context, first);
      expect(await apply(w.context, mark)).toBe("discussion done: answered");
      const done = await thing(w, 31);
      expect(done.state).toBe("done");
      expect(allowed(done)).toEqual(
        first === thanked ? ["heart", "delete"] : ["delete"],
      );
    }
  });

  it("shows a comment that comes after it, without a run of Claude before the maintainer asks", async () => {
    const w = await chat();
    await apply(w.context, opened);
    await apply(w.context, marked);
    const before = jobs(w);
    const question: Signal = {
      ...thanked,
      excerpt: "And how do I stop it?",
      answered: true,
      time: START + 9000,
    };
    expect(await apply(w.context, question)).toBe(
      "discussion shown after its answer, without a draft",
    );
    expect(jobs(w)).toBe(before);
    const shown = calls(w, "sendMessage").at(-1);
    expect(shown).toMatchObject({ message_thread_id: 900 });
    expect(shown).not.toHaveProperty("disable_notification");
    expect(shown.text).toContain("And how do I stop it?");
    expect(labels(shown)).toEqual(["✍️ Draft a reply", "❤️ React", "✖ Ignore"]);
    // Its topic looks open again.
    expect(calls(w, "editForumTopic").at(-1)?.name).toBe(
      "💬 demo#31 How do I start?",
    );
    await press(w, await thing(w, 31), `draft:${(await thing(w, 31)).id}`);
    expect(jobs(w)).toBe(before + 1);
  });
});

/** An issue or a pull request with a comment of someone else. */
function commented(
  comment: Partial<IssueComment> = {},
  over: Partial<Contribution> = {},
): Contribution {
  return {
    ...base("i0123456789abcde"),
    kind: "contribution",
    state: "new",
    number: 12,
    pull: comment.kind !== undefined,
    title: "It breaks",
    url: `${PAGE}/issues/12#issuecomment-99`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    comment: { id: 99, noticed: START, ...comment },
    topic: { thread: 900, name: "🙋 demo#12 It breaks" },
    ...over,
  };
}

describe("❤️ React", () => {
  it("puts a heart on the comment of a discussion as the app, and is all the answer it needs", async () => {
    const w = await chat();
    w.net.on("POST", "/graphql", () => json({ data: { addReaction: {} } }));
    await apply(w.context, thanked);
    const item = await thing(w, 31);
    expect(await press(w, item, callbackData("heart", item))).toMatchObject({
      text: "❤️ is on the comment.",
      show_alert: false,
    });
    const [call] = w.net.github("/graphql");
    expect(call?.body.query).toContain("content: HEART");
    expect(call?.body.variables).toEqual({ subject: "DC_7" });
    const done = await thing(w, 31);
    expect(done).toMatchObject({
      state: "done",
      note: "❤️ on the comment, as the app of the pager.",
    });
    // The job that still drafts finds it done, and nothing waits for it.
    expect(done).not.toHaveProperty("jobStarted");
    expect(allowed(done)).toEqual(["delete"]);
    expect(calls(w, "editForumTopic").at(-1)?.name).toMatch(/^✅ /);
    // A second press does nothing.
    expect((await press(w, item, callbackData("heart", item)))?.text).toContain(
      "✅ Done.",
    );
    expect(w.net.github("/graphql")).toHaveLength(1);
  });

  it("puts it on a comment, a review or a comment in the code in the maintainer's name", async () => {
    const cases: [Partial<IssueComment>, string][] = [
      [{}, `/repos/${REPO}/issues/comments/99/reactions`],
      [{ kind: "reviewComment" }, `/repos/${REPO}/pulls/comments/99/reactions`],
    ];
    for (const [comment, path] of cases) {
      const w = await chat();
      w.net.on("POST", path, () => json({ content: "heart" }, 201));
      const item = commented(comment);
      await w.context.store.put(item);
      await press(w, item, callbackData("heart", item));
      const [call] = w.net.github(path);
      expect(call?.body).toEqual({ content: "heart" });
      expect(call?.headers.authorization).toBe("Bearer user-token");
      expect(await w.context.store.get(item.id)).toMatchObject({
        state: "done",
        note: "❤️ on the comment, in your name.",
      });
    }
    // A review has its reactions in the GraphQL API alone, by another id.
    const w = await chat();
    w.net
      .on("GET", `/repos/${REPO}/pulls/12/reviews/99`, () =>
        json({ node_id: "PRR_1" }),
      )
      .on("POST", "/graphql", () => json({ data: {} }));
    const item = commented({ kind: "review" });
    await w.context.store.put(item);
    await press(w, item, callbackData("heart", item));
    const [call] = w.net.github("/graphql");
    expect(call?.body.variables).toEqual({ subject: "PRR_1" });
    expect(call?.headers.authorization).toBe("Bearer user-token");
  });

  it("stays when GitHub refuses, and never lands on a newer comment than the one shown", async () => {
    const w = await chat();
    const item = commented();
    await w.context.store.put(item);
    const data = callbackData("heart", item);
    expect((await press(w, item, data))?.text).toBe(
      "GitHub refused: Not Found",
    );
    expect(await w.context.store.get(item.id)).toEqual(item);
    const calledBefore = w.net.github("/reactions").length;
    const newer = commented({ id: 100 });
    await w.context.store.put(newer);
    expect((await press(w, newer, data))?.text).toBe(t("answer.outdated"));
    expect(w.net.github("/reactions")).toHaveLength(calledBefore);
    // Its message then has the button of the comment that it shows.
    expect(
      JSON.stringify(calls(w, "editMessageText").at(-1)?.reply_markup),
    ).toContain(`:${headTag("issueComment:100")}`);
  });

  it("is offered for a comment alone, and on a done thing while that has no answer", async () => {
    const { comment: _comment, ...issue } = commented();
    expect(allowed(issue)).not.toContain("heart");
    expect(allowed(commented({}, { state: "sent" }))).toEqual(["delete"]);
    // The author says thank you and closes the issue.
    const w = await chat();
    const item = commented();
    item.id = await itemId(keys.contribution(REPO, 12));
    await w.context.store.put(item);
    await apply(w.context, {
      ...at,
      type: "contribution-done",
      number: 12,
      reason: "closed",
    });
    expect(allowed(await thing(w, 12))).toEqual(["heart", "delete"]);
    // Once it opens again, it shows the new comment, and forgets that.
    await apply(w.context, {
      ...at,
      type: "comment",
      number: 12,
      pull: false,
      title: "It breaks",
      url: `${PAGE}/issues/12#issuecomment-101`,
      author: "octocat",
      comment: 101,
    });
    expect(await thing(w, 12)).not.toHaveProperty("unanswered");
  });
});

describe("the quote of a message", () => {
  it("is open as long as it is short, and folds when it is long", () => {
    const quoted = (excerpt: string) =>
      render(commented({}, { excerpt }), START, t);
    for (const short of ["Thanks!", "x".repeat(600), "a\n".repeat(9)]) {
      expect(quoted(short)).toContain("<blockquote>");
    }
    for (const long of ["x".repeat(601), "a\n".repeat(10)]) {
      expect(quoted(long)).toContain("<blockquote expandable>");
    }
  });
});

describe("a reply that comes with the answer to a text", () => {
  /** Send a body of the control repository, signed. */
  async function send(w: World, value: object) {
    const body = JSON.stringify(value);
    const stamp = String(Math.floor(w.clock.now / 1000));
    const response = await handleControl(
      w.context,
      new Request("https://pager.example/control", {
        method: "POST",
        headers: {
          "x-pager-timestamp": stamp,
          "x-pager-signature": `sha256=${await hmacHex("control-secret", `${stamp}.${body}`)}`,
        },
        body,
      }),
    );
    return { status: response.status, text: await response.text() };
  }

  const answer = (item: string, text = "Gern, viel Spaß damit!") => ({
    type: "note",
    text: "He only says thank you.",
    message: 500,
    reply: { item, text },
  });

  it("is asked for by naming what this pager takes, for a contribution alone", () => {
    expect(about(commented(), START, t).drafts).toBe(true);
    const { comment: _comment, draftVersion: _version, ...rest } = commented();
    expect(
      about(
        { ...rest, kind: "reminder", state: "open", text: "Renew" } as never,
        START,
        t,
      ),
    ).not.toHaveProperty("drafts");
  });

  it("notifies in the topic of the thing when the text came from elsewhere", async () => {
    const w = await chat();
    const item = commented();
    await w.context.store.put(item);
    await w.context.store.ask(500, START, null);
    await send(w, answer(item.id));
    const [said, draft] = calls(w, "sendMessage");
    expect(said).not.toHaveProperty("message_thread_id");
    expect(draft).toMatchObject({ message_thread_id: 900 });
    expect(draft).not.toHaveProperty("disable_notification");
  });

  it("comes quietly below the answer in a chat without topics", async () => {
    const w = await chat();
    const item = commented({}, { topic: null });
    w.net.on("POST", /\/getMe$/, () => json({ ok: true, result: {} }));
    await w.context.store.put(item);
    await send(w, answer(item.id));
    expect(calls(w, "sendMessage")[1]).toMatchObject({
      disable_notification: true,
    });
  });

  it("is the draft of the thing below the answer, quietly, also when that was done", async () => {
    const w = await chat();
    const item = commented(
      {},
      {
        state: "done",
        unanswered: true,
        note: "Closed on GitHub.",
        topic: { thread: 900, name: "✅ 🙋 demo#12 It breaks" },
      },
    );
    await w.context.store.put(item);
    await w.context.store.ask(500, START, 900);
    expect(await send(w, answer(item.id))).toEqual({
      status: 200,
      text: "said",
    });
    const [said, draft] = calls(w, "sendMessage");
    expect(said).toMatchObject({
      text: "🤖 He only says thank you.",
      message_thread_id: 900,
    });
    expect(draft).toMatchObject({
      message_thread_id: 900,
      disable_notification: true,
    });
    expect(draft.text).toContain(
      "<blockquote>Gern, viel Spaß damit!</blockquote>",
    );
    expect(labels(draft)).toEqual([
      "✅ Send",
      "✏️ Edit",
      "❤️ React",
      "⏰ Later",
      "✖ Ignore",
    ]);
    // The topic waits for the press, and the text got its 👍.
    expect(calls(w, "editForumTopic").at(-1)?.name).toBe(
      "🙋 demo#12 It breaks",
    );
    expect(calls(w, "setMessageReaction").at(-1)?.reaction).toEqual([
      { type: "emoji", emoji: "👍" },
    ]);
    // One press posts exactly that.
    w.net.on("POST", `/repos/${REPO}/issues/12/comments`, () =>
      json({ html_url: "https://github.com/c" }, 201),
    );
    const now = (await w.context.store.get(item.id)) as Contribution;
    await press(w, now, callbackData("send", now));
    expect(w.net.github("/issues/12/comments")[0]?.body).toEqual({
      body: "Gern, viel Spaß damit!",
    });
  });

  it("leaves the maintainer's own draft, and is only to read then", async () => {
    const w = await chat();
    const own = commented(
      {},
      { state: "draft", draft: "Mine", ownDraft: true },
    );
    await w.context.store.put(own);
    await send(w, answer(own.id));
    expect(await w.context.store.get(own.id)).toEqual(own);
    expect(calls(w, "sendMessage").at(-1)?.text).toContain(
      "<b>Another draft came</b>",
    );
  });

  it("is passed over when it doesn't fit, and the answer comes all the same", async () => {
    const w = await chat();
    const item = commented();
    await w.context.store.put(item);
    for (const reply of [
      "Gern!",
      { item: item.id },
      { item: item.id, text: " " },
      { item: item.id, text: "x".repeat(MAX_DRAFT + 1) },
      { item: "i0000000000000000", text: "Gern!" },
    ]) {
      const { reply: _reply, ...rest } = answer(item.id);
      expect((await send(w, { ...rest, reply })).status).toBe(200);
    }
    expect(calls(w, "sendMessage")).toHaveLength(5);
    expect(await w.context.store.get(item.id)).toEqual(item);
  });

  it("goes to the log when Telegram takes no draft, so that the answer isn't sent again", async () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const w = await chat();
    const item = commented();
    await w.context.store.put(item);
    w.net.on("POST", /\/sendMessage$/, (call) =>
      String(call.body.text).includes("Gern")
        ? json({ ok: false, error_code: 502, description: "Bad Gateway" }, 502)
        : undefined,
    );
    expect((await send(w, answer(item.id))).status).toBe(200);
    expect(error).toHaveBeenCalledWith(
      "The reply that came with an answer isn't shown: Telegram sendMessage: Bad Gateway",
    );
    expect(await w.context.store.get(item.id)).toEqual(item);
  });
});
