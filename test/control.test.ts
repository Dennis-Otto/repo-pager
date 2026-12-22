// The answers of the control repository, signed over the time and the body, and the
// schedule: "Later" that is over, and the reminder of the token of Claude.
import { env } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";

import { headTag } from "../src/buttons.ts";
import { handleControl, MAX_PATH, WINDOW } from "../src/control.ts";
import { hmacHex } from "../src/crypto.ts";
import { ANSWER_WITHIN, KEEP_LATE, runSchedule } from "../src/schedule.ts";
import {
  type Alarm,
  type Contribution,
  type Item,
  itemId,
  keys,
  type Release,
  type Workflow,
} from "../src/store.ts";
import {
  base,
  DELIVERIES,
  FAILURES,
  INSTALLATIONS,
  json,
  RATE_LIMIT,
  REPO,
  START,
  type World,
  withControl,
  withDeletedTopic,
  withTopics,
  world,
} from "./helpers.ts";

const ID = "i0123456789abcde";

// Also after a test that failed, so that its spies reach no other.
afterEach(() => {
  vi.restoreAllMocks();
});

/** The file of a workflow that fails on main. */
const WORKFLOW = ".github/workflows/docs.yml";

async function request(
  body: string,
  { secret = "control-secret", stamp = String(START / 1000) } = {},
): Promise<Request> {
  return new Request("https://pager.example/control", {
    method: "POST",
    headers: {
      "x-pager-timestamp": stamp,
      "x-pager-signature": `sha256=${await hmacHex(secret, `${stamp}.${body}`)}`,
    },
    body,
  });
}

async function send(w: World, value: unknown, options = {}) {
  const response = await handleControl(
    w.context,
    await request(JSON.stringify(value), options),
  );
  return { status: response.status, text: await response.text() };
}

const contribution: Contribution = {
  ...base(ID),
  kind: "contribution",
  state: "drafting",
  number: 12,
  pull: false,
  title: "It breaks",
  url: "https://github.com/Dennis-Otto/demo/issues/12",
  author: "octocat",
  draft: null,
  draftVersion: 0,
};

describe("the control repository", () => {
  it("needs its secret, a fresh time and a valid signature", async () => {
    const off = await world({ controlSecret: null });
    expect((await send(off, { type: "note", text: "x" })).status).toBe(503);
    const w = await world();
    const note = { type: "note", text: "x" };
    expect((await send(w, note, { secret: "wrong" })).status).toBe(401);
    expect((await send(w, note, { stamp: "soon" })).status).toBe(401);
    expect(
      (await send(w, note, { stamp: String(START / 1000 - WINDOW - 1) }))
        .status,
    ).toBe(401);
    expect(
      (await send(w, note, { stamp: String(START / 1000 + WINDOW) })).status,
    ).toBe(200);
    const unsigned = new Request("https://pager.example/control", {
      method: "POST",
      body: "{}",
    });
    expect((await handleControl(w.context, unsigned)).status).toBe(401);
  });

  it("refuses what isn't a draft or a note", async () => {
    const w = await world();
    for (const value of [
      "not json",
      null,
      { type: "draft", text: "x" },
      { type: "note", text: "  " },
      { type: "note", item: 5, text: "x" },
      { type: "run", text: "rm -rf" },
    ]) {
      const body = typeof value === "string" ? value : JSON.stringify(value);
      const response = await handleControl(w.context, await request(body));
      expect(response.status).toBe(400);
    }
  });

  it("says a note for the chat, escaped", async () => {
    const w = await world();
    expect(await send(w, { type: "note", text: "Fixed in <b>#3</b>" })).toEqual(
      {
        status: 200,
        text: "said",
      },
    );
    expect(w.net.telegram("sendMessage")[0]?.body.text).toBe(
      "🤖 Fixed in &lt;b&gt;#3&lt;/b&gt;",
    );
  });

  it("adds a note to a thing", async () => {
    const w = await world();
    await w.context.store.put({
      ...contribution,
      kind: "alarm",
      state: "fixing",
      entries: [],
    } as Item);
    expect(
      await send(w, { type: "note", item: ID, text: "PR #3 fixes it" }),
    ).toEqual({
      status: 200,
      text: "noted",
    });
    expect(await w.context.store.get(ID)).toMatchObject({
      note: "PR #3 fixes it",
    });
    expect(
      (await send(w, { type: "note", item: "i000000000000000", text: "x" }))
        .status,
    ).toBe(404);
  });

  it("shows a draft as a new message with Send", async () => {
    const w = await world();
    await w.context.store.put(contribution);
    expect(await send(w, { type: "draft", item: ID, text: "Thanks!" })).toEqual(
      {
        status: 200,
        text: "drafted",
      },
    );
    expect(await w.context.store.get(ID)).toMatchObject({
      state: "draft",
      draft: "Thanks!",
      draftVersion: 1,
      messageId: 100,
    });
    expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
    expect(
      (await send(w, { type: "draft", item: ID, text: "x".repeat(3001) }))
        .status,
    ).toBe(413);
    await w.context.store.put({ ...contribution, state: "sent" });
    expect(
      (await send(w, { type: "draft", item: ID, text: "Again" })).status,
    ).toBe(409);
    await w.context.store.put({
      ...contribution,
      kind: "alarm",
      state: "open",
      entries: [],
    } as Item);
    expect(
      (await send(w, { type: "draft", item: ID, text: "Again" })).status,
    ).toBe(409);
  });
});

describe("the draft of an older comment of a discussion", () => {
  const waiting: Contribution = {
    ...contribution,
    url: "https://github.com/Dennis-Otto/demo/discussions/12#discussioncomment-8",
    discussion: { node: "D_1", comment: "DC_8", redraft: true },
  };

  it("is dropped, and the draft for the newest comment is asked for", async () => {
    const w = await world();
    withControl(w.net).on(
      "POST",
      "/repos/Dennis-Otto/control/dispatches",
      () => new Response(null, { status: 204 }),
    );
    await w.context.store.put(waiting);
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers DC_7" }),
    ).toEqual({ status: 200, text: "dropped" });
    expect(w.net.github("/dispatches")[0]?.body.client_payload).toMatchObject({
      item: ID,
      discussion: true,
      comment: "DC_8",
    });
    const item = (await w.context.store.get(ID)) as Contribution;
    expect(item).toMatchObject({
      state: "drafting",
      draft: null,
      jobStarted: START,
      discussion: { node: "D_1", comment: "DC_8" },
    });
    expect(item.discussion).not.toHaveProperty("redraft");
    // Send has nothing to post yet: no reply to the older comment goes.
    expect(w.net.telegram("editMessageText")[0]?.body.text).not.toContain(
      "Answers DC_7",
    );
    // The draft of the newest comment is shown as usual.
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers DC_8" }),
    ).toEqual({ status: 200, text: "drafted" });
  });

  it("is dropped when its job failed, and the buttons come back when no new job can start", async () => {
    const w = await world();
    await w.context.store.put(waiting);
    expect(
      await send(w, { type: "failed", item: ID, text: "The job failed" }),
    ).toEqual({ status: 200, text: "dropped" });
    const item = (await w.context.store.get(ID)) as Contribution;
    expect(item).toMatchObject({
      state: "new",
      note: expect.stringContaining("isn't installed on Dennis-Otto/control"),
    });
    expect(item.discussion).not.toHaveProperty("redraft");
    expect(item).not.toHaveProperty("jobStarted");
  });
});

describe("the draft of an older message of a thing that was ignored in the meantime", () => {
  it.each([
    ["an issue", { comment: { id: 99, noticed: 1, redraft: true } }],
    [
      "a discussion",
      { discussion: { node: "D_1", comment: "DC_8", redraft: true } },
    ],
  ])(
    "brings nothing back and asks for no other draft: %s",
    async (_, newer) => {
      const w = await world();
      const ignored: Contribution = {
        ...contribution,
        ...newer,
        state: "ignored",
        ignoredFrom: "drafting",
      };
      await w.context.store.put(ignored);
      for (const answer of [
        { type: "draft", text: "Answers the older one" },
        { type: "failed", text: "No draft." },
      ]) {
        expect((await send(w, { ...answer, item: ID })).status).toBe(409);
      }
      expect(await w.context.store.get(ID)).toEqual(ignored);
      // No message, no edit and no run of Claude.
      expect(w.net.calls).toEqual([]);
    },
  );
});

describe("the draft of an older message of an issue", () => {
  it("is dropped, and the draft for the newest comment is asked for", async () => {
    const w = await world();
    withControl(w.net).on(
      "POST",
      "/repos/Dennis-Otto/control/dispatches",
      () => new Response(null, { status: 204 }),
    );
    await w.context.store.put({
      ...contribution,
      url: "https://github.com/Dennis-Otto/demo/issues/12#issuecomment-99",
      comment: { id: 99, noticed: 1, redraft: true },
    });
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers the issue" }),
    ).toEqual({ status: 200, text: "dropped" });
    expect(w.net.github("/dispatches")[0]?.body.client_payload).toEqual({
      item: ID,
      repo: "Dennis-Otto/demo",
      number: 12,
      pull: false,
      issueComment: 99,
      language: "en",
    });
    const item = (await w.context.store.get(ID)) as Contribution;
    expect(item).toMatchObject({
      state: "drafting",
      draft: null,
      jobStarted: START,
      comment: { id: 99, noticed: 1 },
    });
    expect(item.comment).not.toHaveProperty("redraft");
  });
});

describe("a draft that the maintainer wrote himself", () => {
  const own: Contribution = {
    ...contribution,
    url: "https://github.com/Dennis-Otto/demo/discussions/12#discussioncomment-8",
    state: "draft",
    draft: "My own words.",
    draftVersion: 3,
    ownDraft: true,
    discussion: { node: "D_1", comment: "DC_8" },
    topic: { thread: 900, name: "💬 demo#12 It breaks" },
  };

  it("stays the reply: a draft of a job that still ran only goes into its topic, to read", async () => {
    const w = await world();
    await w.context.store.put(own);
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers <b>DC_8</b>" }),
    ).toEqual({ status: 200, text: "kept" });
    expect(await w.context.store.get(ID)).toEqual(own);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    expect(w.net.telegram("sendMessage")[0]?.body).toMatchObject({
      text: "🤖 <b>Another draft came</b> for Dennis-Otto/demo#12, but your own text stays the reply. Only for you to read:\n<blockquote>Answers &lt;b&gt;DC_8&lt;/b&gt;</blockquote>",
      message_thread_id: 900,
      // It answers the thing's message, where ✅ Send is, and brings it back.
      reply_parameters: { message_id: 7, allow_sending_without_reply: true },
      reply_markup: {
        inline_keyboard: [[{ text: "⬇️ Show", callback_data: `show:${ID}` }]],
      },
    });
    // Its message, with ✅ Send of the maintainer's text, stays as it is.
    expect(w.net.telegram("editMessageText")).toHaveLength(0);
    expect(w.net.telegram("deleteMessage")).toHaveLength(0);
    // A failure of the job, also of one for an older comment, says nothing.
    await w.context.store.put({
      ...own,
      topic: null,
      discussion: { node: "D_1", comment: "DC_8", redraft: true },
    });
    expect(
      await send(w, { type: "failed", item: ID, text: "The job failed" }),
    ).toEqual({ status: 200, text: "kept" });
    expect(w.net.github("/dispatches")).toHaveLength(0);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    // Without a topic, the draft goes into the main view, below its message.
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers DC_8" }),
    ).toEqual({ status: 200, text: "kept" });
    expect(w.net.telegram("sendMessage")[1]?.body).not.toHaveProperty(
      "message_thread_id",
    );
    expect(w.net.telegram("sendMessage")[1]?.body.reply_parameters).toEqual({
      message_id: 7,
      allow_sending_without_reply: true,
    });
  });

  it("goes into a new topic with its draft to read when the maintainer deleted the old one", async () => {
    const w = await world();
    withDeletedTopic(withTopics(w.net, 901), 900, [7]);
    await w.context.store.put({ ...own, jobStarted: START });
    expect(
      await send(w, { type: "draft", item: ID, text: "Answers DC_8" }),
    ).toEqual({ status: 200, text: "kept" });
    const [refused, thing, draft] = w.net
      .telegram("sendMessage")
      .map((call) => call.body);
    expect(refused?.message_thread_id).toBe(900);
    // The thing's own message comes first, with ✅ Send of the maintainer's text.
    expect(thing?.message_thread_id).toBe(901);
    expect(thing?.text).toContain("My own words.");
    expect(
      thing?.reply_markup.inline_keyboard
        .flat()
        .map((button: { text: string }) => button.text),
    ).toContain("✅ Send");
    expect(draft).toMatchObject({
      message_thread_id: 901,
      reply_parameters: { message_id: 100, allow_sending_without_reply: true },
      reply_markup: {
        inline_keyboard: [[{ text: "⬇️ Show", callback_data: `show:${ID}` }]],
      },
    });
    expect(draft?.text).toContain("Only for you to read");
    // Its old message went with the topic, which is renamed and never deleted.
    expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
    expect(w.net.telegram("editForumTopic")[0]?.body).toMatchObject({
      message_thread_id: 900,
      name: "↪️ Moved: 💬 demo#12 It breaks",
    });
    expect(w.net.telegram("deleteForumTopic")).toHaveLength(0);
    const kept = (await w.context.store.get(ID)) as Contribution;
    expect(kept).toMatchObject({
      state: "draft",
      draft: "My own words.",
      messageId: 100,
      topic: { thread: 901, name: "💬 demo#12 It breaks" },
    });
    // The answer ended the wait for the job.
    expect(kept).not.toHaveProperty("jobStarted");
  });

  it("is no reason to show a draft once the reply went", async () => {
    const w = await world();
    await w.context.store.put({ ...own, state: "sent" });
    expect(
      (await send(w, { type: "draft", item: ID, text: "Again" })).status,
    ).toBe(409);
    expect(w.net.telegram("sendMessage")).toHaveLength(0);
  });
});

describe("the answers of Claude", () => {
  const usage = { turns: 3, seconds: 41 };
  const opus = { model: "claude-opus-5-5", tokens: 48213 };

  it("refuses a wrong usage and a proposal outside the allowlist", async () => {
    const w = await world();
    const proposal = (action: unknown, target: unknown) => ({
      type: "proposal",
      text: "Shall I?",
      action,
      target,
    });
    for (const value of [
      5,
      { type: "note", text: "x", usage: null },
      { type: "note", text: "x", usage: "many" },
      { type: "note", text: "x", usage: { turns: -1, seconds: 2 } },
      { type: "note", text: "x", usage: { turns: 1, seconds: 0.5 } },
      { type: "note", text: "x", usage: { ...usage, effort: 5 } },
      { type: "note", text: "x", usage: { ...usage, effort: "Extra High" } },
      { type: "note", text: "x", usage: { ...usage, models: "opus" } },
      { type: "note", text: "x", usage: { ...usage, models: [] } },
      {
        type: "note",
        text: "x",
        usage: { ...usage, models: Array(6).fill(opus) },
      },
      { type: "note", text: "x", usage: { ...usage, models: [null] } },
      {
        type: "note",
        text: "x",
        usage: { ...usage, models: [{ model: "<b>opus</b>", tokens: 1 }] },
      },
      {
        type: "note",
        text: "x",
        usage: { ...usage, models: [{ model: "claude-opus-5-5", tokens: 0 }] },
      },
      {
        type: "note",
        text: "x",
        usage: { ...usage, models: [{ model: "claude-opus-5-5", tokens: -2 }] },
      },
      { type: "note", text: "x", usage: { ...usage, models: [{ tokens: 5 }] } },
      { type: "note", text: "x", message: 0 },
      { type: "note", text: "x", message: -3 },
      { type: "note", text: "x", message: "500" },
      { type: "note", text: "x", message: 1.5 },
      { type: "failed", item: 7, text: "x" },
      // Only the failure of a thing's job proposes, an action of the allowlist.
      { type: "failed", text: "x", action: "rerun" },
      { type: "failed", item: ID, text: "x", action: "send" },
      { type: "failed", item: ID, text: "x", action: "constructor" },
      { type: "failed", item: ID, text: "x", action: 5 },
      { type: "failed", item: ID, text: "x", action: null },
      { type: "draft", text: "x" },
      proposal("send", { kind: "contribution", repo: REPO, number: 1 }),
      proposal("edit", { kind: "contribution", repo: REPO, number: 1 }),
      proposal(5, { kind: "release", repo: REPO }),
      proposal("constructor", { kind: "release", repo: REPO }),
      proposal("__proto__", { kind: "release", repo: REPO }),
      proposal("toString", { kind: "release", repo: REPO }),
      proposal("merge", { kind: "contribution", repo: REPO, number: 1 }),
      proposal("merge", { kind: "release", repo: "not a repo" }),
      proposal("merge", { kind: "release", repo: 7 }),
      proposal("merge", { kind: "release", repo: REPO, number: 3 }),
      proposal("merge", undefined),
      proposal("draft", { kind: "contribution", repo: REPO }),
      proposal("draft", { kind: "contribution", repo: REPO, number: 0 }),
      proposal("draft", {
        kind: "contribution",
        repo: REPO,
        number: 1,
        path: WORKFLOW,
      }),
      proposal("merge", { kind: "release", repo: REPO, path: WORKFLOW }),
      // A workflow is named by its file, and has no ⏰ Later and no 🛠 Start fix.
      proposal("rerun", { kind: "workflow", repo: REPO }),
      proposal("rerun", { kind: "workflow", repo: REPO, path: "" }),
      proposal("rerun", { kind: "workflow", repo: REPO, path: 7 }),
      proposal("rerun", {
        kind: "workflow",
        repo: REPO,
        path: "x".repeat(MAX_PATH + 1),
      }),
      proposal("rerun", {
        kind: "workflow",
        repo: REPO,
        path: WORKFLOW,
        number: 3,
      }),
      proposal("later", { kind: "workflow", repo: REPO, path: WORKFLOW }),
      proposal("fix", { kind: "workflow", repo: REPO, path: WORKFLOW }),
    ]) {
      expect((await send(w, value)).status, JSON.stringify(value)).toBe(400);
    }
    expect(w.net.calls).toHaveLength(0);
  });

  it("says an answer with what it took from the weekly limit", async () => {
    const w = await world();
    await send(w, { type: "note", text: "All green.", usage });
    await send(w, {
      type: "note",
      text: "Once.",
      usage: { turns: 1, seconds: 9 },
    });
    const texts = w.net.telegram("sendMessage").map((call) => call.body.text);
    expect(texts).toEqual([
      "🤖 All green.\n\n<i>🧮 Claude: 3 turns, 41 s, from your weekly limit</i>",
      "🤖 Once.\n\n<i>🧮 Claude: 1 turn, 9 s, from your weekly limit</i>",
    ]);
  });

  it("names the model, the effort and the tokens in the footer, on one line", async () => {
    const w = await world();
    const footers = async (...usages: unknown[]) => {
      for (const each of usages) {
        await send(w, { type: "note", text: "Done.", usage: each });
      }
      return w.net
        .telegram("sendMessage")
        .map((call) => call.body.text.split("\n\n")[1]);
    };
    expect(
      await footers(
        { ...usage, effort: "high", models: [opus] },
        { ...usage, effort: "xhigh", models: [opus] },
        { ...usage, models: [opus] },
        { ...usage, effort: "turbo", models: [opus] },
        {
          ...usage,
          effort: "max",
          models: [
            { model: "claude-haiku-5-5-20261001", tokens: 3213 },
            { model: "claude-opus-5-5", tokens: 45000 },
          ],
        },
        {
          ...usage,
          effort: "low",
          models: [
            { model: "claude-sonnet-5-5[1m]", tokens: 120000 },
            { model: "claude-3-5-haiku-20241022", tokens: 400 },
            { model: "us.anthropic.claude-x", tokens: 1000000 },
          ],
        },
      ),
    ).toEqual([
      "<i>🧮 Opus 5.5 · high · 48,213 tokens</i>",
      "<i>🧮 Opus 5.5 · extra high · 48,213 tokens</i>",
      "<i>🧮 Opus 5.5 · 48,213 tokens</i>",
      "<i>🧮 Opus 5.5 · turbo · 48,213 tokens</i>",
      "<i>🧮 Opus 5.5 93%, Haiku 5.5 7% · max · 48,213 tokens</i>",
      "<i>🧮 us.anthropic.claude-x 89%, Sonnet 5.5 11%, Haiku 3.5 &lt;1% · low · 1,120,400 tokens</i>",
    ]);
  });

  it("proposes an action of the allowlist with one Confirm button", async () => {
    const w = await world();
    const release: Release = {
      ...base(await itemId(keys.release(REPO))),
      kind: "release",
      state: "ready",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
    };
    const issue: Contribution = {
      ...contribution,
      id: await itemId(keys.contribution(REPO, 12)),
      state: "new",
    };
    const alarm: Alarm = {
      ...base(await itemId(keys.alarm(REPO))),
      kind: "alarm",
      state: "open",
      entries: [
        {
          key: "workflow:.github/workflows/release.yml",
          label: "The release fails: Release",
          url: `https://github.com/${REPO}/actions/runs/3/attempts/1`,
          run: 3,
        },
      ],
    };
    const alert: Item = {
      ...alarm,
      id: await itemId(keys.alert(REPO)),
      kind: "alert",
      state: "open",
    };
    for (const item of [release, issue, alarm, alert]) {
      await w.context.store.put(item);
    }
    const proposals = [
      { action: "merge", target: { kind: "release", repo: REPO } },
      {
        action: "assistant",
        target: { kind: "contribution", repo: REPO, number: 12 },
      },
      { action: "fix", target: { kind: "alarm", repo: REPO } },
      { action: "fix", target: { kind: "alert", repo: REPO } },
      { action: "rerun", target: { kind: "alarm", repo: REPO } },
    ];
    for (const proposal of proposals) {
      expect(
        await send(w, {
          type: "proposal",
          text: "Its checks are <green>.",
          ...proposal,
          usage,
        }),
      ).toEqual({ status: 200, text: "proposed" });
    }
    const sent = w.net.telegram("sendMessage").map((call) => call.body);
    expect(sent[0]?.text).toBe(
      [
        "🤖 Its checks are &lt;green&gt;.",
        `👉 🔀 Merge 1.2.3: <a href="https://github.com/${REPO}/pull/30">${REPO}#30</a>`,
        "<i>🧮 Claude: 3 turns, 41 s, from your weekly limit</i>",
      ].join("\n\n"),
    );
    expect(sent.map((body) => body.reply_markup.inline_keyboard)).toEqual([
      [
        [
          {
            text: "✅ Confirm",
            callback_data: `merge:${release.id}:${headTag("abc")}`,
          },
        ],
      ],
      [[{ text: "✅ Confirm", callback_data: `assistant:${issue.id}` }]],
      [[{ text: "✅ Confirm", callback_data: `fix:${alarm.id}` }]],
      [[{ text: "✅ Confirm", callback_data: `fix:${alert.id}` }]],
      [[{ text: "✅ Confirm", callback_data: `rerun:${alarm.id}` }]],
    ]);
    expect(sent[1]?.text).toContain(`>${REPO}#12</a>`);
    expect(sent[2]?.text).toContain(`/${REPO}/actions">${REPO}</a>`);
    expect(sent[3]?.text).toContain(`>the security of ${REPO}</a>`);
    // A proposal changes no thing: only the press of its button does.
    expect(await w.context.store.get(release.id)).toEqual(release);
  });

  it("shows a proposal without a button when its thing is gone or doesn't offer it", async () => {
    const w = await world();
    const target = { kind: "release", repo: REPO };
    const merge = { type: "proposal", text: "Merge?", action: "merge", target };
    expect(await send(w, merge)).toEqual({ status: 200, text: "said" });
    await w.context.store.put({
      ...base(await itemId(keys.release(REPO))),
      kind: "release",
      state: "merging",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
    });
    expect(await send(w, merge)).toEqual({ status: 200, text: "said" });
    const sent = w.net.telegram("sendMessage").map((call) => call.body);
    expect(sent[0]?.text).toBe(
      `🤖 Merge?\n\n<i>No button: the pager shows no release of ${REPO} for 🔀 Merge.</i>`,
    );
    expect(sent[1]?.text).toContain("doesn't offer 🔀 Merge now.");
    expect(sent.map((body) => body.reply_markup.inline_keyboard)).toEqual([
      [],
      [],
    ]);
  });

  it("proposes 🔁 Rerun and ✖ Ignore of a failing workflow, named by its file, while it offers them", async () => {
    const w = await world();
    const target = { kind: "workflow", repo: REPO, path: WORKFLOW };
    const rerun = { type: "proposal", text: "Rerun?", action: "rerun", target };
    // No such workflow fails: the answer says so, without a button.
    expect(await send(w, rerun)).toEqual({ status: 200, text: "said" });
    const failing: Workflow = {
      ...base(await itemId(keys.workflow(REPO, WORKFLOW))),
      kind: "workflow",
      state: "failing",
      path: WORKFLOW,
      name: "Docs <site>",
      branch: "main",
      run: 60,
      attempt: 2,
      url: `https://github.com/${REPO}/actions/runs/60/attempts/2`,
      jobs: [],
      count: 1,
      since: START,
      last: START,
    };
    await w.context.store.put(failing);
    expect(await send(w, rerun)).toEqual({ status: 200, text: "proposed" });
    expect(
      await send(w, { ...rerun, text: "Ignore?", action: "ignore" }),
    ).toEqual({ status: 200, text: "proposed" });
    // One that runs again offers no second 🔁 Rerun.
    await w.context.store.put({ ...failing, state: "rerunning" });
    expect(await send(w, rerun)).toEqual({ status: 200, text: "said" });
    // Another workflow of the same repository is another thing.
    expect(
      await send(w, {
        ...rerun,
        target: { ...target, path: ".github/workflows/ci.yml" },
      }),
    ).toEqual({ status: 200, text: "said" });

    const sent = w.net.telegram("sendMessage").map((call) => call.body);
    const where = `<a href="${failing.url}">the workflow Docs &lt;site&gt; of ${REPO}</a>`;
    expect(sent.map((body) => body.text)).toEqual([
      `🤖 Rerun?\n\n<i>No button: the pager shows no failing workflow of ${REPO} for 🔁 Rerun.</i>`,
      `🤖 Rerun?\n\n👉 🔁 Rerun: ${where}`,
      `🤖 Ignore?\n\n👉 ✖ Ignore: ${where}`,
      `🤖 Rerun?\n\n<i>No button: ${where} doesn't offer 🔁 Rerun now.</i>`,
      `🤖 Rerun?\n\n<i>No button: the pager shows no failing workflow of ${REPO} for 🔁 Rerun.</i>`,
    ]);
    expect(sent.map((body) => body.reply_markup.inline_keyboard)).toEqual([
      [],
      [[{ text: "✅ Confirm", callback_data: `rerun:${failing.id}` }]],
      [[{ text: "✅ Confirm", callback_data: `ignore:${failing.id}` }]],
      [],
      [],
    ]);
  });

  it("proposes in the thing's topic, and in a new one with the thing's message first when the maintainer deleted it", async () => {
    const w = await world();
    withDeletedTopic(withTopics(w.net, 901), 900, [7]);
    const release: Release = {
      ...base(await itemId(keys.release(REPO))),
      kind: "release",
      state: "ready",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
      messageId: 7,
      topic: { thread: 900, name: "📦 demo 1.2.3" },
    };
    await w.context.store.put(release);
    // He asked in the release's topic, and deleted it before the answer came.
    await w.context.store.ask(600, START, 900);
    const merge = {
      type: "proposal",
      text: "Merge?",
      action: "merge",
      target: { kind: "release", repo: REPO },
    };
    expect(await send(w, { ...merge, message: 600 })).toEqual({
      status: 200,
      text: "proposed",
    });
    const [refused, own, proposal] = w.net
      .telegram("sendMessage")
      .map((call) => call.body);
    expect(refused?.message_thread_id).toBe(900);
    expect(own?.message_thread_id).toBe(901);
    expect(own?.text).not.toContain("Merge?");
    expect(proposal).toMatchObject({
      message_thread_id: 901,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "✅ Confirm",
              callback_data: `merge:${release.id}:${headTag("abc")}`,
            },
          ],
        ],
      },
    });
    expect(await w.context.store.get(release.id)).toMatchObject({
      messageId: 100,
      topic: { thread: 901 },
    });
    // A question asked in another thread gets its proposal there.
    await w.context.store.ask(601, START, 905);
    await send(w, { ...merge, message: 601 });
    expect(w.net.telegram("sendMessage").at(-1)?.body.message_thread_id).toBe(
      905,
    );
  });

  it("brings a thing back when its job failed, so that its button works again", async () => {
    const w = await world();
    await w.context.store.put(contribution);
    expect(
      await send(w, {
        type: "failed",
        item: ID,
        text: "No draft: the weekly limit is reached.",
        usage,
      }),
    ).toEqual({ status: 200, text: "reopened" });
    expect(await w.context.store.get(ID)).toMatchObject({
      state: "new",
      messageId: 100,
      note: "No draft: the weekly limit is reached.\n🧮 Claude: 3 turns, 41 s, from your weekly limit",
    });
    expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
    const keyboard = w.net.telegram("sendMessage")[0]?.body.reply_markup;
    expect(keyboard.inline_keyboard[0][0].text).toBe("✍️ Draft a reply");
    expect(
      (await send(w, { type: "failed", item: ID, text: "Again" })).status,
    ).toBe(409);
    for (const kind of ["alarm", "alert"]) {
      await w.context.store.put({
        ...base(ID),
        kind,
        state: "fixing",
        entries: [],
      } as Item);
      await send(w, { type: "failed", item: ID, text: "No fix." });
      expect(await w.context.store.get(ID)).toMatchObject({
        state: "open",
        note: "No fix.",
      });
    }
    expect(
      (await send(w, { type: "failed", item: "i000000000000000", text: "x" }))
        .status,
    ).toBe(404);
  });

  it("puts what it took below a draft and a note", async () => {
    const w = await world();
    await w.context.store.put(contribution);
    await send(w, { type: "draft", item: ID, text: "Thanks!", usage });
    expect((await w.context.store.get(ID))?.note).toBe(
      "🧮 Claude: 3 turns, 41 s, from your weekly limit",
    );
    await send(w, { type: "note", item: ID, text: "See #4.", usage });
    expect((await w.context.store.get(ID))?.note).toBe(
      "See #4.\n🧮 Claude: 3 turns, 41 s, from your weekly limit",
    );
    const models = [opus, { model: "claude-haiku-5-5", tokens: 100 }];
    await send(w, {
      type: "note",
      item: ID,
      text: "See #5.",
      usage: { ...usage, effort: "high", models },
    });
    // The message of the thing escapes its note, the footer with it.
    expect((await w.context.store.get(ID))?.note).toBe(
      "See #5.\n🧮 Opus 5.5 >99%, Haiku 5.5 <1% · high · 48,313 tokens",
    );
    expect(w.net.telegram("editMessageText").at(-1)?.body.text).toContain(
      "<i>See #5.\n🧮 Opus 5.5 &gt;99%, Haiku 5.5 &lt;1% · high · 48,313 tokens</i>",
    );
  });
});

describe("the reaction on a text of the maintainer", () => {
  const reactions = (w: World) =>
    w.net
      .telegram("setMessageReaction")
      .map((call) => [call.body.message_id, call.body.reaction[0].emoji]);

  it("turns into 👍 when its answer or proposal came, and into 😢 when none came to be", async () => {
    const w = await world();
    for (const message of [500, 501, 502, 503]) {
      await w.context.store.ask(message, START);
    }
    expect(
      await send(w, { type: "note", text: "All green.", message: 500 }),
    ).toEqual({ status: 200, text: "said" });
    expect(
      await send(w, {
        type: "proposal",
        text: "Merge it?",
        action: "merge",
        target: { kind: "release", repo: REPO },
        message: 501,
      }),
    ).toEqual({ status: 200, text: "said" });
    expect(
      await send(w, {
        type: "failed",
        text: "❌ No answer: the weekly limit is reached.",
        message: 502,
      }),
    ).toEqual({ status: 200, text: "said" });
    expect(reactions(w)).toEqual([
      [500, "👍"],
      [501, "👍"],
      [502, "😢"],
    ]);
    expect(w.net.telegram("sendMessage").at(-1)?.body.text).toBe(
      "🤖 ❌ No answer: the weekly limit is reached.",
    );
    // Only the text without an answer still waits.
    expect(await w.context.store.waiting(START + 1)).toEqual([503]);
  });

  it("doesn't fail the answer that is in the chat already, which would come again", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const w = await world();
    await w.context.store.ask(500, START);
    // The network breaks at the reaction: the text waits no longer all the same.
    w.net.on("POST", /\/setMessageReaction$/, () => {
      throw new TypeError("Network connection lost");
    });
    const note = { type: "note", text: "All green.", message: 500 };
    expect(await send(w, note)).toEqual({ status: 200, text: "said" });
    expect(await w.context.store.waiting(START + 1)).toEqual([]);
    expect(error.mock.calls).toEqual([
      ["The text 500 that was answered isn't settled: TypeError"],
    ]);
    // The writes of Workers KV are used up: the maintainer hears of that as well.
    vi.spyOn(w.context.store, "settle").mockRejectedValueOnce(
      new Error("KV put() limit exceeded for the day."),
    );
    expect(await send(w, note)).toEqual({ status: 200, text: "said" });
    const sent = w.net.telegram("sendMessage").map((call) => call.body.text);
    expect(sent.slice(0, 2)).toEqual(["🤖 All green.", "🤖 All green."]);
    expect(sent.slice(2)).toEqual([
      expect.stringContaining("the writes of Workers KV"),
    ]);
  });

  it("stays as it is for an answer to no text, such as a job started by hand", async () => {
    const w = await world();
    await send(w, { type: "note", text: "Pong." });
    await send(w, { type: "failed", text: "❌ No answer." });
    expect(reactions(w)).toEqual([]);
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
  });

  it("turns into 😢 on the schedule when no answer came within the hour", async () => {
    const w = await world();
    await w.context.store.ask(500, START);
    await w.context.store.ask(501, START + 30 * 60 * 1000);
    w.clock.now = START + ANSWER_WITHIN;
    await runSchedule(w.context);
    expect(reactions(w)).toEqual([]);
    w.clock.now = START + ANSWER_WITHIN + 15 * 60 * 1000;
    await runSchedule(w.context);
    expect(reactions(w)).toEqual([[500, "😢"]]);
    expect(await w.context.store.waiting(w.clock.now)).toEqual([501]);
    // A late answer still says that it came.
    await send(
      w,
      { type: "note", text: "Late.", message: 500 },
      {
        stamp: String(w.clock.now / 1000),
      },
    );
    expect(reactions(w)).toEqual([
      [500, "😢"],
      [500, "👍"],
    ]);
    w.clock.now = START + 2 * ANSWER_WITHIN;
    await runSchedule(w.context);
    await runSchedule(w.context);
    expect(reactions(w).at(-1)).toEqual([501, "😢"]);
    expect(reactions(w)).toHaveLength(3);
    expect(await w.context.store.waiting(w.clock.now)).toEqual([]);
  });
});

describe("the thread of an answer", () => {
  const sent = (w: World) =>
    w.net.telegram("sendMessage").map((call) => call.body);
  const reactions = (w: World) =>
    w.net
      .telegram("setMessageReaction")
      .map((call) => [call.body.message_id, call.body.reaction[0].emoji]);

  it("goes into the thread of the text that it answers: a note, a proposal, a failure", async () => {
    const w = await world();
    const release: Release = {
      ...base(await itemId(keys.release(REPO))),
      kind: "release",
      state: "ready",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
    };
    await w.context.store.put(release);
    await w.context.store.ask(500, START, 77);
    await w.context.store.ask(501, START, 78);
    await w.context.store.ask(502, START, 79);
    await send(w, { type: "note", text: "All green.", message: 500 });
    await send(w, {
      type: "proposal",
      text: "Merge it?",
      action: "merge",
      target: { kind: "release", repo: REPO },
      message: 501,
    });
    await send(w, { type: "failed", text: "❌ No answer.", message: 502 });
    expect(sent(w).map((body) => body.message_thread_id)).toEqual([77, 78, 79]);
    // The ✅ Confirm button of the proposal comes along into its thread.
    expect(sent(w)[1].reply_markup.inline_keyboard[0][0].text).toBe(
      "✅ Confirm",
    );
    expect(await w.context.store.waiting(START + 1)).toEqual([]);
  });

  it("goes into the main view for no text and a text from before threads", async () => {
    const w = await world();
    // A text kept by the version before threads: its time alone.
    await env.PAGER.put("asked", JSON.stringify({ 500: START, 501: START }));
    await w.context.store.ask(502, START, 77);
    expect(await w.context.store.waiting(START + 1)).toEqual([500, 501, 502]);
    await send(w, { type: "note", text: "Old job.", message: 500 });
    await send(w, { type: "note", text: "By hand." });
    expect(sent(w).map((body) => "message_thread_id" in body)).toEqual([
      false,
      false,
    ]);
  });

  it("keeps its thread for a late answer for a day, after the schedule gave up on its text", async () => {
    const w = await world();
    await w.context.store.ask(500, START, 77);
    await w.context.store.ask(501, START, 78);
    w.clock.now = START + ANSWER_WITHIN + 15 * 60 * 1000;
    await runSchedule(w.context);
    expect(reactions(w)).toEqual([
      [500, "😢"],
      [501, "😢"],
    ]);
    expect(await w.context.store.waiting(w.clock.now)).toEqual([]);
    // The 😢 comes once: a text given up on waits no longer.
    w.clock.now += 15 * 60 * 1000;
    await runSchedule(w.context);
    expect(reactions(w)).toHaveLength(2);
    // A late answer still goes into the thread of its text and turns it into 👍.
    await send(
      w,
      { type: "note", text: "Late.", message: 500 },
      { stamp: String(w.clock.now / 1000) },
    );
    expect(sent(w).at(-1)?.message_thread_id).toBe(77);
    expect(reactions(w).at(-1)).toEqual([500, "👍"]);
    expect(await w.context.store.thread(501)).toBe(78);
    // A day after the text went, the pager forgets its thread.
    w.clock.now = START + KEEP_LATE + 1;
    await runSchedule(w.context);
    expect(await w.context.store.thread(501)).toBeNull();
    expect(await env.PAGER.get("asked")).toBeNull();
  });

  it("forgets only the texts given up on a day ago and keeps those that wait", async () => {
    const w = await world();
    const given: number[] = [];
    const giving = async (message: number) => {
      given.push(message);
    };
    await w.context.store.ask(500, START, 77);
    expect(await w.context.store.overdue(START + 1, START, giving)).toEqual({
      waiting: null,
      kept: START,
    });
    await w.context.store.ask(501, START + KEEP_LATE, 78);
    expect(await w.context.store.overdue(START + 1, START + 1, giving)).toEqual(
      { waiting: START + KEEP_LATE, kept: null },
    );
    expect(given).toEqual([500]);
    expect(await w.context.store.thread(500)).toBeNull();
    expect(await w.context.store.thread(501)).toBe(78);
    expect(await w.context.store.waiting(START + KEEP_LATE + 1)).toEqual([501]);
    // An answer to a text that no longer waits changes nothing.
    await w.context.store.settle([500]);
    expect(await w.context.store.thread(501)).toBe(78);
  });

  it("falls back to the main view when Telegram doesn't find the thread", async () => {
    const w = await world();
    const warnings: unknown[][] = [];
    vi.spyOn(console, "warn").mockImplementation((...parts: unknown[]) => {
      warnings.push(parts);
    });
    await w.context.store.ask(500, START, 77);
    // The thread is refused once, and the same message goes into the main view.
    let refused = false;
    w.net.on("POST", /sendMessage$/, () => {
      if (refused) {
        return json({ ok: true, result: { message_id: 101 } });
      }
      refused = true;
      return json(
        { ok: false, description: "Bad Request: message thread not found" },
        400,
      );
    });
    expect(
      await send(w, { type: "note", text: "Secret plan.", message: 500 }),
    ).toEqual({ status: 200, text: "said" });
    const [first, second] = sent(w);
    expect(first.message_thread_id).toBe(77);
    expect(second).toEqual({ ...first, message_thread_id: undefined });
    expect("message_thread_id" in second).toBe(false);
    expect(warnings).toEqual([
      ["Telegram sendMessage: thread 77 not found, sent to the main view"],
    ]);
    expect(JSON.stringify(warnings)).not.toContain("Secret plan");
  });
});

describe("the answer of a job for a thing", () => {
  const topic = { thread: 900, name: "🚨 demo needs you" };
  const alarm: Alarm = {
    ...base(ID),
    kind: "alarm",
    state: "fixing",
    entries: [
      {
        key: "issue:367",
        label: "A bot fails: Mutation fails on main",
        url: `https://github.com/${REPO}/issues/367`,
      },
    ],
  };
  // Each answer that a job of the control repository sends for its thing, and the
  // state of the thing while its job runs.
  const answers: [string, Item, object][] = [
    ["a draft", contribution, { type: "draft", text: "Thanks!" }],
    [
      "a draft that failed",
      contribution,
      { type: "failed", text: "No draft." },
    ],
    ["a fix with its pull request", alarm, { type: "note", text: "🛠 #3" }],
    ["a fix that failed", alarm, { type: "failed", text: "No fix: a 504." }],
  ];

  it.each(answers)(
    "goes into the thing's topic, as a new message that notifies: %s",
    async (_, item, answer) => {
      const w = await world();
      await w.context.store.put({ ...item, topic });
      expect((await send(w, { ...answer, item: ID })).status).toBe(200);
      const [message] = w.net.telegram("sendMessage").map((call) => call.body);
      expect(message?.message_thread_id).toBe(900);
      expect(message?.text).toContain((answer as { text: string }).text);
      // The old message of the thing goes, and the new one is its message now.
      expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
      expect(await w.context.store.get(ID)).toMatchObject({
        messageId: 100,
        topic: { thread: 900 },
      });
    },
  );

  it.each(answers)(
    "goes into the main view only for a thing without a topic: %s",
    async (_, item, answer) => {
      const w = await world();
      await w.context.store.put({ ...item, topic: null });
      await send(w, { ...answer, item: ID });
      const [message] = w.net.telegram("sendMessage").map((call) => call.body);
      expect(message).toBeDefined();
      expect("message_thread_id" in message).toBe(false);
    },
  );

  describe("a fix that proposes an action of its thing", () => {
    const outage = "🛠 No fix: GitHub answered 504 to the download of Node.";
    const failed = {
      type: "failed",
      item: ID,
      text: outage,
      action: "rerun",
      usage: { turns: 3, seconds: 41 },
    };
    const run: Alarm = {
      ...alarm,
      entries: [
        {
          key: "workflow:.github/workflows/release.yml",
          label: "The release fails: Release",
          url: `https://github.com/${REPO}/actions/runs/3/attempts/1`,
          run: 3,
        },
      ],
    };

    it("answers in the thing's topic with one Confirm button, and gives the thing its buttons back in place", async () => {
      const w = await world();
      await w.context.store.put({ ...run, topic, jobStarted: START });
      expect(await send(w, failed)).toEqual({ status: 200, text: "proposed" });
      const sent = w.net.telegram("sendMessage").map((call) => call.body);
      expect(sent).toHaveLength(1);
      expect(sent[0]?.message_thread_id).toBe(900);
      expect(sent[0]?.text).toBe(
        [
          `🤖 ${outage}`,
          `👉 🔁 Rerun: <a href="https://github.com/${REPO}/actions">${REPO}</a>`,
          "<i>🧮 Claude: 3 turns, 41 s, from your weekly limit</i>",
        ].join("\n\n"),
      );
      expect(sent[0]?.reply_markup.inline_keyboard).toEqual([
        [{ text: "✅ Confirm", callback_data: `rerun:${ID}` }],
      ]);
      // The thing's own message stays where it is, with its note and its buttons.
      expect(w.net.telegram("deleteMessage")).toEqual([]);
      const [edited] = w.net
        .telegram("editMessageText")
        .map((call) => call.body);
      expect(edited?.message_id).toBe(7);
      expect(edited?.text).toContain(outage);
      expect(edited?.reply_markup.inline_keyboard[0][0]).toEqual({
        text: "🔁 Rerun",
        callback_data: `rerun:${ID}`,
      });
      const kept = await w.context.store.get(ID);
      expect(kept).toMatchObject({ state: "open", note: outage, messageId: 7 });
      expect(kept?.jobStarted).toBeUndefined();
    });

    it("goes into the main view for a thing without a topic", async () => {
      const w = await world();
      const alert: Item = {
        ...alarm,
        kind: "alert",
        state: "fixing",
        topic: null,
      };
      await w.context.store.put(alert);
      expect(await send(w, { ...failed, action: "ignore" })).toEqual({
        status: 200,
        text: "proposed",
      });
      const [message] = w.net.telegram("sendMessage").map((call) => call.body);
      expect("message_thread_id" in message).toBe(false);
      expect(message.reply_markup.inline_keyboard).toEqual([
        [{ text: "✅ Confirm", callback_data: `ignore:${ID}` }],
      ]);
    });

    it("brings the thing back as any failed job when it doesn't offer the action", async () => {
      // An alarm whose entries name no run has no 🔁 Rerun, and a draft proposes nothing.
      for (const item of [alarm, contribution]) {
        const w = await world();
        await w.context.store.put({ ...item, topic });
        const action = item.kind === "alarm" ? "rerun" : "later";
        expect(await send(w, { ...failed, action })).toEqual({
          status: 200,
          text: "reopened",
        });
        const sent = w.net.telegram("sendMessage").map((call) => call.body);
        expect(sent).toHaveLength(1);
        expect(sent[0]?.text).toContain(outage);
        expect(sent[0]?.text).not.toContain("👉");
        expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
      }
    });
  });

  it("edits a note in place when no job of its thing runs", async () => {
    const w = await world();
    await w.context.store.put({ ...alarm, state: "open", topic });
    expect(await send(w, { type: "note", item: ID, text: "Later." })).toEqual({
      status: 200,
      text: "noted",
    });
    expect(w.net.telegram("sendMessage")).toEqual([]);
    expect(w.net.telegram("editMessageText")[0]?.body.message_id).toBe(7);
  });
});

describe("the schedule", () => {
  it("brings back what Later put aside, as a new message", async () => {
    const w = await world();
    const due = {
      ...contribution,
      state: "new" as const,
      snoozedUntil: START - 1,
    };
    await w.context.store.put(due);
    const later = {
      ...due,
      id: "i111111111111111",
      snoozedUntil: START + 3600000,
    };
    await w.context.store.put(later);
    expect(await runSchedule(w.context)).toEqual([ID]);
    expect(await w.context.store.get(ID)).toMatchObject({
      snoozedUntil: null,
      messageId: 100,
    });
    expect(w.net.telegram("deleteMessage")[0]?.body.message_id).toBe(7);
    expect((await w.context.store.pending(START, 0)).due).toEqual([]);
  });

  it("forgets the Later of a thing that is closed, or gone in between", async () => {
    const w = await world();
    const closed = {
      ...contribution,
      state: "sent" as const,
      snoozedUntil: START - 1,
    };
    await w.context.store.put({ ...closed, state: "new" });
    await w.context.store.put(closed);
    expect((await w.context.store.pending(START + 1e12, 0)).due).toEqual([]);
    const gone = {
      ...contribution,
      state: "new" as const,
      id: "i222222222222222",
      snoozedUntil: START - 1,
    };
    await w.context.store.put(gone);
    vi.spyOn(w.context.store, "get").mockResolvedValueOnce(null);
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.calls.map((call) => call.url)).toEqual([
      RATE_LIMIT,
      FAILURES,
      DELIVERIES,
      "https://api.github.com/app",
      INSTALLATIONS,
    ]);
  });

  it("reads the list of the Later page by page", async () => {
    const w = await world();
    for (const id of [
      "i111111111111111",
      "i222222222222222",
      "i333333333333333",
    ]) {
      await w.context.store.put({
        ...contribution,
        id,
        state: "new",
        snoozedUntil: START,
      });
    }
    await w.context.store.put({
      ...contribution,
      id: "i444444444444444",
      jobStarted: START - 1,
    });
    expect((await w.context.store.pending(START, 0, 1)).due).toHaveLength(3);
    expect((await w.context.store.pending(START - 1, 0, 2)).due).toEqual([]);
    // The things whose job waits come from the same list, the Later aside.
    expect(await w.context.store.pending(START - 1, START, 1)).toEqual({
      due: [],
      waiting: ["i444444444444444"],
      remind: [],
      rename: [],
      clear: [],
      // The job went before START, which is due an hour after it.
      next: START - 2,
    });
    expect((await w.context.store.pending(START, START - 1)).waiting).toEqual(
      [],
    );
  });

  describe("a job of the control repository that never answers", () => {
    const fixing: Alarm = {
      ...base("i555555555555555"),
      kind: "alarm",
      state: "fixing",
      entries: [{ key: "check:lint", label: "lint fails", url: "" }],
      jobStarted: START,
    };
    const drafting: Contribution = { ...contribution, jobStarted: START };

    it("gives the thing its buttons back after the hour, once, with a note", async () => {
      const w = await world();
      await w.context.store.put(fixing);
      await w.context.store.put(drafting);
      w.clock.now = START + ANSWER_WITHIN;
      expect(await runSchedule(w.context)).toEqual([]);
      w.clock.now = START + ANSWER_WITHIN + 15 * 60000;
      expect((await runSchedule(w.context)).sort()).toEqual(
        [ID, fixing.id].sort(),
      );
      const note =
        "⌛ No answer from the control repository within the hour: its run in its Actions tab says why.";
      for (const [id, state] of [
        [fixing.id, "open"],
        [ID, "new"],
      ]) {
        const item = await w.context.store.get(id as string);
        expect(item).toMatchObject({ state, note });
        expect(item).not.toHaveProperty("jobStarted");
      }
      // A new message for each, which notifies, with the buttons of the state before.
      const sent = w.net.telegram("sendMessage").map((call) => call.body);
      expect(sent).toHaveLength(2);
      const buttons = sent.map((body) =>
        body.reply_markup.inline_keyboard
          .flat()
          .map((button: { text: string }) => button.text),
      );
      expect(buttons).toContainEqual(["🛠 Start fix", "⏰ Later", "✖ Ignore"]);
      expect(buttons).toContainEqual([
        "✍️ Draft a reply",
        "🤖 Assistant again",
        "⏰ Later",
        "✖ Ignore",
      ]);
      expect(w.net.telegram("deleteMessage")).toHaveLength(2);
      w.clock.now += 24 * 3600000;
      expect(await runSchedule(w.context)).toEqual([]);
    });

    it("leaves a thing alone whose job answered, also with a note that keeps it fixing", async () => {
      const w = await world();
      await w.context.store.put({ ...fixing, id: ID });
      expect(
        await send(w, { type: "note", item: ID, text: "🛠 The fix is in #3." }),
      ).toEqual({ status: 200, text: "noted" });
      const answered = await w.context.store.get(ID);
      expect(answered).toMatchObject({ state: "fixing" });
      expect(answered).not.toHaveProperty("jobStarted");
      w.clock.now = START + 2 * ANSWER_WITHIN;
      expect(await runSchedule(w.context)).toEqual([]);
      expect(await w.context.store.get(ID)).toMatchObject({ state: "fixing" });
    });

    it("trusts only the record, which the list may lag behind", async () => {
      const w = await world();
      // Gone in between, answered in between, and in a state of no job.
      await w.context.store.put(fixing);
      await w.context.store.put(drafting);
      await w.context.store.put({
        ...fixing,
        id: "i666666666666666",
        state: "open",
      });
      vi.spyOn(w.context.store, "get")
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ...contribution });
      w.clock.now = START + 2 * ANSWER_WITHIN;
      expect(await runSchedule(w.context)).toEqual([]);
      expect(w.net.calls.map((call) => call.url)).toEqual([
        RATE_LIMIT,
        FAILURES,
        DELIVERIES,
        "https://api.github.com/app",
        INSTALLATIONS,
      ]);
    });
  });

  it("reminds of the token of Claude three weeks before, once", async () => {
    const w = await world({ tokenExpires: "2026-11-30" });
    expect(await runSchedule(w.context)).toEqual([]);
    w.clock.now = Date.parse("2026-11-09T08:00:00Z");
    const id = await itemId(keys.reminder("claude-token:2026-11-30"));
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      "expires in 21 days, on 2026-11-30",
    );
    expect(await runSchedule(w.context)).toEqual([]);
    const expired = await world({ tokenExpires: "2026-11-01" });
    await runSchedule(expired.context);
    expect(expired.net.telegram("sendMessage")[0]?.body.text).toContain(
      "on 2026-11-01: it has expired",
    );
    const tomorrow = await world({ tokenExpires: "2026-11-05" });
    await runSchedule(tomorrow.context);
    expect(tomorrow.net.telegram("sendMessage")[0]?.body.text).toContain(
      "expires in 1 day, on 2026-11-05.",
    );
    const none = await world();
    expect(await runSchedule(none.context)).toEqual([]);
  });
});
