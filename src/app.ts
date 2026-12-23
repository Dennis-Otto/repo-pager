/**
 * Whether the GitHub App of this instance has what this version of the pager reads:
 * the permissions and the events of github-app.json, the manifest that
 * scripts/register-app.mjs registers. A release can add one, which an app from an
 * older manifest lacks until its owner adds it on GitHub, and an installation until
 * its owner accepts it: GitHub then sends no event of it, so nothing fails and the
 * pager is only quiet. GitHub answers what the app and its installations have, so
 * the pager compares them itself: /status and the health say what is missing, and
 * the schedule reminds of it once, looks once a day and after each new version, and
 * ends the reminder by itself once nothing is missing any more.
 */
import manifest from "../github-app.json";
import { cut } from "./content.ts";
import { describe } from "./context.ts";
import { canShow } from "./deliveries.ts";
import type { App, Granted } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { type Context, show } from "./pager.ts";
import { isServed } from "./rules.ts";
import { itemId, keys } from "./store.ts";
import type { Texts } from "./texts.ts";
import { dayOf } from "./tokens.ts";
import { VERSION } from "./version.ts";

const HOUR = 60 * 60 * 1000;

/** How often the schedule looks at the app while its reminder is open, so that it ends soon after the fix. */
export const LOOK_AGAIN = HOUR;

/** What an installation of the app lacks, by the account that it is on. */
export interface Lacking {
  account: string;
  /** The page of the installation on GitHub, where its owner accepts a permission. */
  url: string;
  /** Whether it is suspended, so that GitHub sends no event of its repositories. */
  suspended: boolean;
  /** The permissions that the app asks for and the account hasn't accepted yet. */
  permissions: string[];
}

/** What the app lacks of github-app.json, in the words of GitHub's pages. */
export interface Missing {
  /** The page of the app's settings where its owner adds them. */
  url: string;
  /** Such as "Discussions: Read and write". */
  permissions: string[];
  /** Such as "Discussion comment". */
  events: string[];
  installations: Lacking[];
}

/** The levels of a permission, the weakest first: each holds the ones before it. */
const LEVELS = ["read", "write", "admin"];

/** The name of a permission on the page of an app, where it isn't that of the API. */
const NAMES: Readonly<Record<string, string>> = {
  repository_advisories: "Repository security advisories",
  security_events: "Code scanning alerts",
};

/** The name of a permission or an event on GitHub's page: discussion_comment is Discussion comment. */
function named(name: string): string {
  const words = name.replaceAll("_", " ");
  return NAMES[name] ?? words.charAt(0).toUpperCase() + words.slice(1);
}

/** The permissions that `wanted` asks for and `granted` doesn't hold, or only at a weaker level. */
function lacking(wanted: Granted, granted: Granted): string[] {
  return Object.entries(wanted)
    .filter(
      ([name, level]) =>
        LEVELS.indexOf(granted[name] ?? "") < LEVELS.indexOf(level),
    )
    .map(
      ([name, level]) =>
        `${named(name)}: ${level === "read" ? "Read" : "Read and write"}`,
    );
}

/** The permissions of the manifest that the app has, which its installations can accept. */
function acceptable(app: App): Granted {
  return Object.fromEntries(
    Object.entries(manifest.default_permissions).filter(
      ([name, level]) =>
        lacking({ [name]: level }, app.permissions).length === 0,
    ),
  );
}

/**
 * What the app lacks of the manifest, or null for an app that has it all: its own
 * permissions and events, and each installation on an account that the pager serves
 * which is suspended or hasn't accepted a permission that the app has. A public app
 * may be installed by strangers, whose accounts mean nothing to the pager.
 */
export async function missingOf(
  context: Context,
  app: App,
): Promise<Missing | null> {
  const { maintainer, owners } = context.settings;
  const wanted = acceptable(app);
  const installations = (await context.github.installations())
    .filter(({ account }) => isServed({ login: account }, maintainer, owners))
    .map(({ account, url, suspended, permissions }) => ({
      account,
      url,
      suspended,
      permissions: lacking(wanted, permissions),
    }))
    .filter(
      ({ suspended, permissions }) => suspended || permissions.length > 0,
    );
  const missing: Missing = {
    url: `${app.url}/permissions`,
    permissions: lacking(manifest.default_permissions, app.permissions),
    events: manifest.default_events
      .filter((event) => !app.events.includes(event))
      .map(named),
    installations,
  };
  return missing.permissions.length +
    missing.events.length +
    installations.length ===
    0
    ? null
    : missing;
}

/** The most characters of a list of names in a text. */
const MAX_NAMES = 240;

/** What is missing, one plain sentence each, for /status and the reminder. */
export function missingWords(t: Texts, missing: Missing): string[] {
  const names = (all: string[]) => cut(all.join(", "), MAX_NAMES);
  const { permissions, events, url } = missing;
  return [
    ...(permissions.length === 0
      ? []
      : [t("app.permissions", { names: names(permissions), url })]),
    ...(events.length === 0
      ? []
      : [t("app.events", { names: names(events), url })]),
    ...missing.installations.map((each) =>
      each.suspended
        ? t("app.suspended", { account: each.account, url: each.url })
        : t("app.unaccepted", {
            account: each.account,
            names: names(each.permissions),
            url: each.url,
          }),
    ),
  ];
}

/** The reminder of what is missing, as a list. */
export function reminderText(t: Texts, missing: Missing): string {
  return [
    t("reminder.app"),
    ...missingWords(t, missing).map((each) => `• ${each}`),
  ].join("\n");
}

/** The key of what the schedule knows of the app, in the storage of the Durable Object. */
export const APP = "app";

/** What the schedule keeps of its last look at the app. */
export interface Look {
  /** When it looked, in milliseconds since 1970, and which version of the pager did. */
  at: number;
  version: string;
  /** The id of the reminder of what is missing, while it is open. */
  reminded?: string;
}

/** End the reminder of what was missing before, when it is still open: in place, without a page. */
async function endReminder(
  context: Context,
  id: string,
  complete: boolean,
): Promise<void> {
  const item = await context.store.get(id);
  if (item?.kind === "reminder" && item.state === "open") {
    item.state = "done";
    if (complete) {
      item.note = context.t("note.appComplete");
    }
    await show(context, item);
  }
}

/**
 * Remind of what is missing, once: a reminder that the maintainer closed with
 * ✅ Done stays closed while the same is missing. Returns whether it came now, or
 * was open or closed already.
 */
async function remind(
  context: Context,
  id: string,
  missing: Missing,
): Promise<"new" | "open" | "closed"> {
  const known = await context.store.get(id);
  if (known !== null) {
    return known.state === "open" ? "open" : "closed";
  }
  await show(context, {
    id,
    kind: "reminder",
    state: "open",
    repo: context.settings.controlRepository,
    installation: 0,
    messageId: null,
    note: null,
    snoozedUntil: null,
    app: true,
    text: reminderText(context.t, missing),
  });
  return "new";
}

/** Whether the schedule looks at the app again: on a new day, after a new version, or for its reminder. */
function looksAgain(last: Look | undefined, now: number): boolean {
  return (
    last === undefined ||
    last.version !== VERSION ||
    dayOf(last.at) !== dayOf(now) ||
    (last.reminded !== undefined && now - last.at >= LOOK_AGAIN)
  );
}

/**
 * The step of the schedule for the app: a look at it with the first run of a day,
 * in UTC, and of a new version, and once an hour while its reminder is open. It costs two calls
 * to GitHub, and Workers KV only when what is missing changed. An answer of GitHub
 * that isn't one, such as in an outage, goes to the log, and the next run looks
 * again. Returns the id of the reminder when it came now.
 */
export async function checkApp(context: Context): Promise<string[]> {
  const last = await context.local.get<Look>(APP);
  if (!looksAgain(last, context.now()) || !canShow(context)) {
    return [];
  }
  let missing: Missing | null;
  try {
    missing = await missingOf(context, await context.github.app());
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error("The look at the GitHub App failed:", describe(error));
    return [];
  }
  const id =
    missing === null
      ? null
      : await itemId(keys.reminder(`app:${JSON.stringify(missing)}`));
  if (last?.reminded !== undefined && last.reminded !== id) {
    await endReminder(context, last.reminded, missing === null);
  }
  const reminder =
    missing === null ? "closed" : await remind(context, String(id), missing);
  await context.local.put<Look>(APP, {
    at: context.now(),
    version: VERSION,
    ...(reminder === "closed" ? {} : { reminded: String(id) }),
  });
  return reminder === "new" ? [String(id)] : [];
}
