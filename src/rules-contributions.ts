/**
 * The rules of what other people do: an issue, a pull request, a discussion, and the
 * comments and reviews on them, with the pull request of a release, which is none of
 * these. src/rules.ts asks them.
 */
import { excerpt } from "./content.ts";
import {
  BOT_FAILURE,
  isBot,
  isMaintainer,
  RELEASE_BRANCH,
  timeOf,
} from "./rules.ts";
import {
  asksForUpload,
  ended,
  healthRun,
  runId,
  withRun,
} from "./rules-runs.ts";
import type {
  Account,
  Activity,
  ContributionEnd,
  Dated,
  DiscussionEnd,
  Failure,
  Outcome,
  Payload,
  ReviewKind,
  Said,
  Where,
} from "./signals.ts";

/** The time that GitHub names, as a field of a signal: none when it names none. */
export function dated(value: string | null | undefined): Dated {
  const time = timeOf(value);
  return time === null ? {} : { time };
}

/** The start of the text of a body, as a field of a signal: none when the body says nothing. */
function said(body: string | null | undefined): Said {
  const start = excerpt(body);
  return start === undefined ? {} : { excerpt: start };
}

/** The actions of an issues or a pull_request event that are an activity. */
const ACTIVITIES: ReadonlyMap<string, Activity> = new Map([
  ["synchronize", "commits"],
  ["reopened", "reopened"],
  ["ready_for_review", "ready"],
]);

/** The actions of a discussion event that end the wait for a reply. */
const DISCUSSION_ENDS: ReadonlySet<string> = new Set([
  "answered",
  "closed",
  "deleted",
  "transferred",
]);

/** The actions of an issues event after which the issue waits for nobody in its repository. */
const ISSUE_ENDS: ReadonlySet<string> = new Set([
  "closed",
  "deleted",
  "transferred",
]);

export function labels(payload: Payload): string[] {
  return (payload.issue?.labels ?? []).map((label) => label.name ?? "");
}

export function issues(
  payload: Payload,
  at: Where,
  maintainer: string,
): Outcome {
  const issue = payload.issue;
  const number = issue?.number ?? 0;
  const ended = ISSUE_ENDS.has(payload.action ?? "");
  if (labels(payload).includes(BOT_FAILURE) && isBot(issue?.user)) {
    const run = healthRun(issue?.body);
    const upload = asksForUpload(issue?.body);
    const failure: Failure = {
      key: `issue:${number}`,
      // The issue of the social preview fails nothing, so its entry says what to
      // do; it keeps the link of the issue, which holds the picture to save and the
      // way to the settings of the repository, where only a person can upload it,
      // and its mark keeps 🛠 Start fix away from it.
      label: upload
        ? { key: "entry.preview" }
        : { key: "entry.bot", values: { title: issue?.title ?? "" } },
      url: issue?.html_url ?? "",
      ...withRun(run),
      ...(upload ? { upload: true } : {}),
    };
    // Each new failure of its bot edits the open issue, with the run that failed
    // now. The pager reads that run and takes it as the event of its workflow,
    // whose thing knows it already when its event came: the issue pages only for
    // a failure that the pager missed, and only as an entry of the alarm when the
    // run can't be read.
    let type: "failing" | "still-failing" | null = null;
    if (payload.action === "opened" || payload.action === "reopened") {
      type = "failing";
    } else if (payload.action === "edited" && issue?.state === "open") {
      type = "still-failing";
    }
    if (type !== null) {
      const time = timeOf(issue?.created_at);
      return {
        signal: {
          ...at,
          type: "health",
          ...withRun(run),
          branch: payload.repository?.default_branch ?? "",
          fallback: { type, ...failure },
          ...(payload.action === "opened" && time !== null
            ? { opened: { number, time } }
            : {}),
        },
      };
    }
    if (ended) {
      return { signal: { ...at, type: "recovered", key: `issue:${number}` } };
    }
    return { ignored: `the ${payload.action} of a bot-failure issue` };
  }
  // The end of an issue of someone else ends its thing. One that was deleted or
  // moved can't come back, so its end needs no time.
  if (ended) {
    const reason = payload.action as "closed" | "deleted" | "transferred";
    return isOwn(issue, maintainer)
      ? { ignored: `an issue of the maintainer or of a bot ${reason}` }
      : contributionDone(
          at,
          number,
          reason,
          reason === "closed" ? issue?.closed_at : null,
        );
  }
  if (payload.action === "reopened") {
    return activity(payload, at, maintainer, issue, false, "reopened");
  }
  if (payload.action === "edited") {
    return edited(at, maintainer, issue, "an issue");
  }
  if (payload.action !== "opened") {
    return { ignored: `an issue ${payload.action}` };
  }
  return contribution(at, issue, false, maintainer);
}

/**
 * What someone else did to an issue or a pull request of someone else after its
 * first message, such as the fix that a contributor pushed after a review of the
 * maintainer, or an issue that its reporter reopened: an activity of its
 * contribution, which needs the maintainer again. The pushes and reopens of the
 * maintainer, and those of a bot, such as a branch brought up to date, mean
 * nothing, as does anything on an issue or a pull request of either.
 */
function activity(
  payload: Payload,
  at: Where,
  maintainer: string,
  thing: Payload["issue"] | Payload["pull_request"],
  pull: boolean,
  what: Activity,
): Outcome {
  const kind = pull ? "a pull request" : "an issue";
  if (isOwn(thing, maintainer)) {
    return {
      ignored: `${kind} of the maintainer or of a bot ${payload.action}`,
    };
  }
  const by = payload.sender;
  if (isMaintainer(by, maintainer) || isBot(by)) {
    return { ignored: `${kind} ${payload.action} by the maintainer or a bot` };
  }
  const changed = thing?.updated_at;
  return {
    signal: {
      ...at,
      type: "activity",
      number: thing?.number ?? 0,
      pull,
      title: thing?.title ?? "",
      url: thing?.html_url ?? "",
      author: thing?.user?.login ?? "",
      by: by?.login ?? "",
      what,
      ...(changed === undefined ? {} : { changed }),
      ...said(thing?.body),
    },
  };
}

/**
 * A new title or a changed text of an issue, a pull request or a discussion of
 * someone else, whoever changed it, such as its author, who added a log, or the
 * maintainer, who named it better: its message shows both, so it follows.
 */
function edited(
  at: Where,
  maintainer: string,
  thing: Payload["issue"] | Payload["pull_request"] | Payload["discussion"],
  what: string,
): Outcome {
  if (isOwn(thing, maintainer)) {
    return { ignored: `${what} of the maintainer or of a bot edited` };
  }
  return {
    signal: {
      ...at,
      type: "edited",
      number: thing?.number ?? 0,
      title: thing?.title ?? "",
      ...said(thing?.body),
      ...dated(thing?.updated_at),
    },
  };
}

/**
 * The changed text of a comment or a review of someone else on a thing of someone else:
 * a message that quotes it follows, such as when its author adds the log that he forgot.
 */
function rewritten(
  at: Where,
  maintainer: string,
  thing: Payload["issue"] | Payload["pull_request"] | Payload["discussion"],
  comment: Payload["comment"] | Payload["review"],
  of: string,
  what: string,
): Outcome {
  if (isOwn(thing, maintainer) || isOwn(comment, maintainer)) {
    return { ignored: `${what} of the maintainer or of a bot edited` };
  }
  return {
    signal: {
      ...at,
      type: "edited",
      number: thing?.number ?? 0,
      title: thing?.title ?? "",
      of,
      ...said(comment?.body),
      // GitHub names no time for the edit of a review.
      ...dated(
        comment !== undefined && "updated_at" in comment
          ? comment.updated_at
          : null,
      ),
    },
  };
}

/** Whether something is the maintainer's or a bot's own, which makes no thing. */
function isOwn(
  thing: { user?: Account } | undefined,
  maintainer: string,
): boolean {
  return isMaintainer(thing?.user, maintainer) || isBot(thing?.user);
}

/**
 * An issue or a pull request of someone else that GitHub dealt with, and when: its
 * thing needs no reply of the pager any more.
 */
function contributionDone(
  at: Where,
  number: number,
  reason: ContributionEnd,
  time: string | null | undefined,
): Outcome {
  return {
    signal: {
      ...at,
      type: "contribution-done",
      number,
      reason,
      ...dated(time),
    },
  };
}

function contribution(
  at: Where,
  thing: Payload["issue"] | Payload["pull_request"],
  pull: boolean,
  maintainer: string,
): Outcome {
  const author = thing?.user;
  if (isMaintainer(author, maintainer)) {
    return { ignored: "opened by the maintainer" };
  }
  if (isBot(author)) {
    return { ignored: "opened by a bot" };
  }
  return {
    signal: {
      ...at,
      type: "contribution",
      number: thing?.number ?? 0,
      pull,
      title: thing?.title ?? "",
      url: thing?.html_url ?? "",
      author: author?.login ?? "",
      ...said(thing?.body),
      ...dated(thing?.created_at),
    },
  };
}

/** What happens to a release pull request that the pager looks at it for. */
const RELEASE_NEWS: ReadonlySet<string> = new Set([
  "edited",
  "auto_merge_enabled",
  "auto_merge_disabled",
]);

export function pullRequest(
  payload: Payload,
  at: Where,
  maintainer: string,
): Outcome {
  const pull = payload.pull_request;
  const number = pull?.number ?? 0;
  // A release pull request comes from a branch of release-please of the repository
  // itself. A fork may name its branch like that, and one that runs release-please
  // gets such a branch by itself, but what it holds is someone else's code: its
  // pull request is a contribution like any other, which pages when it opens.
  if (
    (pull?.head?.ref ?? "").startsWith(RELEASE_BRANCH) &&
    pull?.head?.repo?.full_name === at.repo
  ) {
    if (payload.action === "synchronize") {
      return {
        signal: {
          ...at,
          type: "release-updated",
          number,
          sha: pull?.head?.sha ?? "",
        },
      };
    }
    if (payload.action === "closed") {
      const type = pull?.merged === true ? "release-merged" : "release-closed";
      return { signal: { ...at, type, number } };
    }
    // A new title or new notes, such as notes changed by hand before the merge:
    // the pager reads the pull request again, as when its checks finish. So it does
    // for one that somebody wants now, which goes out by itself once its checks are
    // green, and for one that no longer does, which waits for the maintainer.
    if (RELEASE_NEWS.has(payload.action ?? "")) {
      return { signal: { ...at, type: "release-check", numbers: [number] } };
    }
    return { ignored: `a release pull request ${payload.action}` };
  }
  // The end of a pull request of the maintainer or of a bot ends its pictures,
  // that of someone else its thing.
  if (payload.action === "closed") {
    return isOwn(pull, maintainer)
      ? {
          signal: {
            ...at,
            type: "pull-closed",
            number,
            merged: pull?.merged === true,
          },
        }
      : contributionDone(
          at,
          number,
          pull?.merged === true ? "merged" : "closed",
          pull?.closed_at,
        );
  }
  const what = ACTIVITIES.get(payload.action ?? "");
  if (what !== undefined) {
    return activity(payload, at, maintainer, pull, true, what);
  }
  if (payload.action === "edited") {
    return edited(at, maintainer, pull, "a pull request");
  }
  if (payload.action !== "opened") {
    return { ignored: `a pull request ${payload.action}` };
  }
  return contribution(at, pull, true, maintainer);
}

/**
 * A discussion, or a comment on one, that someone else wrote: a contribution whose
 * reply goes into its thread. A discussion of the maintainer stays theirs, comments
 * and all, since GitHub tells its author of each comment itself. A comment below a
 * question that has its answer is news as well, such as a further question. A reply of
 * the maintainer on GitHub itself, a chosen answer, and a discussion closed, deleted or
 * moved to another repository end the wait for a reply of the pager; of a chosen
 * answer, the signal says which and whether the maintainer chose it, since a comment
 * of someone else may still wait then.
 */
export function discussion(
  payload: Payload,
  at: Where,
  maintainer: string,
  comment: Payload["comment"] | null,
): Outcome {
  const found = payload.discussion;
  const what = comment === null ? "a discussion" : "a discussion comment";
  if (comment === null && DISCUSSION_ENDS.has(payload.action ?? "")) {
    // GitHub names the time of a chosen answer alone; the other ends have none.
    const chosen = payload.action === "answered";
    const end = ended(
      at,
      found,
      maintainer,
      payload.action as DiscussionEnd,
      chosen ? found?.answer_chosen_at : null,
    );
    if (chosen && "signal" in end) {
      const answer = payload.answer?.node_id;
      Object.assign(
        end.signal,
        answer === undefined ? {} : { answer },
        isMaintainer(payload.sender, maintainer) ? { own: true } : {},
      );
    }
    return end;
  }
  if (payload.action === "edited") {
    return comment === null
      ? edited(at, maintainer, found, "a discussion")
      : rewritten(
          at,
          maintainer,
          found,
          comment,
          String(comment?.node_id),
          what,
        );
  }
  if (payload.action !== "created") {
    return { ignored: `${what} ${payload.action}` };
  }
  const author = comment === null ? found?.user : comment?.user;
  if (isMaintainer(author, maintainer)) {
    // A discussion of the maintainer is theirs; their comment is a reply on GitHub.
    return comment === null
      ? { ignored: "written by the maintainer" }
      : ended(at, found, maintainer, "replied", comment?.created_at);
  }
  if (isBot(author)) {
    return { ignored: "written by a bot" };
  }
  if (isMaintainer(found?.user, maintainer)) {
    return { ignored: "a discussion of the maintainer" };
  }
  const answered = typeof found?.answer_html_url === "string";
  if (answered && comment === null) {
    return { ignored: "a discussion with an answer" };
  }
  const reply = comment?.node_id;
  return {
    signal: {
      ...at,
      type: "discussion",
      number: found?.number ?? 0,
      title: found?.title ?? "",
      url: (comment === null ? found?.html_url : comment?.html_url) ?? "",
      author: author?.login ?? "",
      node: found?.node_id ?? "",
      ...(reply === undefined ? {} : { comment: reply }),
      ...(answered ? { answered } : {}),
      ...said(comment === null ? found?.body : comment?.body),
      ...dated((comment ?? found)?.created_at),
    },
  };
}

/**
 * A comment on an issue or a pull request of someone else, the thing of a
 * contribution: a comment of someone else is the newest message, which the reply
 * answers, and one of the maintainer is his reply on GitHub itself, which ends
 * the wait for one of the pager. An issue or a pull request of the maintainer or
 * of a bot stays theirs, comments and all, as a discussion of the maintainer does,
 * and a comment of a bot, such as one of the issue assistant, means nothing.
 */
export function issueComment(
  payload: Payload,
  at: Where,
  maintainer: string,
): Outcome {
  const issue = payload.issue;
  if (payload.action === "edited") {
    const { comment } = payload;
    const of = `issueComment:${comment?.id}`;
    return rewritten(at, maintainer, issue, comment, of, "an issue comment");
  }
  if (payload.action !== "created") {
    return { ignored: `an issue comment ${payload.action}` };
  }
  return remark(at, maintainer, {
    thing: issue,
    pull: issue?.pull_request !== undefined,
    said: payload.comment,
    time: payload.comment?.created_at,
  });
}

/**
 * A review of a pull request of someone else, the thing of a contribution, as
 * submitted: one of someone else is the newest message, as a comment is, and one
 * of the maintainer, such as his request for changes, is his reply on GitHub
 * itself. A review that says nothing but its comments in the code, as GitHub makes
 * one for each reply in the thread of a review comment, comes as those comments.
 */
export function review(
  payload: Payload,
  at: Where,
  maintainer: string,
): Outcome {
  const found = payload.review;
  if (payload.action === "edited") {
    const of = `review:${found?.id}`;
    return rewritten(
      at,
      maintainer,
      payload.pull_request,
      found,
      of,
      "a review",
    );
  }
  if (payload.action !== "submitted") {
    return { ignored: `a review ${payload.action}` };
  }
  return remark(at, maintainer, {
    thing: payload.pull_request,
    pull: true,
    said: found,
    time: found?.submitted_at,
    kind: "review",
    // The webhook names the state in small letters, the REST API in capitals.
    silent:
      String(found?.state).toLowerCase() === "commented" &&
      excerpt(found?.body) === undefined,
  });
}

/**
 * A comment in the code of a pull request of someone else, also a reply in the
 * thread of a review comment, the usual place of an answer to a review: as a
 * comment of its conversation.
 */
export function reviewComment(
  payload: Payload,
  at: Where,
  maintainer: string,
): Outcome {
  const { comment, pull_request: pull } = payload;
  if (payload.action === "edited") {
    const of = `reviewComment:${comment?.id}`;
    return rewritten(at, maintainer, pull, comment, of, "a review comment");
  }
  if (payload.action !== "created") {
    return { ignored: `a review comment ${payload.action}` };
  }
  const thread = runId(comment?.in_reply_to_id);
  return remark(at, maintainer, {
    thing: pull,
    pull: true,
    said: comment,
    time: comment?.created_at,
    kind: "reviewComment",
    ...(thread === undefined ? {} : { thread }),
  });
}

/** What the ignored reason of a remark on a thing of the maintainer or of a bot calls it. */
const REMARKS = {
  issueComment: "a comment on an issue",
  review: "a review of a pull request",
  reviewComment: "a review comment on a pull request",
} as const satisfies Record<ReviewKind | "issueComment", string>;

/** A comment or a review, and the issue or the pull request that it is on. */
interface Remark {
  thing: Payload["issue"] | Payload["pull_request"];
  pull: boolean;
  said: Payload["comment"] | Payload["review"];
  /** When the comment was written, or the review submitted, as GitHub names it. */
  time: string | null | undefined;
  /** A review or a comment in the code; none for a comment of the conversation. */
  kind?: ReviewKind;
  /** The first comment of the thread in the code that it replies in. */
  thread?: number;
  /** Set for a review that says nothing itself, whose comments come on their own. */
  silent?: boolean;
}

/**
 * A comment of someone else, or a review, on an issue or a pull request of
 * someone else: the newest message of its contribution, which the reply answers,
 * or, of the maintainer, his reply on GitHub itself.
 */
function remark(at: Where, maintainer: string, found: Remark): Outcome {
  const { thing, said: comment, kind } = found;
  if (isOwn(thing, maintainer)) {
    return {
      ignored: `${REMARKS[kind ?? "issueComment"]} of the maintainer or of a bot`,
    };
  }
  if (isBot(comment?.user)) {
    return { ignored: "written by a bot" };
  }
  const number = thing?.number ?? 0;
  if (isMaintainer(comment?.user, maintainer)) {
    return contributionDone(at, number, "replied", found.time);
  }
  if (found.silent === true) {
    return { ignored: "a review that says nothing but its comments" };
  }
  const id = runId(comment?.id);
  if (id === undefined) {
    return { ignored: "a comment without its id" };
  }
  return {
    signal: {
      ...at,
      type: "comment",
      number,
      pull: found.pull,
      title: thing?.title ?? "",
      url: comment?.html_url ?? "",
      author: comment?.user?.login ?? "",
      comment: id,
      ...(kind === undefined ? {} : { kind }),
      ...(found.thread === undefined ? {} : { thread: found.thread }),
      ...said(comment?.body),
      ...dated(found.time),
    },
  };
}
