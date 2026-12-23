/**
 * The text of each message, in the HTML of Telegram and the language of the
 * settings. Every text that comes from GitHub or from the control repository is
 * escaped, and every link has to point to GitHub, so a title can't add markup or a
 * link of its own.
 */
import { MAX_BROKE } from "./broken.ts";
import { cut, MAX_EXCERPT, type ReleaseNotes } from "./content.ts";
import type { Texts } from "./texts.ts";
import {
  type Advisory,
  type Change,
  type Changed,
  type Contribution,
  type Decision,
  type Entry,
  type Item,
  isClosed,
  type Job,
  MAX_ANSWER,
  MAX_OPTION,
  MAX_QUESTION,
  type Pictures,
  type Release,
  type Workflow,
} from "./things.ts";
import { MAX_SHOWN_LINE, shownNotes } from "./translations.ts";

/** A text escaped for the HTML of Telegram, and cut to at most max characters. */
export function html(text: string, max = 300): string {
  return cut(text, max)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** A link to an address of GitHub, or the text alone for any other address. */
export function link(text: string, url: string): string {
  if (!url.startsWith("https://github.com/")) {
    return html(text);
  }
  return `<a href="${html(url, 2000)}">${html(text)}</a>`;
}

function repoLink(repo: string): string {
  return link(repo, `https://github.com/${repo}`);
}

/** The most characters of a message, as Telegram counts them once it read the HTML. */
export const MAX_MESSAGE = 4096;

/** The most characters of a reminder: all that a GitHub App can lack fits, with its steps. */
export const MAX_REMINDER = 3000;

/** The most characters of the note below a message. */
const MAX_NOTE = 500;

/** The fewest characters of the start of a text that are worth a quote; with less room, the message shows none. */
const MIN_EXCERPT = 100;

/** The entities that html() writes, each of which Telegram counts as one character. */
const ENTITIES = ["&amp;", "&lt;", "&gt;", "&quot;"];

/**
 * How many characters Telegram counts in a text of its HTML: a tag counts none, and
 * an entity one, since html() leaves no other < or & in a text. It only counts, in
 * one pass, so that no text can make it slow.
 */
export function visible(text: string): number {
  let count = 0;
  let tag = false;
  for (let at = 0; at < text.length; at += 1) {
    const character = text[at];
    if (tag || character === "<") {
      tag = character !== ">";
      continue;
    }
    if (character === "&") {
      const entity = ENTITIES.find((each) => text.startsWith(each, at));
      at += (entity?.length ?? 1) - 1;
    }
    count += 1;
  }
  return count;
}

/** The most entries that a bundle lists, and the most characters they take. */
export const MAX_ENTRIES = 20;

const MAX_ENTRIES_LENGTH = 3000;

/** The jobs that failed, each linked to its log and with its step. */
function jobsLine(jobs: readonly Job[], t: Texts): string {
  return t("message.jobs", { jobs: jobs.map(jobText).join(", ") });
}

/** The change after which something failed, linked to its commit, or nothing. */
function sinceLine(
  change: Change | undefined,
  repo: string,
  t: Texts,
): string[] {
  if (change === undefined) {
    return [];
  }
  const url = `https://github.com/${repo}/commit/${change.sha}`;
  return [t("message.since", { change: link(change.title, url) })];
}

/** What broke an entry of an alarm, as lines below it: those of a release alone say so. */
export function brokeLines({ broke }: Entry, repo: string, t: Texts): string[] {
  return broke === undefined
    ? []
    : [
        ...(broke.jobs.length === 0 ? [] : [jobsLine(broke.jobs, t)]),
        ...errorText(broke.error),
        ...sinceLine(broke.change, repo, t),
      ];
}

/**
 * The entries of a bundle, as many as fit: Telegram takes 4096 characters at most,
 * and a message that is too long would fail every later change of the bundle. The
 * rest is a line with a link to where GitHub lists them all. What broke them comes in
 * the room that the entries themselves leave.
 */
function entries(list: Entry[], repo: string, all: string, t: Texts): string {
  const lines: string[] = [];
  let length = 0;
  for (const entry of list) {
    const rerun = entry.rerun === true ? ` — ${t("message.rerunning")}` : "";
    const line = `• ${link(entry.label, entry.url)}${rerun}`;
    if (
      lines.length === MAX_ENTRIES ||
      length + line.length > MAX_ENTRIES_LENGTH
    ) {
      break;
    }
    lines.push(line);
    length += line.length + 1;
  }
  const said = lines.map((line, at) => {
    const broke = brokeLines(list[at] as Entry, repo, t).join("\n");
    if (broke === "" || length + broke.length > MAX_ENTRIES_LENGTH) {
      return line;
    }
    length += broke.length + 1;
    return `${line}\n${broke}`;
  });
  const more = list.length - lines.length;
  if (more > 0) {
    said.push(link(t("message.more", { count: more }), all));
  }
  return said.join("\n");
}

/** How a picture changed, in words. */
export function how(picture: Changed, t: Texts): string {
  switch (picture.status) {
    case "new":
      return t("picture.new");
    case "deleted":
      return t("picture.deleted");
    default:
      return picture.share === null
        ? t("picture.resized")
        : t("picture.changed", { share: t.percent(picture.share) });
  }
}

/** What the text of the pictures of a pull request shows, for its own thing or a release. */
export type PicturesView = Pick<
  Pictures,
  | "repo"
  | "number"
  | "title"
  | "url"
  | "sha"
  | "changed"
  | "count"
  | "seen"
  | "largest"
  | "shown"
  | "album"
  | "most"
  | "differences"
  | "check"
>;

/**
 * What the message says of the album below it: the pictures that it shows, that
 * it shows an earlier head, since a pull request gets one album at most, or that
 * none of them goes as a photo; nothing when the setting sends no album.
 */
function albumLine(view: PicturesView, seen: number, t: Texts): string[] {
  if (view.album !== undefined && view.album !== view.sha) {
    return [
      t("message.albumEarlier", {
        sha: `<code>${html(view.album.slice(0, 7))}</code>`,
      }),
    ];
  }
  if (view.shown > 0) {
    return [t("message.album", { shown: view.shown, count: seen })];
  }
  return (view.most ?? 1) > 0 ? [t("message.noAlbum")] : [];
}

/**
 * The pictures of a pull request that look different at a head. When the eye sees
 * none of the changes, one line: how many and by how much at most, with the link
 * to the run of the check. Else how many, the largest change, each picture whose
 * change the eye sees with how it changed, as many as the message lists, what the
 * album below shows, and the link to the run of the check, whose artifacts have
 * them all before and after, and the changes in red only when they hold the
 * difference of one.
 */
export function picturesText(view: PicturesView, t: Texts): string {
  const values = {
    repo: repoLink(view.repo),
    sha: `<code>${html(view.sha.slice(0, 7))}</code>`,
    link: link(`#${view.number} ${view.title}`, view.url),
  };
  if (view.count === 0) {
    return t("message.picturesSame", values);
  }
  const check = link(
    t((view.differences ?? 0) > 0 ? "message.checkRed" : "message.check"),
    view.check,
  );
  // A record from before the pager told them apart counts every one as seen.
  const seen = view.seen ?? view.count;
  const largest = view.largest ?? null;
  if (seen === 0) {
    const by =
      largest === null ? "" : t("message.by", { share: t.percent(largest) });
    const line =
      view.count === 1
        ? t("message.unseen.one", { ...values, by })
        : t("message.unseen.many", { ...values, by, count: view.count });
    return `${line} · ${check}`;
  }
  const lines = [
    view.count === 1
      ? t("message.pictures.one", values)
      : t("message.pictures.many", { ...values, count: view.count }),
  ];
  if (largest !== null) {
    lines.push(t("message.largest", { share: t.percent(largest) }));
  }
  if (seen < view.count) {
    lines.push(t("message.seen", { seen }));
  }
  lines.push(
    ...view.changed.map(
      (picture) =>
        `• <code>${html(picture.path, 100)}</code>: ${how(picture, t)}`,
    ),
  );
  if (seen > view.changed.length) {
    lines.push(t("message.more", { count: seen - view.changed.length }));
  }
  lines.push(...albumLine(view, seen, t), check);
  return lines.join("\n");
}

/** The states that a message names below what it shows. */
const STATES = [
  "drafting",
  "sent",
  "ignored",
  "fixing",
  "recovered",
  "resolved",
  "updating",
  "wanted",
  "merging",
  "merged",
  "done",
  "rerunning",
] as const;

type Named = (typeof STATES)[number];

function named(state: Item["state"]): state is Named {
  return (STATES as readonly string[]).includes(state);
}

/** The state of a thing in the words that its message shows, or null where it has none. */
export function stateOf(item: Item, t: Texts): string | null {
  return named(item.state) ? t(`state.${item.state}`) : null;
}

/** What a contribution is: an issue, a pull request, a discussion or a comment on one. */
function contributionHead(
  item: Contribution,
):
  | "message.issue"
  | "message.pull"
  | "message.discussion"
  | "message.comment"
  | "message.issueComment"
  | "message.pullComment"
  | "message.pullReview" {
  if (item.discussion !== undefined) {
    return item.discussion.comment === undefined
      ? "message.discussion"
      : "message.comment";
  }
  if (item.comment?.kind === "review") {
    return "message.pullReview";
  }
  if (item.comment !== undefined) {
    return item.pull ? "message.pullComment" : "message.issueComment";
  }
  return item.pull ? "message.pull" : "message.issue";
}

/** The longest quote that a message shows open: about a screen of a phone. */
const OPEN_QUOTE = { characters: 600, lines: 10 };

/**
 * The start of what a contribution says, as a quote in at most room characters, or
 * null when it says nothing or no room is left. Telegram folds an expandable quote to
 * three lines, so only a long one is.
 */
function quote(item: Contribution, room: number): string | null {
  const max = Math.min(MAX_EXCERPT, room);
  if (item.excerpt === undefined || max < MIN_EXCERPT) {
    return null;
  }
  const { excerpt } = item;
  const long =
    excerpt.length > OPEN_QUOTE.characters ||
    excerpt.split("\n").length > OPEN_QUOTE.lines;
  return `<blockquote${long ? " expandable" : ""}>${html(excerpt, max)}</blockquote>`;
}

/**
 * A line of the notes of a release, escaped, with each number of a pull request
 * or an issue, such as #56, linked to it in the repository of the release.
 */
function linked(text: string, repo: string): string {
  return html(text, MAX_SHOWN_LINE).replace(
    /(^|[\s(])#(\d{1,7})\b/g,
    (_, before: string, number: string) =>
      `${before}${link(`#${number}`, `https://github.com/${repo}/issues/${number}`)}`,
  );
}

/**
 * The notes of a release, in the language of the pager once their translation
 * came (src/translations.ts): each heading in bold, each item after a bullet, and a
 * link to the pull request for those that the message leaves out; null when the
 * notes have no line.
 */
function notesText(
  item: Release,
  notes: ReleaseNotes,
  t: Texts,
): string | null {
  const lines = shownNotes(notes, item.translation, t).map((line) => {
    if ("heading" in line) {
      return `<b>${html(line.heading)}</b>`;
    }
    return "item" in line
      ? `• ${linked(line.item, item.repo)}`
      : linked(line.text, item.repo);
  });
  if (notes.more > 0) {
    lines.push(link(t("message.more", { count: notes.more }), item.url));
  }
  return lines.length === 0 ? null : lines.join("\n");
}

/** The hours after which a release that is wanted says that it is still open. */
export const OUT_HOURS = 6;

/** The error of a job, as a quote, or nothing. */
function errorText(error: string | undefined): string[] {
  return error === undefined
    ? []
    : [`<blockquote>${html(error, MAX_BROKE)}</blockquote>`];
}

/** The jobs that failed, or their run where GitHub didn't list them. */
function jobsText(jobs: readonly Job[], run: string, t: Texts): string {
  return jobs.length === 0 ? link(t("message.run"), run) : jobsLine(jobs, t);
}

/**
 * A release that somebody wants and that doesn't go out: the check that stops it, or
 * that it is still open. What it brings is of no use then, so its notes stay out.
 */
function stoppedText(item: Release, t: Texts): string {
  const head = t("message.stopped", {
    version: html(item.version, 50),
    repo: repoLink(item.repo),
    link: link(`#${item.number}`, item.url),
  });
  const { stopped } = item;
  if (stopped === undefined) {
    return `${head}\n${t("message.stoppedOpen", { hours: OUT_HOURS })}`;
  }
  return [
    head,
    t("message.stoppedCheck"),
    jobsText(stopped.jobs, stopped.url, t),
    ...errorText(stopped.error),
    ...[stateOf(item, t)].filter((state) => state !== null),
  ].join("\n");
}

/** What the end of the message of a release says: what its button does, or its state. */
function releaseEnd(item: Release, t: Texts): string | null {
  switch (item.state) {
    case "ready":
      return t("message.ready");
    case "waits":
      return t("message.waiting");
    case "published":
      return t("message.published");
    default:
      return stateOf(item, t);
  }
}

/** A text whose commands, between backticks, are code, which Telegram copies at a tap. */
function withCommands(text: string): string {
  return text.replace(/`([^`\n]+)`/g, "<code>$1</code>");
}

/** A release: its version, its breaking changes, its notes and what its button does. */
function releaseText(item: Release, t: Texts): string {
  if (item.state === "stopped" || item.state === "fixing") {
    return stoppedText(item, t);
  }
  const head = [
    t("message.release", {
      version: html(item.version, 50),
      repo: repoLink(item.repo),
      link: link(`#${item.number}`, item.url),
    }),
  ];
  if (item.notes?.breaking === true) {
    head.push(t("message.breaking"));
  }
  const notes =
    item.notes === undefined ? null : notesText(item, item.notes, t);
  return [head.join("\n"), notes, releaseEnd(item, t)]
    .filter((part) => part !== null)
    .join(notes === null ? "\n" : "\n\n");
}

/** The page of GitHub that lists every alert of code scanning and secret scanning of a repository. */
export function securityPage(repo: string): string {
  return `https://github.com/${repo}/security`;
}

const DAY = 24 * 60 * 60 * 1000;

/** The days within which SECURITY.md promises to acknowledge a vulnerability report. */
export const ACKNOWLEDGE_DAYS = 7;

/** The days within which SECURITY.md promises to assess a vulnerability report. */
export const ASSESS_DAYS = 14;

/** The day that lies a number of days after a time, such as 2026-11-15. */
export function dayAfter(time: number, days: number): string {
  return new Date(time + days * DAY).toISOString().slice(0, 10);
}

/**
 * A private vulnerability report: its repository, its id with its link, its
 * severity and, while it is open, the days that SECURITY.md promises. What it says
 * is under embargo, so the message never shows it, and the pager doesn't keep it.
 */
function advisoryText(item: Advisory, t: Texts): string {
  const head = t("message.advisory", {
    repo: repoLink(item.repo),
    link: link(item.ghsa, item.url),
    severity: t(`severity.${item.severity ?? "none"}`),
  });
  if (item.state === "published") {
    return `${head}\n${t("message.published")}`;
  }
  if (item.state !== "open") {
    return head;
  }
  const due = t("message.advisoryDue", {
    acknowledge: t.date(dayAfter(item.reported, ACKNOWLEDGE_DAYS)),
    assess: t.date(dayAfter(item.reported, ASSESS_DAYS)),
  });
  return `${head}\n${due}`;
}

/**
 * A workflow that fails on the default branch: the jobs that failed last, each
 * linked to its log and with its step, or the run where GitHub didn't list them, the
 * first error, the change after which it failed, and how often and when it failed since
 * it last passed.
 */
function workflowText(item: Workflow, t: Texts): string {
  const head = t("message.workflow", {
    name: html(item.name, 100),
    branch: html(item.branch, 100),
    repo: repoLink(item.repo),
  });
  const failed = jobsText(item.jobs, item.url, t);
  const error = errorText(item.error);
  const since = sinceLine(item.change, item.repo, t);
  const when =
    item.count > 1
      ? t("message.failedTimes", {
          count: item.count,
          since: t.time(item.since),
          time: t.time(item.last),
        })
      : t("message.failedOnce", { time: t.time(item.last) });
  return [head, failed, ...error, ...since, when, ...alongLine(item, t)].join(
    "\n",
  );
}

/** A job that failed, linked to its log, and its step. */
function jobText({ name, url, step }: Job): string {
  const job = link(name, url);
  return step === undefined ? job : `${job} › ${html(step, 100)}`;
}

/** Which failure notified for this one, which came quietly, or nothing. */
function alongLine({ along }: Workflow, t: Texts): string[] {
  if (along === undefined) {
    return [];
  }
  const name = link(along.name, along.url);
  return [
    along.push
      ? t("message.samePush", { name })
      : t("message.sameWorkflow", { name, repo: repoLink(along.repo) }),
  ];
}

/**
 * What a thing is. A contribution quotes the start of what it says in the room
 * that the rest of its message leaves, so that the whole stays within MAX_MESSAGE.
 */
function body(item: Item, t: Texts, room: number): string {
  switch (item.kind) {
    case "contribution": {
      const head = t(contributionHead(item), {
        repo: repoLink(item.repo),
        author: html(item.author, 100),
        link: link(`#${item.number} ${item.title}`, item.url),
      });
      const said = quote(item, room - 1);
      const top = said === null ? head : `${head}\n${said}`;
      // A closed thing shows no draft: it went, it was ignored, or GitHub dealt with it.
      if (item.draft === null || isClosed(item)) {
        return top;
      }
      // The reply in a discussion goes as the app, any other in the maintainer's name.
      const draft =
        item.discussion === undefined ? "message.draft" : "message.reply";
      return `${top}\n\n${t(draft, { draft: html(item.draft, 3500) })}`;
    }
    case "alarm":
      return t("message.alarm", {
        repo: html(item.repo),
        entries: entries(
          item.entries,
          item.repo,
          `https://github.com/${item.repo}/actions`,
          t,
        ),
      });
    case "workflow":
      return workflowText(item, t);
    case "alert":
      return t("message.alert", {
        repo: html(item.repo),
        entries: entries(item.entries, item.repo, securityPage(item.repo), t),
      });
    case "advisory":
      return advisoryText(item, t);
    case "release":
      return releaseText(item, t);
    case "pictures":
      return picturesText(item, t);
    case "reminder":
      return `🔔 ${withCommands(html(item.text, MAX_REMINDER))}`;
    case "decision":
      return decisionText(item, t);
    case "report":
      // Never shown: its message went out with the report, whose text it keeps none of.
      return "";
  }
}

/**
 * How a question of an agent ended: the option that the maintainer chose, his own
 * words, or that the agent took it back; null while it is open.
 */
function decisionEnd(item: Decision, t: Texts): string | null {
  if (item.state === "withdrawn") {
    return t("message.withdrawn");
  }
  if (item.ownAnswer !== undefined) {
    return t("message.ownAnswer", {
      answer: html(item.ownAnswer, MAX_ANSWER),
    });
  }
  const chosen = item.choice === null ? undefined : item.options[item.choice];
  return chosen === undefined
    ? null
    : t("message.chosen", { option: html(chosen, MAX_OPTION) });
}

/** A question of an agent, and how it ended, once it did. */
function decisionText(item: Decision, t: Texts): string {
  const head = t("message.decision", {
    question: html(item.question, MAX_QUESTION),
  });
  const end = decisionEnd(item, t);
  return end === null ? head : `${head}\n\n${end}`;
}

/**
 * The whole text of a thing's message: what it is, its state, its last note and
 * when "Later" brings it back. Telegram refuses a message longer than MAX_MESSAGE,
 * and with it every later change of the message, so the note takes the room that
 * the rest leaves, and the start of what a contribution says the room after that.
 */
export function render(item: Item, now: number, t: Texts): string {
  // The text of a release has its state in a paragraph of its own, below its notes.
  const state = item.kind === "release" ? null : stateOf(item, t);
  const waits =
    item.waits !== undefined && item.waits === item.jobStarted
      ? t("message.waits", { time: t.time(item.waits) })
      : null;
  // The moment, not the hours until it: the message stays as it is until then.
  const back =
    item.snoozedUntil !== null && item.snoozedUntil > now
      ? t("message.back", { time: t.time(item.snoozedUntil) })
      : null;
  const compose = (room: number, note: string | null) =>
    [body(item, t, room), state, waits, note, back]
      .filter((line) => line !== null)
      .join("\n");
  let room = MAX_MESSAGE - visible(compose(0, null));
  let note: string | null = null;
  if (item.note !== null) {
    note = `<i>${html(item.note, Math.min(MAX_NOTE, room - 1))}</i>`;
    room -= visible(note) + 1;
  }
  return compose(room, note);
}
