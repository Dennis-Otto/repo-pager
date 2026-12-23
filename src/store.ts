/**
 * The things that the pager shows, one message of Telegram each, in a topic of
 * their own where the chat has topics, and their state in Workers KV: as little as
 * possible, nothing secret, and a closed thing expires after 30 days.
 */
import type { ReleaseNotes } from "./content.ts";
import { sha256Hex } from "./crypto.ts";
import { limitOf } from "./limits.ts";
import type { Activity, ReviewKind, Severity } from "./rules.ts";
import type { Thread } from "./telegram.ts";
import type { Translation } from "./translations.ts";

/** What broke a run: what a message says of it, so that it needs no visit to its log. */
export interface Broke {
  /** The jobs that failed, as many as a message names. */
  jobs: Job[];
  /** The first error of the first of them, if one says more than an exit code. */
  error?: string;
  /** The change after which it failed first: the title and the commit of a push. */
  change?: Change;
}

/** A change that a push brought, by its title and its commit. */
export interface Change {
  title: string;
  sha: string;
}

/** One part of a bundle, such as a failed check on main or a code-scanning alert. */
export interface Entry {
  key: string;
  label: string;
  url: string;
  /** The run of GitHub Actions that failed, which 🔁 Rerun runs again, if the entry names one. */
  run?: number;
  /** 🔁 Rerun started its failed jobs again; the next failure or pass of the entry ends it. */
  rerun?: true;
  /**
   * The entry asks for an upload that only a person can make, that of the social
   * preview, which no API offers: 🛠 Start fix leaves it out.
   */
  upload?: true;
  /** What broke the run of a release; none for any other entry, and in a record from before it. */
  broke?: Broke;
}

/**
 * A pause of new topics after Telegram refused one: until when the pager asks for
 * none, and how long the pause is, which the next refusal doubles (src/topics.ts).
 */
export interface TopicPause {
  /** In milliseconds since 1970. */
  until: number;
  /** In milliseconds. */
  length: number;
}

/** The topic of the chat that a thing has: its thread, and the name that it shows now. */
export interface Topic {
  thread: number;
  name: string;
}

interface Base {
  /** The short id in the data of the buttons, from the key of the thing. */
  id: string;
  repo: string;
  /** The installation of the GitHub App on the repository. */
  installation: number;
  /** The message of Telegram that shows the thing. */
  messageId: number | null;
  /** The last word of the control repository or of an action, shown below. */
  note: string | null;
  /** When "Later" brings it back, in milliseconds since 1970. */
  snoozedUntil: number | null;
  /**
   * The topic that holds everything about the thing, or null for the main view: a
   * chat without topics, a topic that Telegram refused, and a record from before
   * topics, which has none.
   */
  topic?: Topic | null;
  /**
   * When the thing came or opened again, in milliseconds since 1970, while it is open,
   * for the reminder of what waits for long (src/weekly.ts). None in a record from
   * before it.
   */
  openedAt?: number;
  /**
   * When Telegram first refused to rename the topic to the thing's name, in
   * milliseconds since 1970: the schedule tries again for a day (src/schedule.ts).
   */
  renameRefused?: number;
  /**
   * When the thing went to the control repository, in milliseconds since 1970,
   * while it waits for the answer of that job: any answer ends the wait.
   */
  jobStarted?: number;
  /**
   * jobStarted of the job that waits for a runner of GitHub, once the pager saw that
   * it does (src/waiting.ts): it says so as long as the thing waits for that job.
   */
  waits?: number;
  /**
   * The state that ✖ Ignore closed the thing in, while it is ignored, which ↩️
   * Bring back gives it again (unignored()). A thing ignored before the pager
   * kept it has none.
   */
  ignoredFrom?: Item["state"];
  /**
   * When the thing was done in the topic that it has, in milliseconds since 1970:
   * where the instance sets DONE_TOPIC_HOURS, the schedule deletes that topic, with
   * its messages, once they are over (clearTopics() of src/schedule.ts).
   */
  doneAt?: number;
  /**
   * Its topic went, with every message, while it was done: by 🗑 Delete topic or by
   * the schedule. It shows nothing more while it stays done, and opens a new topic
   * once it opens again (show() of src/pager.ts).
   */
  cleared?: true;
}

/** A discussion of GitHub, which a reply in its thread answers, as the app. */
export interface Discussion {
  /** The id of the discussion in the GraphQL API of GitHub. */
  node: string;
  /** The id of the comment whose thread the reply goes into; none for the discussion itself. */
  comment?: string;
  /**
   * Set when a comment came while the draft of an older one was still being
   * written: that draft is dropped when it comes, and the next one is asked for.
   */
  redraft?: boolean;
}

/**
 * The newest comment of someone else on an issue or a pull request, which the
 * reply answers. A reply to an issue or a pull request is a comment of its own, so
 * the comment is what the draft answers, not where the reply goes.
 */
export interface IssueComment {
  /** The id of the comment in the REST API of GitHub, within its kind. */
  id: number;
  /** A review or a comment in the code of a pull request; none for a comment of its conversation. */
  kind?: ReviewKind;
  /**
   * The newest id of each kind of comment that the thing saw, once it saw more
   * than one kind; until then, `id` of `kind` is the newest. GitHub promises no
   * order of its deliveries, and the ids only grow within a kind.
   */
  seen?: Seen;
  /**
   * When a comment last notified the maintainer, in milliseconds since 1970: the
   * comments that follow within QUIET of src/pager.ts edit the message alone.
   */
  noticed: number;
  /**
   * Set when a comment came while the draft of an older message was still being
   * written: that draft is dropped when it comes, and the next one is asked for.
   */
  redraft?: boolean;
}

/**
 * An issue, a pull request or a discussion that someone other than the maintainer
 * opened, or the newest comment of someone else on one. One that GitHub dealt
 * with itself, such as with a reply of the maintainer there, is done.
 */
export interface Contribution extends Base {
  kind: "contribution";
  state: "new" | "drafting" | "draft" | "sent" | "done" | "ignored";
  number: number;
  pull: boolean;
  title: string;
  /** The issue, the pull request, the discussion or the comment that the reply answers. */
  url: string;
  author: string;
  /**
   * The start of what the issue, the pull request, the discussion or the comment
   * that the reply answers says, as excerpt() of src/content.ts keeps it; none
   * when its text is empty.
   */
  excerpt?: string;
  draft: string | null;
  /** Counts the drafts, so that "Send" posts the one that its message showed. */
  draftVersion: number;
  /**
   * Set once the draft is the maintainer's own, written with ✏️ Edit: no draft of
   * the control repository replaces it, and a new comment on a discussion keeps it.
   */
  ownDraft?: true;
  /** The discussion of a contribution that is one; none for an issue or a pull request. */
  discussion?: Discussion;
  /** The newest comment of someone else on an issue or a pull request; none for a discussion. */
  comment?: IssueComment;
  /**
   * The thing is done, but the maintainer didn't answer the comment that it shows,
   * such as the thanks with which someone closed their issue: ❤️ still does.
   */
  unanswered?: true;
  /**
   * When an activity, such as new commits, or a comment on a discussion last notified
   * the maintainer, in milliseconds since 1970; with the notice of a comment, it mutes
   * what follows within QUIET of src/pager.ts.
   */
  noticed?: number;
  /**
   * When GitHub changed the issue or the pull request with the newest activity of
   * each kind that the thing showed, so that the same event twice changes nothing.
   */
  activities?: Partial<Record<Activity, string>>;
  /**
   * When the newest comment or activity that the thing showed happened on GitHub,
   * in milliseconds since 1970: an end from before it, such as a reply of the
   * maintainer whose event GitHub delivered again, doesn't end the thing. None
   * while GitHub named no such time, and in a record from before it.
   */
  newsAt?: number;
  /**
   * When GitHub changed the title or the text that the thing shows, in milliseconds
   * since 1970, so that an older edit, which GitHub delivers late, changes nothing.
   */
  editedAt?: number;
}

/** The newest id of each kind of comment, by the field of the draft that names it. */
export type Seen = Partial<Record<ReviewKind | "issueComment", number>>;

/**
 * What the reply of a contribution answers, which may wait for the draft of a newer
 * message: its discussion, or the newest comment on its issue or pull request.
 */
export function answering(
  item: Contribution,
): Discussion | IssueComment | undefined {
  return item.discussion ?? item.comment;
}

/**
 * What names the comment of someone else that a contribution shows, or null when it
 * shows the issue, the pull request or the discussion itself.
 */
export function commentOf(item: Contribution): string | null {
  const { comment } = item;
  return (
    item.discussion?.comment ??
    (comment === undefined
      ? null
      : `${comment.kind ?? "issueComment"}:${comment.id}`)
  );
}

/** What fails on the default branch of a repository, bundled. */
export interface Alarm extends Base {
  kind: "alarm";
  state: "open" | "fixing" | "recovered" | "ignored";
  entries: Entry[];
  /**
   * When the bundle last notified the maintainer, as it opened or with the notice
   * of a new entry: the new entries of QUIET of src/pager.ts after it come quietly.
   * None in a record from before it, whose next new entry notifies.
   */
  noticed?: number;
}

/** A job of a run that failed, by its name and the address of its log. */
export interface Job {
  name: string;
  url: string;
  /** Its first step that failed; none when GitHub names none, and in a record from before it. */
  step?: string;
}

/**
 * The failure that notified for the same reason as that of a workflow, which came
 * quietly then (src/together.ts): another workflow of the same push, or the same
 * workflow in another repository.
 */
export interface Along {
  /** The same push broke both; without it, the same workflow fails in both repositories. */
  push: boolean;
  repo: string;
  name: string;
  /** The run of it that failed. */
  url: string;
}

/**
 * A workflow that fails on the default branch of a repository, any workflow but
 * those of a release, which the alarm has: one thing per workflow, which counts
 * the runs that failed since it last passed. The failure of a first attempt waits
 * for its rerun, as the bot of the checks of the blueprint makes one, unseen,
 * until WAIT of src/pager.ts is over: the schedule shows it then, unless a
 * rerun runs or passed.
 */
export interface Workflow extends Base {
  kind: "workflow";
  /**
   * waiting: failed, not shown yet; rerunning: 🔁 Rerun ran its failed jobs again,
   * until that run fails, passes or is cancelled; fixing: 🛠 Start fix gave it to the
   * control repository, until the next failure after its answer or a pass.
   */
  state:
    | "waiting"
    | "failing"
    | "rerunning"
    | "fixing"
    | "recovered"
    | "ignored";
  /** The file of the workflow, such as .github/workflows/docs.yml, which keys the thing. */
  path: string;
  name: string;
  /** The default branch of the repository, which its runs ran on. */
  branch: string;
  /** The newest run of the workflow on the branch that the thing knows, failed or passed. */
  run: number;
  /** The newest attempt of that run that the thing knows. */
  attempt: number;
  /** The address of the attempt that failed last. */
  url: string;
  /** The commit of that run; none in a record from before it. */
  sha?: string;
  /** The first error of the first job that failed in it (src/broken.ts), if one says more than an exit code. */
  error?: string;
  /** The change after which it failed first since it was green: the title and the commit of a push. */
  change?: Change;
  /** The failure that it came with, quietly; none for one that notified itself. */
  along?: Along;
  /**
   * When it was last green after a failure that the maintainer saw, in milliseconds
   * since 1970: one that fails again soon after gets longer to end by itself.
   */
  greenAt?: number;
  /** Set while it waits so long, since it was green a moment ago. */
  relapsed?: true;
  /** The jobs that failed in it, as many as the message names; none when they can't be read. */
  jobs: Job[];
  /** How many runs failed since the workflow last passed. */
  count: number;
  /** When the first of them failed, in milliseconds since 1970. */
  since: number;
  /** When the last of them failed. */
  last: number;
}

/**
 * What the security of a repository needs, bundled: the code-scanning alerts of
 * severity high or critical, and the open alerts of secret scanning.
 */
export interface Alert extends Base {
  kind: "alert";
  state: "open" | "fixing" | "resolved" | "ignored";
  entries: Entry[];
  /**
   * When the bundle last notified the maintainer, as it opened or with the notice
   * of a new entry: the new entries of QUIET of src/pager.ts after it come quietly.
   * None in a record from before it, whose next new entry notifies.
   */
  noticed?: number;
}

/** The check that keeps a release from going out: it failed, also when it ran again. */
export interface Stop {
  /** The head of the release pull request on which it failed. */
  sha: string;
  /** Its runs that failed, which 🔁 Rerun runs again. */
  runs: number[];
  /** The address of the attempt that failed first. */
  url: string;
  /** The jobs that failed, as many as the message names. */
  jobs: Job[];
  /** The first error of the first of them, if one says more than an exit code. */
  error?: string;
  /** Somebody wants the release, so this is what stops it; without it, it only waits. */
  wanted?: true;
}

/** The release pull request of a repository. */
export interface Release extends Base {
  kind: "release";
  /**
   * waits: its checks run once somebody wants it; wanted: it goes out by itself once
   * they are green; stopped: a check that it needs failed, or it is still open hours
   * after it was wanted; fixing: 🛠 Start fix gave that check to the control repository;
   * done: its pull request was closed without a merge.
   */
  state:
    | "waits"
    | "wanted"
    | "stopped"
    | "fixing"
    | "ready"
    | "updating"
    | "merging"
    | "merged"
    | "published"
    | "done"
    | "ignored";
  number: number;
  version: string;
  sha: string;
  url: string;
  /** What the release brings, from the body of its pull request; none when the body has no notes. */
  notes?: ReleaseNotes;
  /** Its notes in the language of the pager, from the control repository (src/translations.ts). */
  translation?: Translation;
  /**
   * The pictures of the visual check of the release pull request, below its message:
   * one message of their own per pull request, which a newer head edits in place.
   * None in a record from before it.
   */
  pictures?: ReleasePictures;
  /**
   * The head whose pictures went into its topic, in a record from before
   * `pictures`: read only, so that such a head doesn't go a second time.
   */
  album?: string;
  /**
   * The topics of the versions before it that were done, such as that of 1.2.0,
   * published, when the release pull request of 1.3.0 came: the record of the
   * repository is the only one that knows them, so it hands them over to the
   * schedule, which deletes each once the hours of DONE_TOPIC_HOURS are over
   * (clearTopics() of src/schedule.ts), and to /clear (src/clear.ts). None in a
   * record from before it.
   */
  formers?: Former[];
  /** When somebody first wanted it, in milliseconds since 1970, until it is out. */
  wantedAt?: number;
  /** The maintainer wanted it with 🚀 Release, so the chat says when it is out. */
  asked?: true;
  /**
   * The pager merges it once its checks are green, since GitHub didn't let the app
   * turn auto-merge on (src/wanted.ts).
   */
  carried?: true;
  /** The head whose checks the pager had started for a release that it carries. */
  started?: string;
  /** What stops it, kept over a new head until it is wanted anew, so that the same failure notifies once. */
  stopped?: Stop;
}

/** The topic of an earlier version of a release, done and due to go. */
export interface Former {
  /** The topic. */
  thread: number;
  /** When its version was done in it, in milliseconds since 1970. */
  doneAt: number;
}

/**
 * When the first topic that a thing knows was done: its own, or one that an
 * earlier version of a release handed over; undefined when none waits.
 */
export function firstDone(item: Item): number | undefined {
  const times = [
    ...(item.doneAt === undefined ? [] : [item.doneAt]),
    ...(item.kind === "release"
      ? (item.formers ?? []).map((former) => former.doneAt)
      : []),
  ];
  return times.length === 0 ? undefined : Math.min(...times);
}

/** A link of a topic to its thing, as a list of Workers KV names it. */
export interface TopicLink {
  /** Its key, by which the list is sorted. */
  key: string;
  /** The topic. */
  thread: number;
  /**
   * When the link expires, in milliseconds since 1970: 30 days after the thing was
   * done in its topic (link() of Store). Null for a link of a thing that was open.
   */
  expires: number | null;
}

/** The message of the pictures of a release pull request, and the album below it. */
export interface ReleasePictures {
  /** The release pull request whose pictures the message shows. */
  number: number;
  /** The head that the message shows. */
  sha: string;
  /** The message of the pictures. */
  message: number;
  /** The head whose album went, at most one per pull request; null while none went. */
  album: string | null;
}

/** A picture of the visual check that looks different, as its report names it. */
export interface Changed {
  /** Its path in the repository, such as screenshots/search.png. */
  path: string;
  status: "changed" | "new" | "deleted";
  /** The share of its pixels that changed, or null when its size changed, or it is new or deleted. */
  share: number | null;
}

/**
 * The pictures of a pull request of the maintainer or of a bot that look different
 * in its visual check, before and after, at its newest head that has any: one
 * message per pull request, which a newer head edits in place, and at most one
 * album below it.
 */
export interface Pictures extends Base {
  kind: "pictures";
  state: "open" | "done" | "ignored";
  number: number;
  title: string;
  /** The pull request. */
  url: string;
  /** The head of the pull request that the message shows. */
  sha: string;
  /**
   * The pictures whose change the eye sees, the largest change first, as many as
   * the message lists; in a record from before the pager told them apart, those
   * that look different.
   */
  changed: Changed[];
  /** How many pictures look different in all; none once the newest head looks as committed. */
  count: number;
  /**
   * How many of them change in a way that the eye sees; none in a record from
   * before the pager told them apart, in which every one counts.
   */
  seen?: number;
  /** The largest share of changed pixels of a picture, if any names one. */
  largest?: number | null;
  /** How many of them the album shows, with its difference, before and after. */
  shown: number;
  /**
   * The head whose album went: one album per pull request at most, so a newer head
   * edits the message alone. None while no album went, and in a record from before.
   */
  album?: string;
  /**
   * The pictures that an album shows at most, as PICTURES set it when the message
   * went: with none, the message says nothing of an album.
   */
  most?: number;
  /**
   * How many of them the artifacts hold the difference of, each changed pixel in red;
   * none in a record from before the pager read the differences.
   */
  differences?: number;
  /** The run of the visual check, whose artifacts have every picture before and after. */
  check: string;
}

/**
 * A private vulnerability report of a repository, which SECURITY.md promises to
 * acknowledge within 7 days and to assess within 14. It is under embargo until it
 * is published: the pager keeps no word of what it says, only its id, its
 * severity and its day, so no summary reaches Telegram, a log or the control
 * repository.
 */
export interface Advisory extends Base {
  kind: "advisory";
  state: "open" | "published" | "done" | "ignored";
  /** The id of the advisory, such as GHSA-4f6x-8m2c-jq7p. */
  ghsa: string;
  url: string;
  severity: Severity | null;
  /** When it was reported, in milliseconds since 1970, from which SECURITY.md counts its days. */
  reported: number;
  /**
   * When the schedule looks whether it still waits in triage on GitHub, and
   * reminds once if it does; none once it looked, or when it came too late for that.
   */
  remindAt?: number;
}

/** A reminder of the pager itself: a token that expires, or what the GitHub App lacks. */
export interface Reminder extends Base {
  kind: "reminder";
  state: "open" | "done";
  text: string;
  /**
   * The token of GitHub that it names, GITHUB_USER_TOKEN of the Worker or
   * PAGER_FIX_TOKEN of the control repository; none for the token of Claude.
   */
  token?: "user" | "fix";
  /**
   * The day that the token expires, such as 2026-12-03, from which its text is
   * made anew whenever the schedule shows it again; none while GitHub refuses
   * the token.
   */
  expires?: string;
  /** Whether it said that the token expired, which it says once, on the day. */
  expired?: true;
  /** It names what the GitHub App lacks (src/app.ts), and no token. */
  app?: true;
}

/**
 * A question of the maintainer's own agents, such as an orchestrator that runs
 * through the night, which the control repository forwards: its options are its
 * buttons, and the one pressed, or a text of the maintainer in its topic, is saved
 * in the control repository, where the agent reads it. The agent may take it back
 * while it is open. Its repository is the control repository.
 */
export interface Decision extends Base {
  kind: "decision";
  state: "open" | "answered" | "withdrawn";
  /** The id that the agent gave the question, which names its answer. */
  ask: string;
  question: string;
  /** Two to four options, in the order of their buttons. */
  options: string[];
  /** The place in options of the one that the maintainer chose, once answered. */
  choice: number | null;
  /** The answer in the maintainer's own words, a text in the topic instead of a button. */
  ownAnswer?: string;
}

/**
 * The report of a run of the maintainer's own agents, which the control repository
 * forwards: no thing that waits for anyone, only the topic that its message opened,
 * which 🗑 Delete topic deletes, and the schedule after DONE_TOPIC_HOURS. It is done
 * from the start and never opens again, so its record expires after 30 days, and
 * the clearing of its topic deletes it (clearTopic() of src/topics.ts). It keeps
 * none of the text of the report: the title is in the name of its topic alone,
 * which Telegram shows anyway. Its repository is the control repository, and it
 * never acts on GitHub, so it has no installation of the app (0).
 */
export interface Report extends Base {
  kind: "report";
  state: "done";
}

/** The longest question of a decision, in characters, which its message shows whole. */
export const MAX_QUESTION = 1000;

/** The longest option of a decision, in characters, which its button shows whole. */
export const MAX_OPTION = 64;

/** The longest answer in the maintainer's own words, in characters, which its message shows whole. */
export const MAX_ANSWER = 1000;

export type Item =
  | Contribution
  | Alarm
  | Workflow
  | Alert
  | Advisory
  | Release
  | Pictures
  | Reminder
  | Decision
  | Report;
export type Kind = Item["kind"];

const CLOSED: ReadonlySet<string> = new Set([
  "sent",
  "ignored",
  "recovered",
  "resolved",
  "published",
  "done",
  "answered",
  "withdrawn",
]);

/** The states in which a job of the control repository runs, and the one before. */
const RUNNING: Partial<Record<string, Item["state"]>> = {
  "contribution:drafting": "new",
  "alarm:fixing": "open",
  "alert:fixing": "open",
  "workflow:fixing": "failing",
  "release:fixing": "stopped",
};

/** The state of a thing before the job of the control repository that runs for it, if one runs. */
export function beforeJob(item: Item): Item["state"] | undefined {
  return RUNNING[`${item.kind}:${item.state}`];
}

/**
 * The state in which each kind of thing is open, for one that was ignored before
 * the pager kept the state that ✖ Ignore closed it in: a reminder, a question of
 * an agent and a report offer no ✖ Ignore, but are named for a complete list.
 */
const OPEN: Readonly<Record<Kind, Item["state"]>> = {
  contribution: "new",
  alarm: "open",
  workflow: "failing",
  alert: "open",
  advisory: "open",
  release: "ready",
  pictures: "open",
  reminder: "open",
  decision: "open",
  report: "done",
};

/**
 * The states that wait for the end of a job or of a rerun, and the state that ↩️
 * Bring back gives in their place: an ignored thing takes no answer of the job and
 * no end of the rerun, so it would wait for nothing. A job that still runs may
 * still answer, and a draft that comes is shown, since a new contribution takes it.
 */
const SETTLED: Partial<Record<string, Item["state"]>> = {
  ...RUNNING,
  "workflow:rerunning": "failing",
};

/** The state that ↩️ Bring back gives an ignored thing: the one that ✖ Ignore closed, settled. */
export function unignored(item: Item): Item["state"] {
  const before = item.ignoredFrom ?? OPEN[item.kind];
  return SETTLED[`${item.kind}:${before}`] ?? before;
}

/** Whether a thing is done with, so that its record may expire. */
export function isClosed(item: Item): boolean {
  return CLOSED.has(item.state);
}

/**
 * Whether a thing is done, as the name of its topic shows: closed, or a release
 * that is merged, whose publishing is left to its workflow.
 */
export function isDone(item: Item): boolean {
  return isClosed(item) || (item.kind === "release" && item.state === "merged");
}

/**
 * Whether the topic of a thing shows it as done, and may go with its messages: the
 * thing is done, or it is a workflow that failed again and waits unseen for its
 * rerun, whose topic still shows the failure before it, which passed.
 */
export function isTopicDone(item: Item): boolean {
  return isDone(item) || (item.kind === "workflow" && item.state === "waiting");
}

/** The id of the thing with this key: short enough for the data of a button. */
export async function itemId(key: string): Promise<string> {
  return `i${(await sha256Hex(key)).slice(0, 15)}`;
}

/**
 * The start of the key of an entry of an alarm for an event of GitHub that the
 * pager failed to handle, which src/deliveries.ts writes.
 */
export const DELIVERY_ENTRY = "delivery:";

/**
 * The start of the key of an entry of the security message of a repository for an
 * alert of secret scanning, whose numbers GitHub counts apart from code scanning.
 */
export const SECRET_ENTRY = "secret:";

/**
 * The key of each kind of thing: one thing per issue, pull request or discussion,
 * whose numbers GitHub counts together, one bundle per repository, one thing per
 * vulnerability report, one thing per workflow of a repository, the pictures of
 * one pull request, one question of an agent per id, and one report of a run per
 * random value, since nothing names a report twice.
 */
export const keys = {
  contribution: (repo: string, number: number) => `c:${repo}#${number}`,
  alarm: (repo: string) => `a:${repo}`,
  workflow: (repo: string, path: string) => `w:${repo}:${path}`,
  alert: (repo: string) => `s:${repo}`,
  advisory: (repo: string, ghsa: string) => `v:${repo}#${ghsa}`,
  release: (repo: string) => `r:${repo}`,
  pictures: (repo: string, number: number) => `p:${repo}#${number}`,
  reminder: (name: string) => `t:${name}`,
  decision: (ask: string) => `d:${ask}`,
  report: (random: string) => `n:${random}`,
  /** When an alert of secret scanning was resolved, a mark of its own, no thing. */
  secretResolved: (repo: string, number: number) => `x:${repo}#${number}`,
};

/**
 * How long the pager remembers that an alert of secret scanning was resolved, in
 * seconds: longer than the schedule asks for an event again (LOOK_BACK of
 * src/deliveries.ts), with the time that a redelivery takes.
 */
export const SECRET_MEMORY = 4 * 60 * 60;

/** How long a link of a done topic lives, and a closed record after its last write, in seconds. */
export const MONTH = 30 * 24 * 60 * 60;

/** The key of the pause of new topics, one for the chat. */
const TOPIC_PAUSE_KEY = "pause:topics";

/**
 * How long Workers KV keeps a pause of new topics, in seconds: a day, so that the
 * next refusal within it doubles the pause, and one after it starts short again.
 */
const TOPIC_PAUSE_MEMORY = 24 * 60 * 60;

/**
 * A text of the maintainer that waits for the answer of the control repository:
 * when it went, and the thread of the chat that it came from, where the answer goes.
 */
export interface Asked {
  since: number;
  thread: Thread;
  /** The schedule gave up on its answer: its 😢 came, and its thread stays for a late answer. */
  late?: true;
}

/** How long a prompt of ✏️ Edit waits for its answer, in seconds: a day. */
const EDIT_PROMPT = 24 * 60 * 60;

/** A text that the maintainer is writing in reply to a prompt of the pager. */
export interface PendingEdit {
  item: string;
  prompt: number;
}

/** What the schedule has to look at, from one list of the records. */
export interface Pending {
  /** The things whose "Later" is over. */
  due: string[];
  /** The things whose job of the control repository went before a time and didn't answer. */
  waiting: string[];
  /** The vulnerability reports whose reminder is due. */
  remind: string[];
  /** The things whose topic Telegram refused to rename. */
  rename: string[];
  /** The things that are done, whose topic is due to go with its messages. */
  clear: string[];
  /**
   * The earliest moment at which one of the things listed is due, those due now
   * included, or null when none waits for a time.
   */
  next: number | null;
}

/** The metadata of the record of a thing, which the list reads. */
interface Marks {
  /** When its "Later" is over. */
  until?: number;
  /** When its job went to the control repository. */
  job?: number;
  /** When the reminder of a vulnerability report is due. */
  remind?: number;
  /** When Telegram first refused to rename its topic. */
  rename?: number;
  /** When it was done in its topic, which goes once the hours of the instance are over. */
  done?: number;
}

/**
 * The labels that pagers up to 0.8.1 gave the entry of the issue of the bot-health
 * bot that asks for an upload of the social preview, before such an entry had its
 * mark, in English and in German: as a bot that fails up to 0.8.0, with the title
 * that the bot gives the issue (PREVIEW_TITLE of the blueprint's bot_health.py),
 * and by what to do in 0.8.1. Each comes from that one issue alone, and they stay
 * as those pagers wrote them, whatever the catalogs say now.
 */
const UPLOAD_LABELS: ReadonlySet<string> = new Set([
  "A bot fails: Upload the new social preview",
  "Ein Bot scheitert: Upload the new social preview",
  "🖼 Upload the new social preview",
  "🖼 Lade die neue Social Preview hoch",
]);

/**
 * A thing as the pager keeps it now. An entry of an alarm that asks for the upload
 * of the social preview, kept before such an entry had its mark, gets the mark by
 * its label, so that the alarm offers no 🛠 Start fix from its next read on; its
 * record keeps the mark from the next write of the thing, and a read alone writes
 * nothing.
 */
function current(item: Item): Item {
  if (item.kind === "alarm") {
    for (const entry of item.entries) {
      if (UPLOAD_LABELS.has(entry.label)) {
        entry.upload = true;
      }
    }
  }
  return item;
}

/** How long a write waits after one of the same key, in milliseconds: a bit more than the second of Workers KV. */
export const BETWEEN_WRITES = 1100;

/** Whether Workers KV refused a write since the last of its key was less than a second ago. */
function isTooFast(error: unknown): boolean {
  return (
    error instanceof Error &&
    /\b429\b/.test(error.message) &&
    limitOf(error) === null
  );
}

/**
 * What the store tells the schedule when it writes a record that waits for a time:
 * that the schedule has something to look at no later than at.
 */
export type Soon = (at: number) => Promise<void>;

export class Store {
  private readonly kv: KVNamespace;
  private readonly soon: Soon;
  /**
   * How long the topic of a done thing stays, in milliseconds, from
   * DONE_TOPIC_HOURS, or null when it stays for good.
   */
  readonly clearAfter: number | null;
  private readonly wait: (milliseconds: number) => Promise<void>;

  constructor(
    kv: KVNamespace,
    soon: Soon,
    clearAfter: number | null,
    wait: (milliseconds: number) => Promise<void>,
  ) {
    this.kv = kv;
    this.soon = soon;
    this.clearAfter = clearAfter;
    this.wait = wait;
  }

  /**
   * One write. Workers KV takes one a second for each key and refuses the next with a
   * 429, such as for a release whose message went and whose notes were sent to be
   * translated in the same second: that one waits for its second and goes again, so
   * that the event doesn't fail and come a second time.
   */
  private async write(
    key: string,
    value: string,
    options: KVNamespacePutOptions = {},
  ): Promise<void> {
    try {
      await this.kv.put(key, value, options);
    } catch (error) {
      if (!isTooFast(error)) {
        throw error;
      }
      await this.wait(BETWEEN_WRITES);
      await this.kv.put(key, value, options);
    }
  }

  async get(id: string): Promise<Item | null> {
    const item = await this.kv.get<Item>(`item:${id}`, "json");
    return item === null ? null : current(item);
  }

  /**
   * Keep a thing, with one write: the time of its "Later", that of its job of the
   * control repository and that of the reminder of a vulnerability report go into
   * the metadata of its record, which the list of pending() reads without a read of
   * each record, and so do the time of a refused rename and the moment at which a
   * done thing was done in its topic.
   */
  async put(item: Item): Promise<void> {
    const options: KVNamespacePutOptions = {};
    const marks: Marks = {};
    if (isClosed(item)) {
      // A done thing waits for nothing but the rename of its topic, with ✅, and
      // the end of that topic.
      options.expirationTtl = MONTH;
    } else {
      if (item.snoozedUntil !== null) {
        marks.until = item.snoozedUntil;
      }
      if (item.jobStarted !== undefined) {
        marks.job = item.jobStarted;
      }
      if (item.kind === "advisory" && item.remindAt !== undefined) {
        marks.remind = item.remindAt;
      }
    }
    if (item.renameRefused !== undefined) {
      marks.rename = item.renameRefused;
    }
    // Only a thing that is done in its topic keeps doneAt (noteDone() of src/topics.ts),
    // and a release the topics of its versions before that wait to go.
    const done = firstDone(item);
    if (done !== undefined) {
      marks.done = done;
    }
    if (Object.keys(marks).length > 0) {
      options.metadata = marks;
    }
    await this.write(`item:${item.id}`, JSON.stringify(item), options);
    const { done: _done, ...timed } = marks;
    const times = Object.values(timed) as number[];
    if (done !== undefined && this.clearAfter !== null) {
      times.push(done + this.clearAfter);
    }
    if (times.length > 0) {
      await this.soon(Math.min(...times));
    }
  }

  /**
   * The ids of the things whose "Later" is over at now, of those whose job of the
   * control repository went before jobsBefore, of the vulnerability reports
   * whose reminder is due at now, of those whose topic Telegram refused to
   * rename, and of the done things whose topic is due to go, page by page of one
   * list: the free plan of KV allows a thousand lists a day, and the schedule runs
   * 96 times.
   */
  async pending(
    now: number,
    jobsBefore: number,
    limit = 1000,
  ): Promise<Pending> {
    const pending: Pending = {
      due: [],
      waiting: [],
      remind: [],
      rename: [],
      clear: [],
      next: null,
    };
    const at = (time: number) => {
      pending.next =
        pending.next === null ? time : Math.min(pending.next, time);
    };
    for await (const { id, marks } of this.records(limit)) {
      const { until, job, remind, rename, done } = marks;
      if (until !== undefined) {
        at(until);
        if (until <= now) {
          pending.due.push(id);
        }
      }
      if (job !== undefined) {
        // A job is due once it went before jobsBefore, as long before now.
        at(job + now - jobsBefore);
        if (job < jobsBefore) {
          pending.waiting.push(id);
        }
      }
      if (remind !== undefined) {
        at(remind);
        if (remind <= now) {
          pending.remind.push(id);
        }
      }
      if (rename !== undefined) {
        at(now);
        pending.rename.push(id);
      }
      // Without DONE_TOPIC_HOURS, the topic of a done thing stays for good.
      if (done !== undefined && this.clearAfter !== null) {
        at(done + this.clearAfter);
        if (done + this.clearAfter <= now) {
          pending.clear.push(id);
        }
      }
    }
    return pending;
  }

  /**
   * The ids of the things that may still be open, page by page of one list: the
   * record of a closed thing expires, as put() keeps it, so a record with a time
   * of expiration is left out without a read of it. Only the record says whether
   * the thing offers a button.
   */
  async unclosed(limit = 1000): Promise<string[]> {
    const ids: string[] = [];
    for await (const { id, expires } of this.records(limit)) {
      if (!expires) {
        ids.push(id);
      }
    }
    return ids;
  }

  /**
   * The ids of the things that were done in a topic that they still have, or of
   * releases whose earlier versions were, the longest ago first, with one list and
   * no read. Only the record says whether that still holds.
   */
  async done(): Promise<string[]> {
    const done: { id: string; since: number }[] = [];
    for await (const { id, marks } of this.records()) {
      if (marks.done !== undefined) {
        done.push({ id, since: marks.done });
      }
    }
    return done.sort((a, b) => a.since - b.since).map(({ id }) => id);
  }

  /**
   * Each record of a thing as the list of Workers KV names it, without a read of it,
   * page by page of limit records.
   */
  private async *records(
    limit = 1000,
  ): AsyncGenerator<{ id: string; marks: Marks; expires: boolean }> {
    let cursor: string | null = null;
    do {
      const listed: KVNamespaceListResult<Marks> = await this.kv.list({
        prefix: "item:",
        limit,
        ...(cursor === null ? {} : { cursor }),
      });
      for (const key of listed.keys) {
        yield {
          id: key.name.slice("item:".length),
          marks: key.metadata ?? {},
          expires: key.expiration !== undefined,
        };
      }
      cursor = listed.list_complete ? null : listed.cursor;
    } while (cursor !== null);
  }

  /**
   * The texts of the maintainer that went to the control repository and wait for
   * its answer: the id of each message, when it went and its thread. One record for
   * them all, which the schedule reads once per run, and a write only when one comes
   * or goes. A text kept before the pager knew threads has only its time, and its
   * answer goes into the main view, as it did then.
   */
  private async asked(): Promise<Record<string, Asked>> {
    const kept =
      (await this.kv.get<Record<string, number | Asked>>("asked", "json")) ??
      {};
    return Object.fromEntries(
      Object.entries(kept).map(([message, asked]) => [
        message,
        typeof asked === "number" ? { since: asked, thread: null } : asked,
      ]),
    );
  }

  /** Keep a text of the maintainer that waits for the answer of the control repository. */
  async ask(
    message: number,
    now: number,
    thread: Thread = null,
  ): Promise<void> {
    const asked = await this.asked();
    asked[message] = { since: now, thread };
    await this.write("asked", JSON.stringify(asked));
    await this.soon(now);
  }

  /** The texts that wait for their answer since before a time, other than those given up on. */
  async waiting(before: number): Promise<number[]> {
    return Object.entries(await this.asked())
      .filter(([, asked]) => asked.late === undefined && asked.since < before)
      .map(([message]) => Number(message));
  }

  /**
   * Give up on the texts whose answer didn't come in time, those that went before
   * before: they wait no longer, but keep their thread for an answer that comes
   * late, until they went before forget, when the pager forgets them. Each that
   * it gives up on goes to giving first, which may fail, and then the text waits
   * as before. One read, and a write only when one changes. Returns when the
   * earliest of the rest went, of those that wait and of those given up on, each
   * null when none is left.
   */
  async overdue(
    before: number,
    forget: number,
    giving: (message: number) => Promise<void>,
  ): Promise<{ waiting: number | null; kept: number | null }> {
    const asked = await this.asked();
    const late: number[] = [];
    let changed = false;
    for (const [message, entry] of Object.entries(asked)) {
      if (entry.late !== undefined && entry.since < forget) {
        delete asked[message];
        changed = true;
      } else if (entry.late === undefined && entry.since < before) {
        late.push(Number(message));
      }
    }
    for (const message of late) {
      await giving(message);
      asked[message] = { ...(asked[message] as Asked), late: true };
      changed = true;
    }
    if (changed) {
      await this.keepAsked(asked);
    }
    const since = (wanted: boolean) => {
      const times = Object.values(asked)
        .filter((entry) => (entry.late !== undefined) === wanted)
        .map((entry) => entry.since);
      return times.length === 0 ? null : Math.min(...times);
    };
    return { waiting: since(false), kept: since(true) };
  }

  /** Write the record of the texts that wait, or delete it when none is left. */
  private async keepAsked(asked: Record<string, Asked>): Promise<void> {
    if (Object.keys(asked).length === 0) {
      await this.kv.delete("asked");
    } else {
      await this.write("asked", JSON.stringify(asked));
    }
  }

  /**
   * The thread that the answer to a text of the maintainer goes into: the one that
   * the text came from, also when its answer is late, or null for the main view.
   */
  async thread(message: number): Promise<Thread> {
    return (await this.asked())[message]?.thread ?? null;
  }

  /** Forget the texts that got their answer; a write only when one waited. */
  async settle(messages: number[]): Promise<void> {
    const asked = await this.asked();
    const left = Object.entries(asked).filter(
      ([message]) => !messages.includes(Number(message)),
    );
    if (left.length !== Object.keys(asked).length) {
      await this.keepAsked(Object.fromEntries(left));
    }
  }

  /**
   * Keep which thing a topic of the chat belongs to, so that a text in it goes with
   * that thing: one write when the topic opens and one when it is renamed. Once its
   * thing is done, the link expires after 30 days, as the record of a closed thing
   * does.
   */
  async link(thread: number, id: string, done: boolean): Promise<void> {
    await this.write(
      `topic:${thread}`,
      id,
      done ? { expirationTtl: MONTH } : {},
    );
  }

  /**
   * The thing whose topic a thread is, or null: for a topic that the maintainer
   * opened, and for one whose thing is gone or has another topic now, such as the
   * release of a repository that moved on to its next version.
   */
  async byTopic(thread: number): Promise<Item | null> {
    const id = await this.linked(thread);
    const item = id === null ? null : await this.get(id);
    return item?.topic?.thread === thread ? item : null;
  }

  /** The id of the thing that a topic was linked to last, or null for none, with one read. */
  async linked(thread: number): Promise<string | null> {
    return this.kv.get(`topic:${thread}`);
  }

  /**
   * One page of the links of the topics, in the order of their keys, with one list
   * and no read: from the start, or from where the cursor of the page before ends.
   * Returns the cursor of the next page, or null when this one was the last.
   */
  async topicLinks(
    cursor: string | null,
    limit: number,
  ): Promise<{ links: TopicLink[]; cursor: string | null }> {
    const listed = await this.kv.list({
      prefix: "topic:",
      limit,
      ...(cursor === null ? {} : { cursor }),
    });
    return {
      links: listed.keys.map((key) => ({
        key: key.name,
        thread: Number(key.name.slice("topic:".length)),
        expires: key.expiration === undefined ? null : key.expiration * 1000,
      })),
      cursor: listed.list_complete ? null : listed.cursor,
    };
  }

  /** The pause of new topics after Telegram refused one, or null when there is none. */
  async topicPause(): Promise<TopicPause | null> {
    return this.kv.get<TopicPause>(TOPIC_PAUSE_KEY, "json");
  }

  /** Pause new topics, after Telegram refused one. */
  async pauseTopics(pause: TopicPause): Promise<void> {
    await this.write(TOPIC_PAUSE_KEY, JSON.stringify(pause), {
      expirationTtl: TOPIC_PAUSE_MEMORY,
    });
  }

  /** End the pause of new topics, once Telegram opened one again. */
  async resumeTopics(): Promise<void> {
    await this.kv.delete(TOPIC_PAUSE_KEY);
  }

  /** Remember when an alert of secret scanning was resolved: its number and that time, nothing else. */
  async resolveSecret(
    repo: string,
    number: number,
    time: number,
  ): Promise<void> {
    await this.write(keys.secretResolved(repo, number), String(time), {
      expirationTtl: SECRET_MEMORY,
    });
  }

  /** When an alert of secret scanning was resolved, within SECRET_MEMORY, or null. */
  async secretResolvedAt(repo: string, number: number): Promise<number | null> {
    const kept = await this.kv.get(keys.secretResolved(repo, number));
    return kept === null ? null : Number(kept);
  }

  /**
   * The draft whose new text a prompt of ✏️ Edit waits for, by the message id of that
   * prompt, or null. Each prompt has a key of its own, so that a press on ✏️ Edit
   * of another draft, or of the same one again, leaves the earlier prompt working.
   */
  async pendingEdit(prompt: number): Promise<PendingEdit | null> {
    return this.kv.get<PendingEdit>(`edit:${prompt}`, "json");
  }

  /** Keep a prompt of ✏️ Edit for a day, the time a maintainer has to answer it. */
  async setPendingEdit(edit: PendingEdit): Promise<void> {
    await this.write(`edit:${edit.prompt}`, JSON.stringify(edit), {
      expirationTtl: EDIT_PROMPT,
    });
  }

  /**
   * Forget a thing for good, with one delete: a report of a run, whose topic
   * went, which can never open again (clearTopic() of src/topics.ts).
   */
  async forget(id: string): Promise<void> {
    await this.kv.delete(`item:${id}`);
  }

  /** Forget a prompt of ✏️ Edit once its answer came. */
  async clearPendingEdit(prompt: number): Promise<void> {
    await this.kv.delete(`edit:${prompt}`);
  }
}
