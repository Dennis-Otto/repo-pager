#!/usr/bin/env node
// Sets an instance of Repo Pager up, from a fresh copy of this repository to a pager
// that answers /status: it asks for the few things that only you know, and does the
// steps of docs/setup.md with them. It makes your control repository, deploys the
// Worker, finds your chat, stores the secrets, registers the GitHub App with
// scripts/register-app.mjs, sets the webhook and the commands of the bot, and asks
// the new pager for its health at the end.
//
//   node scripts/set-up.mjs
//
// It needs Node 24, `npm ci --ignore-scripts` in this checkout, and `gh`, signed in;
// Wrangler asks you to sign in to Cloudflare by itself. Run it again whenever it
// stopped: it keeps what is there and goes on with what is missing.
//
// A secret that you paste shows nowhere, goes over stdin to the tool that stores it,
// and stands in no file, no argument and no output. test/set-up-script.mjs runs the
// script with stand-ins for npx and gh, and for Telegram, GitHub and the Worker.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";

if (Number(process.versions.node.split(".")[0]) < 24) {
  console.error(`This needs Node 24 or newer, not ${process.version}.`);
  process.exit(1);
}
const {
  appIn,
  claudeExpires,
  commands,
  deployedAt,
  isOwn,
  language,
  organizations,
  ownerOf,
  quietHours,
  repository,
  secretNames,
  TEMPLATE,
  timeZone,
  tokenPage,
  USAGE,
  valuesIn,
  verdict,
  withValue,
  withValues,
  workerName,
  yesOrNo,
} = await import("./set-up.ts");
const { APP_SECRETS } = await import("./app-address.ts");
const { hmacHex } = await import("../src/crypto.ts");

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONFIG = join(ROOT, "wrangler.jsonc");
const WINDOWS = process.platform === "win32";

/** An end of the script that says what to do: no stack, no secret. */
class Stop extends Error {}

// The questions, over one interface for the whole script, so that answers that were
// typed ahead wait for their question. What is typed for a secret shows nowhere.
let hidden = false;
const screen = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) {
      process.stdout.write(chunk, encoding);
    }
    done();
  },
});
const lines = createInterface({
  input: process.stdin,
  output: screen,
  terminal: process.stdin.isTTY === true,
  // No arrow key brings back a line, which may be a secret.
  historySize: 0,
});
const typed = [];
const waiting = [];
let closed = false;
lines.on("line", (line) => {
  const next = waiting.shift();
  if (next === undefined) {
    typed.push(line);
  } else {
    next(line);
  }
});
lines.on("close", () => {
  if (process.stdin.isTTY && !closed && waiting.length === 0) {
    // Ctrl+C while no question is open, such as in the wait for the chat: the
    // terminal leaves it to the line editor.
    console.error("\nStopped. Run the script again to go on.");
    process.exit(130);
  }
  closed = true;
  for (const next of waiting.splice(0)) {
    next(null);
  }
});

/** Take the keyboard, or let go of it while a tool reads it. */
function keyboard(taken) {
  if (!closed) {
    process.stdin.setRawMode?.(taken);
    lines[taken ? "resume" : "pause"]();
  }
}

async function read(question, secret = false) {
  if (secret || closed) {
    process.stdout.write(question);
  } else {
    // As the prompt, which the line editor keeps when it draws the line anew.
    lines.setPrompt(question);
    lines.prompt();
  }
  hidden = secret;
  const line =
    typed.length > 0
      ? typed.shift()
      : closed
        ? null
        : await new Promise((resolve) => waiting.push(resolve));
  hidden = false;
  if (secret) {
    process.stdout.write("\n");
  }
  if (line === null) {
    throw new Stop("Stopped. Run the script again to go on.");
  }
  return line.trim();
}

/** Ask until the answer does; Enter takes the default, if there is one. */
async function ask(question, check, fallback = null) {
  for (;;) {
    const answer = await read(
      `${question}${fallback ? ` [${fallback}]` : ""}: `,
    );
    const checked = check(
      answer === "" && fallback !== null ? fallback : answer,
    );
    if ("value" in checked) {
      return checked.value;
    }
    console.log(`  ${checked.wrong}`);
  }
}

async function agrees(question, fallback) {
  return (await ask(question, yesOrNo, fallback)) === "y";
}

/** Ask for a secret until it proves good; Enter leaves an optional one out. */
async function askSecret(question, prove, optional = false) {
  for (;;) {
    const answer = await read(`${question}: `, true);
    if (answer === "" && optional) {
      return null;
    }
    const wrong = answer === "" ? "Nothing came in." : await prove(answer);
    if (wrong === null) {
      return answer;
    }
    console.log(`  ${wrong}`);
  }
}

/** An argument for the shell of Windows, which runs npx and any other script there. */
function quoted(arg) {
  return /^[\w@+=:,./\\-]+$/.test(arg) ? arg : `"${arg}"`;
}

/**
 * Runs a tool and returns its code and what it printed. Without `show`, its output
 * is only returned; `terminal` hands it the terminal, for a tool that asks. Every
 * argument is a word of this file or an answer that its rule checked.
 */
function run(
  command,
  args,
  { input, show = false, terminal = false, env } = {},
) {
  return new Promise((resolve, reject) => {
    const words = WINDOWS ? [command, ...args].map(quoted).join(" ") : command;
    if (terminal) {
      keyboard(false);
    }
    const child = spawn(words, WINDOWS ? [] : args, {
      cwd: ROOT,
      shell: WINDOWS,
      env: { ...process.env, ...env },
      stdio: terminal
        ? "inherit"
        : [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    });
    let output = "";
    let errors = "";
    child.stdout?.on("data", (chunk) => {
      output += chunk;
      if (show) {
        process.stdout.write(chunk);
      }
    });
    child.stderr?.on("data", (chunk) => {
      errors += chunk;
      if (show) {
        process.stderr.write(chunk);
      }
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (terminal) {
        keyboard(true);
      }
      resolve({ ok: code === 0, output, errors });
    });
    child.stdin?.end(input);
  });
}

const wrangler = (args, options) =>
  run("npx", ["--no", "--", "wrangler", ...args], options);
const gh = (args, options) => run("gh", args, options);

/** Run a tool that must succeed, or stop with what it said. */
async function must(what, running) {
  const result = await running;
  if (!result.ok) {
    throw new Stop(`${what} failed.\n${result.errors.trim()}`);
  }
  return result.output.trim();
}

const pause = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function step(title) {
  console.log(`\n── ${title}`);
}

/** A call of the Bot API: its result, or null when Telegram refuses it. The address holds the token. */
async function telegram(token, method, parameters = {}) {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/${method}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parameters),
      },
    );
    const answer = await response.json();
    return answer.ok === true ? answer.result : null;
  } catch {
    return null;
  }
}

/** Your account on GitHub, once every tool that the script needs is there. */
async function tools() {
  if (!existsSync(join(ROOT, "node_modules"))) {
    throw new Stop("Run `npm ci --ignore-scripts` in this checkout first.");
  }
  const user = await gh(["api", "user", "--jq", ".login"]).catch(() => null);
  if (user === null || !user.ok) {
    throw new Stop(
      "Install gh from https://cli.github.com and sign in with `gh auth login` first.",
    );
  }
  return user.output.trim();
}

/** The values of the instance in wrangler.jsonc: yours as they are, or asked for in a fresh copy. */
async function values(login) {
  step("Your instance");
  const config = readFileSync(CONFIG, "utf8");
  if (isOwn(config, login)) {
    const own = valuesIn(config);
    console.log(
      `wrangler.jsonc has the values of ${login}: the Worker ${own.name} and the control repository ${own.CONTROL_REPOSITORY}. They stay as they are.`,
    );
    return own;
  }
  console.log(
    "wrangler.jsonc is the configuration of your instance. Enter takes what stands in brackets.",
  );
  const OWNERS = await ask(
    "Organizations whose repositories the pager watches, separated by commas, or Enter for none",
    organizations,
  );
  const ownToo =
    OWNERS === "" ||
    (await agrees(`The repositories of ${login} as well?`, "y"));
  const owner = ownerOf(login, OWNERS, ownToo);
  const own = {
    name: await ask("The name of your Worker", workerName, "repo-pager"),
    MAINTAINER_LOGIN: login,
    OWNERS,
    CONTROL_REPOSITORY: await ask(
      "Your private control repository, which the script makes",
      repository,
      `${owner.login}/repo-pager-control`,
    ),
    LANGUAGE: await ask(
      "The language of the pager, en or de",
      language,
      Intl.DateTimeFormat().resolvedOptions().locale.startsWith("de")
        ? "de"
        : "en",
    ),
    TIME_ZONE: await ask(
      "Your time zone",
      timeZone,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    ),
    QUIET_HOURS: await ask(
      "Hours in which no message notifies, such as 22:00-07:00, or Enter for none",
      quietHours,
    ),
  };
  writeFileSync(CONFIG, withValues(config, own));
  console.log("Written to wrangler.jsonc, for you to commit at the end.");
  return own;
}

/** The private control repository, from its template, with the settings that its README asks for. */
async function controlRepository(name) {
  step("The control repository");
  const found = await gh([
    "repo",
    "view",
    name,
    "--json",
    "isPrivate",
    "--jq",
    ".isPrivate",
  ]);
  if (found.ok) {
    if (found.output.trim() !== "true") {
      throw new Stop(
        `${name} is public, and the logs of its runs would show issues, drafts and what Claude read. Make it private, or name another one in wrangler.jsonc.`,
      );
    }
    console.log(`${name} is there.`);
    return;
  }
  await must(
    `Making ${name}`,
    gh(["repo", "create", name, "--private", "--template", TEMPLATE]),
  );
  // GitHub fills the new repository within some seconds.
  const file = `repos/${name}/contents/.github/dependabot.yml`;
  let sha = "";
  for (let attempt = 0; attempt < 10 && sha === ""; attempt += 1) {
    await pause(attempt === 0 ? 0 : 2000);
    const read = await gh(["api", file, "--jq", ".sha"]);
    sha = read.ok ? read.output.trim() : "";
  }
  const settings = [
    // The template's own Dependabot keeps the actions current for every copy.
    ...(sha === ""
      ? []
      : [
          [
            "-X",
            "DELETE",
            file,
            "-f",
            "message=chore: the template keeps the actions current",
            "-f",
            `sha=${sha}`,
          ],
        ]),
    [
      "-X",
      "PATCH",
      `repos/${name}`,
      "-F",
      "allow_squash_merge=true",
      "-F",
      "allow_merge_commit=false",
      "-F",
      "allow_rebase_merge=false",
      "-F",
      "delete_branch_on_merge=true",
      "-f",
      "squash_merge_commit_title=PR_TITLE",
      "-f",
      "squash_merge_commit_message=PR_BODY",
    ],
  ];
  for (const each of settings) {
    await must(`The settings of ${name}`, gh(["api", "--silent", ...each]));
  }
  console.log(`Made ${name}, private, from ${TEMPLATE}.`);
}

/** The address of the Worker, after its deployment, for which Wrangler has the terminal. */
async function deploy() {
  step("The Worker on Cloudflare");
  const folder = mkdtempSync(join(tmpdir(), "repo-pager-"));
  const output = join(folder, "deploy.ndjson");
  try {
    const deployed = await wrangler(["deploy"], {
      terminal: true,
      env: { WRANGLER_OUTPUT_FILE_PATH: output },
    });
    const address =
      deployed.ok && existsSync(output)
        ? deployedAt(readFileSync(output, "utf8"))
        : null;
    if (address === null) {
      throw new Stop(
        "Wrangler didn't deploy the Worker to an address: do what it says above, then run the script again.",
      );
    }
    return address;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Store secrets of the Worker, all at once, over stdin. */
async function store(secrets) {
  await must(
    "Storing the secrets of the Worker",
    wrangler(["secret", "bulk"], { input: JSON.stringify(secrets) }),
  );
  console.log(`Stored in the Worker: ${Object.keys(secrets).join(", ")}.`);
}

/** Your chat with the bot: the one from which the word of the link comes. */
async function chatOf(token, username) {
  // getUpdates and a webhook exclude each other; the script sets it at the end.
  await telegram(token, "deleteWebhook");
  const word = randomBytes(8).toString("hex");
  console.log(
    `Open https://t.me/${username}?start=${word} and press Start, so that the bot knows your chat.`,
  );
  let offset = 0;
  for (;;) {
    const updates = await telegram(token, "getUpdates", {
      offset,
      timeout: 25,
      allowed_updates: ["message"],
    });
    if (updates === null) {
      await pause(2000);
      continue;
    }
    for (const { update_id: id, message } of updates) {
      offset = id + 1;
      if (
        message?.text === `/start ${word}` &&
        message.chat?.type === "private"
      ) {
        // Take the update as read, so that the Worker never gets it.
        await telegram(token, "getUpdates", { offset, timeout: 0 });
        return String(message.chat.id);
      }
    }
  }
}

/** The bot of Telegram and your chat with it, with its secrets in the Worker and its webhook set. */
async function bot(worker, own) {
  step("The bot of Telegram");
  console.log(
    "Write /newbot to https://t.me/BotFather, which answers with the token of your new bot.",
  );
  let me = null;
  const token = await askSecret("Paste the token", async (answer) => {
    me = /^\d+:[\w-]+$/.test(answer) ? await telegram(answer, "getMe") : null;
    return me === null ? "Telegram takes no bot with this token." : null;
  });
  if (me.has_topics_enabled !== true) {
    console.log(
      `A topic per thing keeps the chat tidy: open the Mini App of @BotFather, choose @${me.username}, then Bot Settings, Threads Settings, and switch on Threaded Mode.`,
    );
    await read("Press Enter once it is on, or to go on without topics: ");
  }
  const chat = await chatOf(token, me.username);
  const secret = randomBytes(32).toString("hex");
  await store({
    TELEGRAM_BOT_TOKEN: token,
    TELEGRAM_CHAT_ID: chat,
    TELEGRAM_WEBHOOK_SECRET: secret,
  });
  const set = await telegram(token, "setWebhook", {
    url: `${worker}/telegram`,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    max_connections: 1,
  });
  if (set === null) {
    throw new Stop("Telegram refused the webhook. Run the script again.");
  }
  await telegram(token, "setMyCommands", { commands: commands(own.LANGUAGE) });
  console.log(
    `@${me.username} is yours: its webhook and its commands are set.`,
  );
}

/** Whether a fine-grained token acts as you; what GitHub says otherwise. */
async function actsAs(token, login) {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "user-agent": "repo-pager",
    },
  }).catch(() => null);
  if (response === null || !response.ok) {
    return "GitHub doesn't take this token.";
  }
  const user = await response.json();
  return user.login.toLowerCase() === login.toLowerCase()
    ? null
    : `This is a token of ${user.login}.`;
}

/** The token with which ✅ Send and 🤖 Assistant again act in your name; the pager works without it. */
async function userToken(login, owner) {
  step("Your token for ✅ Send, optional");
  console.log(
    `✅ Send posts a reply in your name, for which it needs a token of yours. Make it here, for the repositories that the pager watches:\n${tokenPage("Repo Pager", owner, { issues: "write", pull_requests: "write", actions: "write" })}`,
  );
  const token = await askSecret(
    "Paste the token, or press Enter to go on without",
    (answer) => actsAs(answer, login),
    true,
  );
  if (token !== null) {
    await store({ GITHUB_USER_TOKEN: token });
  }
}

/** The names of the secrets that the control repository has. */
async function controlSecrets(control) {
  const listed = await gh([
    "secret",
    "list",
    "-R",
    control,
    "--json",
    "name",
    "--jq",
    ".[].name",
  ]);
  return new Set(listed.output.split(/\s+/));
}

/** The secret with which both sides sign, made anew when either lacks it; null when both have it. */
async function controlSecret(secrets, kept, control) {
  if (secrets.has("CONTROL_SECRET") && kept.has("PAGER_CONTROL_SECRET")) {
    return null;
  }
  const secret = randomBytes(32).toString("hex");
  await store({ CONTROL_SECRET: secret });
  await must(
    "Storing PAGER_CONTROL_SECRET",
    gh(["secret", "set", "PAGER_CONTROL_SECRET", "-R", control], {
      input: secret,
    }),
  );
  return secret;
}

/** The GitHub App, registered by scripts/register-app.mjs, and its name for the control repository. */
async function app(secrets, worker, own, organization) {
  const control = own.CONTROL_REPOSITORY;
  step("The GitHub App");
  if (APP_SECRETS.every((name) => secrets.has(name))) {
    console.log("The Worker has the secrets of the app.");
    return;
  }
  const registered = await run(
    process.execPath,
    [
      fileURLToPath(new URL("./register-app.mjs", import.meta.url)),
      worker,
      ...(organization === null ? [] : ["--org", organization]),
    ],
    { show: true },
  );
  const slug = registered.ok ? appIn(registered.output) : null;
  if (slug === null) {
    throw new Stop(
      "The app isn't registered yet: do what stands above, then run the script again.",
    );
  }
  await must(
    "Setting PAGER_APP",
    gh(["variable", "set", "PAGER_APP", "-R", control, "--body", slug]),
  );
  if (own.OWNERS !== "" && organization === null) {
    console.log(
      `Only ${own.MAINTAINER_LOGIN} can install it yet. For the repositories of ${own.OWNERS} too, make it public in its settings on GitHub, under Advanced: its secrets stay yours, and the pager serves nobody else.`,
    );
  }
  await read(
    `Install it on the repositories that the pager watches and on ${control}, then press Enter: `,
  );
}

/** What the jobs of Claude in the control repository need, which the pager works without. */
async function claude(kept, control, owner, login) {
  step("Claude, optional");
  if (kept.has("CLAUDE_CODE_OAUTH_TOKEN")) {
    console.log(`${control} has the token of your subscription.`);
    return;
  }
  if (
    !(await agrees(
      "Do you have a Claude subscription with Claude Code, for the drafts, the fixes and the answers to your questions?",
      "n",
    ))
  ) {
    return;
  }
  console.log(
    "Run `claude setup-token` in another terminal: it prints a token of your subscription, which is good for a year.",
  );
  const token = await askSecret(
    "Paste the token, or press Enter to go on without",
    async (answer) =>
      answer.startsWith("sk-ant-oat") ? null : "It begins with sk-ant-oat.",
    true,
  );
  if (token === null) {
    return;
  }
  await must(
    "Storing CLAUDE_CODE_OAUTH_TOKEN",
    gh(["secret", "set", "CLAUDE_CODE_OAUTH_TOKEN", "-R", control], {
      input: token,
    }),
  );
  writeFileSync(
    CONFIG,
    withValue(
      readFileSync(CONFIG, "utf8"),
      "CLAUDE_TOKEN_EXPIRES",
      claudeExpires(Date.now()),
    ),
  );
  console.log(
    `🛠 Start fix opens a pull request in your name, for which it needs another token of yours, for the same repositories and ${control}:\n${tokenPage("Repo Pager fixes", owner, { contents: "write", pull_requests: "write", workflows: "write" })}`,
  );
  const fix = await askSecret(
    "Paste the token, or press Enter to go on without",
    (answer) => actsAs(answer, login),
    true,
  );
  if (fix !== null) {
    await must(
      "Storing PAGER_FIX_TOKEN",
      gh(["secret", "set", "PAGER_FIX_TOKEN", "-R", control], { input: fix }),
    );
  }
  console.log(
    "Claude runs behind GitHub's egress firewall, on the runner ubuntu-24.04-firewall, a technical preview that an account may lack. Without it, each job would wait for it in vain, and ubuntu-24.04 runs it without that wall.",
  );
  if (!(await agrees("Does your account have that runner?", "n"))) {
    await must(
      "Setting PAGER_AI_RUNNER",
      gh([
        "variable",
        "set",
        "PAGER_AI_RUNNER",
        "-R",
        control,
        "--body",
        "ubuntu-24.04",
      ]),
    );
  }
}

/** The health of the new pager, signed as the control repository asks for it. */
async function healthOf(worker, secret) {
  const body = JSON.stringify({ type: "health" });
  // Cloudflare may take a moment until every place runs the Worker with its secrets.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await pause(attempt === 0 ? 0 : 3000);
    const stamp = String(Math.floor(Date.now() / 1000));
    const response = await fetch(`${worker}/control`, {
      method: "POST",
      headers: {
        "x-pager-timestamp": stamp,
        "x-pager-signature": `sha256=${await hmacHex(secret, `${stamp}.${body}`)}`,
      },
      body,
    }).catch(() => null);
    if (response?.ok) {
      return response.json();
    }
  }
  return null;
}

/** Whether the new pager works, as far as this run can ask it. */
async function check(worker, secret) {
  step("The check");
  if (secret === null) {
    console.log("Write /status to your bot: it says how the pager is.");
    return;
  }
  const health = await healthOf(worker, secret);
  if (health === null) {
    throw new Stop(
      `The Worker at ${worker} doesn't answer yet. Write /status to your bot in a few minutes; if it stays silent, run the script again.`,
    );
  }
  const { well, lines: said } = verdict(health);
  console.log(said.join("\n"));
  console.log(
    well
      ? "\n🎉 Your pager works. Write /status to your bot: it answers with the same and more."
      : "\nThe pager isn't well yet: the lines with ⚠️ say what to do.",
  );
}

async function setUp() {
  const login = await tools();
  const own = await values(login);
  const control = own.CONTROL_REPOSITORY;
  const [owner] = control.split("/");
  await controlRepository(control);
  const kept = await controlSecrets(control);
  await claude(kept, control, owner, login);
  const worker = await deploy();
  const secrets = secretNames((await wrangler(["secret", "list"])).output);
  const known = [
    "TELEGRAM_BOT_TOKEN",
    "TELEGRAM_CHAT_ID",
    "TELEGRAM_WEBHOOK_SECRET",
  ].every((name) => secrets.has(name));
  if (!known || (await agrees("The Worker has a bot. Set it up anew?", "n"))) {
    await bot(worker, own);
  }
  if (!secrets.has("GITHUB_USER_TOKEN")) {
    await userToken(login, owner);
  }
  const secret = await controlSecret(secrets, kept, control);
  await app(
    secrets,
    worker,
    own,
    owner.toLowerCase() === login.toLowerCase() ? null : owner,
  );
  const variables = {
    PAGER_URL: worker,
    ...(own.LANGUAGE === "de" ? { PAGER_LANGUAGE: "de" } : {}),
  };
  for (const [name, value] of Object.entries(variables)) {
    await must(
      `Setting ${name}`,
      gh(["variable", "set", name, "-R", control, "--body", value]),
    );
  }
  await check(worker, secret);
  console.log(
    "\nLeft for you: commit wrangler.jsonc, which has your values and the id of your storage, and write how you write into pager/voice.md of your control repository. docs/setup.md under “Later on” says how to keep your copy current.",
  );
}

if (process.argv.length > 2) {
  console.error(`The script asks for what it needs. Usage: ${USAGE}`);
  process.exit(2);
}
try {
  await setUp();
} catch (error) {
  // Node keeps the stack of any other error, whose text holds no secret either.
  if (!(error instanceof Stop)) {
    throw error;
  }
  console.error(`\n${error.message}`);
  process.exitCode = 1;
} finally {
  closed = true;
  lines.close();
}
