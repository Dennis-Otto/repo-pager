/**
 * /releases: every release that could go out now, of every repository that the pager
 * serves, each with its button. The chat shows a release half an hour after it was
 * first seen, and says nothing of one that goes out by itself, such as with the daily
 * run of the release bot, so whoever wanted one sooner had to go to GitHub for it. The
 * list comes on demand, from one search of GitHub per account, and nothing of it is a
 * thing until its button is pressed: 🚀 then lets the release go as the button of its
 * own message does (src/wanted.ts), and only then it gets its message and its topic.
 */
import { type Reply, refusal } from "./actions.ts";
import { headTag } from "./buttons.ts";
import { releaseNotes } from "./content.ts";
import type { OpenRelease } from "./github-answers.ts";
import type { Context } from "./pager.ts";
import { baseOf, unseen } from "./releases.ts";
import { html, link } from "./render.ts";
import { isServed, releaseBlocker, releaseVersion } from "./rules.ts";
import { itemId, keys } from "./store.ts";
import type { Keyboard } from "./telegram.ts";
import type { Release } from "./things.ts";
import { want } from "./wanted.ts";

/** The key of the releases that /releases listed last, in the storage of the Durable Object. */
export const LISTED = "releases";

/** The most releases that the list names, each with a button of its own. */
export const MAX_LISTED = 20;

/** Where GitHub lists the open release pull requests that have no room. */
const ALL =
  "https://github.com/pulls?q=is%3Apr+is%3Aopen+head%3Arelease-please--";

/** How a release stands: only what goes out by itself, or what a check stops, has no button. */
export type Standing = "waits" | "green" | "running" | "wanted" | "stopped";

/** A release of the list. */
export interface Listed {
  id: string;
  repo: string;
  installation: number;
  number: number;
  version: string;
  url: string;
  standing: Standing;
  /** Its notes have breaking changes. */
  breaking?: true;
}

/** The answer to /releases, and what its message says after a press. */
export interface Said {
  text: string;
  keyboard: Keyboard;
}

/** The data of the button of a release: its thing, and the version that the list named. */
const DATA = /^release:(i[0-9a-f]{15}):(\d+)$/;

/** The release and the version of a button of the list, or null for any other data. */
export function parseListed(data: string): { id: string; tag: number } | null {
  const match = DATA.exec(data);
  return match === null
    ? null
    : { id: match[1] as string, tag: Number(match[2]) };
}

/** Whether the button lets this release go: neither one that is on its way nor one that a check stops. */
function canGo({ standing }: Listed): boolean {
  return standing !== "wanted" && standing !== "stopped";
}

/**
 * How a release stands, by GitHub and by the record of the pager: only that one knows of
 * a release that the pager carries, and of a check that stopped one.
 */
function standingOf(found: OpenRelease, known: Release | null): Standing {
  const { pull, waits } = found;
  const same = known?.number === pull.number ? known.state : null;
  if (same === "stopped" || same === "fixing") {
    return "stopped";
  }
  if (
    (pull.auto_merge ?? null) !== null ||
    same === "wanted" ||
    same === "merging"
  ) {
    return "wanted";
  }
  if (waits) {
    return "waits";
  }
  return releaseBlocker(pull, baseOf(pull)) === null ? "green" : "running";
}

/** One release of the search, as the list keeps it, or null for a pull request that is none. */
async function listed(
  context: Context,
  installation: number,
  found: OpenRelease,
): Promise<Listed | null> {
  const { repo, pull } = found;
  const version = releaseVersion(String(pull.title));
  const blocker = releaseBlocker(
    { ...pull, mergeable_state: "clean" },
    baseOf(pull),
  );
  if (version === null || blocker !== null) {
    return null;
  }
  const id = await itemId(keys.release(repo));
  const known = (await context.store.get(id)) as Release | null;
  return {
    id,
    repo,
    installation,
    number: pull.number,
    version,
    url: String(pull.html_url),
    standing: standingOf(found, known),
    ...(releaseNotes(pull.body, version)?.breaking === true
      ? { breaking: true }
      : {}),
  };
}

/**
 * The open releases of every account that the pager serves, by the name of their
 * repository. The search of an installation finds what is public in its account as
 * well, so one that covers only some repositories is asked for their names first.
 */
async function openReleases(context: Context): Promise<Listed[]> {
  const { maintainer, owners } = context.settings;
  const all: Listed[] = [];
  for (const each of await context.github.installations()) {
    if (
      each.suspended ||
      !isServed({ login: each.account }, maintainer, owners)
    ) {
      continue;
    }
    const found = await context.github.openReleases(each.id, each.account);
    const covered =
      each.selected && found.length > 0
        ? await context.github.repositories(each.id)
        : null;
    for (const release of found) {
      const one =
        covered?.has(release.repo) === false
          ? null
          : await listed(context, each.id, release);
      if (one !== null) {
        all.push(one);
      }
    }
  }
  return all.sort((one, other) => one.repo.localeCompare(other.repo));
}

/** A repository without its owner, as the topics name it. */
function short(repo: string): string {
  return repo.slice(repo.indexOf("/") + 1);
}

/** The list: a line and, for each release that can go, a button in a row of its own. */
export function said(
  { t }: Pick<Context, "t">,
  releases: readonly Listed[],
): Said {
  if (releases.length === 0) {
    return { text: t("releases.none"), keyboard: [] };
  }
  const shown = releases.slice(0, MAX_LISTED);
  const lines = shown.map((each) => {
    const line = t(`releases.${each.standing}`, {
      release: link(`${short(each.repo)} ${each.version}`, each.url),
    });
    return each.breaking === true ? `${line} ${t("releases.breaking")}` : line;
  });
  const more = releases.length - shown.length;
  if (more > 0) {
    lines.push(link(t("message.more", { count: more }), ALL));
  }
  const going = shown.filter(canGo);
  if (going.length > 0) {
    lines.push("", t("releases.how"));
  }
  return {
    text: [t("releases.title", { count: releases.length }), ...lines].join(
      "\n",
    ),
    keyboard: going.map((each) => [
      {
        text: t("releases.button", {
          repo: short(each.repo),
          version: each.version,
        }),
        callback_data: `release:${each.id}:${headTag(each.version)}`,
      },
    ]),
  };
}

/** The answer to /releases, which acts on nothing. */
export async function releases(context: Context): Promise<Said> {
  let found: Listed[];
  try {
    found = await openReleases(context);
  } catch (error) {
    return { text: html(refusal(context, error).text), keyboard: [] };
  }
  await context.local.put<Listed[]>(LISTED, found);
  return said(context, found);
}

/** The states of a release whose own message has a button that lets it go, or will. */
const OPEN: ReadonlySet<Release["state"]> = new Set([
  "waits",
  "ready",
  "updating",
]);

/**
 * The thing of a release of the list, as its button lets it go, or why it can't: the one
 * that the chat shows, or a new one, also of a version that the maintainer ignored, since
 * he wants it now.
 */
async function toGo(context: Context, one: Listed): Promise<Release | Reply> {
  const known = (await context.store.get(one.id)) as Release | null;
  const same =
    known?.number === one.number && known.version === one.version
      ? known
      : null;
  if (same !== null && ["wanted", "merging"].includes(same.state)) {
    return { text: context.t("answer.wantedAlready"), alert: false };
  }
  if (same !== null && OPEN.has(same.state)) {
    // want() looks at the pull request as it is now, also for one that is green.
    return { ...same, state: "waits" };
  }
  if (same !== null && ["stopped", "fixing"].includes(same.state)) {
    return { text: context.t("answer.releaseStopped"), alert: true };
  }
  return unseen(context, one, one.number);
}

/**
 * A press of a button of the list: let that release go, as 🚀 Release of its own message
 * does, and show the list with the release on its way. A press that is refused leaves the
 * list as it is, so that it can be pressed again.
 */
export async function letGo(
  context: Context,
  { id, tag }: { id: string; tag: number },
): Promise<{ reply: Reply; said: Said | null }> {
  const all = (await context.local.get<Listed[]>(LISTED)) ?? [];
  const one = all.find(
    (each) => each.id === id && headTag(each.version) === tag,
  );
  if (one === undefined) {
    return {
      reply: { text: context.t("answer.releasesOld"), alert: true },
      said: null,
    };
  }
  let reply: Reply;
  try {
    const item = await toGo(context, one);
    reply = "kind" in item ? await want(context, item, tag) : item;
  } catch (error) {
    reply = refusal(context, error);
  }
  if (reply.alert) {
    return { reply, said: null };
  }
  one.standing = "wanted";
  await context.local.put<Listed[]>(LISTED, all);
  return { reply, said: said(context, all) };
}
