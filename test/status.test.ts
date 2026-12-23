// /status in the chat: the health of the pager, as the control repository asks for
// it once a day, in the words of the maintainer, and whether the app is installed
// on the control repository; each line that fails links the step of the set-up
// that fixes it, and no line names a secret.
import { describe, expect, it } from "vitest";

import { FAILED, type Failure, RAN } from "../src/health.ts";
import { LIMIT_HIT, type LimitHit } from "../src/limits.ts";
import { SCHEDULE_WITHIN, WEBHOOK_WITHIN } from "../src/status.ts";
import { TOKENS, type Tokens } from "../src/tokens.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  DEPLOY_WITHIN,
  RELEASED,
  type Released,
  VERSION,
} from "../src/version.ts";
import {
  APP,
  appKey,
  CHAT,
  json,
  START,
  type World,
  withControl,
  world,
} from "./helpers.ts";

const MINUTE = 60 * 1000;

/** A link to a step of the set-up on the website. */
const step = (anchor: string, words: string) =>
  `<a href="https://dennis-otto.github.io/repo-pager/setup.html#${anchor}">${words}</a>`;

function message(text: string, extra: object = {}) {
  return {
    message: {
      message_id: 500,
      chat: { id: CHAT },
      from: { id: CHAT },
      text,
      ...extra,
    },
  };
}

/** A webhook that Telegram delivers to, with what getWebhookInfo says besides. */
function webhook(w: World, extra: object = {}): void {
  w.net.on("POST", /\/getWebhookInfo$/, () =>
    json({
      ok: true,
      result: {
        url: "https://pager.example/telegram",
        pending_update_count: 1,
        ...extra,
      },
    }),
  );
}

/** Ask for /status, and return the lines of its answer. */
async function asked(w: World, extra: object = {}): Promise<string[]> {
  expect(await handleUpdate(w.context, message("/status", extra))).toBe(
    "status",
  );
  const sent = w.net.telegram("sendMessage");
  expect(sent).toHaveLength(1);
  return String(sent[0]?.body.text).split("\n");
}

describe("/status", () => {
  it("says that all is well, in the thread it was asked in, and names no secret", async () => {
    const w = await world({ tokenExpires: "2027-10-07" });
    withControl(w.net).on("GET", "/app", () => json(APP));
    webhook(w, {
      // An error of the webhook from more than a day ago is over.
      last_error_date: (START - WEBHOOK_WITHIN - MINUTE) / 1000,
      last_error_message: "Old trouble",
    });
    await w.context.local.put(RAN, START - 10 * MINUTE);
    // A failure that a later run got past is over too.
    await w.context.local.put<Failure>(FAILED, {
      at: new Date(START - 20 * MINUTE).toISOString(),
      what: "remind tokens",
      error: "GitHub answered 502",
    });
    await w.context.local.put<Tokens>(TOKENS, {
      checked: { day: "2026-11-04", token: "x" },
      user: { expires: "2027-01-01" },
      fix: { expires: "2027-02-01" },
    });
    const lines = await asked(w, {
      message_thread_id: 77,
      is_topic_message: true,
    });
    expect(lines).toEqual([
      "🩺 <b>The status of your pager</b>",
      `✅ The pager runs version ${VERSION}.`,
      "✅ The schedule last ran to its end on 2026-11-04 at 07:50 UTC.",
      "✅ Telegram takes the bot, and its webhook is set.",
      "✅ GitHub takes the key of the app, which has each permission and event that the pager reads.",
      "✅ The app is installed on Dennis-Otto/control, the control repository.",
      "✅ The token of Claude in Dennis-Otto/control: expires in 337 days, on 2027-10-07.",
      "✅ GITHUB_USER_TOKEN of the Worker: expires in 58 days, on 2027-01-01.",
      "✅ PAGER_FIX_TOKEN in Dennis-Otto/control: expires in 89 days, on 2027-02-01.",
    ]);
    const sent = w.net.telegram("sendMessage")[0]?.body;
    expect(sent?.message_thread_id).toBe(77);
    const text = JSON.stringify(sent);
    for (const secret of [
      "123:test",
      "telegram-secret",
      "github-secret",
      "control-secret",
      "user-token",
      "PRIVATE KEY",
    ]) {
      expect(text).not.toContain(secret);
    }
    expect(text).not.toContain((await appKey()).pem.slice(40, 80));
    // It changes nothing: no reaction, and nothing goes to the control repository.
    expect(w.net.telegram("setMessageReaction")).toHaveLength(0);
    expect(w.net.calls.some((call) => call.url.endsWith("/dispatches"))).toBe(
      false,
    );
  });

  it("says how it reads a day of CLAUDE_TOKEN_EXPIRES that the calendar doesn't have", async () => {
    const w = await world({
      tokenExpires: "2027-02-28",
      tokenExpiresAs: "2027-02-30",
    });
    expect(await asked(w)).toContain(
      "⚠️ CLAUDE_TOKEN_EXPIRES says 2027-02-30, which is no day, so the pager takes it for 2027-02-28. Write the day on which the token expires, such as 2027-10-07.",
    );
  });

  it("tells a new instance the step of the setup that each missing piece needs", async () => {
    const w = await world({ userToken: null });
    w.net.on("GET", "/app", () =>
      json({ message: "A JSON web token could not be decoded" }, 401),
    );
    expect(await asked(w)).toEqual([
      "🩺 <b>The status of your pager</b>",
      `✅ The pager runs version ${VERSION}.`,
      `⚠️ The schedule never ran to its end: it runs every 15 minutes once the Worker is deployed, with ${step("2-the-worker-on-cloudflare", "step 2")}. The log of the Worker in Cloudflare says why a run failed.`,
      `⚠️ The bot gets no update, since no webhook is set: ${step("5-the-webhook-of-telegram", "step 5")}.`,
      `⚠️ GitHub refuses the app: GitHub answered 401: A JSON web token could not be decoded. Set GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY again: ${step("4-the-github-app", "step 4")}.`,
      `⚠️ The app isn't installed on Dennis-Otto/control, the control repository, so a text, ✍️ and 🛠 reach nothing: ${step("4-the-github-app", "install it there")}.`,
      `ℹ️ GITHUB_USER_TOKEN isn't set, so ✅ Send and 🤖 Assistant again only say what is missing, and the rest works: ${step("3-the-secrets-of-the-worker", "step 3")} sets it.`,
      `ℹ️ PAGER_FIX_TOKEN in Dennis-Otto/control: its day comes with the next run of Health there, which ${step("7-the-control-repository", "step 7")} sets up.`,
    ]);
  });

  it("names what fails: a late schedule and its last failure, the webhook, Telegram, the control repository and the tokens", async () => {
    const w = await world({ tokenExpires: "2026-11-05" });
    w.net
      .on("GET", "/app", () => json(APP))
      .on("GET", "/repos/Dennis-Otto/control/installation", () =>
        json({ message: "Server <error>" }, 500),
      );
    webhook(w, {
      last_error_date: (START - 2 * MINUTE) / 1000,
      last_error_message: "Wrong response from the webhook: 502 <Bad Gateway>",
    });
    await w.context.local.put(RAN, START - SCHEDULE_WITHIN - MINUTE);
    await w.context.local.put<Failure>(FAILED, {
      at: new Date(START - 5 * MINUTE).toISOString(),
      what: "show item i0123456789abcde",
      error: "Telegram editMessageText: Bad Request: <can't parse>",
    });
    await w.context.local.put<Tokens>(TOKENS, {
      checked: { day: "2026-11-04", token: "x" },
      user: { expires: null, refused: "2026-11-03" },
      fix: { expires: "2026-11-04" },
    });
    expect(await asked(w)).toEqual([
      "🩺 <b>The status of your pager</b>",
      `✅ The pager runs version ${VERSION}.`,
      `⚠️ The schedule last ran to its end on 2026-11-04 at 06:59 UTC, though it runs every 15 minutes. The log of the Worker in Cloudflare says why a run failed; ${step("2-the-worker-on-cloudflare", "step 2")} deploys its cron trigger.`,
      "⚠️ A run of the schedule failed on 2026-11-04 at 07:55 UTC, at show item i0123456789abcde: Telegram editMessageText: Bad Request: &lt;can't parse&gt;. The next run tries again, and the log of the Worker in Cloudflare has the whole error.",
      "✅ Telegram takes the bot, and its webhook is set.",
      `⚠️ The webhook of Telegram failed on 2026-11-04 at 07:58 UTC: Wrong response from the webhook: 502 &lt;Bad Gateway&gt;. Updates waiting: 1. The log of the Worker in Cloudflare says why; ${step("5-the-webhook-of-telegram", "step 5")} sets it again.`,
      "✅ GitHub takes the key of the app, which has each permission and event that the pager reads.",
      "⚠️ Whether the app is installed on Dennis-Otto/control, the control repository, is unknown: GitHub answered 500: Server &lt;error&gt;.",
      `⚠️ The token of Claude in Dennis-Otto/control: expires in 1 day, on 2026-11-05. ${step("later-on", "Renew it")}.`,
      `⚠️ GITHUB_USER_TOKEN of the Worker: GitHub refuses it since 2026-11-03, as it expired or was revoked. ${step("3-the-secrets-of-the-worker", "Make a new one")}.`,
      `⚠️ PAGER_FIX_TOKEN in Dennis-Otto/control: expired on 2026-11-04. ${step("later-on", "Renew it")}.`,
    ]);
  });

  it("says when Telegram refuses the bot, a token that names no day, one not checked yet, and one due within weeks", async () => {
    const w = await world();
    w.net
      .on("POST", /\/getMe$/, () =>
        json({ ok: false, error_code: 401, description: "Unauthorized" }, 401),
      )
      .on("GET", "/app", () => json(APP));
    withControl(w.net);
    await w.context.local.put<Tokens>(TOKENS, {
      fix: { expires: null },
    });
    const first = await asked(w);
    expect(first.slice(3, 4)).toEqual([
      `⚠️ Telegram refuses the bot: Telegram getMe: Unauthorized. Set TELEGRAM_BOT_TOKEN again: ${step("3-the-secrets-of-the-worker", "step 3")}.`,
    ]);
    expect(first.slice(-2)).toEqual([
      "✅ GITHUB_USER_TOKEN of the Worker is set; the next run of the schedule reads its day from GitHub.",
      "✅ PAGER_FIX_TOKEN in Dennis-Otto/control: GitHub names no day on which it expires.",
    ]);

    const soon = await world();
    await soon.context.local.put<Tokens>(TOKENS, {
      checked: { day: "2026-11-04", token: "x" },
      user: { expires: "2026-11-20" },
    });
    expect((await asked(soon)).at(-2)).toBe(
      `⚠️ GITHUB_USER_TOKEN of the Worker: expires in 16 days, on 2026-11-20. ${step("later-on", "Renew it")}.`,
    );
  });

  it("speaks the language of the pager, and takes the name of the bot after the command", async () => {
    const w = await world({ language: "de", tokenExpires: "2027-10-07" });
    withControl(w.net).on("GET", "/app", () => json(APP));
    webhook(w);
    await w.context.local.put(RAN, START - 10 * MINUTE);
    const lines = await asked(w, { text: "/status@repo_pager_bot" });
    expect(lines.slice(0, 4)).toEqual([
      "🩺 <b>Der Stand deines Pagers</b>",
      `✅ Der Pager läuft in Version ${VERSION}.`,
      "✅ Der Zeitplan lief zuletzt am 04.11.2026 um 07:50 UTC bis zu seinem Ende.",
      "✅ Telegram nimmt den Bot an, und sein Webhook ist gesetzt.",
    ]);
    expect(lines).toContain(
      "✅ Claude-Token in Dennis-Otto/control: läuft in 337 Tagen ab, am 07.10.2027.",
    );
  });

  it("says which release of the pager is on its way, and which one didn't go live", async () => {
    const released: Released = { version: "999.0.0", at: START - MINUTE };
    const w = await world();
    await w.context.local.put<Released>(RELEASED, released);
    expect((await asked(w))[1]).toBe(
      `ℹ️ The pager runs version ${VERSION}; the release 999.0.0 of 2026-11-04 at 07:59 UTC is on its way through Workers Builds.`,
    );

    const late = await world({ language: "de" });
    await late.context.local.put<Released>(RELEASED, {
      ...released,
      at: START - DEPLOY_WITHIN,
    });
    expect((await asked(late))[1]).toBe(
      `⚠️ Der Pager läuft in Version ${VERSION}, obwohl 999.0.0 am 04.11.2026 um 07:30 UTC erschien: Workers Builds hat es nicht bereitgestellt. <a href="https://dennis-otto.github.io/repo-pager/de/releases.html#wenn-ein-build-scheitert">Was zu tun ist</a>.`,
    );
  });

  it("is named by /help, and a word that only starts like it is free text", async () => {
    const w = await world();
    await handleUpdate(w.context, message("/help"));
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      `/status – how the pager is`,
    );
    expect(await handleUpdate(w.context, message("/statuses"))).toBe(
      "free text without a control repository",
    );
  });

  it("names the last daily limit that the pager used up, for a week", async () => {
    const WEEK = 7 * 24 * 60 * MINUTE;
    const line = `⚠️ A daily limit of Cloudflare was used up on 2026-10-28 at 08:00 UTC: the writes of Workers KV. The pager may have missed events until midnight UTC of that day; <a href="https://dennis-otto.github.io/repo-pager/costs.html#a-busy-day">what a day costs</a>.`;
    for (const [at, named] of [
      [START - WEEK, true],
      [START - WEEK - 1, false],
    ] as const) {
      const w = await world();
      await w.context.local.put<LimitHit>(LIMIT_HIT, {
        limit: "kvWrites",
        at: new Date(at).toISOString(),
      });
      expect((await asked(w)).includes(line)).toBe(named);
    }
  });
});
