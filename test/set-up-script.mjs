// Runs scripts/set-up.mjs as a new user does, in a copy of the files that it needs,
// with stand-ins for npx and gh first on its PATH and for Telegram, GitHub and the
// Worker (test/stand-ins/), types the answers, presses Start in the chat of the bot and
// confirms the app in the browser. scripts/check-project.sh runs it with
// `node --test`, since the tests of `npm test` run in workerd, which starts no process.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { APP } from "./stand-ins/app.mjs";
import {
  ADDRESS,
  CLAUDE_TOKEN,
  TOKEN,
  USER_TOKEN,
} from "./stand-ins/instance.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SERVICES = new URL("./stand-ins/services.mjs", import.meta.url).href;
const CONTROL = "octocat/repo-pager-control";
const WELL = JSON.stringify({
  schedule: null,
  telegram: { ok: true, webhook: true },
  github: { ok: true },
});
const BOT_SECRETS = [
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_CHAT_ID",
  "TELEGRAM_WEBHOOK_SECRET",
];

/** A copy of the files that the script reads, with the values of wrangler.jsonc of another maintainer. */
function copyOfTheRepository(folder) {
  const copy = join(folder, "repo-pager");
  mkdirSync(join(copy, "node_modules"), { recursive: true });
  for (const name of ["scripts", "src", "github-app.json", "package.json"]) {
    cpSync(join(ROOT, name), join(copy, name), { recursive: true });
  }
  const config = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8")
    .replace(/^( *"MAINTAINER_LOGIN": )".*"/m, '$1"another-maintainer"')
    .replace(
      /\{ "binding": "PAGER".*\}/,
      '{ "binding": "PAGER", "id": "0123456789abcdef" }',
    );
  writeFileSync(join(copy, "wrangler.jsonc"), config);
  return copy;
}

/** The stand-ins for the shells of Linux and macOS, and for that of Windows. */
function standInFolder(folder) {
  for (const tool of ["npx", "gh"]) {
    const script = fileURLToPath(
      new URL(`./stand-ins/${tool}.mjs`, import.meta.url),
    );
    // Without the services: the tools themselves never call one.
    writeFileSync(
      join(folder, tool),
      `#!/bin/sh\nNODE_OPTIONS= exec "${process.execPath}" "${script}" "$@"\n`,
    );
    chmodSync(join(folder, tool), 0o755);
    writeFileSync(
      join(folder, `${tool}.cmd`),
      `@set NODE_OPTIONS=\r\n@"${process.execPath}" "${script}" %*\r\n`,
    );
  }
}

/** The browser that confirms the app at the address that the script prints. */
async function confirm(address) {
  const form = await (await fetch(`${address}/`)).text();
  const state = /\?state=([0-9a-f]{32})"/.exec(form)?.[1];
  await (await fetch(`${address}/done?state=${state}&code=the-code`)).text();
}

/**
 * Runs the script with the answers, one line each, and the variables of the
 * stand-ins; returns its code, what it printed, each call of a tool or a service, and
 * the wrangler.jsonc that it leaves. `prepare` changes the copy before.
 */
async function setUp(answers, standIns = {}, prepare = (config) => config) {
  const folder = mkdtempSync(join(tmpdir(), "set-up-"));
  try {
    const copy = copyOfTheRepository(folder);
    const config = join(copy, "wrangler.jsonc");
    writeFileSync(config, prepare(readFileSync(config, "utf8")));
    standInFolder(folder);
    const log = join(folder, "calls.log");
    const word = join(folder, "word");
    writeFileSync(log, "");
    const env = {
      ...process.env,
      LC_ALL: "en_US.UTF-8",
      TZ: "Europe/Berlin",
      NODE_OPTIONS: `--import=${SERVICES}`,
      STAND_IN_ADDRESS: ADDRESS,
      STAND_IN_HEALTH: WELL,
      ...standIns,
      STAND_IN_LOG: log,
      STAND_IN_WORD: word,
    };
    const path = Object.keys(env).find((key) => key.toUpperCase() === "PATH");
    env[path ?? "PATH"] = `${folder}${delimiter}${env[path] ?? ""}`;
    const child = spawn(
      process.execPath,
      [join(copy, "scripts", "set-up.mjs"), ...(standIns.args ?? [])],
      { env, stdio: ["pipe", "pipe", "pipe"] },
    );
    let output = "";
    let browsed = null;
    const heard = (chunk) => {
      output += chunk;
      const start = /\?start=([0-9a-f]{16})/.exec(output)?.[1];
      if (start !== undefined) {
        writeFileSync(word, start);
      }
      const address = /Open (http:\/\/127\.0\.0\.1:\d+)\//.exec(output)?.[1];
      if (address !== undefined && browsed === null) {
        browsed = confirm(address).catch((error) => {
          child.kill();
          throw error;
        });
      }
    };
    child.stdout.on("data", heard);
    child.stderr.on("data", heard);
    child.stdin.end(answers.map((answer) => `${answer}\n`).join(""));
    const code = await new Promise((resolve) => child.on("close", resolve));
    await browsed;
    const calls = readFileSync(log, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    return { code, output, calls, config: readFileSync(config, "utf8") };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** The calls of a tool, each as one line, with what it got on stdin. */
const tool = (calls, name) =>
  calls
    .filter((call) => call[name] !== undefined)
    .map((call) => [call[name].join(" ").replace("--no -- ", ""), call.input]);

/** The secrets of the Worker that the calls stored, by their names. */
const stored = (calls) =>
  Object.assign(
    {},
    ...tool(calls, "args")
      .filter(([line]) => line === "wrangler secret bulk")
      .map(([, input]) => JSON.parse(input)),
  );

function assertNoSecret({ output, calls }, ...more) {
  const secrets = [
    TOKEN,
    USER_TOKEN,
    CLAUDE_TOKEN,
    APP.webhook_secret,
    ...Object.values(stored(calls)),
    ...more,
  ].filter((secret) => secret !== "4242");
  for (const secret of secrets) {
    assert.ok(
      !output.includes(secret),
      `a secret reached the output: ${output}`,
    );
    for (const call of calls) {
      const line = (call.args ?? call.gh ?? []).join(" ");
      assert.ok(!line.includes(secret), `a secret in an argument: ${line}`);
    }
  }
}

describe("scripts/set-up.mjs", () => {
  it("sets an instance up from a fresh copy to a pager that is well", async () => {
    const result = await setUp([
      "", // No organization.
      "Repo Pager", // No name of a Worker.
      "", // repo-pager.
      "", // The control repository.
      "fr", // No language of the pager.
      "de",
      "", // The time zone of the computer.
      "at night", // No hours.
      "22:00-07:00",
      "y", // Claude.
      "sk-ant-api-key", // A key of the API, never.
      CLAUDE_TOKEN,
      "", // No token for the fixes.
      "", // No egress-firewall runner.
      "wrong", // No token of a bot.
      "123:wrong", // One that Telegram refuses.
      TOKEN,
      "", // Without topics.
      "other", // A token of someone else.
      "expired",
      USER_TOKEN,
      "", // The app is installed.
    ]);
    assert.equal(result.code, 0, result.output);
    assert.match(result.config, /^ {2}"name": "repo-pager",$/m);
    assert.match(result.config, /"MAINTAINER_LOGIN": "octocat"/);
    assert.match(result.config, /"OWNERS": ""/);
    assert.match(
      result.config,
      new RegExp(`"CONTROL_REPOSITORY": "${CONTROL}"`),
    );
    assert.match(result.config, /"LANGUAGE": "de"/);
    assert.match(result.config, /"TIME_ZONE": "Europe\/Berlin"/);
    assert.match(result.config, /"QUIET_HOURS": "22:00-07:00"/);
    assert.match(
      result.config,
      /"kv_namespaces": \[\s*\{ "binding": "PAGER" \}\s*\]/,
    );
    const year = new Date().getUTCFullYear() + 1;
    assert.match(
      result.config,
      new RegExp(`"CLAUDE_TOKEN_EXPIRES": "${year}-\\d\\d-\\d\\d"`),
    );

    const gh = tool(result.calls, "gh");
    const lines = gh.map(([line]) => line);
    assert.ok(
      lines.includes(
        `repo create ${CONTROL} --private --template Dennis-Otto/repo-pager-control-template`,
      ),
    );
    assert.ok(
      lines.some((line) =>
        line.startsWith(
          `api --silent -X DELETE repos/${CONTROL}/contents/.github/dependabot.yml`,
        ),
      ),
    );
    const secrets = stored(result.calls);
    assert.deepEqual(Object.keys(secrets), [
      ...BOT_SECRETS,
      "GITHUB_USER_TOKEN",
      "CONTROL_SECRET",
    ]);
    assert.equal(secrets.TELEGRAM_BOT_TOKEN, TOKEN);
    assert.equal(secrets.TELEGRAM_CHAT_ID, "4242");
    assert.equal(secrets.GITHUB_USER_TOKEN, USER_TOKEN);
    assert.deepEqual(
      gh.filter(([line]) => /^(secret|variable) set/.test(line)),
      [
        [`secret set CLAUDE_CODE_OAUTH_TOKEN -R ${CONTROL}`, CLAUDE_TOKEN],
        [`variable set PAGER_AI_RUNNER -R ${CONTROL} --body ubuntu-24.04`, ""],
        [
          `secret set PAGER_CONTROL_SECRET -R ${CONTROL}`,
          secrets.CONTROL_SECRET,
        ],
        [`variable set PAGER_APP -R ${CONTROL} --body ${APP.slug}`, ""],
        [`variable set PAGER_URL -R ${CONTROL} --body ${ADDRESS}`, ""],
        [`variable set PAGER_LANGUAGE -R ${CONTROL} --body de`, ""],
      ],
    );
    const telegram = result.calls.filter(
      (call) => call.telegram !== undefined && call.token === TOKEN,
    );
    assert.deepEqual(
      [...new Set(telegram.map((call) => call.telegram))],
      ["getMe", "deleteWebhook", "getUpdates", "setWebhook", "setMyCommands"],
    );
    assert.deepEqual(
      telegram.find((call) => call.telegram === "setWebhook")?.parameters,
      {
        url: `${ADDRESS}/telegram`,
        secret_token: secrets.TELEGRAM_WEBHOOK_SECRET,
        allowed_updates: ["message", "callback_query"],
        max_connections: 1,
      },
    );
    assert.equal(
      telegram.find((call) => call.telegram === "setMyCommands")?.parameters
        .commands[0].description,
      "Was noch auf mich wartet",
    );
    // The update of Start is read, so that the Worker never gets it.
    assert.deepEqual(
      telegram.findLast((call) => call.telegram === "getUpdates")?.parameters,
      { offset: 10, timeout: 0 },
    );
    // The app comes after the deployment, and the pager is asked with the secret.
    assert.deepEqual(
      tool(result.calls, "args").map(([line]) => line),
      [
        "wrangler deploy",
        "wrangler secret list",
        "wrangler secret bulk",
        "wrangler secret bulk",
        "wrangler secret bulk",
        "wrangler secret list",
        "wrangler secret put GITHUB_APP_ID",
        "wrangler secret put GITHUB_APP_PRIVATE_KEY",
        "wrangler secret put GITHUB_WEBHOOK_SECRET",
      ],
    );
    const asked = result.calls.find((call) => call.worker !== undefined);
    const stamp = asked?.worker["x-pager-timestamp"];
    assert.equal(
      asked?.worker["x-pager-signature"],
      `sha256=${createHmac("sha256", secrets.CONTROL_SECRET).update(`${stamp}.${asked?.body}`).digest("hex")}`,
    );
    assert.match(result.output, /Your pager works\. Write \/status/);
    assert.match(
      result.output,
      /personal-access-tokens\/new\?name=Repo\+Pager&target_name=octocat&expires_in=365&issues=write&pull_requests=write&actions=write/,
    );
    assertNoSecret(result);
  });

  it("goes on where it stopped, and keeps what is there", async () => {
    const own = (config) =>
      config
        .replace('"another-maintainer"', '"Octocat"')
        .replace(/("CONTROL_REPOSITORY": )".*"/, `$1"${CONTROL}"`);
    const names = [
      ...BOT_SECRETS,
      "GITHUB_USER_TOKEN",
      "CONTROL_SECRET",
      "GITHUB_APP_ID",
      "GITHUB_APP_PRIVATE_KEY",
      "GITHUB_WEBHOOK_SECRET",
    ];
    const result = await setUp(
      [""], // The bot stays.
      {
        STAND_IN_CONTROL: "true",
        STAND_IN_CONTROL_SECRETS:
          "CLAUDE_CODE_OAUTH_TOKEN\nPAGER_CONTROL_SECRET\n",
        STAND_IN_SECRETS: `🌀 Listing\n${JSON.stringify(
          names.map((name) => ({ name, type: "secret_text" })),
          null,
          2,
        )}`,
      },
      own,
    );
    assert.equal(result.code, 0, result.output);
    assert.match(result.config, /"id": "0123456789abcdef"/);
    assert.deepEqual(stored(result.calls), {});
    assert.deepEqual(
      tool(result.calls, "gh").map(([line]) => line),
      [
        "api user --jq .login",
        `repo view ${CONTROL} --json isPrivate --jq .isPrivate`,
        `secret list -R ${CONTROL} --json name --jq .[].name`,
        `variable set PAGER_URL -R ${CONTROL} --body ${ADDRESS}`,
        `variable set PAGER_LANGUAGE -R ${CONTROL} --body de`,
      ].filter(
        (line) =>
          !line.includes("PAGER_LANGUAGE") ||
          /"LANGUAGE": "de"/.test(result.config),
      ),
    );
    assert.match(result.output, /Write \/status to your bot/);
  });

  it("registers the app and the control repository in the one organization that it watches", async () => {
    const result = await setUp(
      [
        "octo-org",
        "n", // Not the account's own repositories.
        "",
        "",
        "",
        "",
        "",
        "", // Without Claude.
        TOKEN,
        "", // No token of the maintainer.
        "",
      ],
      {
        STAND_IN_TOPICS: "true",
        STAND_IN_HEALTH: JSON.stringify({
          schedule: "2026-12-22T10:00:00Z",
          telegram: { ok: true, webhook: true },
          github: { ok: false, error: "GitHub answered 401" },
        }),
      },
    );
    assert.equal(result.code, 0, result.output);
    assert.match(result.config, /"OWNERS": "octo-org"/);
    assert.match(
      result.config,
      /"CONTROL_REPOSITORY": "octo-org\/repo-pager-control"/,
    );
    assert.deepEqual(Object.keys(stored(result.calls)), [
      ...BOT_SECRETS,
      "CONTROL_SECRET",
    ]);
    assert.doesNotMatch(result.output, /Threaded Mode|make it public/);
    assert.match(
      result.output,
      /⚠️ GitHub refuses the app: GitHub answered 401/,
    );
    assert.match(result.output, /isn't well yet/);
    assertNoSecret(result);
  });

  it("says how an app that watches an account and an organization gets onto both", async () => {
    const result = await setUp(
      ["octo-org", "", "", "", "", "", "", "", TOKEN, "", ""],
      { STAND_IN_TOPICS: "true" },
    );
    assert.equal(result.code, 0, result.output);
    assert.match(
      result.output,
      /Only octocat can install it yet\. For the repositories of octo-org too, make it public/,
    );
  });

  it("stops with what to do before it changes anything", async () => {
    for (const [answers, standIns, said, code = 1] of [
      [[], { STAND_IN_FAIL: "api user" }, /sign in with `gh auth login`/],
      [["", "", ""], {}, /Stopped\. Run the script again/],
      [
        ["", "", "", "", "", ""],
        { STAND_IN_CONTROL: "false" },
        /octocat\/repo-pager-control is public/,
      ],
      [
        ["", "", "", "", "", ""],
        { STAND_IN_FAIL: "repo create" },
        /Making octocat\/repo-pager-control failed\.\ngh: Not Found/,
      ],
      [
        ["", "", "", "", "", "", ""],
        { STAND_IN_ADDRESS: "" },
        /didn't deploy the Worker to an address/,
      ],
      [
        ["", "", "", "", "", "", "", TOKEN],
        { STAND_IN_TOPICS: "true", STAND_IN_TELEGRAM: "setWebhook" },
        /Telegram refused the webhook/,
      ],
      [
        ["", "", "", "", "", "", "", TOKEN, ""],
        { STAND_IN_TOPICS: "true", STAND_IN_CONVERSION: "422" },
        /The app isn't registered yet/,
      ],
      [["--help"], { args: ["--help"] }, /Usage: node scripts\/set-up\.mjs/, 2],
    ]) {
      const result = await setUp(answers, standIns);
      assert.equal(result.code, code, result.output);
      assert.match(result.output, said);
      assertNoSecret(result);
    }
  });
});
