/**
 * An issue, a pull request or a discussion of someone else, followed to its end: its
 * first message, its comments, reviews and other news, the draft that the control
 * repository writes for it, and what ends it on GitHub.
 */
import { excerpt } from "./content.ts";
import type { IssueNow } from "./github-answers.ts";
import { GitHubError, NoAnswer } from "./github-errors.ts";
import { base, type Context, QUIET, show, toControl } from "./pager.ts";
import { html, link } from "./render.ts";
import { timeOf } from "./rules.ts";
import type {
  Activity,
  ContributionEnd,
  DiscussionEnd,
  Signal,
  Where,
} from "./signals.ts";
import { itemId, keys } from "./store.ts";
import {
  answering,
  type Contribution,
  commentOf,
  type Discussion,
  type IssueComment,
  isClosed,
  type Release,
  type Seen,
} from "./things.ts";
import { noticeBelow } from "./topics.ts";
import { noteJob } from "./waiting.ts";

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
    // ✅ Send posts the reply to a comment in the code into its thread, so the draft
    // needs no words to say which line it is about.
    ...(comment?.kind === "reviewComment" ? { inThread: true } : {}),
  });
  if (failed === null) {
    item.state = "drafting";
    item.jobStarted = context.now();
    // The job just asked for answers the newest comment.
    delete answering(item)?.redraft;
    const asked = commentOf(item);
    if (asked === null) {
      delete item.askedFor;
    } else {
      item.askedFor = asked;
    }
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

/**
 * A discussion, or a comment on one, from someone else: a contribution whose draft
 * the pager asks for at once, since its buttons send, edit or ignore that draft. A
 * new comment becomes the message that the reply answers: a thing that is still
 * open gets a new message for it, which replaces the old one, and one whose reply
 * went opens again in its topic, where the old message stays as its history. An
 * ignored discussion stays ignored, a draft that the maintainer wrote himself
 * stays the reply, and the same comment twice, or an older one, changes nothing.
 */
export async function discussion(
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
  if (
    known === null &&
    signal.comment === undefined &&
    isLate(context, signal.time) &&
    !(await context.github.discussionWaits(
      signal.installation,
      signal.repo,
      signal.node,
    ))
  ) {
    return "discussion closed since";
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
export async function endedIgnored(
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
export async function discussionDone(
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
export async function contributionDone(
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
 * someone else, or of the comment on it that its message quotes: its open thing shows
 * them, in place, which notifies nobody. The quote of a comment stays when the text of
 * the thing itself changed, or that of an older comment, and so does a draft.
 */
export async function contributionEdited(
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
  const quoted = commentOf(known) ?? undefined;
  const excerpt = quoted === signal.of ? signal.excerpt : known.excerpt;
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
      if (known.askedFor === commentOf(known)) {
        // Asked for already, by a delivery of the same comment whose notice failed.
        return ", its draft is on its way";
      }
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
export async function comment(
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
    ...(signal.thread === undefined ? {} : { thread: signal.thread }),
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
export async function activity(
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

/**
 * How long after an issue or a pull request was opened its event counts as late, in
 * milliseconds: GitHub sends an event within seconds, so one that comes later failed
 * before and was asked for again (src/deliveries.ts), at the earliest with the next
 * run of the schedule.
 */
export const LATE = 5 * 60_000;

export function isLate(context: Context, opened: number | undefined): boolean {
  return opened !== undefined && context.now() - opened > LATE;
}

/** An issue or a pull request as it is now, or null once it is closed, deleted or moved. */
export async function openNow(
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
export async function opened(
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
