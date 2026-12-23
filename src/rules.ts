/**
 * What counts: the one place that decides which event of GitHub needs the
 * maintainer, and as what. Everything else of the pager acts on the signals that
 * these rules return, and docs/how-it-works.md lists the same rules in words.
 *
 * Everything that an issue, a pull request or a discussion says is data: these
 * rules read the kind of an event, its author, its branch and its state, and pass
 * titles and the start of a text on only to be shown, escaped. What they hand on to be read, such as the label of an entry
 * or why a release may not merge, is a phrase of src/texts.ts without a language:
 * the pager words it in the language of its settings.
 */
import {
  discussion,
  issueComment,
  issues,
  pullRequest,
  review,
  reviewComment,
} from "./rules-contributions.ts";
import { checkRun, checkSuite } from "./rules-runs.ts";
import {
  type Account,
  type Outcome,
  type Payload,
  SEVERITIES,
  type Severity,
  type Where,
} from "./signals.ts";
import { SECRET_ENTRY } from "./store.ts";
import type { Phrase } from "./texts.ts";

/** The conclusions of a check or a workflow that count as a failure. */
export const FAILED = new Set(["failure", "timed_out", "startup_failure"]);

/** The conclusions after which a failure counts as over. */
export const PASSED = new Set(["success", "neutral", "skipped"]);

/**
 * The workflows of a release of the blueprint, whose failure is an alarm. Only a
 * workflow that an event starts ends in a run of its own: the build of a release,
 * build-release.yml, is a reusable workflow that release.yml calls, so it fails as
 * the run of release.yml, and no workflow_run ever names it.
 */
export const RELEASE_WORKFLOWS = new Set([
  ".github/workflows/release.yml",
  ".github/workflows/verify-release.yml",
]);

/**
 * The visual check of a repository of the blueprint, whose artifact holds each
 * picture that looks different, before and after.
 */
export const VISUAL_WORKFLOW = ".github/workflows/visual.yml";

/** The label of the issues of the bot-health bot about a bot that fails on main. */
export const BOT_FAILURE = "bot-failure";

/**
 * The key in the marker of the one issue of the bot-health bot that fails nothing,
 * though it has the label bot-failure too: it asks for an upload of the social
 * preview, which no API offers (decision 0132 of the blueprint).
 */
export const SOCIAL_PREVIEW = "social-preview";

/** The severities of a code-scanning alert that page the maintainer. */
export const SEVERE = new Set(["high", "critical"]);

/**
 * The id of a security advisory of GitHub, such as GHSA-4f6x-8m2c-jq7p: four
 * letters and three groups of four, which nothing else can pass for.
 */
const GHSA = /^GHSA(?:-[0-9a-z]{4}){3}$/;

/**
 * The actions of secret scanning that put an alert into the security message of
 * its repository: found, found again, or found in public as well.
 */
const SECRET_OPENS: ReadonlySet<string> = new Set([
  "created",
  "reopened",
  "publicly_leaked",
]);

/** The branches of release-please, whose pull requests are releases. */
export const RELEASE_BRANCH = "release-please--";

/**
 * The app of GitHub Actions, as a check suite names it. Each run of a workflow is
 * one check suite of this app, and the one event of its end tells the pager of
 * the run: a run brings three events of its own and two for each of its jobs,
 * and the free plan of Cloudflare takes 100,000 requests a day (docs/costs.md).
 */
export const ACTIONS_APP = "github-actions";

/** Whether an account is a bot: GitHub's type, or the suffix of an app's login. */
export function isBot(account: Account | undefined): boolean {
  return account?.type === "Bot" || (account?.login ?? "").endsWith("[bot]");
}

/** Whether an account is the maintainer, whose logins GitHub compares without case. */
export function isMaintainer(
  account: Account | undefined,
  maintainer: string,
): boolean {
  return (account?.login ?? "").toLowerCase() === maintainer.toLowerCase();
}

/** Whether a check, by its name, is one that the rules of the branch require. */
export function isRequired(name: string, required: readonly string[]): boolean {
  return required.includes(name);
}

/** The version of a release pull request by its title, such as "chore: release 1.2.3". */
export function releaseVersion(title: string): string | null {
  return /^chore(?:\([^)]*\))?: release (\S+)$/.exec(title)?.[1] ?? null;
}

/** The parts of a pull request that decide whether a release may merge, or whose pictures count. */
export interface PullRequestState {
  state?: string;
  title?: string;
  mergeable_state?: string;
  draft?: boolean;
  user?: Account;
  head?: { ref?: string; sha?: string; repo?: { full_name?: string } | null };
  base?: { ref?: string; repo?: { full_name?: string } };
  /** The auto-merge that GitHub keeps for it, such as a bot's own, or null without one. */
  auto_merge?: object | null;
}

/**
 * Why the pictures of a visual check of a pull request don't count, or null when
 * they do: it is open, still at the head that the check rendered, from a branch of
 * the repository itself, and of the maintainer or of a bot that waits for the
 * maintainer. What someone else's pull request renders is theirs, so it never
 * reaches the chat. A bot's pull request that GitHub merges by itself, with the
 * auto-merge that Renovate, Dependabot and the blueprint bot turn on when their
 * checks may decide, waits for no decision of the maintainer: its pictures stay in
 * the report of its check.
 */
export function picturesBlocker(
  pull: PullRequestState,
  repo: string,
  sha: string,
  maintainer: string,
): string | null {
  if (pull.state !== "open") {
    return "it isn't open";
  }
  if (pull.head?.sha !== sha) {
    return "it moved on to another head";
  }
  if (pull.head?.repo?.full_name !== repo) {
    return "it comes from a fork";
  }
  if (isMaintainer(pull.user, maintainer)) {
    return null;
  }
  if (!isBot(pull.user)) {
    return "someone else opened it";
  }
  if ((pull.auto_merge ?? null) !== null) {
    return "a bot's that merges by itself";
  }
  return null;
}

/**
 * Why a release pull request may not merge yet, or null when it may: it is open,
 * from a branch of release-please of the repository itself into the default branch,
 * not a draft, and GitHub calls it clean, so every required check passed and the
 * branch is up to date; the states that say something else than a check have words
 * of their own. A fork may name its branch like release-please, but what it
 * holds is someone else's code, never a release.
 */
export function releaseBlocker(
  pull: PullRequestState,
  defaultBranch: string,
): Phrase | null {
  if (pull.state !== "open") {
    return { key: "blocker.closed" };
  }
  if (!(pull.head?.ref ?? "").startsWith(RELEASE_BRANCH)) {
    return { key: "blocker.branch" };
  }
  if (pull.head?.repo?.full_name !== pull.base?.repo?.full_name) {
    return { key: "blocker.fork" };
  }
  if (pull.base?.ref !== defaultBranch) {
    return { key: "blocker.base", values: { branch: defaultBranch } };
  }
  if (releaseVersion(pull.title ?? "") === null) {
    return { key: "blocker.title" };
  }
  if (pull.draft === true) {
    return { key: "blocker.draft" };
  }
  const state = pull.mergeable_state ?? "unknown";
  switch (state) {
    case "clean":
      return null;
    case "behind":
      return { key: "blocker.behind", values: { branch: defaultBranch } };
    case "dirty":
      return { key: "blocker.conflict", values: { branch: defaultBranch } };
    case "unknown":
      return { key: "blocker.unknown" };
    default:
      return { key: "blocker.checks", values: { state } };
  }
}

/**
 * Whether the pager serves the repositories of an account: the maintainer's own,
 * and those of the further owners of OWNERS, such as an organization; GitHub
 * compares logins without case.
 */
export function isServed(
  account: Account | undefined,
  maintainer: string,
  owners: readonly string[],
): boolean {
  return [maintainer, ...owners].some((owner) => isMaintainer(account, owner));
}

/**
 * The repository and installation of an event, or why the pager doesn't serve it.
 * Whose repository it is decides only this; who counts as the maintainer stays
 * MAINTAINER_LOGIN alone, also in a repository of an organization.
 */
function where(
  payload: Payload,
  maintainer: string,
  owners: readonly string[],
): Where | string {
  const repo = payload.repository?.full_name;
  const installation = payload.installation?.id;
  if (repo === undefined || installation === undefined) {
    return "no repository or installation";
  }
  if (!isServed(payload.repository?.owner, maintainer, owners)) {
    return "a repository of another owner";
  }
  return { repo, installation };
}

function codeScanning(payload: Payload, at: Where): Outcome {
  const alert = payload.alert;
  const key = `alert:${alert?.number ?? 0}`;
  const defaultRef = `refs/heads/${payload.repository?.default_branch ?? ""}`;
  const action = payload.action ?? "";
  // What a person does to an alert comes with an empty ref, as GitHub sends it: a
  // dismissal closes the alert on every branch, and a reopened one counts where
  // it was last seen.
  const ref = action.endsWith("_by_user")
    ? (alert?.most_recent_instance?.ref ?? defaultRef)
    : payload.ref;
  if (action !== "closed_by_user" && ref !== defaultRef) {
    return { ignored: "an alert of another branch" };
  }
  if (["fixed", "closed_by_user", "auto_dismissed"].includes(action)) {
    return { signal: { ...at, type: "alert-closed", key } };
  }
  // An alert that code scanning found first in a pull request was created on the
  // ref of that pull request; once it reaches the default branch, by the merge,
  // GitHub sends appeared_in_branch rather than a second created.
  if (
    !["created", "appeared_in_branch", "reopened", "reopened_by_user"].includes(
      action,
    )
  ) {
    return { ignored: `an alert ${action}` };
  }
  // A person's dismissal holds on every branch, also one the alert reaches later.
  if (alert?.state === "dismissed") {
    return { ignored: "a dismissed alert" };
  }
  const severity = alert?.rule?.security_severity_level ?? "";
  if (!SEVERE.has(severity)) {
    return { ignored: `an alert of severity ${severity || "none"}` };
  }
  const path = alert?.most_recent_instance?.location?.path;
  const what = alert?.rule?.description ?? alert?.rule?.id ?? "";
  return {
    signal: {
      ...at,
      type: "alert-open",
      key,
      label:
        path === undefined
          ? { key: "entry.alert", values: { severity, what } }
          : { key: "entry.alertAt", values: { severity, what, path } },
      url: alert?.html_url ?? "",
    },
  };
}

/**
 * An alert of secret scanning, which comes on any branch: an entry of the security
 * message of its repository while it is open, named by the kind of its secret.
 */
function secretScanning(payload: Payload, at: Where): Outcome {
  const alert = payload.alert;
  const number = alert?.number ?? 0;
  const key = `${SECRET_ENTRY}${number}`;
  const action = payload.action ?? "";
  if (action === "resolved") {
    return {
      signal: {
        ...at,
        type: "secret-closed",
        key,
        number,
        time: timeOf(alert?.resolved_at) ?? timeOf(alert?.updated_at),
      },
    };
  }
  if (!SECRET_OPENS.has(action)) {
    return { ignored: `a secret alert ${action}` };
  }
  // GitHub also tells of a secret found in public whose alert was resolved, such
  // as one that was revoked: it needs nothing more.
  if ((alert?.resolution ?? null) !== null) {
    return { ignored: "a secret alert that was resolved" };
  }
  return {
    signal: {
      ...at,
      type: "secret-open",
      key,
      number,
      what: alert?.secret_type_display_name || (alert?.secret_type ?? ""),
      leaked: action === "publicly_leaked" || alert?.publicly_leaked === true,
      url: alert?.html_url ?? "",
      time: timeOf(alert?.updated_at) ?? timeOf(alert?.created_at),
    },
  };
}

/** A severity that GitHub knows, or null for none or any other. */
function severityOf(value: string | null | undefined): Severity | null {
  return SEVERITIES.find((each) => each === value) ?? null;
}

/** A time of GitHub in milliseconds since 1970, or null where it names none. */
export function timeOf(value: string | null | undefined): number | null {
  const time = Date.parse(value ?? "");
  return Number.isNaN(time) ? null : time;
}

/**
 * A private vulnerability report, and the advisory that GitHub publishes: the
 * report is a thing of its own, under embargo, and its publication ticks it.
 */
function advisory(payload: Payload, at: Where): Outcome {
  const report = payload.repository_advisory;
  const ghsa = report?.ghsa_id ?? "";
  if (!GHSA.test(ghsa)) {
    return { ignored: "an advisory without its id" };
  }
  if (payload.action === "published") {
    return { signal: { ...at, type: "advisory-published", ghsa } };
  }
  if (payload.action !== "reported") {
    return { ignored: `an advisory ${payload.action}` };
  }
  return {
    signal: {
      ...at,
      type: "advisory",
      ghsa,
      url: `https://github.com/${at.repo}/security/advisories/${ghsa}`,
      severity: severityOf(report?.severity),
      reported: timeOf(report?.created_at),
    },
  };
}

export function release(payload: Payload, at: Where): Outcome {
  const published = payload.release;
  if (payload.action !== "published" || published?.prerelease === true) {
    return { ignored: `a release ${payload.action}` };
  }
  const time = timeOf(published?.published_at);
  return {
    signal: {
      ...at,
      type: "release-published",
      tag: published?.tag_name ?? "",
      ...(time === null ? {} : { published: time }),
    },
  };
}

/**
 * What an event of GitHub means for the maintainer: a signal, or why it means
 * nothing. The pager serves the repositories of the maintainer and of the further
 * owners of OWNERS, none by default.
 */
export function classify(
  event: string,
  payload: Payload,
  maintainer: string,
  owners: readonly string[] = [],
): Outcome {
  const at = where(payload, maintainer, owners);
  if (typeof at === "string") {
    return { ignored: at };
  }
  switch (event) {
    case "issues":
      return issues(payload, at, maintainer);
    case "pull_request":
      return pullRequest(payload, at, maintainer);
    case "discussion":
      return discussion(payload, at, maintainer, null);
    case "discussion_comment":
      return discussion(payload, at, maintainer, payload.comment);
    case "issue_comment":
      return issueComment(payload, at, maintainer);
    case "pull_request_review":
      return review(payload, at, maintainer);
    case "pull_request_review_comment":
      return reviewComment(payload, at, maintainer);
    case "check_run":
      return checkRun(payload, at);
    case "check_suite":
      return checkSuite(payload, at);
    case "code_scanning_alert":
      return codeScanning(payload, at);
    case "secret_scanning_alert":
      return secretScanning(payload, at);
    case "repository_advisory":
      return advisory(payload, at);
    case "release":
      return release(payload, at);
    default:
      return { ignored: `the event ${event}` };
  }
}
