import type { Phrase } from "./texts.ts";

/** The severities that a reporter or the maintainer may give a vulnerability report. */
export const SEVERITIES = ["critical", "high", "medium", "low"] as const;

export type Severity = (typeof SEVERITIES)[number];

export interface Account {
  login?: string;
  type?: string;
}

/** The parts of a payload of GitHub that the rules read. */
export interface Payload {
  action?: string;
  installation?: { id?: number };
  repository?: {
    full_name?: string;
    default_branch?: string;
    owner?: Account;
  };
  sender?: Account;
  issue?: {
    number?: number;
    title?: string;
    body?: string | null;
    state?: string;
    html_url?: string;
    user?: Account;
    labels?: { name?: string }[];
    pull_request?: unknown;
    /** When the issue was opened. */
    created_at?: string;
    /** When the issue last changed, such as by the reopen of its event. */
    updated_at?: string;
    /** When the issue was closed, or null while it is open. */
    closed_at?: string | null;
  };
  pull_request?: {
    number?: number;
    title?: string;
    body?: string | null;
    html_url?: string;
    user?: Account;
    merged?: boolean;
    /** When the pull request was opened. */
    created_at?: string;
    /** When the pull request last changed, such as by the push or the reopen of its event. */
    updated_at?: string;
    /** When the pull request was closed or merged, or null while it is open. */
    closed_at?: string | null;
    head?: { ref?: string; sha?: string; repo?: { full_name?: string } | null };
  };
  check_run?: {
    name?: string;
    conclusion?: string | null;
    html_url?: string;
    check_suite?: { head_branch?: string | null };
  };
  check_suite?: {
    /** The id of the suite, which a run of GitHub Actions names as its check_suite_id. */
    id?: unknown;
    head_branch?: string | null;
    head_sha?: string;
    conclusion?: string | null;
    /** The app whose checks the suite holds, such as github-actions for a run of a workflow. */
    app?: { slug?: string } | null;
    pull_requests?: { number?: number; head?: { sha?: string } }[];
  };
  workflow_run?: {
    id?: unknown;
    name?: string;
    path?: string;
    event?: string;
    conclusion?: string | null;
    html_url?: string;
    head_branch?: string | null;
    head_sha?: string;
    /** The commit of the run, whose first line is the title of the change. */
    head_commit?: { message?: string } | null;
    run_attempt?: unknown;
    /** The repository whose code the run ran: another one for a pull request of a fork. */
    head_repository?: { full_name?: string } | null;
    /** The pull requests of the repository itself whose head the run ran on; none of a fork. */
    pull_requests?: { number?: number; head?: { sha?: string } }[];
  };
  /**
   * The alert of a code_scanning_alert or a secret_scanning_alert event. Secret
   * scanning names the kind of its secret; the rules read nothing else of it,
   * and never the secret, which its webhook doesn't carry.
   */
  alert?: {
    number?: number;
    html_url?: string;
    /** The kind of secret of an alert of secret scanning, such as mailchimp_api_key. */
    secret_type?: string;
    /** Its name in words, such as Mailchimp API Key. */
    secret_type_display_name?: string | null;
    /** How the alert of secret scanning was resolved; null while it is open. */
    resolution?: string | null;
    /** Whether secret scanning found the secret in public as well. */
    publicly_leaked?: boolean | null;
    /** When the alert of secret scanning was found, changed last, and resolved. */
    created_at?: string;
    updated_at?: string | null;
    resolved_at?: string | null;
    /** Whether the alert of code scanning is open, dismissed or fixed. */
    state?: string;
    rule?: {
      id?: string;
      description?: string;
      security_severity_level?: string | null;
    };
    most_recent_instance?: { ref?: string; location?: { path?: string } };
  };
  ref?: string;
  release?: { tag_name?: string; prerelease?: boolean; published_at?: string };
  /**
   * The security advisory of a repository_advisory event: a private vulnerability
   * report or a published advisory. Its summary and description are under embargo
   * until it is published: the rules read only its id, its severity and its day.
   */
  repository_advisory?: {
    ghsa_id?: string;
    severity?: string | null;
    created_at?: string | null;
  };
  discussion?: {
    number?: number;
    title?: string;
    body?: string | null;
    html_url?: string;
    /** The id of the discussion in the GraphQL API of GitHub, which a reply names. */
    node_id?: string;
    user?: Account;
    /** The address of the answer of a discussion of Q&A, once someone chose one. */
    answer_html_url?: string | null;
    /** When that answer was chosen. */
    answer_chosen_at?: string | null;
    /** When the discussion last changed, such as by the edit of its event. */
    updated_at?: string;
    /** When it was opened. */
    created_at?: string;
  };
  /** The comment that was marked as the answer, of a discussion event of the action answered. */
  answer?: { node_id?: string };
  /** The comment of a discussion_comment, an issue_comment or a pull_request_review_comment event. */
  comment?: {
    /** The id of an issue comment, or of a review comment, in the REST API of GitHub. */
    id?: number;
    node_id?: string;
    html_url?: string;
    body?: string | null;
    user?: Account;
    created_at?: string;
    /** When its text last changed. */
    updated_at?: string;
    /** The first comment of its thread, for a reply in the code of a pull request. */
    in_reply_to_id?: number;
  };
  /** The review of a pull_request_review event. */
  review?: {
    /** The id of the review in the REST API of GitHub. */
    id?: number;
    html_url?: string;
    body?: string | null;
    user?: Account;
    /** What the review says of the pull request: commented, approved or changes_requested. */
    state?: string;
    submitted_at?: string | null;
  };
}

/** The repository of an event and the installation of the app on it. */
export interface Where {
  repo: string;
  installation: number;
}

/**
 * What fails: an entry of the alarm, the run of GitHub Actions that it names, if
 * any, and whether it asks for an upload that only a person can make.
 */
export interface Failure {
  key: string;
  label: Phrase;
  url: string;
  run?: number;
  upload?: true;
}

/**
 * A signal that the pager may give a moment first, since what it says mostly ends by
 * itself (src/patience.ts); waited, once that moment is over.
 */
interface Patient {
  waited?: true;
}

/** The start of what an issue, a pull request, a discussion or a comment says, if anything. */
export interface Said {
  excerpt?: string;
}

/**
 * When GitHub says that something happened, in milliseconds since 1970: none when
 * it doesn't say. GitHub promises no order of its deliveries, and the schedule has
 * an event delivered again whose answer failed, so the pager tells by it what came
 * before the news that a thing shows.
 */
export interface Dated {
  time?: number;
}

export type Signal = Where &
  (
    | ({
        type: "contribution";
        number: number;
        pull: boolean;
        title: string;
        url: string;
        author: string;
      } & Said &
        Dated)
    | ({
        type: "discussion";
        number: number;
        title: string;
        /** The discussion, or the comment that the reply answers. */
        url: string;
        author: string;
        /** The id of the discussion in the GraphQL API of GitHub. */
        node: string;
        /** The id of the comment that the reply answers; none for the discussion itself. */
        comment?: string;
        /** Its question has an answer already, so the comment may only say thank you. */
        answered?: true;
      } & Said &
        Dated)
    | ({
        type: "discussion-done";
        number: number;
        /** Why it needs no reply of the pager any more, as GitHub saw it. */
        reason: DiscussionEnd;
        /** The comment that was marked as the answer. */
        answer?: string;
        /** The maintainer marked it, who has seen what the discussion says then. */
        own?: true;
      } & Dated)
    | ({
        type: "comment";
        number: number;
        pull: boolean;
        title: string;
        /** The comment, which the reply answers. */
        url: string;
        author: string;
        /** The id of the comment in the REST API of GitHub, within its kind. */
        comment: number;
        /** A review or a comment in the code of a pull request; none for a comment of the conversation. */
        kind?: ReviewKind;
        /** The first comment of the thread in the code that this one replies in; none for the first itself. */
        thread?: number;
      } & Said &
        Dated)
    | ({
        type: "activity";
        number: number;
        pull: boolean;
        title: string;
        /** The issue or the pull request. */
        url: string;
        /** Who opened it, for a thing that the pager doesn't know yet. */
        author: string;
        /** Who did it. */
        by: string;
        what: Activity;
        /** When GitHub changed the issue or the pull request with it, which knows its event again; none when GitHub doesn't say. */
        changed?: string;
      } & Said)
    | ({
        type: "edited";
        /** The issue, the pull request or the discussion whose title or text changed. */
        number: number;
        title: string;
        /** The comment on it whose text changed, as commentOf() names it; none for the thing itself. */
        of?: string;
      } & Said &
        Dated)
    | ({
        type: "contribution-done";
        number: number;
        /** Why it needs no reply of the pager any more, as GitHub saw it. */
        reason: ContributionEnd;
      } & Dated)
    | ({
        type: "failing";
        /** The attempt of the run of a release workflow that failed, whose first waits for its rerun. */
        attempt?: number;
        /** The commit of that run, and the title of the change that a push brought with it. */
        sha?: string;
        change?: string;
      } & Failure &
        Patient)
    | ({ type: "still-failing" } & Failure)
    | {
        type: "recovered";
        key: string;
        /**
         * The pass of a release workflow, which takes its entry out only when it
         * belongs to the failure: the run that passed, and whether a person
         * started it by hand, as a run that takes up a release that an earlier
         * run left as a draft.
         */
        release?: { run?: number; dispatched: boolean };
      }
    | {
        type: "check";
        name: string;
        failed: boolean;
        branch: string;
        url: string;
      }
    | {
        type: "workflow";
        /** The file of the workflow, such as .github/workflows/docs.yml, which keys its thing. */
        path: string;
        name: string;
        /** The default branch, which the run ran on. */
        branch: string;
        failed: boolean;
        /**
         * Set when the run was cancelled, by hand or by the concurrency group of its
         * workflow: neither a failure nor a pass, it ends only a rerun of 🔁 Rerun.
         */
        cancelled?: true;
        run: number;
        /** The attempt of the run that ended, from 1 on. */
        attempt: number;
        /** The address of that attempt. */
        url: string;
        /** The commit that the run ran on, which the other workflows of its push share. */
        sha?: string;
        /** The title of the change that a push brought; none for a run of anything else. */
        change?: string;
      }
    | {
        type: "health";
        /** The run that the issue of the bot-health bot names, which the pager reads; none when it names none. */
        run?: number;
        /** The default branch, which the bot looks at. */
        branch: string;
        /** What the issue becomes when its run can't be read: an entry of the alarm, as before. */
        fallback: { type: "failing" | "still-failing" } & Failure;
        /** The issue and when it was opened, for the event that says so. */
        opened?: { number: number; time: number };
      }
    | {
        type: "suite";
        /**
         * The check suite of a run of GitHub Actions that ended: the pager reads its
         * run, and the run says what it means, as finishedRun() reads it.
         */
        suite: number;
        /** The default branch of the repository. */
        branch: string;
      }
    | ({
        type: "release-check";
        numbers: number[];
        /** The check suite of a run of its checks that failed, which may stop the release. */
        suite?: number;
      } & Patient)
    | { type: "release-updated"; number: number; sha: string }
    | { type: "release-merged"; number: number }
    | { type: "release-closed"; number: number }
    | {
        type: "release-published";
        tag: string;
        /** When GitHub published it, in milliseconds since 1970, if GitHub says so. */
        published?: number;
      }
    | {
        type: "pictures";
        number: number;
        /** The head of the pull request that the visual check rendered. */
        sha: string;
        /** The run of the visual check, which keeps the pictures. */
        run: number;
      }
    | { type: "pull-closed"; number: number; merged: boolean }
    | { type: "alert-open"; key: string; label: Phrase; url: string }
    | {
        type: "secret-open";
        key: string;
        /** The number of the alert of secret scanning, whose first place the pager reads. */
        number: number;
        /** The kind of secret, in words; never the secret. */
        what: string;
        /** Whether secret scanning found it in public as well. */
        leaked: boolean;
        url: string;
        /** When the alert last changed, by the event, so that a late copy shows as such. */
        time: number | null;
      }
    | { type: "alert-closed"; key: string }
    | {
        type: "secret-closed";
        key: string;
        number: number;
        /** When the alert was resolved. */
        time: number | null;
      }
    | {
        type: "advisory";
        /** The id of the advisory, such as GHSA-4f6x-8m2c-jq7p. */
        ghsa: string;
        url: string;
        severity: Severity | null;
        /** When it was reported, in milliseconds since 1970, if GitHub says so. */
        reported: number | null;
      }
    | { type: "advisory-published"; ghsa: string }
  );

export type Outcome = { signal: Signal } | { ignored: string };

/**
 * How a discussion was dealt with on GitHub itself: the maintainer replied there,
 * someone chose an answer, or it was closed, deleted or moved to another repository.
 */
export type DiscussionEnd =
  "replied" | "answered" | "closed" | "deleted" | "transferred";

/**
 * How an issue or a pull request of someone else was dealt with on GitHub itself:
 * the maintainer commented there, or it was closed or merged; an issue may also be
 * deleted, such as spam, or moved to another repository, where it opens anew.
 */
export type ContributionEnd =
  "replied" | "closed" | "merged" | "deleted" | "transferred";

/**
 * What a comment of someone else on a pull request is, besides one of its
 * conversation: a review, or a comment in its code, which is also a reply in the
 * thread of a review. Each has ids of its own, by the field of the draft that names
 * it, so ids compare only within a kind.
 */
export type ReviewKind = "review" | "reviewComment";

/**
 * What someone else did to an issue or a pull request of someone else after its
 * first message, without a word: new commits pushed, reopened, or a draft made
 * ready for review.
 */
export type Activity = "commits" | "reopened" | "ready";
