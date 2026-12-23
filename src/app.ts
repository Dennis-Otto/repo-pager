/**
 * Whether the GitHub App of this instance has what this version of the pager reads:
 * the permissions and the events of github-app.json, the manifest that
 * scripts/register-app.mjs registers. A release can add one, which an app from an
 * older manifest lacks until its owner adds it on GitHub, and an installation until
 * its owner accepts it: GitHub then sends no event of it, so nothing fails and the
 * pager is only quiet. GitHub answers what the app and its installations have, so
 * the pager compares them itself: /status and the health say what is missing, and
 * the schedule reminds of it once, looks once a day and after each new version, and
 * ends the reminder by itself once nothing is missing any more. What the maintainer
 * put aside with ✅ Done, such as an event that GitHub's page doesn't offer him, stays
 * quiet until something else is missing.
 */
import manifest from "../github-app.json";
import needs from "../github-app-events.json";
import { cut } from "./content.ts";
import { describe } from "./context.ts";
import { canShow } from "./deliveries.ts";
import type { App, Granted } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { type Context, show } from "./pager.ts";
import { isServed } from "./rules.ts";
import { itemId, keys } from "./store.ts";
import type { Texts } from "./texts.ts";
import type { Reminder } from "./things.ts";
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

/**
 * The events that the pager reads, each with the permission that it needs in
 * github-app-events.json, as GitHub's page "Webhook events and payloads" names it:
 * the page of an app lists an event only once the app has that permission.
 */
const EVENTS = Object.keys(needs) as (keyof typeof needs)[];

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

/** The names of a list in a text, as many of them as fit. */
function names(all: string[]): string {
  return cut(all.join(", "), MAX_NAMES);
}

/**
 * The events that the app isn't subscribed to, with the steps on GitHub's page, one a
 * line for a phone: each permission that has to stand there first, with the level of
 * the manifest and the events that need it, what to do when the page still lists none
 * of them, and what only GitHub's mails tell of when that doesn't help either.
 */
function eventWords(t: Texts, { events, url }: Missing): string {
  const lost = EVENTS.filter((event) => events.includes(named(event)));
  const permissions = Object.entries(manifest.default_permissions).flatMap(
    ([permission, level]) => {
      const of = lost.filter((event) => needs[event] === permission);
      return of.length === 0
        ? []
        : [
            t("app.eventPermission", {
              permission: named(permission),
              level: level === "read" ? "Read-only" : "Read and write",
              names: of.map(named).join(", "),
            }),
          ];
    },
  );
  return t("app.events", {
    names: names(events),
    url,
    permissions: permissions.join("\n"),
    lost: lostWords(t, lost),
  });
}

/** What the pager doesn't hear of without these events. */
function lostWords(t: Texts, lost: typeof EVENTS): string {
  return lost.map((event) => t(`app.lost.${event}`)).join(", ");
}

/** What is missing, each in a sentence, that of the events with its steps, for /status and the reminder. */
export function missingWords(t: Texts, missing: Missing): string[] {
  const { permissions, events, url } = missing;
  return [
    ...(permissions.length === 0
      ? []
      : [t("app.permissions", { names: names(permissions), url })]),
    ...(events.length === 0 ? [] : [eventWords(t, missing)]),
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

/** The reminder of what is missing, as a list, and what ✅ Done does for who can't fix it. */
export function reminderText(t: Texts, missing: Missing): string {
  return [
    t("reminder.app"),
    ...missingWords(t, missing).map((each) => `• ${each}`),
    t("reminder.appQuiet", { done: t("button.doneApp") }),
  ].join("\n");
}

/** An event that is missing, as thingsOf() names it. */
function eventThing(event: string): string {
  return `event ${named(event)}`;
}

/** Each thing that is missing, without the pages: by them, a later look knows whether something else is. */
function thingsOf({ permissions, events, installations }: Missing): string[] {
  return [
    ...permissions.map((name) => `permission ${name}`),
    ...events.map((name) => `event ${name}`),
    ...installations.flatMap((each) => [
      ...(each.suspended ? [`suspended on ${each.account}`] : []),
      ...each.permissions.map((name) => `${name} on ${each.account}`),
    ]),
  ];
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

/**
 * The key of what the maintainer put aside with ✅ Done, each as thingsOf() names it, as
 * long as it is missing: in the storage of the Durable Object, which has no time to
 * live, unlike the record of the reminder, and which ✅ and the schedule read as it is.
 */
export const ASIDE = "app-aside";

async function asideOf(context: Context): Promise<string[]> {
  return (await context.local.get<string[]>(ASIDE)) ?? [];
}

/** Whether all that is missing was put aside with ✅ Done, for /status to say. */
export async function isPutAside(
  context: Context,
  missing: Missing,
): Promise<boolean> {
  const aside = await asideOf(context);
  return thingsOf(missing).every((each) => aside.includes(each));
}

/** What the message of a reminder says once it was put aside, with what only a mail of GitHub tells of now. */
function asideNote(t: Texts, lacks: string[]): string {
  const lost = EVENTS.filter((event) => lacks.includes(eventThing(event)));
  return [
    t("note.appAside"),
    ...(lost.length === 0
      ? []
      : [t("note.appLost", { lost: lostWords(t, lost) })]),
  ].join(" ");
}

/**
 * ✅ Done of a reminder: what it named reminds no more until something else is missing,
 * over every later look and version, or until it was there in between.
 */
export async function putAside(
  context: Context,
  item: Reminder,
): Promise<void> {
  const lacks = item.lacks ?? [];
  await context.local.put(ASIDE, [
    ...new Set([...(await asideOf(context)), ...lacks]),
  ]);
  item.state = "done";
  item.note = asideNote(context.t, lacks);
  await show(context, item);
}

/** A reminder of the app by its id, which names no other kind of thing. */
async function reminderOf(
  context: Context,
  id: string | undefined,
): Promise<Reminder | null> {
  return id === undefined
    ? null
    : ((await context.store.get(id)) as Reminder | null);
}

/** End the reminder of what was missing before: in place, without a page. */
async function endReminder(
  context: Context,
  item: Reminder,
  note: string | null,
): Promise<void> {
  item.state = "done";
  item.note = note;
  await show(context, item);
}

/**
 * Remind of what is missing, once. An open reminder that named all of it before stays,
 * also when a part of it is there by now: its message is edited in place when it has
 * other words, such as after a release of the pager, and notifies nobody. Anything
 * else gets a message of its own; the reminder of just that opens again when it ended
 * because that wasn't missing in between. Returns null when the maintainer closed it
 * with ✅ Done in a version of the pager that kept that in its record alone, which
 * names nothing (`lacks`).
 */
async function remind(
  context: Context,
  before: Reminder | null,
  missing: Missing,
  lacks: string[],
): Promise<{ id: string; isNew: boolean } | null> {
  const text = reminderText(context.t, missing);
  const id = await itemId(keys.reminder(`app:${JSON.stringify(missing)}`));
  const named = before?.lacks ?? [];
  const known =
    before?.state === "open" && lacks.every((each) => named.includes(each))
      ? before
      : await reminderOf(context, id);
  if (known?.state === "open") {
    if (known.text !== text) {
      known.text = text;
      known.lacks ??= lacks;
      await show(context, known);
    }
    return { id: known.id, isNew: false };
  }
  if (
    known !== null &&
    known.lacks === undefined &&
    known.note !== context.t("note.appComplete")
  ) {
    return null;
  }
  await show(
    context,
    {
      ...(known ?? {
        id,
        kind: "reminder",
        repo: context.settings.controlRepository,
        installation: 0,
        messageId: null,
        snoozedUntil: null,
        app: true,
      }),
      state: "open",
      note: null,
      text,
      lacks,
    },
    true,
  );
  return { id, isNew: true };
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
 * in UTC, and of a new version, and once an hour while its reminder is open. It costs
 * two calls to GitHub, one read of Workers KV while that reminder is open, and a write
 * only when what is missing changed. What the maintainer put aside with ✅ Done reminds
 * no more until something else is missing, also when a part of it is there by now,
 * its topic or its record is gone, or a new version of the pager looks. An answer of
 * GitHub that isn't one, such as in an outage, goes to the log, and the next run looks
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
  const lacks = missing === null ? [] : thingsOf(missing);
  const before = await reminderOf(context, last?.reminded);
  const aside = await asideOf(context);
  // What is there by now is news when it goes missing again.
  let quiet = lacks.filter((each) => aside.includes(each));
  let reminder: Awaited<ReturnType<typeof remind>> = null;
  if (missing !== null && quiet.length < lacks.length) {
    reminder = await remind(context, before, missing, lacks);
    quiet = reminder === null ? lacks : quiet;
  }
  if (before?.state === "open" && before.id !== reminder?.id) {
    let note: string | null = null;
    if (missing === null) {
      note = context.t("note.appComplete");
    } else if (reminder === null) {
      // All that is left was put aside before.
      note = asideNote(context.t, quiet);
    }
    await endReminder(context, before, note);
  }
  if (quiet.join() !== aside.join()) {
    await context.local.put(ASIDE, quiet);
  }
  await context.local.put<Look>(APP, {
    at: context.now(),
    version: VERSION,
    ...(reminder === null ? {} : { reminded: reminder.id }),
  });
  return reminder?.isNew === true ? [reminder.id] : [];
}
