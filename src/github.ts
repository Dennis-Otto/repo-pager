/**
 * The REST API of GitHub, and its GraphQL API for the reply in a discussion, as the
 * GitHub App of the pager and, for the two things that act in the maintainer's
 * name, with their own token. Each token of the app is made for one repository and
 * only the permissions of its call, and lives in memory for less than its hour.
 */
import { appJwt } from "./app-key.ts";
import { collect } from "./body.ts";
import type { Annotation } from "./broken.ts";
import { base64 } from "./crypto.ts";
import { DEADLINES } from "./deadlines.ts";
import {
  type App,
  type Artifact,
  type Deliveries,
  deliveriesOf,
  type Granted,
  type Installation,
  type IssueNow,
  nextCursor,
  type OpenRelease,
  type Permissions,
  type PullRequest,
  type RunJob,
  type WorkflowRun,
} from "./github-answers.ts";
import {
  answered,
  detailOf,
  GitHubError,
  NoUserToken,
  UserTokenRefused,
} from "./github-errors.ts";
import { RELEASE_BRANCH } from "./rules.ts";
import type { Fetch } from "./telegram.ts";
import type { Contribution, Discussion, IssueComment } from "./things.ts";

export const API = "https://api.github.com";

const AGENT = "repo-pager";

/**
 * The JWT of the app, by its id, while it has two minutes left: one signature of
 * RSA serves every call of a run of the schedule, which keeps its time of CPU low.
 */
const jwts = new Map<string, { jwt: string; until: number }>();

/** The tokens of installations, by installation, repository and permissions. */
const tokens = new Map<string, { token: string; until: number }>();

/** The required checks of a branch, by repository and branch, for ten minutes. */
const required = new Map<string, { checks: string[]; until: number }>();

/** Whether GitHub started no check for a commit, by repository and commit. */
const unchecked = new Map<string, boolean>();

/** Forget every token and every cached answer, as a new isolate would. */
export function forget(): void {
  jwts.clear();
  tokens.clear();
  required.clear();
  unchecked.clear();
}

/**
 * The branch of the control repository that keeps the answers to the questions of
 * the maintainer's agents, as answers/<id>.json: it has no parent and no code of
 * the repository, so no workflow runs on it.
 */
export const ANSWERS = "pager-answers";

/** The one file of the branch of the answers when the pager makes it. */
const ANSWERS_README = `# The answers of the pager

Each file \`answers/<id>.json\` is the answer of the maintainer to the question \`<id>\` of one of their agents, saved by the GitHub App of the pager when its button was pressed or the maintainer wrote the answer in its topic. The pager's documentation describes how an agent asks and reads: https://dennis-otto.github.io/repo-pager/control-repository.html#questions-and-reports-of-your-agents
`;

/** The thread of a comment of a discussion: that of its parent, for a reply. */
const THREAD = `query($comment: ID!) {
  node(id: $comment) { ... on DiscussionComment { replyTo { id } } }
}`;

/** Whether a discussion was closed or answered. */
const DISCUSSION = `query($discussion: ID!) {
  node(id: $discussion) { ... on Discussion { closed isAnswered } }
}`;

/** A comment on a discussion, or a reply in the thread of one of its comments. */
const REPLY = `mutation($discussion: ID!, $replyTo: ID, $body: String!) {
  addDiscussionComment(input: {discussionId: $discussion, replyToId: $replyTo, body: $body}) {
    comment { id }
  }
}`;

/** A ❤️ on a comment on a discussion, or on a review, which the REST API can't react to. */
const HEART = `mutation($subject: ID!) {
  addReaction(input: {subjectId: $subject, content: HEART}) {
    reaction { content }
  }
}`;

/** Auto-merge for a pull request, squashed as every merge of the pager is. */
const AUTO_MERGE_ON = `mutation($pull: ID!) {
  enablePullRequestAutoMerge(input: {pullRequestId: $pull, mergeMethod: SQUASH}) {
    clientMutationId
  }
}`;

const AUTO_MERGE_OFF = `mutation($pull: ID!) {
  disablePullRequestAutoMerge(input: {pullRequestId: $pull}) {
    clientMutationId
  }
}`;

/**
 * The words in the message of a commit at which GitHub starts no run for it. The
 * release bot of the blueprint ends the last commit of its pull request with them
 * until the release is about to merge, so that its checks run once.
 */
const NO_RUNS = "[skip ci]";

/** The open release pull requests of an account, each with its last commit. */
const OPEN_RELEASES = `query($query: String!) {
  search(query: $query, type: ISSUE, first: 30) {
    nodes {
      ... on PullRequest {
        id number title body url isDraft mergeStateStatus headRefName baseRefName
        autoMergeRequest { enabledAt }
        headRepository { nameWithOwner }
        repository { nameWithOwner defaultBranchRef { name } }
        commits(last: 1) { nodes { commit { oid message } } }
      }
    }
  }
}`;

/** A release pull request as the search of the GraphQL API names it. */
interface FoundRelease {
  id: string;
  number: number;
  title: string;
  body: string;
  url: string;
  isDraft: boolean;
  mergeStateStatus: string;
  headRefName: string;
  baseRefName: string;
  autoMergeRequest: object | null;
  /** The repository of its branch, or null once a fork is gone. */
  headRepository: { nameWithOwner: string } | null;
  repository: {
    nameWithOwner: string;
    defaultBranchRef: { name: string };
  };
  /** Its last commit, which every pull request has. */
  commits: { nodes: [{ commit: { oid: string; message: string } }] };
}

/** A release of the search in the words of the REST API, which the rules read. */
function foundRelease(found: FoundRelease): OpenRelease {
  const repo = found.repository.nameWithOwner;
  const [{ commit }] = found.commits.nodes;
  return {
    repo,
    pull: {
      number: found.number,
      node_id: found.id,
      state: "open",
      title: found.title,
      body: found.body,
      draft: found.isDraft,
      mergeable_state: found.mergeStateStatus.toLowerCase(),
      html_url: found.url,
      auto_merge: found.autoMergeRequest,
      head: {
        ref: found.headRefName,
        sha: commit.oid,
        repo: { full_name: found.headRepository?.nameWithOwner ?? "" },
      },
      base: {
        ref: found.baseRefName,
        repo: {
          full_name: repo,
          default_branch: found.repository.defaultBranchRef.name,
        },
      },
    },
    waits: commit.message.includes(NO_RUNS),
  };
}

/** The first line of the comment with which the release bot says that it releases once a day. */
const DAILY_RELEASE = "<!-- The daily release of the release bot -->";

/** The most commits whose answer checksWait() keeps in memory. */
const MAX_COMMITS = 200;

/** Where GitHub takes the start of a workflow by hand. */
function dispatchOf(repo: string, file: string): string {
  return `/repos/${repo}/actions/workflows/${file}/dispatches`;
}

/** How long a job is in the queue before it counts as one that waits for a runner. */
const QUEUED_FOR = 60_000;

export class GitHub {
  private readonly appId: string;
  private readonly appKey: string;
  private readonly userToken: string | null;
  private readonly fetch: Fetch;
  private readonly now: () => number;
  /** The deadline of the download of an artifact, in milliseconds. */
  private readonly download: number;

  constructor(
    appId: string,
    appKey: string,
    userToken: string | null,
    fetcher: Fetch,
    now: () => number,
    download = DEADLINES.download,
  ) {
    this.appId = appId;
    this.appKey = appKey;
    this.userToken = userToken;
    this.fetch = fetcher;
    this.now = now;
    this.download = download;
  }

  private async call(
    token: string,
    method: string,
    path: string,
    body?: unknown,
    redirect: RequestInit["redirect"] = "follow",
  ): Promise<Response> {
    const init: RequestInit = {
      method,
      redirect,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "user-agent": AGENT,
        "x-github-api-version": "2022-11-28",
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
    };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
    }
    return answered(this.fetch(`${API}${path}`, init));
  }

  /** The text of an answer, unless GitHub refused the call. */
  private async text(response: Response): Promise<string> {
    if (!response.ok) {
      throw new GitHubError(
        response.status,
        await answered(detailOf(response)),
      );
    }
    return answered(response.text());
  }

  private async json<T>(response: Response): Promise<T> {
    return JSON.parse(await this.text(response)) as T;
  }

  /**
   * A query or a mutation of the GraphQL API. GitHub answers 200 also when it
   * refuses one, with its reasons in errors: the first of them is the detail.
   */
  private async graphql<T>(
    token: string,
    query: string,
    variables: Record<string, unknown>,
    /** A type of error, such as NOT_FOUND, whose data still answers the query. */
    allowed?: string,
  ): Promise<T> {
    const answer = await this.json<{
      data?: T;
      errors?: { type?: string; message?: string }[];
    }>(await this.call(token, "POST", "/graphql", { query, variables }));
    const error = answer.errors?.[0];
    const answers =
      allowed !== undefined &&
      error?.type === allowed &&
      answer.data !== undefined;
    if (error !== undefined && !answers) {
      throw new GitHubError(200, error.message ?? "the GraphQL API refused");
    }
    return answer.data as T;
  }

  /** The JWT of the app itself, for the calls that act as the app and not as an installation. */
  private async jwt(): Promise<string> {
    const cached = jwts.get(this.appId);
    if (cached !== undefined && cached.until > this.now()) {
      return cached.jwt;
    }
    const jwt = await appJwt(this.appId, this.appKey, this.now());
    // appJwt() makes it for 9 minutes; it serves 7 of them.
    jwts.set(this.appId, { jwt, until: this.now() + 7 * 60 * 1000 });
    return jwt;
  }

  /**
   * A token of the app for one repository, or for each of an installation without one,
   * with only the permissions of a call.
   */
  async token(
    installation: number,
    repo: string | null,
    permissions: Permissions,
  ): Promise<string> {
    const only =
      repo === null ? {} : { repositories: [repo.split("/")[1] ?? repo] };
    const cacheKey = `${installation}|${repo}|${JSON.stringify(permissions)}`;
    const cached = tokens.get(cacheKey);
    if (cached !== undefined && cached.until > this.now()) {
      return cached.token;
    }
    const jwt = await this.jwt();
    const answer = await this.json<{ token: string; expires_at: string }>(
      await this.call(
        jwt,
        "POST",
        `/app/installations/${installation}/access_tokens`,
        { ...only, permissions },
      ),
    );
    tokens.set(cacheKey, {
      token: answer.token,
      until: Date.parse(answer.expires_at) - 5 * 60 * 1000,
    });
    return answer.token;
  }

  /** The installation of the app on a repository, or null where it isn't installed. */
  async installation(repo: string): Promise<number | null> {
    const jwt = await this.jwt();
    const response = await this.call(jwt, "GET", `/repos/${repo}/installation`);
    if (response.status === 404) {
      return null;
    }
    return (await this.json<{ id: number }>(response)).id;
  }

  /**
   * A page of 100 deliveries of the app's webhook, newest first: the first one, or
   * the one that a cursor of the page before names, of every outcome or only the
   * failures, those whose status GitHub names `failure`: a code from 400 to 599,
   * which leaves out an answer that didn't come in time. Only the cursor is taken
   * from GitHub's Link header, so the JWT of the app goes to no other address.
   */
  async deliveries(
    cursor: string | null,
    status: "failure" | null = null,
  ): Promise<Deliveries> {
    const filter = status === null ? "" : `&status=${status}`;
    const query =
      cursor === null ? "" : `&cursor=${encodeURIComponent(cursor)}`;
    const response = await this.call(
      await this.jwt(),
      "GET",
      `/app/hook/deliveries?per_page=100${filter}${query}`,
    );
    const link = response.headers.get("link");
    return {
      deliveries: deliveriesOf(await this.text(response)),
      cursor: nextCursor(link),
    };
  }

  /** Have GitHub deliver an event again, as Redeliver on the app's Advanced page does. */
  async redeliver(delivery: string): Promise<void> {
    const response = await this.call(
      await this.jwt(),
      "POST",
      `/app/hook/deliveries/${delivery}/attempts`,
    );
    if (!response.ok) {
      await this.json(response);
    }
  }

  /** The app itself, which only its own key reads: its page, its permissions and its events. */
  async app(): Promise<App> {
    const app = await this.json<{
      slug: string;
      owner?: { login?: string; type?: string } | null;
      permissions?: Granted;
      events?: string[];
    }>(await this.call(await this.jwt(), "GET", "/app"));
    const owner = app.owner;
    const settings =
      owner?.type === "Organization"
        ? `https://github.com/organizations/${owner.login}/settings`
        : "https://github.com/settings";
    return {
      url: `${settings}/apps/${app.slug}`,
      permissions: app.permissions ?? {},
      events: app.events ?? [],
    };
  }

  /** The installations of the app, the first 100, which are more than a pager serves. */
  async installations(): Promise<Installation[]> {
    const found = await this.json<
      {
        id?: number;
        repository_selection?: string;
        account?: { login?: string } | null;
        html_url?: string;
        suspended_at?: string | null;
        permissions?: Granted;
      }[]
    >(
      await this.call(
        await this.jwt(),
        "GET",
        "/app/installations?per_page=100",
      ),
    );
    return found.map((each) => ({
      id: each.id ?? 0,
      selected: each.repository_selection === "selected",
      account: each.account?.login ?? "",
      url: each.html_url ?? "",
      suspended: typeof each.suspended_at === "string",
      permissions: each.permissions ?? {},
    }));
  }

  /**
   * An issue or a pull request as it is now, or null when it is gone from its
   * repository: deleted, or moved to another, which GitHub answers with a redirect.
   */
  async issue(
    installation: number,
    repo: string,
    number: number,
  ): Promise<IssueNow | null> {
    const token = await this.token(installation, repo, {
      issues: "read",
      pull_requests: "read",
    });
    const response = await this.call(
      token,
      "GET",
      `/repos/${repo}/issues/${number}`,
      undefined,
      "manual",
    );
    return [301, 404, 410].includes(response.status)
      ? null
      : this.json<IssueNow>(response);
  }

  async pullRequest(
    installation: number,
    repo: string,
    number: number,
  ): Promise<PullRequest> {
    const token = await this.token(installation, repo, {
      pull_requests: "read",
    });
    return this.json<PullRequest>(
      await this.call(token, "GET", `/repos/${repo}/pulls/${number}`),
    );
  }

  /** Squash-merge a pull request, only while its head is still sha. */
  async merge(
    installation: number,
    repo: string,
    number: number,
    sha: string,
  ): Promise<void> {
    // Merging needs to write the contents: the squash commit lands on the branch.
    const token = await this.token(installation, repo, { contents: "write" });
    await this.json(
      await this.call(token, "PUT", `/repos/${repo}/pulls/${number}/merge`, {
        merge_method: "squash",
        sha,
      }),
    );
  }

  /**
   * Have GitHub squash-merge a pull request by itself once its checks pass, as the app
   * and with what it may do already. GitHub refuses it where the app lacks the right,
   * where the repository doesn't allow auto-merge or has no rule that a merge waits
   * for, and for a pull request that is green already.
   */
  async autoMerge(
    installation: number,
    repo: string,
    pull: string,
    on: boolean,
  ): Promise<void> {
    const token = await this.token(installation, repo, { contents: "write" });
    await this.graphql(token, on ? AUTO_MERGE_ON : AUTO_MERGE_OFF, { pull });
  }

  /**
   * Whether GitHub started no check for a commit since its message says so, as that of
   * the release pull request whose checks wait: required checks that are missing are
   * neither green nor a failure then. The message of a commit never changes, so one
   * look at it is enough.
   */
  async checksWait(
    installation: number,
    repo: string,
    sha: string,
  ): Promise<boolean> {
    const cacheKey = `${repo}|${sha}`;
    const known = unchecked.get(cacheKey);
    if (known !== undefined) {
      return known;
    }
    const token = await this.token(installation, repo, { contents: "read" });
    const commit = await this.json<{ message?: string }>(
      await this.call(token, "GET", `/repos/${repo}/git/commits/${sha}`),
    );
    const waits = (commit.message ?? "").includes(NO_RUNS);
    if (unchecked.size >= MAX_COMMITS) {
      unchecked.clear();
    }
    unchecked.set(cacheKey, waits);
    return waits;
  }

  /**
   * The repositories that an installation covers, 500 at most: for one that covers only
   * those that its owner selected.
   */
  async repositories(installation: number): Promise<Set<string>> {
    const token = await this.token(installation, null, { metadata: "read" });
    const names = new Set<string>();
    for (let page = 1; page <= 5; page += 1) {
      const { repositories, total_count: count } = await this.json<{
        total_count: number;
        repositories: { full_name: string }[];
      }>(
        await this.call(
          token,
          "GET",
          `/installation/repositories?per_page=100&page=${page}`,
        ),
      );
      for (const each of repositories) {
        names.add(each.full_name);
      }
      if (page * 100 >= count) {
        break;
      }
    }
    return names;
  }

  /**
   * The open release pull requests of an account, the newest first, with one search: what
   * /releases lists, without a call for each repository. The search takes the start of the
   * name of a branch, and finds what the token may read and whatever is public.
   */
  async openReleases(
    installation: number,
    account: string,
  ): Promise<OpenRelease[]> {
    const token = await this.token(installation, null, {
      contents: "read",
      pull_requests: "read",
    });
    const { search } = await this.graphql<{
      search: { nodes: FoundRelease[] };
    }>(token, OPEN_RELEASES, {
      query: `is:pr is:open archived:false head:${RELEASE_BRANCH} user:${account}`,
    });
    return search.nodes.map(foundRelease);
  }

  /**
   * Whether the release bot of the blueprint says in its pull request that it releases
   * it by itself, once a day. Only a comment of a bot says so: anyone may write one on
   * a public pull request.
   */
  async releasesDaily(
    installation: number,
    repo: string,
    number: number,
  ): Promise<boolean> {
    const token = await this.token(installation, repo, {
      pull_requests: "read",
    });
    const comments = await this.json<
      { body?: string | null; user?: { type?: string } | null }[]
    >(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/issues/${number}/comments?per_page=50`,
      ),
    );
    return comments.some(
      ({ body, user }) =>
        user?.type === "Bot" && (body ?? "").startsWith(DAILY_RELEASE),
    );
  }

  /** A run of GitHub Actions, as its newest attempt stands. */
  async workflowRun(
    installation: number,
    repo: string,
    id: number,
  ): Promise<WorkflowRun> {
    const token = await this.token(installation, repo, { actions: "read" });
    return this.json<WorkflowRun>(
      await this.call(token, "GET", `/repos/${repo}/actions/runs/${id}`),
    );
  }

  /**
   * The run of GitHub Actions whose check suite this is, as its newest attempt
   * stands, or null when GitHub knows no run of it.
   */
  async runOfSuite(
    installation: number,
    repo: string,
    suite: number,
  ): Promise<WorkflowRun | null> {
    const token = await this.token(installation, repo, { actions: "read" });
    const answer = await this.json<{ workflow_runs?: WorkflowRun[] }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/runs?check_suite_id=${suite}&per_page=1`,
      ),
    );
    return answer.workflow_runs?.[0] ?? null;
  }

  /**
   * Whether a newer run of a workflow than this one is on its way on a branch: queued
   * or running, such as that of the next push. GitHub finds a workflow by the name of
   * its file.
   */
  async newerRun(
    installation: number,
    repo: string,
    path: string,
    branch: string,
    run: number,
  ): Promise<boolean> {
    const token = await this.token(installation, repo, { actions: "read" });
    const file = encodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
    const answer = await this.json<{ workflow_runs?: WorkflowRun[] }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/workflows/${file}/runs?branch=${encodeURIComponent(branch)}&exclude_pull_requests=true&per_page=1`,
      ),
    );
    const newest = answer.workflow_runs?.[0];
    return (
      newest !== undefined &&
      Number(newest.id) > run &&
      newest.status !== "completed"
    );
  }

  /**
   * The jobs of an attempt of a run, the first hundred, each with its name, the
   * address of its log and its conclusion, which is empty while it runs.
   */
  async jobs(
    installation: number,
    repo: string,
    run: number,
    attempt: number,
  ): Promise<RunJob[]> {
    const token = await this.token(installation, repo, { actions: "read" });
    const answer = await this.json<{
      jobs?: {
        name?: unknown;
        html_url?: unknown;
        conclusion?: unknown;
        steps?: { name?: unknown; conclusion?: unknown }[];
      }[];
    }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/runs/${run}/attempts/${attempt}/jobs?per_page=100`,
      ),
    );
    return (answer.jobs ?? []).flatMap(
      ({ name, html_url, conclusion, steps }) => {
        if (typeof name !== "string" || typeof html_url !== "string") {
          return [];
        }
        const step = steps?.find((each) => each.conclusion === "failure")?.name;
        return [
          {
            name,
            url: html_url,
            conclusion: typeof conclusion === "string" ? conclusion : "",
            ...(typeof step === "string" ? { step } : {}),
          },
        ];
      },
    );
  }

  /** What a check left on its run, the first fifty errors, warnings and notes. */
  async annotations(
    installation: number,
    repo: string,
    check: number,
  ): Promise<Annotation[]> {
    const token = await this.token(installation, repo, { checks: "read" });
    const answer = await this.json<
      {
        annotation_level?: string | null;
        title?: string | null;
        message?: string | null;
      }[]
    >(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/check-runs/${check}/annotations?per_page=50`,
      ),
    );
    return answer.map(({ annotation_level, title, message }) => ({
      level: annotation_level ?? "",
      title: title ?? "",
      message: message ?? "",
    }));
  }

  /** The artifacts of a run that didn't expire, the first hundred. */
  async artifacts(
    installation: number,
    repo: string,
    run: number,
  ): Promise<Artifact[]> {
    const token = await this.token(installation, repo, { actions: "read" });
    const answer = await this.json<{
      artifacts?: {
        id?: unknown;
        name?: unknown;
        size_in_bytes?: unknown;
        expired?: boolean;
      }[];
    }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/runs/${run}/artifacts?per_page=100`,
      ),
    );
    return (answer.artifacts ?? []).flatMap(
      ({ id, name, size_in_bytes, expired }) =>
        Number.isSafeInteger(id) &&
        typeof name === "string" &&
        Number.isSafeInteger(size_in_bytes) &&
        expired !== true
          ? [{ id: id as number, name, size: size_in_bytes as number }]
          : [],
    );
  }

  /**
   * The ZIP of an artifact, of at most max bytes. GitHub answers with the address
   * of its storage, signed for a minute, which the pager follows without its token:
   * the token goes to GitHub alone.
   */
  async artifactZip(
    installation: number,
    repo: string,
    id: number,
    max: number,
  ): Promise<Uint8Array> {
    const token = await this.token(installation, repo, { actions: "read" });
    const answer = await this.call(
      token,
      "GET",
      `/repos/${repo}/actions/artifacts/${id}/zip`,
      undefined,
      "manual",
    );
    const location = answer.headers.get("location") ?? "";
    if (answer.status !== 302 || !location.startsWith("https://")) {
      if (answer.status >= 400) {
        // GitHub's own reason, such as an artifact that expired.
        await this.json(answer);
      }
      throw new GitHubError(answer.status, "no address of the artifact");
    }
    // Its own deadline, longer than a call's, which ends the reading too.
    const file = await answered(
      this.fetch(location, {
        method: "GET",
        headers: { "user-agent": AGENT },
        signal: AbortSignal.timeout(this.download),
      }),
    );
    if (!file.ok) {
      throw new GitHubError(file.status, "the storage of the artifact refused");
    }
    const zip = await answered(
      collect((file.body as ReadableStream<Uint8Array>).getReader(), max),
    );
    if (zip === null) {
      throw new GitHubError(413, `the artifact is larger than ${max} bytes`);
    }
    return zip;
  }

  /** Run the failed jobs of a run again, and the jobs that need them, as a new attempt. */
  async rerunFailedJobs(
    installation: number,
    repo: string,
    id: number,
  ): Promise<void> {
    const token = await this.token(installation, repo, { actions: "write" });
    const response = await this.call(
      token,
      "POST",
      `/repos/${repo}/actions/runs/${id}/rerun-failed-jobs`,
    );
    if (!response.ok) {
      await this.json(response);
    }
  }

  /** The checks that the rulesets of a branch require, for ten minutes. */
  async requiredChecks(
    installation: number,
    repo: string,
    branch: string,
  ): Promise<string[]> {
    const cacheKey = `${repo}|${branch}`;
    const cached = required.get(cacheKey);
    if (cached !== undefined && cached.until > this.now()) {
      return cached.checks;
    }
    const token = await this.token(installation, repo, { metadata: "read" });
    const rules = await this.json<
      {
        type?: string;
        parameters?: { required_status_checks?: { context?: string }[] };
      }[]
    >(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/rules/branches/${encodeURIComponent(branch)}`,
      ),
    );
    const checks = rules
      .filter((rule) => rule.type === "required_status_checks")
      .flatMap((rule) => rule.parameters?.required_status_checks ?? [])
      .flatMap((check) => (check.context === undefined ? [] : [check.context]));
    required.set(cacheKey, { checks, until: this.now() + 10 * 60 * 1000 });
    return checks;
  }

  /**
   * The file in which secret scanning first found the secret of an alert, or none
   * when it found it in something else, such as the text of an issue. It reads
   * the places of the alert, which name no secret, never the alert itself, whose
   * answer holds the secret.
   */
  async secretPath(
    installation: number,
    repo: string,
    alert: number,
  ): Promise<string | undefined> {
    const token = await this.token(installation, repo, {
      secret_scanning_alerts: "read",
    });
    const places = await this.json<
      { type?: string; details?: { path?: string } }[]
    >(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/secret-scanning/alerts/${alert}/locations?per_page=1`,
      ),
    );
    const first = places[0];
    return first?.type === "commit" || first?.type === "wiki_commit"
      ? first.details?.path
      : undefined;
  }

  /**
   * The state of a security advisory of a repository, such as triage: the one
   * field that the pager reads of it, never its summary or its description.
   */
  async advisoryState(
    installation: number,
    repo: string,
    ghsa: string,
  ): Promise<string | undefined> {
    const token = await this.token(installation, repo, {
      repository_advisories: "read",
    });
    const advisory = await this.json<{ state?: string }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/security-advisories/${ghsa}`,
      ),
    );
    return advisory.state;
  }

  /**
   * Whether one of the ten newest releases of a repository is still a draft, as a
   * release workflow leaves the release whose publish failed. GitHub lists drafts
   * only to a token that may write the contents; the pager writes none here.
   */
  async draftRelease(installation: number, repo: string): Promise<boolean> {
    const token = await this.token(installation, repo, { contents: "write" });
    const releases = await this.json<{ draft?: boolean }[]>(
      await this.call(token, "GET", `/repos/${repo}/releases?per_page=10`),
    );
    return releases.some((each) => each.draft === true);
  }

  /** Send an event to the workflows of a repository, such as the control repository. */
  async dispatch(
    installation: number,
    repo: string,
    eventType: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    const token = await this.token(installation, repo, { contents: "write" });
    const response = await this.call(
      token,
      "POST",
      `/repos/${repo}/dispatches`,
      {
        event_type: eventType,
        client_payload: payload,
      },
    );
    if (!response.ok) {
      await this.json(response);
    }
  }

  /**
   * Keep the answer to a question of an agent as answers/<id>.json on the branch of
   * the answers of a repository, the control repository, where the agent reads it
   * with its own gh. The first answer makes the branch; an answer again, such as to
   * a question asked again after its record expired, replaces the file.
   */
  async saveAnswer(
    installation: number,
    repo: string,
    id: string,
    answer: unknown,
  ): Promise<void> {
    const token = await this.token(installation, repo, { contents: "write" });
    const branch = await this.call(
      token,
      "GET",
      `/repos/${repo}/git/ref/heads/${ANSWERS}`,
    );
    if (branch.status === 404) {
      await this.answersBranch(token, repo);
    } else {
      await this.json(branch);
    }
    const path = `/repos/${repo}/contents/answers/${id}.json`;
    const before = await this.call(token, "GET", `${path}?ref=${ANSWERS}`);
    const sha =
      before.status === 404
        ? undefined
        : (await this.json<{ sha: string }>(before)).sha;
    await this.json(
      await this.call(token, "PUT", path, {
        message: `The answer to ${id}`,
        content: base64(`${JSON.stringify(answer, null, 2)}\n`),
        branch: ANSWERS,
        ...(sha === undefined ? {} : { sha }),
      }),
    );
  }

  /** Make the branch of the answers: one commit without a parent, with its README. */
  private async answersBranch(token: string, repo: string): Promise<void> {
    const tree = await this.json<{ sha: string }>(
      await this.call(token, "POST", `/repos/${repo}/git/trees`, {
        tree: [
          {
            path: "README.md",
            mode: "100644",
            type: "blob",
            content: ANSWERS_README,
          },
        ],
      }),
    );
    const commit = await this.json<{ sha: string }>(
      await this.call(token, "POST", `/repos/${repo}/git/commits`, {
        message: "The branch of the answers of the pager",
        tree: tree.sha,
        parents: [],
      }),
    );
    await this.json(
      await this.call(token, "POST", `/repos/${repo}/git/refs`, {
        ref: `refs/heads/${ANSWERS}`,
        sha: commit.sha,
      }),
    );
  }

  /**
   * A call in the maintainer's name, with GITHUB_USER_TOKEN: a 401 says that
   * GitHub refuses the token, because it expired or was revoked.
   */
  private async asUser(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Response> {
    if (this.userToken === null) {
      throw new NoUserToken();
    }
    const response = await this.call(this.userToken, method, path, body);
    if (response.status === 401) {
      throw new UserTokenRefused(await answered(detailOf(response)));
    }
    return response;
  }

  /**
   * When GITHUB_USER_TOKEN expires, as GitHub names it in the header
   * github-authentication-token-expiration of each answer, such as
   * "2026-12-03 10:00:00 UTC", or null for a token without a day. GET /rate_limit
   * counts against no limit of the API.
   */
  async userTokenExpiration(): Promise<string | null> {
    const response = await this.asUser("GET", "/rate_limit");
    await this.json(response);
    return response.headers.get("github-authentication-token-expiration");
  }

  /**
   * Put a ❤️ on the comment that a contribution shows, which changes nothing when it
   * has one: on that of a discussion as the app, whose token has the discussions, and
   * on any other in the maintainer's name, as a reply goes. A review has its reactions
   * in the GraphQL API alone, which names it by another id.
   */
  async heart(
    item: Pick<
      Contribution,
      "installation" | "repo" | "number" | "discussion" | "comment"
    >,
  ): Promise<void> {
    const { installation, repo, number, discussion, comment } = item;
    if (discussion !== undefined) {
      const token = await this.token(installation, repo, {
        discussions: "write",
      });
      await this.graphql(token, HEART, { subject: discussion.comment });
      return;
    }
    const { id, kind } = comment as IssueComment;
    if (kind === "review") {
      const review = await this.json<{ node_id: string }>(
        await this.asUser(
          "GET",
          `/repos/${repo}/pulls/${number}/reviews/${id}`,
        ),
      );
      await this.graphql(this.userToken as string, HEART, {
        subject: review.node_id,
      });
      return;
    }
    const where = kind === "reviewComment" ? "pulls" : "issues";
    await this.json(
      await this.asUser(
        "POST",
        `/repos/${repo}/${where}/comments/${id}/reactions`,
        { content: "heart" },
      ),
    );
  }

  /**
   * Whether the run of a repository dispatch waits for a runner of GitHub: the first
   * one of this event since a time, whose title GitHub makes from the event. It waits
   * when one of its jobs has been in the queue for a minute and none runs.
   */
  async waitsForRunner(
    installation: number,
    repo: string,
    event: string,
    since: number,
  ): Promise<boolean> {
    const token = await this.token(installation, repo, { actions: "read" });
    // GitHub names the time of a run to the second.
    const from = new Date(since).toISOString().replace(/\.\d+Z$/, "Z");
    const created = encodeURIComponent(`>=${from}`);
    const found = await this.json<{
      workflow_runs: { id: number; display_title?: string }[];
    }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/runs?event=repository_dispatch&created=${created}&per_page=30`,
      ),
    );
    const run = found.workflow_runs.findLast((each) =>
      each.display_title?.startsWith(event),
    );
    if (run === undefined) {
      return false;
    }
    const { jobs } = await this.json<{
      jobs: { status: string; created_at: string }[];
    }>(
      await this.call(
        token,
        "GET",
        `/repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`,
      ),
    );
    return (
      jobs.every((job) => job.status !== "in_progress") &&
      jobs.some(
        (job) =>
          job.status === "queued" &&
          this.now() - Date.parse(job.created_at) > QUEUED_FOR,
      )
    );
  }

  /** Post a comment in the maintainer's name. Returns its address. */
  async comment(repo: string, number: number, body: string): Promise<string> {
    const answer = await this.json<{ html_url: string }>(
      await this.asUser("POST", `/repos/${repo}/issues/${number}/comments`, {
        body,
      }),
    );
    return answer.html_url;
  }

  /**
   * Post the reply to a contribution in the maintainer's name: into the thread of the
   * comment in the code that it answers, where whoever wrote it looks for the answer, or
   * else as a comment of its own. Returns whether it went into a thread. A thread that
   * takes no reply, such as one whose comment is gone, or a token that may write issues
   * alone, leaves the approved reply for the conversation, rather than losing it.
   */
  async answer(
    {
      repo,
      number,
      comment,
    }: Pick<Contribution, "repo" | "number" | "comment">,
    body: string,
  ): Promise<boolean> {
    if (comment?.kind === "reviewComment") {
      // GitHub nests one level only, so a reply names the first comment of its thread.
      const first = comment.thread ?? comment.id;
      const response = await this.asUser(
        "POST",
        `/repos/${repo}/pulls/${number}/comments/${first}/replies`,
        { body },
      );
      if (![403, 404, 422].includes(response.status)) {
        await this.json(response);
        return true;
      }
    }
    await this.comment(repo, number, body);
    return false;
  }

  /**
   * Whether a discussion still waits for an answer: neither closed nor gone, and
   * without one that was marked.
   */
  async discussionWaits(
    installation: number,
    repo: string,
    discussion: string,
  ): Promise<boolean> {
    const token = await this.token(installation, repo, { discussions: "read" });
    const { node } = await this.graphql<{
      node: { closed: boolean; isAnswered: boolean | null } | null;
    }>(token, DISCUSSION, { discussion }, "NOT_FOUND");
    return node !== null && !node.closed && node.isAnswered !== true;
  }

  /**
   * Reply in a discussion, as the app: in the thread of the comment that it answers,
   * which for a reply is the thread of its parent, since GitHub nests one level
   * only, or as a comment of its own on the discussion itself.
   */
  async reply(
    installation: number,
    repo: string,
    discussion: Discussion,
    body: string,
  ): Promise<void> {
    const token = await this.token(installation, repo, {
      discussions: "write",
    });
    let replyTo: string | null = null;
    if (discussion.comment !== undefined) {
      // A comment that is gone resolves to no node, with an error NOT_FOUND:
      // the approved reply then goes on the discussion itself.
      const found = await this.graphql<{
        node: { replyTo: { id: string } | null } | null;
      }>(token, THREAD, { comment: discussion.comment }, "NOT_FOUND");
      replyTo =
        found.node === null
          ? null
          : (found.node.replyTo?.id ?? discussion.comment);
    }
    await this.graphql(token, REPLY, {
      discussion: discussion.node,
      replyTo,
      body,
    });
  }

  /**
   * Start the issue assistant on an issue past its rule of one comment, in the
   * maintainer's name: the workflow asks GitHub for the role of the person who
   * started it, and an app has none. It runs on the default branch of the
   * repository, whatever its name, since GitHub dispatches a workflow only on a
   * branch that exists.
   */
  async issueAssistant(repo: string, issue: number): Promise<void> {
    const repository = await this.json<{ default_branch: string }>(
      await this.asUser("GET", `/repos/${repo}`),
    );
    await this.startWorkflow(
      repo,
      "issue-assistant.yml",
      repository.default_branch,
      {
        issue: String(issue),
        mode: "triage",
        override: "true",
        dry_run: "false",
      },
    );
  }

  /**
   * Have the release bot of the blueprint run the checks of its pull request. As the app
   * first, with the input that says that somebody wants the release. A release bot from
   * before that input refuses it, and runs the checks only in a run that a person
   * started, so the pager then starts that one in the maintainer's name.
   */
  async startRelease(
    installation: number,
    repo: string,
    branch: string,
  ): Promise<void> {
    const token = await this.token(installation, repo, { actions: "write" });
    const response = await this.call(
      token,
      "POST",
      dispatchOf(repo, "release.yml"),
      { ref: branch, inputs: { wanted: "true" } },
    );
    if (!response.ok) {
      await this.startWorkflow(repo, "release.yml", branch);
    }
  }

  /** Start a workflow in the maintainer's name, on the default branch of its repository. */
  private async startWorkflow(
    repo: string,
    file: string,
    ref: string,
    inputs?: Record<string, string>,
  ): Promise<void> {
    const response = await this.asUser("POST", dispatchOf(repo, file), {
      ref,
      ...(inputs === undefined ? {} : { inputs }),
    });
    if (!response.ok) {
      await this.json(response);
    }
  }
}
