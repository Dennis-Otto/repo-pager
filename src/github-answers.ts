/** What GitHub answers, as far as the pager reads it (src/github.ts). */
import { API } from "./github.ts";
import type { Payload } from "./signals.ts";

export interface PullRequest {
  number: number;
  /** Its id in the GraphQL API, which turns its auto-merge on and off. */
  node_id?: string;
  state?: string;
  merged?: boolean;
  title?: string;
  /** The description, which holds the notes of a release pull request. */
  body?: string | null;
  draft?: boolean;
  mergeable_state?: string;
  html_url?: string;
  /** The auto-merge that GitHub keeps for it, or null without one. */
  auto_merge?: object | null;
  user?: { login?: string; type?: string };
  head?: { ref?: string; sha?: string; repo?: { full_name?: string } | null };
  base?: {
    ref?: string;
    repo?: { full_name?: string; default_branch?: string };
  };
}

/**
 * One attempt to deliver an event of the app's webhook, as GitHub lists them: each
 * attempt has an id of its own, and all attempts of an event share its guid.
 */
export interface Delivery {
  /**
   * Its digits: GitHub numbers the deliveries with 64 bits, which a number of
   * JavaScript rounds, and a rounded id names no delivery (deliveriesOf()).
   */
  id: string;
  guid: string;
  delivered_at: string;
  /** Whether it was asked for again, on the app's Advanced page or by the pager. */
  redelivery: boolean;
  /** The status of the pager's answer, or 0 when none came in time. */
  status_code: number;
  event: string;
  action: string | null;
  /** The repository of the event, or null for one of none, such as of the app itself. */
  repository_id: number | null;
}

/** An issue or a pull request as GitHub has it now. */
export interface IssueNow {
  /** open or closed. */
  state?: string;
  title?: string;
  body?: string | null;
}

/** An open release pull request that a search found, in the words of the REST API. */
export interface OpenRelease {
  repo: string;
  pull: PullRequest;
  /** Its last commit starts no check, since the release waits until somebody wants it. */
  waits: boolean;
}

/** The permissions that GitHub names for an app or an installation: read, write or admin of each. */
export type Granted = Readonly<Record<string, string>>;

/** The GitHub App of the pager, as GitHub knows it. */
export interface App {
  /** The page of its settings, by its slug, under its owner's settings. */
  url: string;
  permissions: Granted;
  /** The events that it is subscribed to, such as issue_comment. */
  events: readonly string[];
}

/** An installation of the app on an account. */
export interface Installation {
  id: number;
  /** The login of the account. */
  account: string;
  /** It covers only the repositories that its owner selected, not every one of the account. */
  selected: boolean;
  /** Its page on GitHub, where its owner accepts a new permission of the app. */
  url: string;
  suspended: boolean;
  permissions: Granted;
}

/** A page of the deliveries, newest first, and the cursor of the next page, if any. */
export interface Deliveries {
  deliveries: Delivery[];
  cursor: string | null;
}

/**
 * Keeps the id of a delivery as the digits that GitHub sent, which JSON.parse()
 * hands a reviver as the source of a number; the types of TypeScript don't know
 * that third argument yet.
 */
const withDigits = ((key: string, value: unknown, from: { source: string }) =>
  key === "id" && typeof value === "number" ? from.source : value) as (
  key: string,
  value: unknown,
) => unknown;

/** The deliveries of a page, from its JSON, each with the exact digits of its id. */
export function deliveriesOf(page: string): Delivery[] {
  return JSON.parse(page, withDigits) as Delivery[];
}

/** The cursor of the next page of the deliveries, from the Link header of GitHub. */
export function nextCursor(link: string | null): string | null {
  for (const part of (link ?? "").split(",")) {
    const match = /<([^>]*)>\s*;\s*rel="next"/.exec(part);
    if (match !== null) {
      return new URL(String(match[1]), API).searchParams.get("cursor");
    }
  }
  return null;
}

/** An artifact of a run of GitHub Actions: its id, its name and its size in bytes. */
export interface Artifact {
  id: number;
  name: string;
  size: number;
}

/**
 * A run of GitHub Actions as its newest attempt stands: what 🔁 Rerun and the
 * schedule read, and the fields of a run that the rules read in an event.
 */
export type WorkflowRun = NonNullable<Payload["workflow_run"]> & {
  status?: string;
};

/** A job of an attempt of a run, as its run lists it. */
export interface RunJob {
  name: string;
  /** The address of its log. */
  url: string;
  conclusion: string;
  /** Its first step that failed, if one did. */
  step?: string;
}

export type Permissions = Record<string, "read" | "write">;
