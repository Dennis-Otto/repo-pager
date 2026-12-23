// /releases: every release that could go out, also one that the chat doesn't show, such
// as that of a repository whose release bot releases once a day, each with a button that
// lets it go; and what the list says after a press.
import { afterEach, describe, expect, it, vi } from "vitest";

import { headTag } from "../src/buttons.ts";
import { apply } from "../src/pager.ts";
import { LISTED, type Listed, MAX_LISTED } from "../src/release-list.ts";
import { itemId, keys } from "../src/store.ts";
import type { Release } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  base,
  CHAT,
  json,
  type World,
  withControl,
  withTopics,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const OWNER = "Dennis-Otto";
const WAITS = "chore: write the changelog\n\nThe checks run later. [skip ci]";

/** An open release pull request as GitHub has it. */
interface Hub {
  version: string;
  number: number;
  /** The message of its last commit. */
  commit: string;
  merge: string;
  auto: boolean;
  body: string;
  title: string;
  draft: boolean;
  base: string;
  head: string;
  state: string;
  merged: boolean;
}

/** A chat with topics, and the open release pull requests of an account by their repository. */
async function served(
  pulls: Record<string, Partial<Hub>>,
  settings: Parameters<typeof world>[0] = {},
  installations: object[] = [
    { id: 9, account: { login: OWNER }, repository_selection: "all" },
  ],
): Promise<{ w: World; hub: Record<string, Hub> }> {
  const w = await world(settings);
  const hub: Record<string, Hub> = {};
  for (const [repo, fields] of Object.entries(pulls)) {
    const version = fields.version ?? "1.2.3";
    hub[repo] = {
      version,
      number: 30,
      commit: WAITS,
      merge: "BLOCKED",
      auto: false,
      body: "",
      title: `chore: release ${version}`,
      draft: false,
      base: "main",
      head: repo,
      state: "open",
      merged: false,
      ...fields,
    };
  }
  withTopics(w.net);
  withControl(w.net);
  w.net
    .on("GET", "/app/installations?per_page=100", () => json(installations))
    .on("POST", "/graphql", (call) => {
      if (!String(call.body.query).includes("search(")) {
        const id = String(call.body.variables.pull).slice("PR_".length);
        (hub[id] as Hub).auto = String(call.body.query).includes(
          "enablePullRequestAutoMerge",
        );
        return json({ data: {} });
      }
      const account = /user:(\S+)$/.exec(call.body.variables.query)?.[1];
      const nodes = Object.entries(hub)
        .filter(([repo]) => repo.startsWith(`${account}/`))
        .map(([repo, each]) => ({
          id: `PR_${repo}`,
          number: each.number,
          title: each.title,
          body: each.body,
          url: `https://github.com/${repo}/pull/${each.number}`,
          isDraft: each.draft,
          mergeStateStatus: each.merge,
          headRefName: "release-please--branches--main",
          baseRefName: each.base,
          autoMergeRequest: each.auto ? { enabledAt: "2026-11-04" } : null,
          headRepository:
            each.head === "" ? null : { nameWithOwner: each.head },
          repository: {
            nameWithOwner: repo,
            defaultBranchRef: { name: "main" },
          },
          commits: {
            nodes: [{ commit: { oid: "abc", message: each.commit } }],
          },
        }));
      return json({ data: { search: { nodes } } });
    })
    .on("GET", /\/pulls\/\d+$/, (call) => {
      const [, repo, number] =
        /\/repos\/([^/]+\/[^/]+)\/pulls\/(\d+)$/.exec(call.url) ?? [];
      const each = hub[String(repo)] as Hub;
      return json({
        number: Number(number),
        node_id: `PR_${repo}`,
        state: each.state,
        merged: each.merged,
        title: each.title,
        body: each.body,
        mergeable_state: each.merge.toLowerCase(),
        auto_merge: each.auto ? {} : null,
        html_url: `https://github.com/${repo}/pull/${number}`,
        head: {
          ref: "release-please--branches--main",
          sha: "abc",
          repo: { full_name: repo },
        },
        base: {
          ref: "main",
          repo: { full_name: repo, default_branch: "main" },
        },
      });
    })
    .on("GET", /\/git\/commits\/\w+$/, (call) => {
      const repo = /\/repos\/([^/]+\/[^/]+)\/git/.exec(call.url)?.[1];
      return json({ message: hub[String(repo)]?.commit });
    });
  return { w, hub };
}

/** Send /releases, and return the message that answers. */
async function ask(w: World, extra: object = {}) {
  expect(
    await handleUpdate(w.context, {
      message: {
        message_id: 500,
        chat: { id: CHAT },
        from: { id: CHAT },
        text: "/releases",
        ...extra,
      },
    }),
  ).toBe("releases");
  const body = w.net.telegram("sendMessage").at(-1)?.body;
  return {
    lines: String(body?.text)
      .replace(/<\/?b>/g, "")
      .replace(/<a href="[^"]*">([^<]+)<\/a>/g, "$1")
      .split("\n"),
    text: String(body?.text),
    buttons: (body?.reply_markup?.inline_keyboard ?? []) as {
      text: string;
      callback_data: string;
    }[][],
    body,
  };
}

/** Press a button of the list, and return its answer. */
async function press(w: World, data: string, message: object | undefined) {
  await handleUpdate(w.context, {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data,
      ...(message === undefined ? {} : { message }),
    },
  });
  return w.net.telegram("answerCallbackQuery").at(-1)?.body;
}

const idOf = (repo: string) => itemId(keys.release(repo));

const recordOf = async (w: World, repo: string) =>
  (await w.context.store.get(await idOf(repo))) as Release | null;

/** The data of the button of a release in the list. */
const dataOf = async (repo: string, version = "1.2.3") =>
  `release:${await idOf(repo)}:${headTag(version)}`;

/** A release that the chat shows. */
async function shown(
  w: World,
  repo: string,
  state: Release["state"],
  fields: Partial<Release> = {},
): Promise<void> {
  await w.context.store.put({
    ...base(await idOf(repo)),
    repo,
    kind: "release",
    state,
    number: 30,
    version: "1.2.3",
    sha: "abc",
    url: `https://github.com/${repo}/pull/30`,
    ...fields,
  });
}

describe("/releases", () => {
  it("says in one line that no release is open", async () => {
    const { w } = await served({});
    const { lines, buttons } = await ask(w);
    expect(lines).toEqual([
      "📦 No release is open: nothing waits to be published.",
    ]);
    expect(buttons).toEqual([]);
  });

  it("lists each open release with how it stands, and a button for each that can go", async () => {
    const { w } = await served({
      "Dennis-Otto/waits": {
        body: "<!-- The notes of the release follow. -->\n---\n\n## 1.2.3\n\n### ⚠ BREAKING CHANGES\n\n* another key\n",
      },
      "Dennis-Otto/green": { commit: "chore: notes", merge: "CLEAN" },
      "Dennis-Otto/running": { commit: "chore: notes", version: "2.0.0" },
      "Dennis-Otto/auto": { auto: true, commit: "chore: notes" },
      "Dennis-Otto/carried": { commit: "chore: notes" },
      "Dennis-Otto/stopped": { commit: "chore: notes" },
      // The record is of the release before this one.
      "Dennis-Otto/next": { number: 31 },
      // None of these is a release that can go out.
      "Dennis-Otto/draft": { draft: true },
      "Dennis-Otto/fork": { head: "octocat/fork" },
      "Dennis-Otto/gone": { head: "" },
      "Dennis-Otto/beta": { base: "beta" },
      "Dennis-Otto/title": { title: "chore: release" },
    });
    await shown(w, "Dennis-Otto/carried", "wanted", { carried: true });
    await shown(w, "Dennis-Otto/stopped", "stopped");
    await shown(w, "Dennis-Otto/next", "stopped");
    const { lines, buttons, text, body } = await ask(w, {
      message_thread_id: 77,
    });
    expect(lines).toEqual([
      "📦 Open releases: 7",
      "🚀 auto 1.2.3 is on its way",
      "🚀 carried 1.2.3 is on its way",
      "✅ green 1.2.3 is green",
      "🕐 next 1.2.3 waits for you",
      "⏳ running 2.0.0 isn't green yet",
      "⛔ stopped 1.2.3: a check stops it, as its message says",
      "🕐 waits 1.2.3 waits for you · ⚠️ breaking changes",
      "",
      "🚀 publishes a release once its checks are green, and runs them if they wait.",
    ]);
    expect(text).toContain(
      '<a href="https://github.com/Dennis-Otto/waits/pull/30">waits 1.2.3</a>',
    );
    expect(buttons.flat().map((button) => button.text)).toEqual([
      "🚀 green 1.2.3",
      "🚀 next 1.2.3",
      "🚀 running 2.0.0",
      "🚀 waits 1.2.3",
    ]);
    // One a row, for a thumb, and within the 64 bytes of Telegram.
    expect(buttons.every((row) => row.length === 1)).toBe(true);
    for (const { callback_data: data } of buttons.flat()) {
      expect(data.length).toBeLessThanOrEqual(64);
    }
    expect(body?.message_thread_id).toBe(77);
    // One search, and a token that only reads.
    expect(w.net.github("/graphql")).toHaveLength(1);
    expect(
      w.net
        .github("/app/installations/9/access_tokens")
        .map((call) => call.body),
    ).toEqual([{ permissions: { contents: "read", pull_requests: "read" } }]);
    // It made no thing of what it listed.
    expect(await recordOf(w, "Dennis-Otto/waits")).toBeNull();
  });

  it("asks for no more than the accounts that it serves and the repositories that the app covers", async () => {
    const { w } = await served(
      {
        "Dennis-Otto/covered": {},
        "Dennis-Otto/public": {},
        "octo-org/app": {},
        "stranger/app": {},
        "paused/app": {},
      },
      { owners: ["octo-org", "paused", "empty"] },
      [
        {
          id: 9,
          account: { login: OWNER },
          repository_selection: "selected",
        },
        { id: 10, account: { login: "octo-org" } },
        { id: 11, account: { login: "stranger" } },
        {
          id: 12,
          account: { login: "paused" },
          suspended_at: "2026-11-01T00:00:00Z",
        },
        {
          id: 13,
          account: { login: "empty" },
          repository_selection: "selected",
        },
      ],
    );
    // More repositories than a page names.
    w.net.on("GET", /\/installation\/repositories\?/, (call) =>
      json({
        total_count: 101,
        repositories: call.url.endsWith("page=1")
          ? [{ full_name: "Dennis-Otto/other" }]
          : [{ full_name: "Dennis-Otto/covered" }],
      }),
    );
    const { lines } = await ask(w);
    expect(lines.slice(0, 3)).toEqual([
      "📦 Open releases: 2",
      "🕐 covered 1.2.3 waits for you",
      "🕐 app 1.2.3 waits for you",
    ]);
    expect(
      w.net.calls.filter((call) => call.url.includes("/repositories?")),
    ).toHaveLength(2);
  });

  it("stops at five hundred repositories of an installation", async () => {
    const { w } = await served({ "Dennis-Otto/far": {} }, {}, [
      { id: 9, account: { login: OWNER }, repository_selection: "selected" },
    ]);
    w.net.on("GET", /\/installation\/repositories\?/, () =>
      json({ total_count: 9000, repositories: [] }),
    );
    expect((await ask(w)).buttons).toEqual([]);
    expect(
      w.net.calls.filter((call) => call.url.includes("/repositories?")),
    ).toHaveLength(5);
  });

  it("names as many as have room, and links to the rest", async () => {
    const pulls = Object.fromEntries(
      Array.from({ length: MAX_LISTED + 2 }, (_, at) => [
        `Dennis-Otto/repo-${at}`,
        {},
      ]),
    );
    const { w } = await served(pulls);
    const { lines, buttons, text } = await ask(w);
    expect(lines[0]).toBe(`📦 Open releases: ${MAX_LISTED + 2}`);
    expect(lines).toContain("… and 2 more");
    expect(text).toContain('<a href="https://github.com/pulls?q=');
    expect(buttons).toHaveLength(MAX_LISTED);
  });

  it("says why GitHub lists none, and fails for any other reason", async () => {
    const { w } = await served({});
    w.net.on("POST", "/graphql", () =>
      json({ errors: [{ message: "Something <went> wrong" }] }),
    );
    const { text } = await ask(w);
    expect(text).toBe("GitHub refused: Something &lt;went&gt; wrong");
    vi.spyOn(w.context.github, "openReleases").mockRejectedValue(
      new TypeError("lost"),
    );
    await expect(ask(w)).rejects.toThrow("lost");
  });

  it("speaks German", async () => {
    const { w } = await served({ "Dennis-Otto/waits": {} }, { language: "de" });
    const { lines, buttons } = await ask(w);
    expect(lines.slice(0, 2)).toEqual([
      "📦 Offene Releases: 1",
      "🕐 waits 1.2.3 wartet auf dich",
    ]);
    expect(buttons[0]?.[0]?.text).toBe("🚀 waits 1.2.3");
  });
});

describe("🚀 in the list of /releases", () => {
  const REPO = "Dennis-Otto/daily";

  it("lets a release go that the chat never showed, quietly, and says so in the list", async () => {
    const { w, hub } = await served({ [REPO]: {}, "Dennis-Otto/other": {} });
    await ask(w);
    const answer = await press(w, await dataOf(REPO), { message_id: 100 });
    expect(answer).toMatchObject({
      text: "On its way: it goes out by itself once its checks are green.",
      show_alert: false,
    });
    expect(hub[REPO]?.auto).toBe(true);
    // Its message, in a topic of its own, with ✋ Hold back, and without a sound.
    const sent = w.net.telegram("sendMessage").at(-1)?.body;
    expect(sent).toMatchObject({
      disable_notification: true,
      message_thread_id: 900,
    });
    expect(sent?.text).toContain("Release 1.2.3");
    expect(sent?.reply_markup.inline_keyboard[0][0].text).toBe("✋ Hold back");
    expect(await recordOf(w, REPO)).toMatchObject({
      state: "wanted",
      asked: true,
      number: 30,
      version: "1.2.3",
    });
    const list = w.net.telegram("editMessageText").at(-1)?.body;
    expect(list?.message_id).toBe(100);
    expect(list?.text).toContain("daily 1.2.3</a> is on its way");
    expect(list?.reply_markup.inline_keyboard).toEqual([
      [{ text: "🚀 other 1.2.3", callback_data: expect.any(String) }],
    ]);
    // A second press of the old button says that it is on its way.
    expect(await press(w, await dataOf(REPO), undefined)).toMatchObject({
      text: "Auto-merge is on already: it goes out by itself once its checks are green.",
    });
    expect(w.net.telegram("editMessageText")).toHaveLength(1);
  });

  it("goes on with the message that the chat shows, and merges one that is green by now", async () => {
    const { w } = await served({
      [REPO]: { commit: "chore: notes", merge: "CLEAN" },
    });
    w.net.on("PUT", `/repos/${REPO}/pulls/30/merge`, () =>
      json({ merged: true }),
    );
    await shown(w, REPO, "ready", { topic: { thread: 5, name: "x" } });
    await ask(w);
    const messages = w.net.telegram("sendMessage").length;
    expect(await press(w, await dataOf(REPO), { message_id: 100 })).toEqual(
      expect.objectContaining({ text: "Merging." }),
    );
    // Its own message changes in place: no second one for the same release.
    expect(w.net.telegram("sendMessage")).toHaveLength(messages);
    expect(
      w.net.telegram("editMessageText").map((call) => call.body.message_id),
    ).toEqual([7, 100]);
    expect(await recordOf(w, REPO)).toMatchObject({ state: "merging" });
  });

  it("takes a release that the maintainer ignored, since he wants it now", async () => {
    const { w } = await served({ [REPO]: {} });
    await shown(w, REPO, "ignored", {
      ignoredFrom: "waits",
      topic: { thread: 5, name: "x" },
    });
    await ask(w);
    await press(w, await dataOf(REPO), { message_id: 100 });
    const item = await recordOf(w, REPO);
    expect(item).toMatchObject({ state: "wanted", topic: { thread: 5 } });
    expect(item).not.toHaveProperty("ignoredFrom");
  });

  it("starts nothing for a release that a check stopped since, or that is on its way", async () => {
    const { w, hub } = await served({ [REPO]: {} });
    await ask(w);
    await shown(w, REPO, "stopped");
    expect(
      await press(w, await dataOf(REPO), { message_id: 100 }),
    ).toMatchObject({
      text: "Nothing started: a check stops this release. Its message has 🔁 Rerun and 🛠 Start fix.",
      show_alert: true,
    });
    await shown(w, REPO, "wanted");
    expect(
      await press(w, await dataOf(REPO), { message_id: 100 }),
    ).toMatchObject({ show_alert: false });
    expect(hub[REPO]?.auto).toBe(false);
  });

  it("releases nothing by an old list, or of a pull request that moved on", async () => {
    const { w, hub } = await served({ [REPO]: {} });
    const old = {
      text: "This list is out of date: send /releases again.",
      show_alert: true,
    };
    // A button without its list, and one of the version before.
    expect(await press(w, await dataOf(REPO), { message_id: 1 })).toMatchObject(
      old,
    );
    await ask(w);
    expect(
      await press(w, await dataOf(REPO, "1.2.2"), { message_id: 1 }),
    ).toMatchObject(old);
    // A merge into main made another version of it since the list.
    (hub[REPO] as Hub).title = "chore: release 1.3.0";
    expect(await press(w, await dataOf(REPO), { message_id: 1 })).toMatchObject(
      {
        text: "This release changed since this message: use its newest message.",
        show_alert: true,
      },
    );
    (hub[REPO] as Hub).state = "closed";
    expect(await press(w, await dataOf(REPO), { message_id: 1 })).toMatchObject(
      { text: "Not merged: it isn't open.", show_alert: true },
    );
    expect(hub[REPO]?.auto).toBe(false);
    expect(await recordOf(w, REPO)).toBeNull();
    // The list stays as it is, with its button.
    expect(w.net.telegram("editMessageText")).toEqual([]);
    expect(await w.context.local.get<Listed[]>(LISTED)).toMatchObject([
      { standing: "waits" },
    ]);
  });

  it("says what GitHub refused", async () => {
    const { w } = await served({ [REPO]: {} });
    await ask(w);
    w.net.on("GET", /\/pulls\/\d+$/, () => json({ message: "Down" }, 503));
    expect(await press(w, await dataOf(REPO), { message_id: 1 })).toMatchObject(
      { text: "GitHub refused: Down", show_alert: true },
    );
  });

  it("keeps the release on its way through the next look of the pager", async () => {
    const { w, hub } = await served({ [REPO]: {} });
    await ask(w);
    await press(w, await dataOf(REPO), { message_id: 100 });
    (hub[REPO] as Hub).commit = "chore: write the changelog";
    expect(
      await apply(w.context, {
        repo: REPO,
        installation: 9,
        type: "release-check",
        numbers: [30],
      }),
    ).toContain("merges by itself once its checks pass");
    expect(await recordOf(w, REPO)).toMatchObject({ state: "wanted" });
  });
});
