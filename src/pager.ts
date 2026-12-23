/**
 * The pager: what a signal of the rules does to the things that the maintainer
 * sees. One message per thing, in a topic of its own, edited in place as its state
 * changes; a new message, which notifies, only for a new thing, a bundle that
 * opens again, which keeps its topic, a new comment on a discussion, a comment
 * that opens a thing again, the answer of a draft or a fix, and the pictures of a
 * visual change.
 */
import { keyboard } from "./buttons.ts";
import { excerpt, type ReleaseNotes, releaseNotes } from "./content.ts";
import { describe, type Local } from "./context.ts";
import {
  type GitHub,
  GitHubError,
  type IssueNow,
  NoAnswer,
  type PullRequest,
  type RunJob,
  type WorkflowRun,
} from "./github.ts";
import { endFailure, failing, heldRun, mergesItself } from "./patience.ts";
import {
  type Album,
  ARTIFACT,
  type Artifact,
  album,
  MAX_ARTIFACT,
  MAX_ARTIFACTS,
  MAX_LISTED,
  readArtifact,
} from "./pictures.ts";
import {
  ACKNOWLEDGE_DAYS,
  html,
  link,
  type PicturesView,
  picturesText,
  render,
} from "./render.ts";
import {
  type Activity,
  type ContributionEnd,
  type DiscussionEnd,
  FAILED,
  finishedRun,
  isRequired,
  picturesBlocker,
  releaseBlocker,
  releaseVersion,
  type Signal,
  timeOf,
  type Where,
} from "./rules.ts";
import type { Settings } from "./settings.ts";
import {
  type Advisory,
  type Alarm,
  type Alert,
  answering,
  type Contribution,
  commentOf,
  type Discussion,
  type Entry,
  type Former,
  type IssueComment,
  type Item,
  isClosed,
  isDone,
  itemId,
  type Job,
  keys,
  type Pictures,
  type Release,
  type Seen,
  type Store,
  type Workflow,
} from "./store.ts";
import {
  type Photo,
  type Sent,
  type Telegram,
  TelegramError,
  type Thread,
} from "./telegram.ts";
import { type Texts, texts } from "./texts.ts";
import { showFailing } from "./together.ts";
import {
  moveIntoTopic,
  noteDone,
  noticeBelow,
  postBelow,
  retire,
  retitle,
  sendThing,
} from "./topics.ts";
import {
  NOTES_LANGUAGE,
  notesKey,
  type Translation,
  toTranslate,
  translates,
} from "./translations.ts";
import { noteRelease } from "./version.ts";
import { noteJob } from "./waiting.ts";

export interface Context {
  settings: Settings;
  store: Store;
  telegram: Telegram;
  github: GitHub;
  /** Every text that goes to the maintainer, in the language of the settings. */
  t: Texts;
  now: () => number;
  /** Wait, such as for GitHub to work out whether a pull request can merge. */
  sleep: (milliseconds: number) => Promise<void>;
  /** Run a change of the state after every change before it, as src/serial.ts does. */
  exclusive: <T>(work: () => Promise<T>) => Promise<T>;
  /** The storage of the Durable Object, for the pager's notes on itself (src/health.ts). */
  local: Local;
  /** How many calls to Telegram and GitHub this request or run made so far. */
  subrequests: () => number;
}

/** The words of the log, which stays in English. */
const english = texts("en");

/** How often to ask again while GitHub still works out whether a pull request can merge. */
export const MERGEABLE_TRIES = 3;

/**
 * How long after a thing notified the maintainer what follows only edits its
 * message, in milliseconds: the comments on an issue or a pull request, and the
 * new entries of an alarm or a security message (decisions 0011 and 0022). A few
 * quick ones notify once.
 */
export const QUIET = 10 * 60_000;

const DAY = 24 * 60 * 60 * 1000;

/**
 * Whether a thing is past what "Later" put aside: done with, as by an end on
 * GitHub, a sent draft or a bundle whose last entry went, or a release that
 * merges or merged. Its message promises no return then, and the schedule brings
 * nothing back that has moved on. A release that an update took back to ready
 * keeps its "Later", as does every thing that still waits.
 */
function pastLater(item: Item): boolean {
  return (
    isClosed(item) ||
    (item.kind === "release" &&
      (item.state === "merging" || item.state === "merged"))
  );
}

/**
 * Show a thing: edit its message, or send a new one when it has none, when it is
 * gone, or with fresh, which also takes the old one away, as "Later" does when its
 * time is up and ⬇️ Show does: deleted, or without its buttons when Telegram
 * deletes it no more (retire()). A new message goes into the thing's topic, and its first one opens
 * that; the name of the topic follows the thing. An open thing that waits in the
 * main view for its topic, such as one whose topic Telegram refused, moves into a
 * new topic instead of the edit, quietly, and its old message goes. Then keep its
 * state, also when what follows the new message fails, such as the delete of the
 * old one: the record names the message that Telegram shows, so that nothing sends
 * the thing again, with live buttons on two messages. Returns whether a new
 * message went, which notifies, unlike an edit in place or a move, unless it is
 * silent. A thing that is past its "Later" forgets it (pastLater()). A done thing
 * whose topic went with its messages (clearTopic()) shows nothing while it stays
 * done, and is only kept; once it opens again, it opens a new topic.
 */
export async function show(
  context: Context,
  item: Item,
  fresh = false,
  silent = false,
): Promise<boolean> {
  if (pastLater(item)) {
    item.snoozedUntil = null;
  }
  if (isDone(item)) {
    delete item.openedAt;
  } else {
    item.openedAt ??= context.now();
  }
  if (item.cleared === true) {
    if (isDone(item)) {
      await context.store.put(item);
      return false;
    }
    delete item.cleared;
  }
  const text = render(item, context.now(), context.t);
  const buttons = keyboard(item, context.t);
  const old = item.messageId;
  const before = item.topic?.thread;
  let shown = false;
  // The message in the main view that a move into a topic leaves.
  let left: number | null = null;
  if (old !== null && !fresh) {
    let moved: number | null = null;
    try {
      moved = await moveIntoTopic(context, item, text);
    } catch (error) {
      // Such as too many requests at once: the edit in place shows the change, and
      // the next change tries the move again.
      console.warn(
        `Telegram moves no message into a topic: ${describe(error)}; edited in place`,
      );
    }
    if (moved !== null) {
      item.messageId = moved;
      left = old;
    }
    shown = moved !== null || (await context.telegram.edit(old, text, buttons));
  }
  if (!shown) {
    item.messageId = await sendThing(context, item, text, silent);
  }
  try {
    try {
      if (left !== null) {
        await retire(context, left, text);
      } else if (old !== null && fresh) {
        const moved = before !== undefined && before !== item.topic?.thread;
        await retire(context, old, text, moved ? item : null);
      }
    } finally {
      // The name of the topic follows the thing also when the old message stays.
      await retitle(context, item);
    }
  } finally {
    noteDone(context, item);
    await context.store.put(item);
  }
  return !shown;
}

/**
 * Show a thing in its own message, message, as it is now, in place, after a press of
 * a button that it no longer offers, such as after a change that Telegram refused to
 * show: the message has the right buttons again. Nothing is written, since nothing
 * changed, and a refusal of Telegram leaves the message as it is.
 */
export async function refresh(
  context: Context,
  item: Item,
  message: number,
): Promise<void> {
  await context.telegram.amend(
    message,
    render(item, context.now(), context.t),
    keyboard(item, context.t),
  );
}

/**
 * Send a thing to the workflow of the control repository, as an event of its own.
 * Returns why it couldn't go, or null once it went.
 */
export async function toControl(
  context: Context,
  eventType: string,
  payload: Record<string, unknown>,
): Promise<string | null> {
  const repo = context.settings.controlRepository;
  const installation = await context.github.installation(repo);
  if (installation === null) {
    return context.t("answer.notInstalled", { repo });
  }
  // The answers of the control repository to the maintainer come in their language.
  await context.github.dispatch(installation, repo, eventType, {
    ...payload,
    language: context.t.language,
  });
  return null;
}

/**
 * Ask the control repository for the draft of a reply to a contribution. Once the
 * event went, the thing waits for the job, until any answer comes, and the caller
 * shows it. Returns why it couldn't go, or null once it went.
 */
export async function askForDraft(
  context: Context,
  item: Contribution,
): Promise<string | null> {
  const { discussion, comment } = item;
  const since = context.now();
  const failed = await toControl(context, "pager-draft", {
    item: item.id,
    repo: item.repo,
    number: item.number,
    pull: item.pull,
    // A discussion names the comment that the reply answers, if it answers one,
    // by its id in GraphQL; an issue or a pull request by its id in REST, as
    // issueComment, or review or reviewComment for a review of a pull request or
    // a comment in its code, which a control repository from before them ignores.
    ...(discussion === undefined
      ? {}
      : {
          discussion: true,
          ...(discussion.comment === undefined
            ? {}
            : { comment: discussion.comment }),
        }),
    ...(comment === undefined
      ? {}
      : { [comment.kind ?? "issueComment"]: comment.id }),
  });
  if (failed === null) {
    item.state = "drafting";
    item.jobStarted = context.now();
    // The job just asked for answers the newest comment.
    delete answering(item)?.redraft;
    await noteJob(context, { event: "pager-draft", since, item: item.id });
  }
  return failed;
}

/** Ask for the draft of a discussion; returns why it couldn't, or null once it could. */
export async function draftOrWhyNot(
  context: Context,
  item: Contribution,
): Promise<string | null> {
  try {
    return await askForDraft(context, item);
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    // A request that got no answer in time may still have started the job.
    return error instanceof NoAnswer
      ? context.t("answer.noAnswer")
      : context.t("answer.refused", { detail: error.detail });
  }
}

function base(id: string, repo: string, installation: number) {
  return {
    id,
    repo,
    installation,
    messageId: null,
    note: null,
    snoozedUntil: null,
    topic: null,
  };
}

/** The start of what a signal's issue, pull request, discussion or comment says, as a field of its thing. */
function excerptOf(signal: { excerpt?: string }): { excerpt?: string } {
  return signal.excerpt === undefined ? {} : { excerpt: signal.excerpt };
}

/**
 * Whether something happened on GitHub before the newest comment or activity that a
 * contribution shows. GitHub promises no order of its deliveries, and the schedule
 * has an event that failed delivered again (src/deliveries.ts), so an end can come
 * after the news that followed it. Without both times, it counts as newer.
 */
function isOutdated(
  time: number | undefined,
  known: Contribution | null,
): boolean {
  const newsAt = known?.newsAt;
  return time !== undefined && newsAt !== undefined && time < newsAt;
}

/** When the newest comment or activity of a contribution happened, as a field of its record. */
function newsOf(
  known: Contribution | null,
  time: number | undefined,
): { newsAt?: number } {
  const times = [known?.newsAt, time].filter((each) => each !== undefined);
  return times.length === 0 ? {} : { newsAt: Math.max(...times) };
}

/** Whether two notes of a release are the same, such as before and after an edit of its title alone. */
function sameNotes(
  one: ReleaseNotes | undefined,
  other: ReleaseNotes | undefined,
): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

/** Whether two entries of a bundle show the same, with the same buttons. */
function sameEntry(one: Entry, other: Entry): boolean {
  return (
    one.label === other.label &&
    one.url === other.url &&
    one.run === other.run &&
    one.rerun === other.rerun &&
    one.upload === other.upload
  );
}

/**
 * What fails anew in a bundle whose fix answered already, such as with its pull
 * request: that fix isn't under way any more and didn't reach this failure, so the
 * bundle is open again, with 🛠 Start fix and 🔁 Rerun. The note of the fix stays,
 * since its pull request may still wait to be merged.
 */
function reopen(known: Alarm | Alert): void {
  if (known.state === "fixing" && known.jobStarted === undefined) {
    known.state = "open";
  }
}

/**
 * Add an entry to the bundle of a repository, or change the one with its key; a
 * closed bundle opens anew. With only, only an entry of an open bundle changes,
 * and nothing opens. An entry that shows the same writes nothing. A changed entry,
 * such as a check that fails again, edits the message in place, which notifies
 * nobody. A new entry of an open bundle is news: the message, edited in place,
 * lists it, a short message below it in its topic notifies, once for the new
 * entries of QUIET, and a snoozed bundle comes back at once.
 */
export async function addEntry(
  context: Context,
  kind: "alarm" | "alert",
  repo: string,
  installation: number,
  entry: Entry,
  only: "change" | null = null,
): Promise<string> {
  const id = await itemId(
    kind === "alarm" ? keys.alarm(repo) : keys.alert(repo),
  );
  const known = (await context.store.get(id)) as Alarm | Alert | null;
  if (known === null || isClosed(known)) {
    if (only === "change") {
      return `no open ${kind}`;
    }
    const item = {
      ...base(id, repo, installation),
      kind,
      state: "open",
      entries: [entry],
      // The bundles of a kind and a repository share one topic.
      topic: known?.topic ?? null,
      noticed: context.now(),
    } as Alarm | Alert;
    // A bundle that opens again gets a new message, which notifies, in the topic
    // that it had; the old one keeps its last state as history.
    await show(context, item);
    return `${kind} opened`;
  }
  const index = known.entries.findIndex((each) => each.key === entry.key);
  const shown = known.entries[index];
  if (shown !== undefined) {
    if (sameEntry(shown, entry)) {
      return `${kind} unchanged`;
    }
    known.entries[index] = entry;
    reopen(known);
    await show(context, known);
    return `${kind} updated`;
  }
  if (only === "change") {
    return `not part of the ${kind}`;
  }
  known.entries.push(entry);
  reopen(known);
  // The new entry needs the maintainer now, not once "Later" brings the bundle back.
  known.snoozedUntil = null;
  // A burst, such as the alerts of a new query of code scanning or a push that
  // breaks a few checks at once, notifies once.
  const now = context.now();
  const last = known.noticed;
  const quiet = last !== undefined && now - last < QUIET;
  if (!quiet) {
    known.noticed = now;
  }
  const sent = await show(context, known);
  if (quiet) {
    return `new entry in the ${kind}, quietly`;
  }
  if (sent) {
    // Its message was gone, such as with a topic that the maintainer deleted, and
    // the new one, which lists the entry, notified already.
    return `new entry in the ${kind}, in a new message`;
  }
  try {
    await noticeBelow(
      context,
      known,
      context.t(
        kind === "alarm" ? "message.newAlarmEntry" : "message.newAlertEntry",
        {
          link: link(entry.label, entry.url),
        },
      ),
    );
  } catch (error) {
    // Such as too many requests at once: the bundle forgets the entry and the
    // notice again, so that GitHub's next delivery of the event finds it new and
    // sends the notice, and no window keeps the entries after it quiet.
    known.entries = known.entries.filter((each) => each.key !== entry.key);
    if (last === undefined) {
      delete known.noticed;
    } else {
      known.noticed = last;
    }
    await context.store.put(known);
    throw error;
  }
  return `new entry in the ${kind}`;
}

/**
 * The entry of an alert of secret scanning in the security message of its
 * repository: the kind of its secret and the file in which it was first found,
 * never the secret. A place that GitHub doesn't show the app, such as before the
 * app may read secret scanning, leaves the entry without its file.
 */
async function secretEntry(
  context: Context,
  signal: Extract<Signal, { type: "secret-open" }>,
): Promise<Entry> {
  let path: string | undefined;
  try {
    path = await context.github.secretPath(
      signal.installation,
      signal.repo,
      signal.number,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(
      `The place of secret alert ${signal.number} of ${signal.repo}: ${error.message}`,
    );
  }
  const what = signal.what;
  const label =
    path === undefined
      ? context.t(signal.leaked ? "entry.secretPublic" : "entry.secret", {
          what,
        })
      : context.t(signal.leaked ? "entry.secretPublicAt" : "entry.secretAt", {
          what,
          path,
        });
  return { key: signal.key, label, url: signal.url };
}

/**
 * A private vulnerability report: a thing of its own, once, which notifies. The
 * schedule looks on the day before the acknowledgement is due whether it still
 * waits in triage, unless it came too late for that.
 */
async function advisory(
  context: Context,
  signal: Extract<Signal, { type: "advisory" }>,
): Promise<string> {
  const id = await itemId(keys.advisory(signal.repo, signal.ghsa));
  if ((await context.store.get(id)) !== null) {
    return "advisory shown already";
  }
  const reported = signal.reported ?? context.now();
  const remindAt = reported + (ACKNOWLEDGE_DAYS - 1) * DAY;
  const item: Advisory = {
    ...base(id, signal.repo, signal.installation),
    kind: "advisory",
    state: "open",
    ghsa: signal.ghsa,
    url: signal.url,
    severity: signal.severity,
    reported,
    ...(remindAt > context.now() ? { remindAt } : {}),
  };
  await show(context, item);
  return "advisory shown";
}

/** A published advisory ticks the report that it came from, if the pager showed it. */
async function advisoryPublished(
  context: Context,
  signal: Extract<Signal, { type: "advisory-published" }>,
): Promise<string> {
  const id = await itemId(keys.advisory(signal.repo, signal.ghsa));
  const known = (await context.store.get(id)) as Advisory | null;
  if (known === null) {
    return "an advisory that the pager never showed";
  }
  if (known.state === "published") {
    return "advisory published already";
  }
  known.state = "published";
  known.snoozedUntil = null;
  known.note = null;
  delete known.remindAt;
  await show(context, known);
  return "advisory published";
}

/** Take an entry out of the bundle; the last one closes it. */
async function removeEntry(
  context: Context,
  kind: "alarm" | "alert",
  repo: string,
  key: string,
): Promise<string> {
  const id = await itemId(
    kind === "alarm" ? keys.alarm(repo) : keys.alert(repo),
  );
  const known = (await context.store.get(id)) as Alarm | Alert | null;
  if (known === null || isClosed(known)) {
    return `no open ${kind}`;
  }
  const left = known.entries.filter((each) => each.key !== key);
  if (left.length === known.entries.length) {
    return `not part of the ${kind}`;
  }
  known.entries = left;
  if (left.length === 0) {
    known.state = known.kind === "alarm" ? "recovered" : "resolved";
  }
  await show(context, known);
  return left.length === 0 ? `${kind} closed` : `${kind} updated`;
}

/**
 * A release workflow passed. Its entry leaves the alarm only when the pass
 * belongs to the failure: a later attempt of the run that failed, such as one of
 * 🔁 Rerun, a run started by hand, which takes up a release that an earlier run
 * left as a draft, or any pass after which no release of the repository is a
 * draft any more. A run of a push or of the schedule passes as soon as it finds
 * nothing to release, also while the release that failed is still a draft, so
 * such a pass alone keeps the entry. When the releases can't be read, the entry
 * stays as well: the next rerun or run by hand takes it out.
 */
async function releasePassed(
  context: Context,
  signal: Extract<Signal, { type: "recovered" }>,
  release: { run?: number; dispatched: boolean },
): Promise<string> {
  const known = (await context.store.get(
    await itemId(keys.alarm(signal.repo)),
  )) as Alarm | null;
  const entry =
    known === null || isClosed(known)
      ? undefined
      : known.entries.find((each) => each.key === signal.key);
  // The failure of a first attempt may still wait for its rerun, unseen.
  const waits = await heldRun(context, signal);
  const failed = entry?.run ?? waits;
  const sameRun = failed !== undefined && failed === release.run;
  if (
    (entry !== undefined || waits !== undefined) &&
    !sameRun &&
    !release.dispatched
  ) {
    let draft: boolean;
    try {
      draft = await context.github.draftRelease(
        signal.installation,
        signal.repo,
      );
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.error(
        "The releases of a repository can't be read:",
        error.message,
      );
      return "a pass of a release whose releases can't be read";
    }
    if (draft) {
      return "a pass that leaves a release a draft";
    }
  }
  if (waits !== undefined) {
    await endFailure(context, signal);
  }
  return removeEntry(context, "alarm", signal.repo, signal.key);
}

/**
 * A discussion, or a comment on one, from someone else: a contribution whose draft
 * the pager asks for at once, since its buttons send, edit or ignore that draft. A
 * new comment becomes the message that the reply answers: a thing that is still
 * open gets a new message for it, which replaces the old one, and one whose reply
 * went opens again in its topic, where the old message stays as its history. An
 * ignored discussion stays ignored, a draft that the maintainer wrote himself
 * stays the reply, and the same comment twice, or an older one, changes nothing.
 */
async function discussion(
  context: Context,
  signal: Extract<Signal, { type: "discussion" }>,
): Promise<string> {
  const id = await itemId(keys.contribution(signal.repo, signal.number));
  const known = (await context.store.get(id)) as Contribution | null;
  if (known?.state === "ignored") {
    return "discussion ignored";
  }
  // GitHub delivers an event again when asked to, and the schedule asks for one
  // whose answer failed: the same comment, or the discussion itself after any of
  // its comments, which all come after it, changes nothing.
  const shown = known?.discussion;
  if (
    shown?.node === signal.node &&
    (signal.comment === undefined ||
      signal.comment === shown.comment ||
      isOutdated(signal.time, known))
  ) {
    return "discussion shown already";
  }
  const open = known !== null && !isClosed(known);
  // A second comment within minutes of the first replaces its message quietly, as the
  // quick comments on an issue notify once.
  const now = context.now();
  const last = open ? known.noticed : undefined;
  const quiet = last !== undefined && now - last < QUIET;
  const thread: Discussion = {
    node: signal.node,
    ...(signal.comment === undefined ? {} : { comment: signal.comment }),
  };
  const item: Contribution = {
    ...base(id, signal.repo, signal.installation),
    kind: "contribution",
    state: "new",
    number: signal.number,
    pull: false,
    title: signal.title,
    url: signal.url,
    author: signal.author,
    ...excerptOf(signal),
    draft: null,
    // Counts on, so that no button of an older draft sends the next one.
    draftVersion: known?.draftVersion ?? 0,
    discussion: thread,
    noticed: quiet ? last : now,
    ...newsOf(known, signal.time),
    messageId: open ? known.messageId : null,
    topic: known?.topic ?? null,
  };
  if (open && known.ownDraft === true) {
    // The maintainer wrote the draft himself: it stays the reply, now to this
    // comment, and no job drafts another one. The version counts on all the same,
    // since the draft answers another comment now.
    item.state = "draft";
    item.draft = known.draft;
    item.draftVersion += 1;
    item.ownDraft = true;
    item.note = context.t("note.ownDraft");
    await show(context, item, true, quiet);
    return "discussion shown anew, with the maintainer's own draft";
  }
  if (open && known.state === "drafting" && known.discussion !== undefined) {
    // The job for the draft of an older comment is still running, and the
    // control repository runs one job per thing at a time: its draft is dropped
    // when it comes, and the draft for this comment is asked for then.
    // The hour that the schedule waits counts from now, for both jobs.
    item.state = "drafting";
    item.jobStarted = context.now();
    thread.redraft = true;
    await show(context, item, true, quiet);
    return "discussion shown anew, its draft waits for the older one";
  }
  if (signal.answered === true) {
    // The question has its answer, so the comment may well only say thank you: no run
    // of Claude goes for it unless the maintainer asks, and ❤️ answers it at one tap.
    item.note = context.t("note.answerChosen");
    await show(context, item, open, quiet);
    return "discussion shown after its answer, without a draft";
  }
  const failed = await draftOrWhyNot(context, item);
  // Without its job, the thing offers ✍️ Draft a reply, and its note says why.
  item.note = failed;
  await show(context, item, open, quiet);
  const outcome = known === null ? "discussion shown" : "discussion shown anew";
  return failed === null ? outcome : `${outcome}, without a draft`;
}

/** The note of each end of a discussion on GitHub, which says why its thing is done. */
const ENDS = {
  replied: "note.repliedOnGitHub",
  answered: "note.answerChosen",
  closed: "note.closedOnGitHub",
  deleted: "note.deletedOnGitHub",
  transferred: "note.transferred",
} as const satisfies Record<DiscussionEnd, string>;

/** The note of each end of an issue or a pull request on GitHub, which says why its thing is done. */
const CLOSED = {
  replied: "note.repliedOnGitHub",
  closed: "note.closedOnGitHub",
  merged: "note.merged",
  deleted: "note.deletedOnGitHub",
  transferred: "note.transferred",
} as const satisfies Record<ContributionEnd, string>;

/**
 * The thing of an issue, a pull request or a discussion that GitHub may still end:
 * an open one, or an ignored one, which ↩️ Bring back would open again.
 */
async function endable(
  context: Context,
  repo: string,
  number: number,
): Promise<Contribution | null> {
  const known = await context.store.get(
    await itemId(keys.contribution(repo, number)),
  );
  return known?.kind === "contribution" &&
    (known.state === "ignored" || !isClosed(known))
    ? known
    : null;
}

/**
 * Whether GitHub ended an ignored thing: it stays out of sight, and its message as
 * it is, but it remembers the end, so that ↩️ Bring back brings it back done, with
 * the reason, and not as a thing that waits for no event any more.
 */
async function endedIgnored(
  context: Context,
  known: Contribution | Release,
  note:
    | (typeof ENDS)[DiscussionEnd]
    | (typeof CLOSED)[ContributionEnd]
    | "note.closed",
): Promise<boolean> {
  if (known.state !== "ignored") {
    return false;
  }
  known.ignoredFrom = "done";
  known.note = context.t(note);
  delete known.jobStarted;
  await context.store.put(known);
  return true;
}

/**
 * A contribution that GitHub dealt with, such as with a reply of the maintainer
 * there, is done, as pictures are once their pull request closed: its buttons go,
 * its topic gets ✅, and its message says why, in place, which notifies nobody,
 * since the maintainer was there or GitHub told him. A job that still drafts for
 * it finds it done, and its draft isn't shown. A comment of someone else that he
 * didn't answer, such as the thanks with which someone closes their issue, keeps ❤️.
 */
async function finish(
  context: Context,
  known: Contribution,
  note: (typeof ENDS)[DiscussionEnd] | (typeof CLOSED)[ContributionEnd],
): Promise<void> {
  known.state = "done";
  known.note = context.t(note);
  delete known.jobStarted;
  delete answering(known)?.redraft;
  if (THANKABLE.has(note) && commentOf(known) !== null) {
    known.unanswered = true;
  }
  await show(context, known);
}

/** The ends after which a comment is still there, and without an answer of the maintainer. */
const THANKABLE: ReadonlySet<string> = new Set([
  ENDS.answered,
  ENDS.closed,
  CLOSED.closed,
  CLOSED.merged,
]);

/**
 * A discussion that GitHub dealt with: its open thing is done, unless a comment
 * that the thing shows came after that, or waits while someone else marks an answer to
 * the question.
 */
async function discussionDone(
  context: Context,
  signal: Extract<Signal, { type: "discussion-done" }>,
): Promise<string> {
  const known = await endable(context, signal.repo, signal.number);
  if (known?.discussion === undefined) {
    return "no open discussion shown";
  }
  if (isOutdated(signal.time, known)) {
    return `a comment came after the discussion was ${signal.reason}`;
  }
  if (await endedIgnored(context, known, ENDS[signal.reason])) {
    return `ignored discussion done: ${signal.reason}`;
  }
  const waiting = known.discussion.comment;
  if (
    signal.reason === "answered" &&
    waiting !== undefined &&
    waiting !== signal.answer &&
    signal.own !== true
  ) {
    // Someone who says thank you and marks the answer within seconds, or who asks one
    // thing more: the comment still waits, whatever becomes of the question. Only a
    // mark of the maintainer himself says that he has seen it.
    known.note = context.t(ENDS.answered);
    await show(context, known);
    return "an answer was marked, and a comment still waits";
  }
  await finish(context, known, ENDS[signal.reason]);
  return `discussion done: ${signal.reason}`;
}

/**
 * An issue or a pull request of someone else that GitHub dealt with, by a comment
 * of the maintainer there, its closing or its merge, or an issue deleted or moved:
 * its open thing is done, unless a comment or an activity that the thing shows came
 * after that, which still waits.
 */
async function contributionDone(
  context: Context,
  signal: Extract<Signal, { type: "contribution-done" }>,
): Promise<string> {
  const known = await endable(context, signal.repo, signal.number);
  if (known === null || known.discussion !== undefined) {
    return "no open contribution shown";
  }
  if (isOutdated(signal.time, known)) {
    return `news came after the contribution was ${signal.reason}`;
  }
  if (await endedIgnored(context, known, CLOSED[signal.reason])) {
    return `ignored contribution done: ${signal.reason}`;
  }
  await finish(context, known, CLOSED[signal.reason]);
  return `contribution done: ${signal.reason}`;
}

/**
 * A new title or a changed text of an issue, a pull request or a discussion of
 * someone else: its open thing shows them, in place, which notifies nobody. The
 * quote of a comment, which the reply answers, stays, and so does a draft.
 */
async function contributionEdited(
  context: Context,
  signal: Extract<Signal, { type: "edited" }>,
): Promise<string> {
  const known = await endable(context, signal.repo, signal.number);
  if (known === null || known.state === "ignored") {
    return "no open contribution shown";
  }
  const { time } = signal;
  if (
    time !== undefined &&
    known.editedAt !== undefined &&
    time < known.editedAt
  ) {
    return "contribution edited again since";
  }
  const quotesComment =
    known.comment !== undefined || known.discussion?.comment !== undefined;
  const excerpt = quotesComment ? known.excerpt : signal.excerpt;
  if (known.title === signal.title && known.excerpt === excerpt) {
    return "contribution unchanged";
  }
  known.title = signal.title;
  delete known.excerpt;
  Object.assign(
    known,
    excerpt === undefined ? {} : { excerpt },
    time === undefined ? {} : { editedAt: time },
  );
  await show(context, known);
  return "contribution edited";
}

/**
 * What a new comment does to the draft of an open thing, and what it says of it:
 * a job that still drafts drafts again for the comment once its draft for the
 * older message came, a draft of the control repository is asked for again, and
 * one that the maintainer wrote himself stays, for him to change with ✏️ Edit.
 */
async function redraft(context: Context, known: Contribution): Promise<string> {
  switch (known.state) {
    case "drafting":
      // The control repository runs one job per thing at a time; the hour that
      // the schedule waits counts from now, for both jobs.
      (known.comment as IssueComment).redraft = true;
      known.jobStarted = context.now();
      return ", its draft waits for the older one";
    case "draft": {
      // The version counts on: no button of the older draft sends the next one.
      known.draftVersion += 1;
      if (known.ownDraft === true) {
        known.note = context.t("note.ownDraft");
        return ", with the maintainer's own draft";
      }
      known.draft = null;
      known.state = "new";
      // Without its job, the thing offers ✍️ Draft a reply, and its note says why.
      known.note = await draftOrWhyNot(context, known);
      return known.note === null ? ", drafted again" : ", without a draft";
    }
    default:
      return "";
  }
}

/**
 * A comment of someone else on an issue or a pull request of someone else: the
 * newest message, which the reply answers. A thing that is still open keeps its
 * message, edited in place to name the comment, which notifies nobody, so a
 * message below it in its topic notifies, once for a few quick comments. A thing
 * whose reply went, or that GitHub dealt with, opens again in its topic with
 * ✍️ Draft a reply, where its old message stays as history, and one that the
 * pager never showed, or whose record expired, is a new thing. An ignored thing
 * stays ignored, and the same comment twice, or an older one, changes nothing.
 */
async function comment(
  context: Context,
  signal: Extract<Signal, { type: "comment" }>,
): Promise<string> {
  const id = await itemId(keys.contribution(signal.repo, signal.number));
  const known = (await context.store.get(id)) as Contribution | null;
  if (known?.state === "ignored") {
    return "comment ignored";
  }
  // GitHub promises no order of its deliveries, and a redelivery can bring an
  // older comment back; the ids of comments only grow, each kind on its own.
  const kind = signal.kind ?? "issueComment";
  const seen = newest(known?.comment);
  const newestOfKind = seen[kind];
  if (newestOfKind !== undefined && signal.comment <= newestOfKind) {
    return "comment shown already";
  }
  const now = context.now();
  const record = (noticed: number): IssueComment =>
    issueComment(signal, { ...seen, [kind]: signal.comment }, noticed);
  if (known === null || isClosed(known)) {
    await show(context, {
      ...base(id, signal.repo, signal.installation),
      kind: "contribution",
      state: "new",
      number: signal.number,
      pull: signal.pull,
      title: signal.title,
      url: signal.url,
      author: signal.author,
      ...excerptOf(signal),
      draft: null,
      // Counts on, so that no button of an older draft sends the next one.
      draftVersion: known?.draftVersion ?? 0,
      comment: record(now),
      ...(known?.activities === undefined
        ? {}
        : { activities: known.activities }),
      ...newsOf(known, signal.time),
      topic: known?.topic ?? null,
    });
    return known === null ? "comment shown" : "comment shown anew";
  }
  const last = lastNotice(known);
  const quiet = last !== undefined && now - last < QUIET;
  known.title = signal.title;
  known.url = signal.url;
  known.author = signal.author;
  // The message quotes the comment now, which its reply answers.
  delete known.excerpt;
  Object.assign(known, excerptOf(signal), newsOf(known, signal.time));
  const before = known.comment;
  known.comment = record(quiet ? last : now);
  known.note = null;
  // The comment needs the maintainer now, not once "Later" brings it back.
  known.snoozedUntil = null;
  const outcome = await redraft(context, known);
  const sent = await show(context, known);
  if (quiet) {
    return `comment shown in place${outcome}, quietly`;
  }
  if (sent) {
    // Its message was gone, such as with a topic that the maintainer deleted, and
    // the new one, which names the comment, notified already.
    return `comment shown in a new message${outcome}`;
  }
  try {
    await noticeBelow(
      context,
      known,
      context.t(
        signal.kind === "review" ? "message.newReview" : "message.newComment",
        {
          author: html(signal.author, 100),
          link: link(`#${signal.number} ${signal.title}`, signal.url),
        },
      ),
    );
  } catch (error) {
    // Such as too many requests at once: the thing forgets the comment and its
    // notice again, so that GitHub's next delivery of the event finds it new and
    // sends the notice, as addEntry() does. The message names the comment already,
    // and the delivery shows it in place once more.
    if (before === undefined) {
      delete known.comment;
    } else {
      known.comment = before;
    }
    await context.store.put(known);
    throw error;
  }
  return `comment shown in place${outcome}`;
}

/**
 * The newest id of each kind of comment that a thing saw: a thing that saw one
 * kind only, such as each from before the reviews, keeps it as its comment.
 */
function newest(comment: IssueComment | undefined): Seen {
  if (comment === undefined) {
    return {};
  }
  return comment.seen ?? { [comment.kind ?? "issueComment"]: comment.id };
}

/**
 * The record of the newest comment of a thing, which keeps the newest id of each
 * kind only once it saw more than one kind, so that a thing of comments of its
 * conversation alone keeps its record as before.
 */
function issueComment(
  signal: Extract<Signal, { type: "comment" }>,
  seen: Seen,
  noticed: number,
): IssueComment {
  return {
    id: signal.comment,
    ...(signal.kind === undefined ? {} : { kind: signal.kind }),
    ...(Object.keys(seen).length > 1 ? { seen } : {}),
    noticed,
  };
}

/** When a comment or an activity of a contribution last notified the maintainer, if ever. */
function lastNotice(known: Contribution): number | undefined {
  const times = [known.comment?.noticed, known.noticed].filter(
    (time) => time !== undefined,
  );
  return times.length === 0 ? undefined : Math.max(...times);
}

/** The note that the message of a thing shows for each activity, and the notice below it. */
const ACTIVITY = {
  commits: { note: "note.newCommits", notice: "message.newCommits" },
  reopened: { note: "note.reopened", notice: "message.reopened" },
  ready: { note: "note.readyForReview", notice: "message.readyForReview" },
} as const satisfies Record<Activity, { note: string; notice: string }>;

/**
 * What someone else did to an issue or a pull request of someone else after its
 * first message, such as the fix that a contributor pushed after a review: news of
 * the contribution, as a comment is, but without a word to answer or a draft. A
 * thing that is still open names it in its note, edited in place, and a message
 * below it notifies, once for whatever follows within QUIET, comments included. A
 * thing whose reply went, or that GitHub dealt with, such as with a request for
 * changes, opens again in its topic, as a new message that keeps what its reply
 * answers, and one that the pager never showed comes as new. An ignored thing
 * stays ignored, and the same event twice, or an older one of its kind, changes
 * nothing.
 */
async function activity(
  context: Context,
  signal: Extract<Signal, { type: "activity" }>,
): Promise<string> {
  const id = await itemId(keys.contribution(signal.repo, signal.number));
  const known = (await context.store.get(id)) as Contribution | null;
  if (known?.state === "ignored") {
    return `${signal.what} ignored`;
  }
  if (known?.discussion !== undefined) {
    return "no contribution of an issue or a pull request";
  }
  const newestOfKind = known?.activities?.[signal.what];
  // GitHub writes each time alike, in UTC, so their texts compare as the times do.
  if (
    signal.changed !== undefined &&
    newestOfKind !== undefined &&
    signal.changed <= newestOfKind
  ) {
    return `${signal.what} shown already`;
  }
  const time = timeOf(signal.changed) ?? undefined;
  const activities =
    signal.changed === undefined
      ? known?.activities
      : { ...known?.activities, [signal.what]: signal.changed };
  const now = context.now();
  const note = context.t(ACTIVITY[signal.what].note, {
    author: signal.by,
  });
  if (known === null || isClosed(known)) {
    await show(context, {
      ...base(id, signal.repo, signal.installation),
      kind: "contribution",
      state: "new",
      number: signal.number,
      pull: signal.pull,
      title: signal.title,
      // What the reply answers stays: the issue, the pull request or its newest comment.
      url: known?.url ?? signal.url,
      author: known?.author ?? signal.author,
      ...excerptOf(known ?? signal),
      draft: null,
      // Counts on, so that no button of an older draft sends the next one.
      draftVersion: known?.draftVersion ?? 0,
      ...(known?.comment === undefined ? {} : { comment: known.comment }),
      note,
      noticed: now,
      ...(activities === undefined ? {} : { activities }),
      ...newsOf(known, time),
      topic: known?.topic ?? null,
    });
    return known === null
      ? `${signal.what} shown`
      : `${signal.what} shown anew`;
  }
  const last = lastNotice(known);
  const quiet = last !== undefined && now - last < QUIET;
  const before = { activities: known.activities, noticed: known.noticed };
  known.title = signal.title;
  known.note = note;
  known.noticed = quiet ? last : now;
  if (activities !== undefined) {
    known.activities = activities;
  }
  Object.assign(known, newsOf(known, time));
  // The news needs the maintainer now, not once "Later" brings it back.
  known.snoozedUntil = null;
  const sent = await show(context, known);
  if (quiet) {
    return `${signal.what} shown in place, quietly`;
  }
  if (sent) {
    return `${signal.what} shown in a new message`;
  }
  try {
    await noticeBelow(
      context,
      known,
      context.t(ACTIVITY[signal.what].notice, {
        author: html(signal.by, 100),
        link: link(`#${signal.number} ${signal.title}`, signal.url),
      }),
    );
  } catch (error) {
    // Such as too many requests at once: the thing forgets the activity and the
    // notice again, so that GitHub's next delivery of the event finds it new and
    // sends the notice, as addEntry() does.
    if (before.activities === undefined) {
      delete known.activities;
    } else {
      known.activities = before.activities;
    }
    if (before.noticed === undefined) {
      delete known.noticed;
    } else {
      known.noticed = before.noticed;
    }
    await context.store.put(known);
    throw error;
  }
  return `${signal.what} shown in place`;
}

async function releaseItem(
  context: Context,
  repo: string,
): Promise<Release | null> {
  const known = await context.store.get(await itemId(keys.release(repo)));
  return known?.kind === "release" ? known : null;
}

/**
 * Send the album of a visual change, if it has photos. Returns why Telegram
 * refused it, as the note of its thing, or null.
 */
async function sendAlbum(
  context: Context,
  photos: readonly Photo[],
  thread: Thread,
  replyTo: number | null,
  silent: boolean,
): Promise<string | null> {
  if (photos.length === 0) {
    return null;
  }
  try {
    await context.telegram.album(photos, thread, replyTo, silent);
    return null;
  } catch (error) {
    if (!(error instanceof TelegramError)) {
      throw error;
    }
    console.warn(`Telegram ${error.method}: ${error.description}`);
    return context.t("note.albumFailed", { detail: error.description });
  }
}

/**
 * The view of the pictures with what the album below shows: the album of an
 * earlier head, if one went, or else the album of this head when it has photos,
 * which went already when a push took the branch back to it.
 */
function withAlbum(
  view: PicturesView,
  read: Album,
  earlier: string | undefined,
): PicturesView {
  if (earlier !== undefined && earlier !== view.sha) {
    return { ...view, album: earlier };
  }
  return read.photos.length > 0
    ? { ...view, shown: read.shown, album: view.sha }
    : view;
}

/**
 * The pictures of a release that the pager shows: a message of their own in its
 * topic, without buttons, since its own message keeps 🔀 Merge, and the album
 * below; a topic that the maintainer deleted opens anew, with the release's own
 * message first. One message per release pull request, which a newer head edits
 * in place, with one album at most; a message that is gone goes anew, with its
 * album. A message whose pictures the eye doesn't see comes quietly. The release
 * keeps the message, its head and the head whose album went.
 */
async function releasePictures(
  context: Context,
  release: Release,
  view: PicturesView,
  read: Album,
): Promise<string> {
  const before =
    release.pictures?.number === release.number ? release.pictures : null;
  const earlier = before?.album ?? undefined;
  let shown = withAlbum(view, read, earlier);
  let text = picturesText(shown, context.t);
  let sent: Sent;
  const edited =
    before !== null && (await context.telegram.edit(before.message, text, []));
  if (edited) {
    sent = { message: before.message, thread: release.topic?.thread ?? null };
  } else {
    // A new message brings its album, also when an older one went with the old.
    shown = withAlbum(view, read, undefined);
    text = picturesText(shown, context.t);
    sent = await postBelow(context, release, text, [], view.seen === 0);
  }
  const went = edited && earlier !== undefined;
  const photos = went ? [] : read.photos;
  // A new message notified already: the album below it comes quietly; the album
  // of a message edited in place notifies.
  const failed = await sendAlbum(
    context,
    photos,
    sent.thread,
    sent.message,
    !edited,
  );
  if (failed !== null) {
    await context.telegram.edit(
      sent.message,
      `${text}
<i>${html(failed, 500)}</i>`,
      [],
    );
  }
  release.pictures = {
    number: release.number,
    sha: view.sha,
    message: sent.message,
    album: failed === null ? (shown.album ?? null) : null,
  };
  await context.store.put(release);
  return edited
    ? "pictures shown with the release in place"
    : "pictures shown with the release";
}

/**
 * The head whose album went with the message of an open thing of pictures, if
 * one did: one album per message at most. A record from before the pager kept it
 * had an album at its head when it showed one.
 */
function albumHead(known: Pictures | null): string | undefined {
  if (known === null) {
    return undefined;
  }
  return (
    known.album ??
    (known.seen === undefined && known.shown > 0 ? known.sha : undefined)
  );
}

/**
 * A visual check that passed on a pull request: when a picture looks different
 * at its head, its pictures go into the topic of its thing, the release that the
 * pager shows or a thing of their own, as one message per pull request, which a
 * newer head edits in place, and at most one album of the few largest changes
 * that the eye sees. The pictures of a release pull request whose check passed
 * before the release was ready have a thing of their own, and stay with it. Only
 * for a pull request of the maintainer or of a bot that waits for him, nothing
 * when every picture looks as committed, and quietly when the eye sees none of the
 * changes; the message of a thing whose newest head looks as committed again says
 * so, in place.
 */
async function pictures(
  context: Context,
  signal: Extract<Signal, { type: "pictures" }>,
): Promise<string> {
  const release = await releaseItem(context, signal.repo);
  const id = await itemId(keys.pictures(signal.repo, signal.number));
  const own = (await context.store.get(id)) as Pictures | null;
  const ofRelease =
    release?.number === signal.number && (own === null || own.state === "done")
      ? release
      : null;
  const known = ofRelease === null ? own : null;
  if ((ofRelease ?? known)?.state === "ignored") {
    return "pictures ignored";
  }
  const ofThisRelease =
    ofRelease?.pictures?.number === ofRelease?.number
      ? ofRelease?.pictures
      : undefined;
  // A release record from before the pager kept the message of its pictures named
  // only the head whose album went.
  const legacy =
    ofRelease !== null && ofRelease.pictures === undefined
      ? ofRelease.album
      : undefined;
  if ((ofThisRelease?.sha ?? legacy ?? known?.sha) === signal.sha) {
    return "pictures shown already";
  }
  const pull = await context.github.pullRequest(
    signal.installation,
    signal.repo,
    signal.number,
  );
  const blocker = picturesBlocker(
    pull,
    signal.repo,
    signal.sha,
    context.settings.maintainer,
  );
  if (blocker !== null) {
    return `no pictures: ${blocker}`;
  }
  // The artifacts of the check, as many as fit into MAX_ARTIFACT together: the
  // pager holds them in memory for this one request.
  let total = 0;
  const kept = (
    await context.github.artifacts(signal.installation, signal.repo, signal.run)
  )
    .filter(({ name, size }) => {
      const fits = ARTIFACT.test(name) && total + size <= MAX_ARTIFACT;
      total += fits ? size : 0;
      return fits;
    })
    .slice(0, MAX_ARTIFACTS);
  if (kept.length === 0) {
    return "no pictures: the run kept no artifact that the pager reads";
  }
  // Each download may take only what is left of MAX_ARTIFACT, whatever size GitHub
  // listed; one that GitHub or its storage refuses, such as an artifact that expired
  // since the list, leaves out only itself.
  const artifacts: Artifact[] = [];
  let spent = 0;
  for (const { id } of kept) {
    let bytes: Uint8Array;
    try {
      bytes = await context.github.artifactZip(
        signal.installation,
        signal.repo,
        id,
        MAX_ARTIFACT - spent,
      );
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.warn(`artifact ${id} of ${signal.repo}: ${error.message}`);
      continue;
    }
    spent += bytes.length;
    const found = await readArtifact(bytes);
    if (found !== null) {
      artifacts.push(found);
    }
  }
  if (artifacts.length === 0) {
    return "no pictures: the artifact holds no report that the pager reads";
  }
  const read = await album(artifacts, context.t, context.settings.pictures);
  const openThing = known !== null && !isClosed(known);
  const open = ofRelease === null ? openThing : ofThisRelease !== undefined;
  if (read.changed.length === 0 && !open) {
    return "every picture looks as committed";
  }
  const view: PicturesView = {
    repo: signal.repo,
    number: signal.number,
    title: pull.title ?? "",
    url: pull.html_url ?? "",
    sha: signal.sha,
    changed: read.seen.slice(0, MAX_LISTED),
    count: read.changed.length,
    seen: read.seen.length,
    largest: read.largest,
    shown: 0,
    most: context.settings.pictures,
    differences: read.differences,
    check: `https://github.com/${signal.repo}/actions/runs/${signal.run}`,
  };
  if (ofRelease !== null) {
    return releasePictures(context, ofRelease, view, read);
  }
  // A pull request of the maintainer that merges by itself waits for no decision
  // either, but he may like to see what changed: its message comes quietly.
  const quiet = (pull.auto_merge ?? null) !== null;
  // One album per message: a newer head edits the message alone.
  const earlier = albumHead(openThing ? known : null);
  const item: Pictures = {
    ...base(id, signal.repo, signal.installation),
    ...withAlbum(view, read, earlier),
    kind: "pictures",
    state: "open",
    // The next head of an open thing edits its message; one whose pull request
    // was closed and opened again gets a new message in the topic that it had.
    messageId: openThing ? known.messageId : null,
    topic: known?.topic ?? null,
  };
  const before = item.messageId;
  // A message whose pictures the eye doesn't see says nothing to act on: quietly.
  await show(context, item, false, quiet || read.seen.length === 0);
  const fresh = item.messageId !== before;
  if (fresh && earlier !== undefined) {
    // A new message in place of one that is gone, such as with a topic that the
    // maintainer deleted, brings its album, which went with the old one; without
    // photos it names no album at all.
    delete item.album;
    Object.assign(item, withAlbum(view, read, undefined));
    await show(context, item);
  }
  // A new message notified already; the album of a message edited in place notifies.
  const went = !fresh && earlier !== undefined;
  const failed = await sendAlbum(
    context,
    went ? [] : read.photos,
    item.topic?.thread ?? null,
    item.messageId,
    quiet || fresh,
  );
  if (failed !== null) {
    // No album went, so the next head may send one.
    delete item.album;
    item.note = failed;
    await show(context, item);
  }
  if (read.changed.length === 0) {
    return "pictures look as committed again";
  }
  const shown = known === null ? "pictures shown" : "pictures shown anew";
  return read.seen.length === 0 ? `${shown}, none that the eye sees` : shown;
}

/** A closed pull request of the maintainer or of a bot: its pictures are done. */
async function pullClosed(
  context: Context,
  repo: string,
  number: number,
  merged: boolean,
): Promise<string> {
  const known = await context.store.get(
    await itemId(keys.pictures(repo, number)),
  );
  if (known?.kind !== "pictures" || isClosed(known)) {
    return "no pictures shown";
  }
  known.state = "done";
  known.note = context.t(merged ? "note.merged" : "note.closed");
  await show(context, known);
  return "pictures done";
}

/**
 * Ask the control repository for the notes of a release in the language of the
 * pager, once for each notes: its message shows them in English until the answer
 * edits it in place (src/control.ts). A pager in English, notes with nothing but
 * headings, and notes asked for already ask nothing; an ask that can't go leaves the
 * English, and the log says why.
 */
async function askForTranslation(
  context: Context,
  item: Release,
): Promise<void> {
  const lines = toTranslate(item.notes);
  if (
    context.t.language === NOTES_LANGUAGE ||
    item.notes === undefined ||
    lines.length === 0
  ) {
    return;
  }
  const of = notesKey(item.notes);
  if (translates(item.translation, of, context.t.language)) {
    return;
  }
  // The log stays in English, without the words of the catalog that toControl() answers.
  let failed: string | null;
  try {
    const why = await toControl(context, "pager-translate", {
      item: item.id,
      repo: item.repo,
      number: item.number,
      version: item.version,
      of,
      lines,
    });
    failed =
      why === null ? null : "the app isn't installed on the control repository";
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    failed = error.detail;
  }
  if (failed !== null) {
    console.warn(
      `The notes of ${item.repo}#${item.number} stay in English: ${failed}`,
    );
    return;
  }
  item.translation = { of, language: context.t.language };
  await context.store.put(item);
}

/**
 * A pull request once GitHub worked out whether it can merge. GitHub does so only
 * when it is asked, and answers "unknown" until then, so the pager asks again a
 * moment later, as GitHub's docs advise. One that is closed stays "unknown".
 */
export async function settledPull(
  context: Context,
  installation: number,
  repo: string,
  number: number,
): Promise<PullRequest> {
  const read = () => context.github.pullRequest(installation, repo, number);
  let pull = await read();
  for (
    let tries = 1;
    pull.state === "open" &&
    (pull.mergeable_state ?? "unknown") === "unknown" &&
    tries < MERGEABLE_TRIES;
    tries += 1
  ) {
    await context.sleep(2000 * tries);
    pull = await read();
  }
  return pull;
}

/** Look at each release pull request whose checks finished: is it ready to merge? */
async function releaseCheck(
  context: Context,
  signal: Extract<Signal, { type: "release-check" }>,
): Promise<string> {
  const outcomes: string[] = [];
  for (const number of signal.numbers) {
    const pull = await settledPull(
      context,
      signal.installation,
      signal.repo,
      number,
    );
    const blocker = releaseBlocker(
      pull,
      pull.base?.repo?.default_branch ?? "main",
    );
    if (blocker !== null) {
      outcomes.push(`#${number} not ready: ${english.phrase(blocker)}`);
      continue;
    }
    const version = releaseVersion(String(pull.title)) as string;
    const sha = pull.head?.sha ?? "";
    const notes = releaseNotes(pull.body, version);
    const known = await releaseItem(context, signal.repo);
    const ofVersion =
      known !== null && known.version === version ? known : null;
    // A release whose pull request was closed without a merge, and is open again
    // or has a new one: it comes as a new message, in the topic that it had.
    const reopened = ofVersion?.state === "done" ? ofVersion : null;
    const same = reopened === null ? ofVersion : null;
    // A new version of a release that is still shown, such as 0.10.0 after a feat
    // on top of 0.9.0: its message replaces the old one, which goes, buttons and all.
    const replaced =
      known !== null && same === null && !isClosed(known) ? known : null;
    if (same?.state === "ignored") {
      outcomes.push(`#${number} ignored`);
      continue;
    }
    if (
      same !== null &&
      (isClosed(same) ||
        (same.state === "ready" &&
          same.sha === sha &&
          sameNotes(same.notes, notes)))
    ) {
      // An ask for its translation that failed, such as on a broken network, goes
      // again with the event that GitHub delivers again, or the next check.
      await askForTranslation(context, same);
      outcomes.push(`#${number} shown already`);
      continue;
    }
    // One with auto-merge on waits for nobody: GitHub merges it in this moment, so its
    // message would offer 🔀 Merge for something that is over when it is read. One that
    // the chat shows follows in place, and one that GitHub leaves open shows after all.
    const itself = (pull.auto_merge ?? null) !== null && signal.waited !== true;
    if (itself) {
      await mergesItself(context, signal, number);
      if (same === null && replaced === null) {
        outcomes.push(`#${number} merges by itself`);
        continue;
      }
    }
    // A translation of the same notes stays, so that no edit asks for it again.
    const key = notes === undefined ? null : notesKey(notes);
    const translation: Translation | undefined = [ofVersion, replaced]
      .map((release) => release?.translation)
      .find((kept) => translates(kept, key, context.t.language));
    const formers = formerTopics(
      context,
      known,
      ofVersion === null && replaced === null,
    );
    const item: Release = {
      ...base(
        await itemId(keys.release(signal.repo)),
        signal.repo,
        signal.installation,
      ),
      kind: "release",
      state: "ready",
      number,
      version,
      sha,
      url: pull.html_url ?? "",
      ...(notes === undefined ? {} : { notes }),
      ...(translation === undefined ? {} : { translation }),
      // The message of the pictures of the pull request stays, for its next head.
      ...(known?.pictures === undefined ? {} : { pictures: known.pictures }),
      ...(formers.length === 0 ? {} : { formers }),
      // The same release, ready again after an update, keeps its message; a new
      // version keeps the topic of the one that it replaces, renamed.
      messageId: same?.messageId ?? replaced?.messageId ?? null,
      snoozedUntil: same?.snoozedUntil ?? null,
      topic: ofVersion?.topic ?? replaced?.topic ?? null,
    };
    if (signal.waited === true && (pull.auto_merge ?? null) !== null) {
      item.note = context.t("note.autoMerge");
    }
    await show(context, item, replaced !== null && !itself);
    await askForTranslation(context, item);
    outcomes.push(`#${number} ready`);
  }
  return outcomes.join("; ");
}

/**
 * The most topics of its earlier versions that a release keeps, the newest: where
 * the instance keeps its done topics, only /clear and 🗑 Delete topic take them.
 */
export const MAX_FORMERS = 50;

/**
 * The topics of the earlier versions of a release that its new record keeps until
 * the schedule (clearTopics() of src/schedule.ts) or /clear (src/clear.ts) deleted
 * them: those that the record before kept, and, when a new version follows one that
 * is done, such as published, the topic of that one, which no record would know any
 * more.
 */
function formerTopics(
  context: Context,
  known: Release | null,
  follows: boolean,
): Former[] {
  if (known === null) {
    return [];
  }
  const formers = [...(known.formers ?? [])];
  const thread = known.topic?.thread;
  if (follows && thread !== undefined) {
    formers.push({ thread, doneAt: known.doneAt ?? context.now() });
  }
  return formers.slice(-MAX_FORMERS);
}

async function releaseState(
  context: Context,
  repo: string,
  change: (item: Release) => string | null,
): Promise<string> {
  const known = await releaseItem(context, repo);
  if (known === null) {
    return "no release shown";
  }
  const outcome = change(known);
  if (outcome === null) {
    return "release unchanged";
  }
  await show(context, known);
  return outcome;
}

/**
 * The release pull request merged or closed without a merge: its release says so,
 * and so do its pictures, where they came before the release was ready and have a
 * thing of their own. One closed without a merge has nothing left to merge, so its
 * release is done, until its pull request opens again or the next one is ready; an
 * ignored release remembers that alone, as endedIgnored() says.
 */
async function releaseEnded(
  context: Context,
  signal: Extract<Signal, { type: "release-merged" | "release-closed" }>,
): Promise<string> {
  const { repo, number } = signal;
  const merged = signal.type === "release-merged";
  const pictured = await pullClosed(context, repo, number, merged);
  const known = await releaseItem(context, repo);
  let outcome: string;
  if (known === null) {
    outcome = "no release shown";
  } else if (known.number !== number) {
    outcome = "release unchanged";
  } else if (!merged && (await endedIgnored(context, known, "note.closed"))) {
    outcome = "ignored release closed";
  } else if (isDone(known) && !(merged && known.state === "done")) {
    outcome = "release unchanged";
  } else {
    if (!merged) {
      known.note = context.t("note.closed");
    } else if (known.state === "done") {
      // Closed, opened again and merged before its checks ended.
      known.note = null;
    }
    known.state = merged ? "merged" : "done";
    await show(context, known);
    outcome = merged ? "release merged" : "release closed";
  }
  return pictured === "pictures done" ? `${outcome}, ${pictured}` : outcome;
}

/**
 * How long the failure of a first attempt of a workflow waits for a rerun before
 * it shows, in milliseconds. The bot of the checks of the blueprint runs the
 * failed jobs of the tests and of a release once more within minutes, and a rerun
 * that passes needs no page: the schedule, every 15 minutes, shows the failure 10
 * to 25 minutes after it, unless a rerun runs or passed by then.
 */
export const WAIT = 10 * 60_000;

/**
 * How soon after it was green a workflow that fails again is one that comes and goes,
 * and how long it then gets to end by itself before it shows, in milliseconds. The
 * maintainer saw its last failure a few hours ago, so the next one is news only when
 * it stays.
 */
export const RELAPSE = 12 * 60 * 60_000;
export const RELAPSE_WAIT = 60 * 60_000;

/** The most jobs that failed that the message of a workflow names. */
export const MAX_JOBS = 5;

type Ran = Extract<Signal, { type: "workflow" }>;

/** Whether a run, by its id and its attempt, is newer than the one that a workflow knows. */
function isNewer(signal: Ran, known: Workflow): boolean {
  return (
    signal.run > known.run ||
    (signal.run === known.run && signal.attempt > known.attempt)
  );
}

/** The jobs of an attempt of a run, or null when GitHub doesn't list them. */
async function jobsOf(context: Context, signal: Ran): Promise<RunJob[] | null> {
  try {
    return await context.github.jobs(
      signal.installation,
      signal.repo,
      signal.run,
      signal.attempt,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.error("The jobs of a run can't be read:", error.message);
    return null;
  }
}

/**
 * A run of a workflow that failed on the default branch. The first failure since
 * the workflow last passed opens its thing: at once when it is a rerun that
 * failed too, and otherwise unseen, until WAIT is over and the schedule shows it.
 * Each later failure edits the message in place, with how often and when it
 * failed, and a failed rerun of a thing that waits shows it at once, which
 * notifies. One that was green a few hours ago waits for an hour instead, reruns
 * included. An ignored workflow stays quiet until it passes, and a run that the thing
 * knows, or an older one, changes nothing.
 */
async function workflowFailed(context: Context, signal: Ran): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (known !== null && !isNewer(signal, known)) {
    return "workflow knows the run";
  }
  if (known?.state === "ignored") {
    return "workflow ignored";
  }
  const now = context.now();
  const fresh = known === null || isClosed(known);
  const greenAt = known?.greenAt;
  const relapsed = greenAt !== undefined && now - greenAt < RELAPSE;
  const item: Workflow = fresh
    ? {
        ...base(id, signal.repo, signal.installation),
        kind: "workflow",
        state: "waiting",
        path: signal.path,
        name: signal.name,
        branch: signal.branch,
        run: signal.run,
        attempt: signal.attempt,
        url: signal.url,
        jobs: [],
        count: 0,
        since: now,
        last: now,
        snoozedUntil: now + (relapsed ? RELAPSE_WAIT : WAIT),
        ...(greenAt === undefined ? {} : { greenAt }),
        ...(signal.change === undefined || signal.sha === undefined
          ? {}
          : { change: { title: signal.change, sha: signal.sha } }),
        ...(relapsed ? { relapsed } : {}),
        // A workflow that fails again keeps its topic, as a bundle does, which
        // shows it green, and goes at its time, until this failure shows.
        topic: known?.topic ?? null,
        ...(known?.doneAt === undefined ? {} : { doneAt: known.doneAt }),
      }
    : known;
  if (fresh || signal.run > item.run) {
    item.count += 1;
  }
  const failed: Job[] = ((await jobsOf(context, signal)) ?? [])
    .filter((job) => FAILED.has(job.conclusion))
    .slice(0, MAX_JOBS)
    .map(({ name, url, step }) => ({
      name,
      url,
      ...(step === undefined ? {} : { step }),
    }));
  Object.assign(item, {
    name: signal.name,
    run: signal.run,
    attempt: signal.attempt,
    url: signal.url,
    jobs: failed,
    last: now,
    // A note of a rerun that was cancelled is over with the next failure; that of a fix
    // stays, since its pull request may still wait to be merged.
    note: item.note === context.t("note.rerunCancelled") ? null : item.note,
    ...(signal.sha === undefined ? {} : { sha: signal.sha }),
  });
  const waiting = item.state === "waiting";
  if (waiting && (signal.attempt === 1 || item.relapsed === true)) {
    await context.store.put(item);
    return "workflow waiting";
  }
  // A fix that is still under way keeps its state; one that answered didn't help here.
  if (item.state !== "fixing" || item.jobStarted === undefined) {
    item.state = "failing";
  }
  item.snoozedUntil = null;
  await showFailing(context, item, waiting);
  return waiting ? "workflow failing" : "workflow updated";
}

/**
 * A run of a workflow that GitHub cancelled on the default branch, by hand or by
 * the concurrency group of its workflow: it ends a rerun of 🔁 Rerun without a
 * result, so the thing fails again, with its buttons and a note, edited in place.
 * Any other cancelled run, such as one of a thing that waits, which the schedule
 * reads (src/workflows.ts), or a newer run than the one that runs again, changes
 * nothing.
 */
async function workflowCancelled(
  context: Context,
  signal: Ran,
): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (
    known?.state !== "rerunning" ||
    signal.run !== known.run ||
    signal.attempt <= known.attempt
  ) {
    return "workflow run cancelled";
  }
  known.state = "failing";
  known.attempt = signal.attempt;
  known.note = context.t("note.rerunCancelled");
  await show(context, known);
  return "workflow rerun cancelled";
}

/**
 * A run of a workflow that passed on the default branch: it ends the thing of the
 * workflow when it is a rerun of the run that failed, or a newer run in which no
 * job that failed ran without passing. A newer run that skipped such a job, as a
 * workflow of bots that runs one job per event does, ends nothing; a job that it
 * doesn't list at all is gone from the workflow. A thing that waits ends unseen,
 * and an ignored one is green again.
 */
async function workflowPassed(context: Context, signal: Ran): Promise<string> {
  const id = await itemId(keys.workflow(signal.repo, signal.path));
  const known = (await context.store.get(id)) as Workflow | null;
  if (known === null || known.state === "recovered") {
    return "no failing workflow";
  }
  if (!isNewer(signal, known)) {
    return "workflow knows the run";
  }
  if (signal.run > known.run && known.jobs.length > 0) {
    const jobs = await jobsOf(context, signal);
    // A run whose jobs can't be read can't tell: the thing stays as it is.
    const again =
      jobs === null ||
      known.jobs.some((job) =>
        jobs.some(
          (each) => each.name === job.name && each.conclusion !== "success",
        ),
      );
    if (again) {
      return "workflow still failing";
    }
  }
  const waiting = known.state === "waiting";
  Object.assign(known, {
    state: "recovered",
    run: signal.run,
    attempt: signal.attempt,
    snoozedUntil: null,
    note: null,
    // One that passed before it showed was never news, unless it comes and goes.
    ...(waiting && known.relapsed !== true ? {} : { greenAt: context.now() }),
  });
  delete known.relapsed;
  delete known.along;
  delete known.error;
  delete known.jobStarted;
  if (waiting) {
    await context.store.put(known);
    return "workflow passed before it showed";
  }
  await show(context, known);
  return "workflow recovered";
}

/**
 * An issue of the bot-health bot about a workflow that fails on the default
 * branch: the pager reads the run that it names and takes it as the end of that
 * run, so that a failure whose event came changes nothing, and one that the pager
 * missed pages now, also one that hung until its time limit. Without a run that it can read, the issue is an entry of the
 * alarm, as before the pager paged workflows.
 */
async function health(
  context: Context,
  signal: Extract<Signal, { type: "health" }>,
): Promise<string> {
  const { repo, installation, opened } = signal;
  if (
    opened !== undefined &&
    isLate(context, opened.time) &&
    (await openNow(context, signal, opened.number)) === null
  ) {
    return "a bot-failure issue closed since";
  }
  let run: WorkflowRun | null = null;
  if (signal.run !== undefined) {
    try {
      run = await context.github.workflowRun(installation, repo, signal.run);
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.error(
        "The run of an issue of the bot-health bot can't be read:",
        error.message,
      );
    }
  }
  if (run === null) {
    return apply(context, { repo, installation, ...signal.fallback });
  }
  // The bot names a cancelled run only when GitHub stopped a job of it at its
  // time limit, as a job behind Harden-Runner can hang (bot_health.py): that is a
  // run that timed out, though GitHub calls it cancelled.
  const ended =
    run.status === "completed" && run.conclusion === "cancelled"
      ? { ...run, conclusion: "timed_out" }
      : run;
  const outcome = finishedRun(ended, { repo, installation }, signal.branch);
  return "signal" in outcome
    ? apply(context, outcome.signal)
    : `the run of the issue: ${outcome.ignored}`;
}

/**
 * A check suite of GitHub Actions that ended, where its run can mean something:
 * the pager reads the run, which says what it means, as its own event said when
 * the pager read that. A call that fails leaves the event failed, so the schedule
 * has GitHub deliver it again (src/deliveries.ts).
 */
async function suiteEnded(
  context: Context,
  signal: Extract<Signal, { type: "suite" }>,
): Promise<string> {
  const { repo, installation } = signal;
  const run = await context.github.runOfSuite(installation, repo, signal.suite);
  if (run === null) {
    return "a check suite without its run";
  }
  const outcome = finishedRun(run, { repo, installation }, signal.branch);
  return "signal" in outcome
    ? apply(context, outcome.signal)
    : `the run of the check suite: ${outcome.ignored}`;
}

/**
 * How long after an issue or a pull request was opened its event counts as late, in
 * milliseconds: GitHub sends an event within seconds, so one that comes later failed
 * before and was asked for again (src/deliveries.ts), at the earliest with the next
 * run of the schedule.
 */
export const LATE = 5 * 60_000;

function isLate(context: Context, opened: number | undefined): boolean {
  return opened !== undefined && context.now() - opened > LATE;
}

/** An issue or a pull request as it is now, or null once it is closed, deleted or moved. */
async function openNow(
  context: Context,
  { repo, installation }: Where,
  number: number,
): Promise<IssueNow | null> {
  const now = await context.github.issue(installation, repo, number);
  return now?.state === "open" ? now : null;
}

/**
 * A new issue or pull request of someone else. Its event may come late, after GitHub
 * delivered newer ones of it that found no thing: the pager then asks GitHub how it
 * is now, so that one that was closed in the meantime shows nothing, and any other
 * shows with the title and the text that it has by now.
 */
async function opened(
  context: Context,
  signal: Extract<Signal, { type: "contribution" }>,
): Promise<string> {
  const id = await itemId(keys.contribution(signal.repo, signal.number));
  if ((await context.store.get(id)) !== null) {
    return "contribution shown already";
  }
  let said = { title: signal.title, ...excerptOf(signal) };
  if (isLate(context, signal.time)) {
    const now = await openNow(context, signal, signal.number);
    if (now === null) {
      return "contribution closed since";
    }
    const start = excerpt(now.body);
    said = {
      title: now.title ?? signal.title,
      ...(start === undefined ? {} : { excerpt: start }),
    };
  }
  await show(context, {
    ...base(id, signal.repo, signal.installation),
    kind: "contribution",
    state: "new",
    number: signal.number,
    pull: signal.pull,
    url: signal.url,
    author: signal.author,
    ...said,
    draft: null,
    draftVersion: 0,
  });
  return "contribution shown";
}

/** What a signal does to the things of the maintainer; returns what happened. */
export async function apply(context: Context, signal: Signal): Promise<string> {
  switch (signal.type) {
    case "suite":
      return suiteEnded(context, signal);
    case "contribution":
      return opened(context, signal);
    case "discussion":
      return discussion(context, signal);
    case "discussion-done":
      return discussionDone(context, signal);
    case "comment":
      return comment(context, signal);
    case "activity":
      return activity(context, signal);
    case "edited":
      return contributionEdited(context, signal);
    case "contribution-done":
      return contributionDone(context, signal);
    case "failing":
      return failing(context, signal);
    case "still-failing":
      return addEntry(
        context,
        "alarm",
        signal.repo,
        signal.installation,
        {
          key: signal.key,
          label: context.t.phrase(signal.label),
          url: signal.url,
          ...(signal.run === undefined ? {} : { run: signal.run }),
          ...(signal.upload === undefined ? {} : { upload: signal.upload }),
        },
        "change",
      );
    case "recovered":
      return signal.release === undefined
        ? removeEntry(context, "alarm", signal.repo, signal.key)
        : releasePassed(context, signal, signal.release);
    case "check": {
      const required = await context.github.requiredChecks(
        signal.installation,
        signal.repo,
        signal.branch,
      );
      if (!isRequired(signal.name, required)) {
        return "a check that no rule requires";
      }
      const key = `check:${signal.name}`;
      if (!signal.failed) {
        return removeEntry(context, "alarm", signal.repo, key);
      }
      return addEntry(context, "alarm", signal.repo, signal.installation, {
        key,
        label: context.t("entry.check", {
          name: signal.name,
          branch: signal.branch,
        }),
        url: signal.url,
      });
    }
    case "workflow":
      if (signal.cancelled === true) {
        return workflowCancelled(context, signal);
      }
      return signal.failed
        ? workflowFailed(context, signal)
        : workflowPassed(context, signal);
    case "health":
      return health(context, signal);
    case "alert-open":
      return addEntry(context, "alert", signal.repo, signal.installation, {
        key: signal.key,
        label: context.t.phrase(signal.label),
        url: signal.url,
      });
    case "secret-open": {
      // A late copy of an event from before the alert was resolved would bring
      // it back: an event that doesn't come after the resolution changes nothing.
      const resolved = await context.store.secretResolvedAt(
        signal.repo,
        signal.number,
      );
      if (
        resolved !== null &&
        (signal.time === null || signal.time <= resolved)
      ) {
        return "a secret alert that was resolved since";
      }
      return addEntry(
        context,
        "alert",
        signal.repo,
        signal.installation,
        await secretEntry(context, signal),
      );
    }
    case "secret-closed":
      await context.store.resolveSecret(
        signal.repo,
        signal.number,
        signal.time ?? context.now(),
      );
      return removeEntry(context, "alert", signal.repo, signal.key);
    case "alert-closed":
      return removeEntry(context, "alert", signal.repo, signal.key);
    case "advisory":
      return advisory(context, signal);
    case "advisory-published":
      return advisoryPublished(context, signal);
    case "release-check":
      return releaseCheck(context, signal);
    case "release-updated":
      return releaseState(context, signal.repo, (item) => {
        if (
          item.number !== signal.number ||
          item.sha === signal.sha ||
          item.state !== "ready"
        ) {
          return null;
        }
        item.state = "updating";
        item.sha = signal.sha;
        return "release updating";
      });
    case "release-merged":
    case "release-closed":
      return releaseEnded(context, signal);
    case "release-published":
      // A release of the pager's own repository, which the schedule then looks
      // for in the Worker that runs (src/version.ts).
      await noteRelease(context, signal.repo, signal.tag, signal.published);
      return releaseState(context, signal.repo, (item) => {
        if (
          signal.tag.replace(/^v/, "") !== item.version ||
          item.state === "published"
        ) {
          return null;
        }
        item.state = "published";
        item.note = null;
        return "release published";
      });
    case "pictures":
      return pictures(context, signal);
    case "pull-closed":
      return pullClosed(context, signal.repo, signal.number, signal.merged);
  }
}
