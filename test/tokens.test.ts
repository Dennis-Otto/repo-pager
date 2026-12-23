// The tokens of the maintainer that expire: GITHUB_USER_TOKEN, whose day the schedule
// reads from GitHub once a day, PAGER_FIX_TOKEN, whose day the control repository
// names, and the reminder of each three weeks before; and the answer of ✅ Send and
// 🤖 Assistant again when GitHub refuses the token.
import { env } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { makeContext } from "../src/context.ts";
import { handleControl } from "../src/control.ts";
import { hmacHex } from "../src/crypto.ts";
import type { Context } from "../src/pager.ts";
import { runSchedule } from "../src/schedule.ts";
import type { PagerEnv, Settings } from "../src/settings.ts";
import { itemId, keys } from "../src/store.ts";
import type { Contribution, Item, Reminder } from "../src/things.ts";
import {
  dayOf,
  expiryOf,
  readTokens,
  TOKENS,
  type Tokens,
  tokensOf,
} from "../src/tokens.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  base,
  CHAT,
  DELIVERIES,
  FAILURES,
  INSTALLATIONS,
  json,
  RATE_LIMIT,
  START,
  settings,
  type World,
  withTopics,
  world,
} from "./helpers.ts";

const DAY = 24 * 60 * 60 * 1000;
const HEADER = "github-authentication-token-expiration";

/** GitHub's answer to GET /rate_limit, with the day of the token in its header, if any. */
function limits(expires?: string): () => Response {
  return () =>
    new Response(JSON.stringify({ resources: {} }), {
      headers: {
        "content-type": "application/json",
        ...(expires === undefined ? {} : { [HEADER]: expires }),
      },
    });
}

function checks(w: World): number {
  return w.net.calls.filter((call) => call.url === RATE_LIMIT).length;
}

/** The same pager with other settings, such as a new token: the same storage and network. */
async function withSettings(
  w: World,
  overrides: Partial<Settings>,
): Promise<Context> {
  return makeContext(
    await settings(overrides),
    env as PagerEnv,
    w.net.fetch,
    () => w.clock.now,
    async () => {},
    undefined,
    w.context.local,
  );
}

async function reminder(name: string): Promise<string> {
  return itemId(keys.reminder(name));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the day on which a token expires", () => {
  it("is the day in UTC of the header of GitHub, in each form that it takes", () => {
    expect(expiryOf("2026-12-03 10:00:00 UTC")).toBe("2026-12-03");
    expect(expiryOf(" 2026-12-03 10:00:00 ")).toBe("2026-12-03");
    expect(expiryOf("2026-12-03T10:00:00Z")).toBe("2026-12-03");
    expect(expiryOf("2026-12-03 20:00:00 -0800")).toBe("2026-12-04");
    expect(expiryOf("2026-12-03 01:00:00 +02:00")).toBe("2026-12-02");
  });

  it("is none without the header, or for one that the pager can't read", () => {
    expect(expiryOf(null)).toBeNull();
    expect(expiryOf("")).toBeNull();
    expect(expiryOf("next week")).toBeNull();
    expect(expiryOf("2026-13-45 10:00:00 UTC")).toBeNull();
  });

  it("comes from a body of the control repository as a day, or null for none", () => {
    expect(tokensOf({ fix: "2026-12-03" })).toEqual({ fix: "2026-12-03" });
    expect(tokensOf({ fix: null })).toEqual({ fix: null });
    expect(tokensOf({ fix: "2026-12-03T10:00:00Z" })).toBeUndefined();
    expect(tokensOf({ fix: "2026-13-01" })).toBeUndefined();
    expect(tokensOf({ fix: "2026-02-30" })).toBeUndefined();
    expect(tokensOf({ fix: 3 })).toBeUndefined();
    expect(tokensOf({ other: "2026-12-03" })).toBeUndefined();
    expect(tokensOf(null)).toBeUndefined();
    expect(tokensOf(undefined)).toBeUndefined();
    expect(dayOf(START)).toBe("2026-11-04");
  });
});

describe("GITHUB_USER_TOKEN", () => {
  it("is checked once a day, and reminds three weeks before its day, once", async () => {
    const w = await world();
    withTopics(w.net);
    w.net.on("GET", "/rate_limit", limits("2026-12-03 10:00:00 UTC"));
    // 29 days before: no reminder yet.
    expect(await runSchedule(w.context)).toEqual([]);
    expect(checks(w)).toBe(1);
    expect(
      w.net.calls.find((call) => call.url === RATE_LIMIT)?.headers,
    ).toMatchObject({
      authorization: "Bearer user-token",
    });
    expect((await readTokens(w.context)).user).toEqual({
      expires: "2026-12-03",
    });
    w.clock.now = START + 12 * 60 * 60 * 1000;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(checks(w)).toBe(1);

    w.clock.now = Date.parse("2026-11-12T08:00:00Z");
    const id = await reminder("user-token:2026-12-03");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(checks(w)).toBe(2);
    expect(w.net.telegram("createForumTopic")[0]?.body.name).toBe(
      "🔔 GitHub token of the pager",
    );
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain(
      "GITHUB_USER_TOKEN, expires in 21 days, on 2026-12-03",
    );
    expect(text).toContain("npx wrangler secret put GITHUB_USER_TOKEN");
    expect(text).not.toContain("user-token");
    expect(await w.context.store.get(id)).toMatchObject({
      kind: "reminder",
      token: "user",
      state: "open",
    });
    w.clock.now += DAY;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(checks(w)).toBe(3);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
  });

  it("says when its day has passed", async () => {
    const w = await world();
    w.net.on("GET", "/rate_limit", limits("2026-11-01 10:00:00 UTC"));
    const id = await reminder("user-token:2026-11-01");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      "GITHUB_USER_TOKEN, expires on 2026-11-01: it has expired",
    );
  });

  it("reminds of nothing without the header, a token without a day", async () => {
    const w = await world();
    expect(await runSchedule(w.context)).toEqual([]);
    expect((await readTokens(w.context)).user).toEqual({ expires: null });
    expect(w.net.telegram("sendMessage")).toHaveLength(0);
  });

  it("reminds once while GitHub refuses it, and asks about a new token at once", async () => {
    const w = await world();
    w.net.on("GET", "/rate_limit", () =>
      json({ message: "Bad credentials" }, 401),
    );
    const id = await reminder("user-token:refused:2026-11-04");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      "GitHub refuses the token of the pager, GITHUB_USER_TOKEN: it expired or was revoked",
    );
    w.clock.now += DAY;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(checks(w)).toBe(2);
    expect((await readTokens(w.context)).user).toEqual({
      expires: null,
      refused: "2026-11-04",
    });

    // A new token, set the same day: asked about at once, and it passes.
    const renewed = await withSettings(w, { userToken: "new-token" });
    w.net.on("GET", "/rate_limit", limits("2027-02-01 10:00:00 UTC"));
    expect(await runSchedule(renewed)).toEqual([]);
    expect(checks(w)).toBe(3);
    expect((await readTokens(w.context)).user).toEqual({
      expires: "2027-02-01",
    });

    // Refused later, after its day was known: the day stays, the refusal is new.
    w.clock.now += DAY;
    w.net.on("GET", "/rate_limit", () =>
      json({ message: "Bad credentials" }, 401),
    );
    const again = await reminder("user-token:refused:2026-11-06");
    expect(await runSchedule(renewed)).toEqual([again]);
    expect((await readTokens(w.context)).user).toEqual({
      expires: "2027-02-01",
      refused: "2026-11-06",
    });
  });

  it("is asked about again on the next run when GitHub fails to answer", async () => {
    const w = await world();
    const errors: string[] = [];
    vi.spyOn(console, "error").mockImplementation((...parts: unknown[]) => {
      errors.push(parts.join(" "));
    });
    w.net.on("GET", "/rate_limit", () => json({ message: "Unicorn" }, 503));
    expect(await runSchedule(w.context)).toEqual([]);
    expect(errors).toEqual([
      "The check of GITHUB_USER_TOKEN failed: GitHub answered 503: Unicorn",
    ]);
    expect(await readTokens(w.context)).toEqual({});
    // The rest of the run went on.
    expect(w.net.calls.map((call) => call.url)).toEqual([
      RATE_LIMIT,
      FAILURES,
      DELIVERIES,
      "https://api.github.com/app",
      INSTALLATIONS,
    ]);
    w.net.on("GET", "/rate_limit", limits());
    await runSchedule(w.context);
    expect(checks(w)).toBe(2);
    expect((await readTokens(w.context)).checked?.day).toBe("2026-11-04");
  });

  it("passes on an error that isn't an answer of GitHub, which the next run asks again after", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const w = await world();
    w.net.on("GET", "/rate_limit", () => {
      throw new TypeError("Network connection lost");
    });
    expect(await runSchedule(w.context)).toEqual([]);
    expect(error).toHaveBeenCalledWith(
      "The schedule failed at the reminders of the tokens, the check of GITHUB_USER_TOKEN:",
      "TypeError",
    );
    expect((await readTokens(w.context)).checked).toBeUndefined();
  });

  it("isn't asked about without the token, or when the run has no call left", async () => {
    const without = await world({ userToken: null });
    // A day that the pager learned while the token was set doesn't count.
    await without.context.local.put<Tokens>(TOKENS, {
      user: { expires: "2026-11-10" },
    });
    expect(await runSchedule(without.context)).toEqual([]);
    expect(checks(without)).toBe(0);

    const busy = await world();
    const counted = busy.context.subrequests;
    busy.context.subrequests = () => counted() + 50;
    expect(await runSchedule(busy.context)).toEqual([]);
    expect(checks(busy)).toBe(0);
    expect(await readTokens(busy.context)).toEqual({});
  });

  it("reminds in the language of the pager", async () => {
    const w = await world({ language: "de" });
    withTopics(w.net);
    w.net.on("GET", "/rate_limit", limits("2026-11-25 10:00:00 UTC"));
    await runSchedule(w.context);
    expect(w.net.telegram("createForumTopic")[0]?.body.name).toBe(
      "🔔 GitHub-Token des Pagers",
    );
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      "GITHUB_USER_TOKEN, läuft in 21 Tagen ab, am 25.11.2026",
    );
  });
});

describe("a button that acts in the maintainer's name", () => {
  const drafted: Contribution = {
    ...base("i0123456789abcde"),
    kind: "contribution",
    state: "draft",
    number: 12,
    pull: false,
    title: "It breaks",
    url: "https://github.com/Dennis-Otto/demo/issues/12",
    author: "octocat",
    draft: "Thanks!",
    draftVersion: 2,
  };

  async function press(w: World, item: Item, data: string) {
    await w.context.store.put(item);
    await handleUpdate(w.context, {
      callback_query: { id: "q1", from: { id: CHAT }, data },
    });
    return {
      answer: w.net.telegram("answerCallbackQuery").at(-1)?.body,
      item: await w.context.store.get(item.id),
    };
  }

  it("says that GitHub refuses the token when it answers 401", async () => {
    const w = await world();
    w.net
      .on("POST", "/repos/Dennis-Otto/demo/issues/12/comments", () =>
        json({ message: "Bad credentials" }, 401),
      )
      // 🤖 Assistant again asks for the default branch first, refused the same.
      .on("GET", "/repos/Dennis-Otto/demo", () =>
        json({ message: "Bad credentials" }, 401),
      );
    const sent = await press(w, drafted, `send:${drafted.id}:2`);
    expect(sent.answer).toMatchObject({
      text: 'GitHub refuses GITHUB_USER_TOKEN: it expired or was revoked. Make a new one and set it with "npx wrangler secret put GITHUB_USER_TOKEN", as docs/setup.md says.',
      show_alert: true,
    });
    expect(sent.answer.text.length).toBeLessThanOrEqual(200);
    expect(sent.item?.state).toBe("draft");
    const again = await press(
      w,
      { ...drafted, state: "new", draft: null },
      `assistant:${drafted.id}`,
    );
    expect(again.answer.text).toContain("it expired or was revoked");
  });

  it("still names any other refusal of GitHub as it is", async () => {
    const w = await world();
    w.net.on("POST", "/repos/Dennis-Otto/demo/issues/12/comments", () =>
      json(
        { message: "Resource not accessible by personal access token" },
        403,
      ),
    );
    const { answer } = await press(w, drafted, `send:${drafted.id}:2`);
    expect(answer.text).toBe(
      "GitHub refused: Resource not accessible by personal access token",
    );
  });
});

describe("PAGER_FIX_TOKEN", () => {
  async function send(w: World, value: unknown) {
    const body = JSON.stringify(value);
    const stamp = String(START / 1000);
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
    return response.text();
  }

  it("takes its day from any body of the control repository, and reminds three weeks before", async () => {
    const w = await world();
    withTopics(w.net);
    expect(
      await send(w, {
        type: "note",
        text: "Nothing to fix.",
        tokens: { fix: "2026-11-20" },
      }),
    ).toBe("said");
    expect((await readTokens(w.context)).fix).toEqual({
      expires: "2026-11-20",
    });
    const id = await reminder("fix-token:2026-11-20");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("createForumTopic").at(-1)?.body.name).toBe(
      "🔔 Token of 🛠 Start fix",
    );
    expect(w.net.telegram("sendMessage").at(-1)?.body.text).toContain(
      "PAGER_FIX_TOKEN in Dennis-Otto/control expires in 16 days, on 2026-11-20",
    );
    expect(((await w.context.store.get(id)) as Reminder).token).toBe("fix");
    expect(await runSchedule(w.context)).toEqual([]);

    await send(w, {
      type: "note",
      text: "Late.",
      tokens: { fix: "2026-11-01" },
    });
    const expired = await reminder("fix-token:2026-11-01");
    expect(await runSchedule(w.context)).toEqual([expired]);
    expect(w.net.telegram("sendMessage").at(-1)?.body.text).toContain(
      "PAGER_FIX_TOKEN in Dennis-Otto/control expires on 2026-11-01: it has expired",
    );
  });

  it("passes over a day that it can't read, and reminds of none for a token without a day", async () => {
    const w = await world();
    await send(w, { type: "note", text: "A.", tokens: { fix: "2026-11-20" } });
    const put = vi.spyOn(w.context.local, "put");
    expect(
      await send(w, { type: "note", text: "B.", tokens: { fix: "soon" } }),
    ).toBe("said");
    expect(
      await send(w, { type: "note", text: "C.", tokens: "2026-11-20" }),
    ).toBe("said");
    // The same day again writes nothing.
    await send(w, { type: "note", text: "D.", tokens: { fix: "2026-11-20" } });
    expect(put).not.toHaveBeenCalled();
    expect((await readTokens(w.context)).fix).toEqual({
      expires: "2026-11-20",
    });
    await send(w, { type: "note", text: "E.", tokens: { fix: null } });
    expect((await readTokens(w.context)).fix).toEqual({ expires: null });
    const shown = await runSchedule(w.context);
    expect(shown).toEqual([]);
  });

  it("is learned from no body that the pager refuses", async () => {
    const w = await world();
    expect(await send(w, { type: "nope", tokens: { fix: "2026-11-20" } })).toBe(
      "Bad Request",
    );
    expect(await readTokens(w.context)).toEqual({});
  });
});

describe("the reminder of a token's day", () => {
  // Three weeks before START (2026-11-04), the token of Claude expires on this day.
  const EXPIRES = "2026-11-25";
  const ON_THE_DAY = Date.parse("2026-11-25T08:00:00Z");

  async function press(w: World, action: "later" | "done", id: string) {
    await handleUpdate(w.context, {
      callback_query: { id: "q1", from: { id: CHAT }, data: `${action}:${id}` },
    });
  }

  function lastText(w: World): unknown {
    return w.net.telegram("sendMessage").at(-1)?.body.text;
  }

  it("says that the token expired, in a new message, once, on its day", async () => {
    const w = await world({ tokenExpires: EXPIRES });
    const id = await reminder(`claude-token:${EXPIRES}`);
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(lastText(w)).toContain("expires in 21 days, on 2026-11-25");
    const first = (await w.context.store.get(id))?.messageId;

    w.clock.now = Date.parse("2026-11-24T23:50:00Z");
    expect(await runSchedule(w.context)).toEqual([]);
    w.clock.now = Date.parse("2026-11-25T00:05:00Z");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
    expect(lastText(w)).toContain("expires on 2026-11-25: it has expired");
    expect(
      w.net.telegram("deleteMessage").map((call) => call.body.message_id),
    ).toEqual([first]);
    expect(await w.context.store.get(id)).toMatchObject({
      kind: "reminder",
      state: "open",
      expires: EXPIRES,
      expired: true,
    });

    w.clock.now += DAY;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
  });

  it("comes back from ⏰ Later with the days that are left then", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 14 * 24 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    // Five days later, on day 16 before, the maintainer puts it aside for two weeks.
    w.clock.now = Date.parse("2026-11-09T08:00:00Z");
    await press(w, "later", id);
    expect(await runSchedule(w.context)).toEqual([]);

    w.clock.now = Date.parse("2026-11-23T08:00:00Z");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(lastText(w)).toContain("expires in 2 days, on 2026-11-25.");
    expect(await w.context.store.get(id)).toMatchObject({
      state: "open",
      snoozedUntil: null,
    });
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
  });

  it("comes back from ⏰ Later on its day once, saying that the token expired", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 4 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    w.clock.now = Date.parse("2026-11-24T21:00:00Z");
    await press(w, "later", id);

    w.clock.now = Date.parse("2026-11-25T01:00:00Z");
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
    expect(lastText(w)).toContain("expires on 2026-11-25: it has expired");
    expect(await runSchedule(w.context)).toEqual([]);
  });

  it("pages on its day when ⏰ Later put it aside past the day", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 14 * 24 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    w.clock.now = Date.parse("2026-11-20T08:00:00Z");
    await press(w, "later", id);

    w.clock.now = ON_THE_DAY;
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(lastText(w)).toContain("expires on 2026-11-25: it has expired");
    expect((await w.context.store.get(id))?.snoozedUntil).toBeNull();
    // Its "Later" is over: nothing comes back when the two weeks are.
    w.clock.now = Date.parse("2026-12-04T09:00:00Z");
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
  });

  it("stays quiet after ✅ Renewed, and names the variable that still has the old day", async () => {
    const w = await world({ tokenExpires: EXPIRES });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    await press(w, "done", id);
    expect((await w.context.store.get(id))?.state).toBe("done");
    expect(w.net.telegram("editMessageText").at(-1)?.body.text).toContain(
      "Put its new day into CLAUDE_TOKEN_EXPIRES",
    );

    w.clock.now = ON_THE_DAY;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);

    // Its new day reminds again, three weeks before.
    const renewed = await withSettings(w, { tokenExpires: "2027-11-25" });
    expect(await runSchedule(renewed)).toEqual([]);
    w.clock.now = Date.parse("2027-11-10T08:00:00Z");
    expect(await runSchedule(renewed)).toEqual([
      await reminder("claude-token:2027-11-25"),
    ]);
  });

  it("pages on its day after ✅ Renewed when GitHub still names that day", async () => {
    const w = await world();
    w.net.on("GET", "/rate_limit", limits(`${EXPIRES} 10:00:00 UTC`));
    const id = await reminder(`user-token:${EXPIRES}`);
    w.clock.now = Date.parse("2026-11-10T08:00:00Z");
    await runSchedule(w.context);
    await press(w, "done", id);
    expect(await w.context.store.get(id)).toMatchObject({
      state: "done",
      note: null,
    });

    w.clock.now = ON_THE_DAY;
    expect(await runSchedule(w.context)).toEqual([id]);
    expect(lastText(w)).toContain("expires on 2026-11-25: it has expired");
    expect(await w.context.store.get(id)).toMatchObject({
      state: "open",
      expired: true,
    });
  });

  it("is over when ⏰ Later put it aside and the token got a new day", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 14 * 24 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    w.clock.now = Date.parse("2026-11-20T08:00:00Z");
    await press(w, "later", id);

    // Renewed while it was put aside: its old day passes without a page.
    const renewed = await withSettings(w, { tokenExpires: "2027-11-25" });
    w.clock.now = ON_THE_DAY;
    expect(await runSchedule(renewed)).toEqual([]);
    // When it comes back, after the old day, it is over without a page.
    w.clock.now = Date.parse("2026-12-04T09:00:00Z");
    expect(await runSchedule(renewed)).toEqual([]);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    expect(await renewed.store.get(id)).toMatchObject({
      state: "done",
      snoozedUntil: null,
    });
    expect(lastText(w)).not.toContain("it has expired");
  });

  it("is over when ⏰ Later put it aside and the token is no longer watched", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 4 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    await press(w, "later", id);

    const removed = await withSettings(w, { tokenExpires: null });
    w.clock.now += DAY;
    expect(await runSchedule(removed)).toEqual([]);
    expect((await removed.store.get(id))?.state).toBe("done");
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
  });

  it("is made anew for PAGER_FIX_TOKEN as well", async () => {
    const w = await world({ laterHours: 4 });
    await w.context.local.put(TOKENS, {
      fix: { expires: "2026-11-20" },
    } satisfies Tokens);
    const fix = await reminder("fix-token:2026-11-20");
    const item: Reminder = {
      ...base(fix),
      repo: "Dennis-Otto/control",
      kind: "reminder",
      state: "open",
      text: "PAGER_FIX_TOKEN expires in 16 days",
      token: "fix",
      expires: "2026-11-20",
      snoozedUntil: START - 1,
    };
    await w.context.store.put(item);
    expect(await runSchedule(w.context)).toEqual([fix]);
    expect(lastText(w)).toContain(
      "PAGER_FIX_TOKEN in Dennis-Otto/control expires in 16 days, on 2026-11-20",
    );
  });

  it("keeps the text of a reminder that names no day, or whose day is far", async () => {
    const w = await world({ tokenExpires: "2027-06-01" });
    const refused = await reminder("user-token:refused:2026-11-01");
    const far = await reminder("claude-token:2027-06-01");
    for (const [id, expires] of [
      [refused, undefined],
      [far, "2027-06-01"],
    ] as const) {
      await w.context.store.put({
        ...base(id),
        repo: "Dennis-Otto/control",
        kind: "reminder",
        state: "open",
        text: `Kept ${id}`,
        ...(expires === undefined ? {} : { expires }),
        snoozedUntil: START - 1,
      });
    }
    expect((await runSchedule(w.context)).sort()).toEqual(
      [refused, far].sort(),
    );
    const texts = w.net.telegram("sendMessage").map((call) => call.body.text);
    expect(texts).toEqual(
      expect.arrayContaining([`🔔 Kept ${refused}`, `🔔 Kept ${far}`]),
    );
  });

  it("pages on its day also when it was made before the pager kept its day", async () => {
    const soon = await world({ tokenExpires: EXPIRES });
    const id = await reminder(`claude-token:${EXPIRES}`);
    const old: Reminder = {
      ...base(id),
      repo: "Dennis-Otto/control",
      kind: "reminder",
      state: "open",
      text: "The token of Claude expires in 21 days",
    };
    await soon.context.store.put(old);
    soon.clock.now = ON_THE_DAY;
    expect(await runSchedule(soon.context)).toEqual([id]);
    expect(lastText(soon)).toContain("expires on 2026-11-25: it has expired");

    // One that said so already says it no second time.
    const said = await world({ tokenExpires: "2026-11-01" });
    const before = await reminder("claude-token:2026-11-01");
    await runSchedule(said.context);
    const record = (await said.context.store.get(before)) as Reminder;
    delete record.expires;
    delete record.expired;
    await said.context.store.put(record);
    said.clock.now += DAY;
    expect(await runSchedule(said.context)).toEqual([]);
  });

  it("is over by itself once the token has a new day, in place and without a page", async () => {
    const w = await world({ tokenExpires: EXPIRES });
    withTopics(w.net);
    const id = await reminder(`claude-token:${EXPIRES}`);
    expect(await runSchedule(w.context)).toEqual([id]);
    w.clock.now += DAY;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.telegram("editMessageText")).toHaveLength(0);

    const renewed = await withSettings(w, { tokenExpires: "2027-11-25" });
    expect(await runSchedule(renewed)).toEqual([]);
    expect(await renewed.store.get(id)).toMatchObject({
      state: "done",
      note: "🔑 The token was renewed or removed, so this reminder is over.",
    });
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    const edits = w.net.telegram("editMessageText").map((call) => call.body);
    expect(edits).toHaveLength(1);
    expect(edits[0]?.text).toContain("🔑 The token was renewed or removed");
    expect(edits[0]?.reply_markup.inline_keyboard.flat()).toEqual([
      { text: "🗑 Delete topic", callback_data: `delete:${id}` },
    ]);
    expect(
      w.net.telegram("editForumTopic").map((call) => call.body.name),
    ).toEqual(["✅ 🔔 Token of Claude"]);
    // From then on, a run reads no record of it.
    const get = vi.spyOn(renewed.store, "get");
    w.clock.now += DAY;
    expect(await runSchedule(renewed)).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    expect(w.net.telegram("editMessageText")).toHaveLength(1);
  });

  it("is over before ⏰ Later brings it back, and when the token is no longer watched", async () => {
    const w = await world({ tokenExpires: EXPIRES, laterHours: 14 * 24 });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    await press(w, "later", id);
    const removed = await withSettings(w, { tokenExpires: null });
    expect(await runSchedule(removed)).toEqual([]);
    expect(await removed.store.get(id)).toMatchObject({
      state: "done",
      snoozedUntil: null,
    });
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
  });

  it("stays as ✅ Renewed closed it, and one that is gone needs no end", async () => {
    const w = await world({ tokenExpires: EXPIRES });
    const id = await reminder(`claude-token:${EXPIRES}`);
    await runSchedule(w.context);
    await press(w, "done", id);
    const edits = w.net.telegram("editMessageText").length;
    const renewed = await withSettings(w, { tokenExpires: "2026-11-24" });
    const next = await reminder("claude-token:2026-11-24");
    expect(await runSchedule(renewed)).toEqual([next]);
    expect(await renewed.store.get(id)).toMatchObject({
      state: "done",
      note: expect.stringContaining("CLAUDE_TOKEN_EXPIRES"),
    });
    await renewed.store.forget(next);
    const again = await withSettings(w, { tokenExpires: "2027-11-25" });
    expect(await runSchedule(again)).toEqual([]);
    expect(w.net.telegram("editMessageText")).toHaveLength(edits);
    expect((await readTokens(w.context)).reminded).toEqual({});
  });

  it("makes way for the one of a refusal, which is over once GitHub takes a new token", async () => {
    const w = await world();
    w.net.on("GET", "/rate_limit", limits("2026-11-20 10:00:00 UTC"));
    const day = await reminder("user-token:2026-11-20");
    expect(await runSchedule(w.context)).toEqual([day]);
    w.clock.now += DAY;
    w.net.on("GET", "/rate_limit", () =>
      json({ message: "Bad credentials" }, 401),
    );
    const refused = await reminder("user-token:refused:2026-11-05");
    expect(await runSchedule(w.context)).toEqual([refused]);
    // Nobody renewed it: the reminder of its day says only that it is done.
    expect(await w.context.store.get(day)).toMatchObject({
      state: "done",
      note: null,
    });
    expect(await w.context.store.get(refused)).toMatchObject({ state: "open" });

    const renewed = await withSettings(w, { userToken: "new-token" });
    w.net.on("GET", "/rate_limit", limits("2027-02-01 10:00:00 UTC"));
    expect(await runSchedule(renewed)).toEqual([]);
    expect(await renewed.store.get(refused)).toMatchObject({
      state: "done",
      note: "🔑 The token was renewed or removed, so this reminder is over.",
    });
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
  });

  it("is over also when a pager from before this showed it, and in the next run when Telegram fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const w = await world({ language: "de" });
    await w.context.local.put<Tokens>(TOKENS, { fix: { expires: EXPIRES } });
    const id = await reminder(`fix-token:${EXPIRES}`);
    await runSchedule(w.context);
    // An older pager kept no word of the reminder that it showed.
    const { reminded: _reminded, ...before } = await readTokens(w.context);
    await w.context.local.put<Tokens>(TOKENS, before);
    expect(await runSchedule(w.context)).toEqual([]);

    await w.context.local.put<Tokens>(TOKENS, {
      ...(await readTokens(w.context)),
      fix: { expires: "2027-11-25" },
    });
    const failing = { on: true };
    w.net.on("POST", /\/editMessageText$/, () =>
      failing.on
        ? json({ ok: false, error_code: 502, description: "Bad Gateway" }, 502)
        : undefined,
    );
    await runSchedule(w.context);
    expect(error).toHaveBeenCalledWith(
      "The schedule failed at the reminders of the tokens, the end of the reminder of the fix token:",
      "Telegram editMessageText: Bad Gateway",
    );
    expect((await w.context.store.get(id))?.state).toBe("open");
    failing.on = false;
    await runSchedule(w.context);
    expect(await w.context.store.get(id)).toMatchObject({
      state: "done",
      note: "🔑 Das Token wurde erneuert oder entfernt, also ist diese Erinnerung erledigt.",
    });
  });
});
