// What scripts/set-up.mjs decides, apart from its questions and its calls: the
// answers that it takes, the values of an instance and how they get into
// wrangler.jsonc, the pages of GitHub that it sends you to, and the words for the
// health of the new pager. Node runs this file as it is, without a build;
// test/set-up.test.ts tests it, and test/set-up-script.mjs the script.
import { quietHoursOf } from "../src/quiet-hours.ts";
import { isLogin, ownersOf, timeZoneOf } from "../src/settings.ts";

/** How to call scripts/set-up.mjs. */
export const USAGE = "node scripts/set-up.mjs";

/** The template of the control repository. */
export const TEMPLATE = "Dennis-Otto/repo-pager-control-template";

/** The variables of wrangler.jsonc that make an instance, and the name of its Worker. */
export interface Values {
  name: string;
  MAINTAINER_LOGIN: string;
  OWNERS: string;
  CONTROL_REPOSITORY: string;
  LANGUAGE: string;
  TIME_ZONE: string;
  QUIET_HOURS: string;
}

/** The line of a string in wrangler.jsonc whose key starts the line: a value, or the name of the Worker. */
function lineOf(key: string): RegExp {
  return new RegExp(`^(\\s*"${key}"\\s*:\\s*)"((?:[^"\\\\]|\\\\.)*)"`, "m");
}

/** The string of a key in wrangler.jsonc, or null without one. */
export function valueIn(config: string, key: string): string | null {
  const found = lineOf(key).exec(config)?.[2];
  return found === undefined ? null : (JSON.parse(`"${found}"`) as string);
}

/**
 * wrangler.jsonc with another string for a key, its comments and everything else as
 * they are. A key that it doesn't have is a mistake of the script.
 */
export function withValue(config: string, key: string, value: string): string {
  const line = lineOf(key);
  if (!line.test(config)) {
    throw new Error(`wrangler.jsonc has no "${key}"`);
  }
  return config.replace(
    line,
    (_, start: string) => `${start}${JSON.stringify(value)}`,
  );
}

/** wrangler.jsonc without the id of its namespace of Workers KV, for which the first deployment makes one. */
export function withoutNamespace(config: string): string {
  return config.replace(
    /("binding"\s*:\s*"PAGER")\s*,\s*"id"\s*:\s*"[^"]*"/,
    "$1",
  );
}

/**
 * Whether wrangler.jsonc holds the values of the account that is signed in: another
 * maintainer's come with a fresh copy, and none of them fits, down to the id of the
 * namespace.
 */
export function isOwn(config: string, login: string): boolean {
  return (
    valueIn(config, "MAINTAINER_LOGIN")?.toLowerCase() === login.toLowerCase()
  );
}

/** The values that wrangler.jsonc has, for an instance that is set up already. */
export function valuesIn(config: string): Values {
  const value = (key: string) => valueIn(config, key) ?? "";
  return {
    name: value("name"),
    MAINTAINER_LOGIN: value("MAINTAINER_LOGIN"),
    OWNERS: value("OWNERS"),
    CONTROL_REPOSITORY: value("CONTROL_REPOSITORY"),
    LANGUAGE: value("LANGUAGE"),
    TIME_ZONE: value("TIME_ZONE"),
    QUIET_HOURS: value("QUIET_HOURS"),
  };
}

/** wrangler.jsonc of a fresh copy with the values of its new instance. */
export function withValues(config: string, values: Values): string {
  return Object.entries({ ...values, CLAUDE_TOKEN_EXPIRES: "" }).reduce(
    (text, [key, value]) => withValue(text, key, value),
    withoutNamespace(config),
  );
}

/** The answer to a question that has a rule, or why it doesn't do. */
export type Checked = { value: string } | { wrong: string };

/** A name of a Worker, as Cloudflare takes it in an address of workers.dev. */
export function workerName(answer: string): Checked {
  return /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/.test(answer)
    ? { value: answer }
    : {
        wrong:
          "Small letters, digits and hyphens, at most 63, such as repo-pager.",
      };
}

/** The organizations to watch, separated by commas, or none. */
export function organizations(answer: string): Checked {
  const owners = ownersOf(answer);
  return owners === null
    ? { wrong: "Logins of GitHub, separated by commas, such as octo-org." }
    : { value: owners.join(",") };
}

/** A repository by its owner and its name. */
export function repository(answer: string): Checked {
  const [owner = "", name = "", ...rest] = answer.split("/");
  return isLogin(owner) && /^[\w.-]{1,100}$/.test(name) && rest.length === 0
    ? { value: answer }
    : { wrong: "An owner and a name, such as octocat/repo-pager-control." };
}

/** English or German. */
export function language(answer: string): Checked {
  const value = answer.toLowerCase();
  return ["en", "de"].includes(value)
    ? { value }
    : { wrong: "en for English or de for German." };
}

/** A time zone of the IANA. */
export function timeZone(answer: string): Checked {
  return timeZoneOf(answer) === null
    ? { wrong: "A name such as Europe/Berlin or America/New_York." }
    : { value: answer };
}

/** The hours in which no message notifies, or none. */
export function quietHours(answer: string): Checked {
  return quietHoursOf(answer) === undefined
    ? { wrong: "Two times such as 22:00-07:00, or Enter for none." }
    : { value: answer };
}

/** A yes or a no, in any case. */
export function yesOrNo(answer: string): Checked {
  const letter = answer.trim().toLowerCase().charAt(0);
  return letter === "y" || letter === "n"
    ? { value: letter }
    : { wrong: "y for yes or n for no." };
}

/**
 * The owner of the GitHub App and of the control repository: the one organization
 * whose repositories the pager watches alone, or else the account of the maintainer,
 * as "Repositories of an organization" in docs/setup.md says.
 */
export function ownerOf(
  login: string,
  owners: string,
  ownToo: boolean,
): { login: string; organization: string | null } {
  const [only = "", ...more] = owners === "" ? [] : owners.split(",");
  return only !== "" && more.length === 0 && !ownToo
    ? { login: only, organization: only }
    : { login, organization: null };
}

/** The address of the Worker in what `wrangler deploy` wrote to WRANGLER_OUTPUT_FILE_PATH, or null. */
export function deployedAt(output: string): string | null {
  for (const line of output.split("\n").filter(Boolean)) {
    const entry = JSON.parse(line) as { type?: string; targets?: unknown };
    const targets = Array.isArray(entry.targets) ? entry.targets : [];
    const address = targets.find(
      (target): target is string =>
        typeof target === "string" && target.startsWith("https://"),
    );
    if (entry.type === "deploy" && address !== undefined) {
      return address.replace(/\/+$/, "");
    }
  }
  return null;
}

/** The names of the secrets in the JSON of `wrangler secret list`; none for a Worker that doesn't exist yet. */
export function secretNames(output: string): Set<string> {
  // Wrangler may write a line of its own before the list.
  try {
    const list = JSON.parse(output.slice(output.search(/^\[/m))) as {
      name?: string;
    }[];
    return new Set(list.map((secret) => secret.name ?? ""));
  } catch {
    return new Set();
  }
}

/** The slug of the app in the address that scripts/register-app.mjs prints to install it, or null. */
export function appIn(output: string): string | null {
  return /\/apps\/([\w-]+)\/installations\/new/.exec(output)?.[1] ?? null;
}

/**
 * The page of GitHub that makes a fine-grained token, with its name, its owner and
 * its permissions filled in: you choose the repositories and the day.
 */
export function tokenPage(
  name: string,
  owner: string,
  permissions: Readonly<Record<string, "read" | "write">>,
): string {
  const query = new URLSearchParams({
    name,
    target_name: owner,
    expires_in: "365",
    ...permissions,
  });
  return `https://github.com/settings/personal-access-tokens/new?${query}`;
}

/** The day a year from now on which a new token of Claude expires. */
export function claudeExpires(now: number): string {
  const day = new Date(now);
  day.setUTCFullYear(day.getUTCFullYear() + 1);
  return day.toISOString().slice(0, 10);
}

/** The commands of the bot, with their words in the menu of Telegram. */
export function commands(
  words: string,
): { command: string; description: string }[] {
  const german = words === "de";
  return [
    {
      command: "open",
      description: german
        ? "Was noch auf mich wartet"
        : "What still waits for me",
    },
    {
      command: "status",
      description: german ? "Wie es dem Pager geht" : "How the pager is",
    },
    {
      command: "help",
      description: german ? "Was der Pager tut" : "What the pager does",
    },
  ];
}

/** The answer of the pager to {"type": "health"}, as far as the script reads it. */
interface Health {
  schedule?: string | null;
  telegram?: { ok?: boolean; webhook?: boolean; error?: string };
  github?: { ok?: boolean; error?: string; missing?: object };
}

/** What the health of the new pager says, one line each, and whether all of it is well. */
export function verdict(health: Health): { well: boolean; lines: string[] } {
  const { telegram, github, schedule } = health;
  const parts: [boolean, string, string][] = [
    [
      telegram?.ok === true,
      "Telegram takes the bot.",
      `Telegram refuses the bot: ${telegram?.error}. Run the script again and set the bot up anew.`,
    ],
    [
      telegram?.webhook === true,
      "The webhook of the bot is set.",
      "The bot has no webhook. Run the script again and set the bot up anew.",
    ],
    [
      github?.ok === true,
      "GitHub takes the app.",
      `GitHub refuses the app: ${github?.error}. Step 4 of docs/setup.md says how to set its secrets.`,
    ],
    [
      github?.missing === undefined,
      "The app has all that the pager reads.",
      "The app lacks something that the pager reads: /status names it, with the page that adds it.",
    ],
  ];
  return {
    well: parts.every(([ok]) => ok),
    lines: [
      ...parts.map(([ok, well, wrong]) => (ok ? `✅ ${well}` : `⚠️ ${wrong}`)),
      typeof schedule === "string"
        ? "✅ The schedule runs."
        : "ℹ️ The schedule runs for the first time within 15 minutes.",
    ],
  };
}
