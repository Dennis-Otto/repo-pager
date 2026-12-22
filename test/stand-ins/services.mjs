// A stand-in for Telegram, GitHub and the Worker, which test/set-up-script.mjs loads
// into scripts/set-up.mjs and into the script that registers the app with
// `node --import`: the bot BOT of the token TOKEN, whose chat 4242 presses Start with
// the word that the test finds in the output and keeps in the file STAND_IN_WORD, the
// tokens of octocat and of hubot, the conversion of the manifest of github.mjs, and
// the health of the Worker, STAND_IN_HEALTH. Each call goes to STAND_IN_LOG.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";

import { ADDRESS, TOKEN, USER_TOKEN } from "./instance.mjs";

await import("./github.mjs");
const conversion = globalThis.fetch;

const word = process.env.STAND_IN_WORD ?? "";
let updates = 0;

/** What the Bot API answers to a method, or undefined for a refusal. */
async function telegram(method, parameters) {
  switch (method) {
    case "getMe":
      return {
        username: "octocat_pager_bot",
        has_topics_enabled: process.env.STAND_IN_TOPICS === "true",
      };
    case "getUpdates": {
      if (parameters.timeout === 0) {
        return [];
      }
      updates += 1;
      if (updates === 1) {
        // The first one fails, as in a moment without a network.
        return undefined;
      }
      if (!existsSync(word)) {
        await setTimeout(50);
        return [];
      }
      const start = `/start ${readFileSync(word, "utf8")}`;
      return [
        {
          update_id: 7,
          message: { text: "/start", chat: { id: 1, type: "private" } },
        },
        { update_id: 8 },
        {
          update_id: 9,
          message: { text: start, chat: { id: 4242, type: "private" } },
        },
      ];
    }
    default:
      return process.env.STAND_IN_TELEGRAM === method ? undefined : true;
  }
}

globalThis.fetch = async (url, init = {}) => {
  const address = String(url);
  const headers = Object.fromEntries(new Headers(init.headers).entries());
  const [, token, method] =
    /^https:\/\/api\.telegram\.org\/bot([^/]*)\/(\w+)$/.exec(address) ?? [];
  if (method !== undefined) {
    const parameters = JSON.parse(init.body);
    appendFileSync(
      process.env.STAND_IN_LOG ?? "",
      `${JSON.stringify({ telegram: method, token, parameters })}\n`,
    );
    const result =
      token === TOKEN ? await telegram(method, parameters) : undefined;
    return Response.json(
      result === undefined ? { ok: false } : { ok: true, result },
    );
  }
  if (address === "https://api.github.com/user") {
    const login = {
      [`Bearer ${USER_TOKEN}`]: "Octocat",
      "Bearer other": "hubot",
    }[headers.authorization];
    return login === undefined
      ? Response.json({ message: "Bad credentials" }, { status: 401 })
      : Response.json({ login });
  }
  if (address === `${ADDRESS}/control`) {
    appendFileSync(
      process.env.STAND_IN_LOG ?? "",
      `${JSON.stringify({ worker: headers, body: init.body })}\n`,
    );
    return new Response(process.env.STAND_IN_HEALTH ?? "", {
      status: process.env.STAND_IN_HEALTH ? 200 : 503,
    });
  }
  return conversion(url, init);
};
