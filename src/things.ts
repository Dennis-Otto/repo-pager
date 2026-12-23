/**
 * The things that the pager shows, as src/store.ts keeps them: as little as possible, and
 * nothing secret. Their states, which of them are done, and what each state was before.
 */
import type { ReleaseNotes } from "./content.ts";
import type { Activity, ReviewKind, Severity } from "./signals.ts";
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
 * reply answers. A reply to one in the code goes into its thread; any other is a
 * comment of its own on the issue or the pull request.
 */
export interface IssueComment {
  /** The id of the comment in the REST API of GitHub, within its kind. */
  id: number;
  /** A review or a comment in the code of a pull request; none for a comment of its conversation. */
  kind?: ReviewKind;
  /**
   * The first comment of the thread in the code that it replies in, which a reply names;
   * none for that one itself.
   */
  thread?: number;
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
   * The comment that the job asked for last drafts for, as commentOf() names it, so
   * that a comment whose event GitHub delivers again doesn't ask for a second one.
   */
  askedFor?: string;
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
 * until WAIT of src/workflows.ts is over: the schedule shows it then, unless a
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
  /**
   * What the GitHub App lacked when it came, each in a few words that src/app.ts
   * compares; none in one from before the pager kept it.
   */
  lacks?: string[];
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
