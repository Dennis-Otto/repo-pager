// A pager whose settings are wrong: it serves nothing, and says so in the chat, from
// the schedule and as the answer to a text or a press, with names and never a value.
import {
  createExecutionContext,
  createScheduledController,
  env,
  waitOnExecutionContext,
} from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Memory } from "../src/context.ts";
import worker from "../src/index.ts";
import { runSchedule } from "../src/schedule.ts";
import { type PagerEnv, readSettings, type Wrong } from "../src/settings.ts";
import { reachOf, TOLD, type Told, tellWrong } from "../src/wrong-settings.ts";
import { appKey, CHAT, json, Net, world } from "./helpers.ts";

let net: Net;
let errors: string[];

/** An instance in English whose values are right, but for those given. */
async function instance(extra: object = {}): Promise<PagerEnv> {
  return {
    ...(env as PagerEnv),
    TELEGRAM_BOT_TOKEN: "123:test",
    TELEGRAM_WEBHOOK_SECRET: "telegram-secret",
    TELEGRAM_CHAT_ID: String(CHAT),
    GITHUB_WEBHOOK_SECRET: "github-secret",
    GITHUB_APP_ID: "12345",
    GITHUB_APP_PRIVATE_KEY: (await appKey()).pem,
    LANGUAGE: "en",
    QUIET_HOURS: "",
    ...extra,
  } as unknown as PagerEnv;
}

const BROKEN = { LATER_HOURS: "four", GITHUB_APP_ID: " " };

const TEXT = [
  "🛑 <b>The pager stands still: a setting is missing or wrong</b>",
  "• <b>GITHUB_APP_ID</b> isn't set",
  "• <b>LATER_HOURS</b> takes hours, from 1 to 336",
  'Set a secret with <code>npx wrangler secret put NAME</code>, change any other setting in wrangler.jsonc, and deploy: <a href="https://dennis-otto.github.io/repo-pager/setup.html#your-copy">all settings</a>. Until then no event and no button works, and the events of the last three hours come again after that.',
].join("\n");

function wrongOf(settings: PagerEnv): Wrong[] {
  const read = readSettings(settings);
  return "wrong" in read ? read.wrong : [];
}

beforeEach(() => {
  net = new Net();
  errors = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(net.fetch);
  vi.spyOn(console, "error").mockImplementation((...parts: unknown[]) => {
    errors.push(parts.join(" "));
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the schedule of a pager whose settings are wrong", () => {
  it("tells once what is wrong, edits it as the list changes, and marks it once it is right", async () => {
    const local = new Memory();
    const broken = await instance(BROKEN);
    const reach = reachOf(broken);
    if (reach === null) {
      throw new Error("the chat is known");
    }
    const tell = async (settings: PagerEnv) =>
      tellWrong(reach, wrongOf(settings), local, net.fetch);
    await tell(broken);
    await tell(broken);
    const [first, ...more] = net.telegram("sendMessage");
    expect(more).toEqual([]);
    expect(first?.body.text).toBe(TEXT);
    expect(first?.body.chat_id).toBe(CHAT);
    expect(first?.body.disable_notification).toBeUndefined();
    expect(JSON.stringify(first?.body)).not.toContain("four");

    await tell(await instance({ LATER_HOURS: "four" }));
    expect(net.telegram("sendMessage")).toHaveLength(1);
    expect(net.telegram("editMessageText")[0]?.body.text).not.toContain(
      "GITHUB_APP_ID",
    );

    // A message that he deleted comes anew when the list changes again.
    net.on("POST", /\/editMessageText$/, () =>
      json(
        { ok: false, description: "Bad Request: message to edit not found" },
        400,
      ),
    );
    await tell(broken);
    expect(net.telegram("sendMessage")).toHaveLength(2);
    const told = await local.get<Told>(TOLD);
    expect(told).toEqual({ message: net.lastMessageId, text: TEXT });

    // The first run whose settings are right ends it in place, once.
    const w = await world();
    await w.context.local.put(TOLD, told);
    await runSchedule(w.context);
    await runSchedule(w.context);
    const edits = w.net.telegram("editMessageText");
    expect(edits).toHaveLength(1);
    expect(edits[0]?.body).toMatchObject({
      message_id: told?.message,
      text: "✅ The settings are right again, and the pager works.",
    });
    expect(w.net.telegram("sendMessage")).toEqual([]);
  });

  it("runs in the Durable Object, and only logs while the chat isn't known", async () => {
    const run = async (settings: PagerEnv) => {
      const context = createExecutionContext();
      await worker.scheduled(createScheduledController(), settings, context);
      await waitOnExecutionContext(context);
    };
    await run(await instance(BROKEN));
    expect(net.telegram("sendMessage").map((call) => call.body.text)).toEqual([
      TEXT,
    ]);
    // Without a chat id, or with one that is no number, there is nobody to tell.
    for (const TELEGRAM_CHAT_ID of ["", "me"]) {
      await run(await instance({ TELEGRAM_CHAT_ID }));
    }
    await run(await instance({ TELEGRAM_BOT_TOKEN: "" }));
    expect(net.telegram("sendMessage")).toHaveLength(1);
    expect(errors.at(-1)).toBe("The pager misses settings: TELEGRAM_BOT_TOKEN");
    // The settings of the instance are right again: the object ends its message.
    await run(await instance());
    expect(net.telegram("editMessageText")).toHaveLength(1);
  });

  it("speaks English in UTC when the language and the time zone are what is wrong", async () => {
    expect(
      reachOf(await instance({ LANGUAGE: "fr", TIME_ZONE: "Mars" })),
    ).toEqual({
      token: "123:test",
      chat: CHAT,
      language: "en",
      timeZone: "UTC",
    });
    expect(
      reachOf(await instance({ LANGUAGE: "de", TIME_ZONE: "Europe/Berlin" })),
    ).toMatchObject({ language: "de", timeZone: "Europe/Berlin" });
  });
});

describe("the bot of a pager whose settings are wrong", () => {
  async function told(
    update: unknown,
    extra: object = {},
    secret: string | null = "telegram-secret",
  ): Promise<Response> {
    return worker.fetch(
      new Request("https://pager.example/telegram", {
        method: "POST",
        headers:
          secret === null ? {} : { "x-telegram-bot-api-secret-token": secret },
        body: typeof update === "string" ? update : JSON.stringify(update),
      }) as Request<unknown, IncomingRequestCfProperties>,
      await instance({ ...BROKEN, ...extra }),
    );
  }

  const message = {
    message_id: 5,
    chat: { id: CHAT },
    from: { id: CHAT },
    text: "/status",
    message_thread_id: 77,
  };

  it("answers a text with what is wrong, in its thread", async () => {
    const response = await told({ message });
    expect(response.status).toBe(200);
    const [sent] = net.telegram("sendMessage");
    expect(sent?.body.text).toBe(TEXT);
    expect(sent?.body.message_thread_id).toBe(77);
  });

  it("answers a press with an alert that fits, in each language", async () => {
    for (const LANGUAGE of ["en", "de"]) {
      const response = await told(
        { callback_query: { id: "q", from: { id: CHAT }, data: "x" } },
        { LANGUAGE },
      );
      expect(response.status).toBe(200);
      const alert = net.telegram("answerCallbackQuery").at(-1)?.body;
      expect(alert.show_alert).toBe(true);
      expect(alert.text).toMatch(/^🛑 .*\.$/);
    }
    expect(net.telegram("sendMessage")).toEqual([]);
  });

  it("says nothing to a stranger, nor to an update without a message", async () => {
    for (const update of [
      { message: { ...message, from: { id: 1 } } },
      { message: { ...message, chat: { id: 1 } } },
      { callback_query: { id: "q", from: { id: 1 } } },
      { callback_query: { id: "q" } },
      { edited_message: message },
      { message: {} },
    ]) {
      expect((await told(update)).status).toBe(200);
    }
    expect(net.calls).toEqual([]);
  });

  it("refuses what doesn't come from Telegram, and says nothing without its secret", async () => {
    expect((await told({ message }, {}, "wrong")).status).toBe(401);
    expect((await told({ message }, {}, null)).status).toBe(401);
    expect((await told("x".repeat(1024 * 1024 + 1))).status).toBe(413);
    for (const extra of [
      { TELEGRAM_WEBHOOK_SECRET: "" },
      { TELEGRAM_CHAT_ID: undefined },
      { TELEGRAM_BOT_TOKEN: undefined, TELEGRAM_WEBHOOK_SECRET: undefined },
    ]) {
      expect((await told({ message }, extra)).status).toBe(503);
    }
    expect(net.calls).toEqual([]);
  });

  it("answers a 503 to GitHub, which has the event delivered again", async () => {
    const response = await worker.fetch(
      new Request("https://pager.example/github", {
        method: "POST",
        body: "{}",
      }) as Request<unknown, IncomingRequestCfProperties>,
      await instance(BROKEN),
    );
    expect(response.status).toBe(503);
    expect(net.calls).toEqual([]);
  });

  it("logs what it couldn't tell, and is done with the update all the same", async () => {
    expect((await told("no json")).status).toBe(200);
    expect(errors.at(-1)).toBe(
      "The wrong settings couldn't be told: SyntaxError",
    );
    net.on("POST", /\/sendMessage$/, () =>
      json({ ok: false, description: "Forbidden: bot was blocked" }, 403),
    );
    expect((await told({ message })).status).toBe(200);
    expect(errors.at(-1)).toBe(
      "The wrong settings couldn't be told: Telegram sendMessage: Forbidden: bot was blocked",
    );
  });
});
