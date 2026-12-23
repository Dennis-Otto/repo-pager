// A release pull request whose checks run only once somebody wants the release, as the
// release bot of the blueprint has it: what the chat says of it, 🚀 Release, which lets it
// go, by GitHub's auto-merge or by the pager where GitHub doesn't take that from the app,
// ✋ Hold back, and what stops it on its way.
import { afterEach, describe, expect, it, vi } from "vitest";

import { callbackData, headTag, keyboard } from "../src/buttons.ts";
import { proposalMessage } from "../src/control.ts";
import { open } from "../src/open.ts";
import { apply } from "../src/pager.ts";
import { HELD, type Held } from "../src/patience.ts";
import { afterPush } from "../src/release-ends.ts";
import {
  CARRY_LOOK,
  ITSELF_WITHIN,
  MERGES_WITHIN,
  OUT_WITHIN,
  WANTED_WITHIN,
} from "../src/releases.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import type { Item, Release } from "../src/things.ts";
import { about } from "../src/topics.ts";
import { handleUpdate, type Update } from "../src/updates.ts";
import { WAIT } from "../src/workflows.ts";
import {
  CHAT,
  json,
  type Net,
  REPO,
  START,
  type World,
  withControl,
  withTopics,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const at = { repo: REPO, installation: 9 };
const check: Signal = { ...at, type: "release-check", numbers: [30] };
const RUNS = `https://github.com/${REPO}/actions/runs`;
const NOTICE =
  "<!-- The daily release of the release bot -->\nIt merges daily.";

const notes = (...items: string[]) =>
  `Its version follows.\n\n<!-- The notes of the release follow. -->\n---\n\n## 1.2.3\n\n### Bug fixes\n\n${items
    .map((item) => `* ${item}`)
    .join("\n")}\n`;

/** What GitHub knows of the release pull request, which a test changes as it goes. */
interface Hub {
  sha: string;
  version: string;
  body: string;
  /** Its checks wait: its last commit starts none. */
  waits: boolean;
  mergeable: string;
  auto: boolean;
  state: "open" | "closed";
  merged: boolean;
  comments: { body?: string; user?: { type: string } | null }[];
  /** Its release bot takes the input with which an app asks for the checks. */
  takesWanted: boolean;
  /** What GitHub answers to auto-merge, on or off: null when it takes it. */
  refuses: string | null;
  required: string[];
  /** The newest attempt of each run of its checks, by its check suite. */
  runs: Record<
    number,
    {
      sha?: string;
      attempt?: number;
      status?: string;
      conclusion: string | null;
    }
  >;
  /** The jobs of each attempt of a run that failed. */
  failed: string[];
}

/** A chat with topics, and a repository whose release bot has its checks wait. */
async function served(
  fields: Partial<Hub> = {},
  settings: Parameters<typeof world>[0] = {},
): Promise<{ w: World; hub: Hub }> {
  const w = await world(settings);
  const hub: Hub = {
    sha: "abc",
    version: "1.2.3",
    body: notes("a fix"),
    waits: true,
    mergeable: "blocked",
    auto: false,
    state: "open",
    merged: false,
    comments: [],
    takesWanted: false,
    refuses: null,
    required: ["lint", "check"],
    runs: {},
    failed: ["check"],
    ...fields,
  };
  withTopics(w.net);
  withControl(w.net);
  const run = (suite: number) => {
    const { sha, attempt, status, conclusion } = hub.runs[suite] as NonNullable<
      Hub["runs"][number]
    >;
    return {
      id: suite,
      name: "CI",
      path: ".github/workflows/ci.yml",
      event: "pull_request",
      head_sha: sha ?? hub.sha,
      html_url: `${RUNS}/${suite}`,
      run_attempt: attempt,
      status: status ?? "completed",
      conclusion,
    };
  };
  w.net
    .on("GET", `/repos/${REPO}/pulls/30`, () =>
      json({
        number: 30,
        node_id: "PR_30",
        state: hub.state,
        merged: hub.merged,
        title: `chore: release ${hub.version}`,
        body: hub.body,
        mergeable_state: hub.mergeable,
        auto_merge: hub.auto ? { merge_method: "squash" } : null,
        html_url: `https://github.com/${REPO}/pull/30`,
        head: {
          ref: "release-please--branches--main",
          sha: hub.sha,
          repo: { full_name: REPO },
        },
        base: {
          ref: "main",
          repo: { full_name: REPO, default_branch: "main" },
        },
      }),
    )
    .on("GET", /\/git\/commits\/\w+$/, () =>
      json({
        message: `chore: write the changelog${hub.waits ? "\n\nThe checks run later. [skip ci]" : ""}`,
      }),
    )
    .on("GET", /\/issues\/30\/comments\?per_page=50$/, () => json(hub.comments))
    .on("GET", `/repos/${REPO}/rules/branches/main`, () =>
      json([
        {
          type: "required_status_checks",
          parameters: {
            required_status_checks: hub.required.map((context) => ({
              context,
            })),
          },
        },
      ]),
    )
    .on("GET", /check_suite_id=\d+/, (call) => {
      const suite = Number(/check_suite_id=(\d+)/.exec(call.url)?.[1]);
      return json({
        workflow_runs: hub.runs[suite] === undefined ? [] : [run(suite)],
      });
    })
    .on("GET", /\/actions\/runs\/\d+$/, (call) =>
      json(run(Number(/(\d+)$/.exec(call.url)?.[1]))),
    )
    .on("GET", /\/attempts\/\d+\/jobs/, (call) =>
      json({
        jobs: hub.failed.map((name, index) => ({
          name,
          conclusion: "failure",
          html_url: `${/runs\/\d+/.exec(call.url)?.[0].replace("runs", RUNS)}/job/${index + 1}`,
          steps: [{ name: "Run the tests", conclusion: "failure" }],
        })),
      }),
    )
    .on("GET", /\/check-runs\/\d+\/annotations/, () =>
      json([{ annotation_level: "failure", message: "Expected 1, got <2>" }]),
    )
    .on("POST", /\/rerun-failed-jobs$/, () => json({}, 201))
    .on("GET", `/repos/${REPO}/releases?per_page=10`, () => json([]))
    .on("POST", "/workflows/release.yml/dispatches", (call) =>
      call.body.inputs === undefined || hub.takesWanted
        ? new Response(null, { status: 204 })
        : json({ message: 'Unexpected inputs provided: ["wanted"]' }, 422),
    )
    .on(
      "POST",
      "/repos/Dennis-Otto/control/dispatches",
      () => new Response(null, { status: 204 }),
    )
    .on("PUT", `/repos/${REPO}/pulls/30/merge`, () => json({ merged: true }))
    .on("POST", "/graphql", (call) => {
      if (hub.refuses !== null) {
        return json({ data: null, errors: [{ message: hub.refuses }] });
      }
      hub.auto = String(call.body.query).includes("enablePullRequest");
      return json({ data: {} });
    });
  return { w, hub };
}

const sent = (w: World) =>
  w.net.telegram("sendMessage").map(({ body }) => ({
    text: String(body.text),
    rings: body.disable_notification !== true,
    buttons: (
      (body.reply_markup?.inline_keyboard ?? []) as { text: string }[][]
    )
      .flat()
      .map(({ text }) => text),
  }));
const edited = (w: World) =>
  w.net.telegram("editMessageText").map(({ body }) => String(body.text));
const release = async (w: World) =>
  (await w.context.store.get(await itemId(keys.release(REPO)))) as Release;
const held = async (w: World) =>
  (await w.context.local.get<Held[]>(HELD)) ?? [];
const mutations = (net: Net) =>
  net.github("/graphql").map(({ body }) => String(body.query));
/** The runs of the release bot that the pager started in the maintainer's name. */
const starts = (net: Net) =>
  net
    .github("/workflows/release.yml/dispatches")
    .filter(({ body }) => body.inputs === undefined);
const merges = (net: Net) => net.github("/pulls/30/merge");

/** The run of the schedule after some time. */
async function later(w: World, milliseconds: number) {
  w.clock.now += milliseconds;
  await runSchedule(w.context);
}

/** Press a button of the message of the release as it is, or one with other data. */
async function press(
  w: World,
  action: "merge" | "hold" | "rerun" | "fix" | "later",
  data?: string,
) {
  const item = await release(w);
  const update: Update = {
    callback_query: {
      id: "q",
      from: { id: CHAT },
      data: data ?? callbackData(action, item),
      message: { message_id: item.messageId as number },
    },
  };
  await handleUpdate(w.context, update);
  const answer = w.net.telegram("answerCallbackQuery").at(-1)?.body;
  return { text: String(answer?.text), alert: answer?.show_alert === true };
}

/** The release in the chat, with its checks waiting. */
async function shown(fields: Partial<Hub> = {}, settings = {}) {
  const served_ = await served(fields, settings);
  await apply(served_.w.context, check);
  await later(served_.w, WANTED_WITHIN);
  expect(await release(served_.w)).toMatchObject({ state: "waits" });
  return served_;
}

/** The release on its way, after 🚀 Release. */
async function wanted(fields: Partial<Hub> = {}) {
  const { w, hub } = await shown(fields);
  await press(w, "merge");
  expect(await release(w)).toMatchObject({ state: "wanted" });
  w.net.calls = [];
  return { w, hub };
}

const REFUSED = "Resource not accessible by integration";

describe("a release whose checks wait", () => {
  it("comes half an hour after it was seen, with what is in it and 🚀 Release, and never as green", async () => {
    const { w } = await served();
    expect(await apply(w.context, check)).toBe("#30 may be wanted at once");
    expect(await apply(w.context, check)).toBe("#30 may be wanted at once");
    // The message of a commit never changes, so GitHub is asked for it once.
    expect(w.net.github("/git/commits/abc")).toHaveLength(1);
    await later(w, WANTED_WITHIN - 1);
    expect(sent(w)).toEqual([]);
    await later(w, 1);
    expect(sent(w)).toEqual([
      {
        text: expect.stringMatching(
          /^📦 <b>Release 1\.2\.3<\/b>[\s\S]*• a fix[\s\S]*🕐 Its checks wait until you want it out: "Release" turns auto-merge on, and it goes out by itself once they are green\.$/,
        ),
        rings: true,
        buttons: ["🚀 Release", "⏰ Later", "✖ Ignore"],
      },
    ]);
    expect(await apply(w.context, check)).toBe("#30 shown already");
    expect(await held(w)).toEqual([]);
  });

  it("grows in place, without another sound, as more merges into it", async () => {
    const { w, hub } = await shown();
    Object.assign(hub, {
      sha: "def",
      version: "1.3.0",
      body: notes("a fix", "a second"),
    });
    expect(
      await apply(w.context, {
        ...at,
        type: "release-updated",
        number: 30,
        sha: "def",
      }),
    ).toBe("release unchanged");
    expect(await apply(w.context, check)).toBe(
      "#30 waits until somebody wants it",
    );
    expect(sent(w)).toHaveLength(1);
    expect(edited(w).at(-1)).toMatch(/Release 1\.3\.0[\s\S]*• a second/);
  });

  it("says nothing when somebody wants it on GitHub within that half hour", async () => {
    const { w, hub } = await served();
    await apply(w.context, check);
    hub.auto = true;
    hub.waits = false;
    expect(await apply(w.context, check)).toBe(
      "#30 not ready: its checks aren't all green (blocked); merges by itself once its checks pass",
    );
    await later(w, WANTED_WITHIN);
    hub.mergeable = "clean";
    expect(await apply(w.context, check)).toBe("#30 merges by itself");
    Object.assign(hub, { state: "closed", merged: true });
    await apply(w.context, { ...at, type: "release-merged", number: 30 });
    await later(w, OUT_WITHIN);
    expect(sent(w)).toEqual([]);
  });

  it("says nothing of one that the release bot merges daily, and says so when it didn't for two days", async () => {
    const { w, hub } = await served();
    // Its comment comes a moment after the pull request, and only a bot's counts.
    hub.comments = [
      { body: NOTICE, user: { type: "User" } },
      { body: NOTICE, user: null },
      { user: { type: "Bot" } },
    ];
    expect(await apply(w.context, check)).toBe("#30 may be wanted at once");
    hub.comments.push({ body: NOTICE, user: { type: "Bot" } });
    await later(w, WANTED_WITHIN);
    expect(sent(w)).toEqual([]);
    expect(await apply(w.context, check)).toBe("#30 goes out by itself");
    await later(w, ITSELF_WITHIN);
    expect(sent(w)).toEqual([
      {
        text: expect.stringContaining(
          "<i>⏳ The release bot was to release it by itself, and hasn't for two days.</i>",
        ),
        rings: true,
        buttons: ["🚀 Release", "⏰ Later", "✖ Ignore"],
      },
    ]);
  });

  it("says nothing of a green one either that the release bot merges by itself", async () => {
    // Of nothing but updates of dependencies, in the pull request of the blueprint.
    const { w, hub } = await served({
      waits: false,
      mergeable: "clean",
      body: notes("**deps:** update a to v2", "**deps-dev:** update b to v3"),
    });
    expect(await apply(w.context, check)).toBe("#30 goes out by itself");
    expect(w.net.github("/issues/30/comments?per_page=50")).toEqual([]);
    // Any other change waits for the maintainer.
    hub.body = notes("**deps:** update a to v2", "a fix");
    await w.context.local.put(HELD, []);
    expect(await apply(w.context, check)).toBe("#30 ready");
  });

  it("shows one whose comments GitHub doesn't show, and takes a commit that it can't read for one whose checks run", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w } = await served();
    w.net.on("GET", /\/issues\/30\/comments/, () =>
      json({ message: "no comments" }, 403),
    );
    await apply(w.context, check);
    await later(w, WANTED_WITHIN);
    expect(sent(w)).toHaveLength(1);
    w.net.on("GET", /\/git\/commits\/\w+$/, () =>
      json({ message: "no commit" }, 403),
    );
    const other = await served({ sha: "bcd" });
    other.w.net.on("GET", /\/git\/commits\/\w+$/, () =>
      json({ message: "no commit" }, 403),
    );
    expect(await apply(other.w.context, check)).toBe(
      "#30 not ready: its checks aren't all green (blocked)",
    );
    expect(warn.mock.calls.flat()).toEqual(
      expect.arrayContaining([
        "The comments of Dennis-Otto/demo#30 can't be read: GitHub answered 403: no comments",
        "The last commit of a release of Dennis-Otto/demo: GitHub answered 403: no commit",
      ]),
    );
  });

  it("fails its event when the network does, so that GitHub delivers it again", async () => {
    for (const call of ["checksWait", "releasesDaily"] as const) {
      const { w } = await served();
      vi.spyOn(w.context.github, call).mockRejectedValueOnce(
        new TypeError("lost"),
      );
      await expect(apply(w.context, check)).rejects.toThrow("lost");
      expect(await apply(w.context, check)).toBe("#30 may be wanted at once");
    }
  });

  it("turns green in place after the daily look of its release bot, and waits again after the next merge", async () => {
    const { w, hub } = await shown();
    Object.assign(hub, { sha: "day", waits: false });
    expect(await apply(w.context, check)).toBe(
      "#30 not ready: its checks aren't all green (blocked)",
    );
    expect(await release(w)).toMatchObject({ state: "waits" });
    hub.mergeable = "clean";
    expect(await apply(w.context, check)).toBe("#30 ready");
    expect(edited(w).at(-1)).toContain("Every check is green");
    Object.assign(hub, { sha: "next", waits: true, mergeable: "blocked" });
    await apply(w.context, {
      ...at,
      type: "release-updated",
      number: 30,
      sha: "next",
    });
    expect(await release(w)).toMatchObject({ state: "updating" });
    await apply(w.context, check);
    expect(edited(w).at(-1)).toContain(
      "🕐 Its checks wait until you want it out",
    );
    expect(sent(w)).toHaveLength(1);
  });

  it("leaves the message of the release before it alone until that one is out", async () => {
    const { w, hub } = await wanted();
    Object.assign(hub, { state: "closed", merged: true });
    await apply(w.context, { ...at, type: "release-merged", number: 30 });
    // The next release pull request comes minutes after the merge.
    Object.assign(hub, { state: "open", merged: false, version: "1.2.4" });
    Object.assign(hub, { auto: false, sha: "new" });
    expect(await apply(w.context, check)).toBe("#30 may be wanted at once");
    hub.auto = true;
    expect(await apply(w.context, check)).toMatch(/merges by itself/);
    hub.auto = false;
    await apply(w.context, check);
    expect(await release(w)).toMatchObject({
      version: "1.2.3",
      state: "merged",
    });
    // One that hangs, whose workflow is an alarm of its own, gives way in the end.
    await later(w, WANTED_WITHIN);
    expect(sent(w).at(-1)).toMatchObject({
      text: expect.stringContaining("Release 1.2.4"),
      rings: true,
    });
  });
});

describe("🚀 Release", () => {
  it("turns auto-merge on, and the release goes out by itself, which the chat says quietly", async () => {
    const { w, hub } = await shown();
    await press(w, "later");
    expect(await press(w, "merge")).toEqual({
      text: "On its way: it goes out by itself once its checks are green.",
      alert: false,
    });
    expect(mutations(w.net)).toEqual([
      expect.stringContaining("enablePullRequestAutoMerge"),
    ]);
    expect(w.net.github("/graphql")[0]?.body.variables).toEqual({
      pull: "PR_30",
    });
    // With no more than the app may do already.
    expect(
      w.net.github("/access_tokens").map(({ body }) => body.permissions),
    ).toContainEqual({ contents: "write" });
    expect(starts(w.net)).toEqual([]);
    expect(edited(w).at(-1)).toMatch(
      /• a fix\n\n🚀 On its way: it goes out by itself once its checks are green, with all that merges until then\.$/,
    );
    const item = await release(w);
    expect(keyboard(item, w.context.t).flat()).toMatchObject([
      { text: "✋ Hold back" },
    ]);
    expect(item.snoozedUntil).toBeNull();
    // It waits for its checks, not for the maintainer.
    expect(await open(w.context)).toContain("Nothing waits for you");

    // GitHub's own event of it, a new head with more in it, and its green checks.
    await apply(w.context, check);
    Object.assign(hub, {
      sha: "def",
      waits: false,
      body: notes("a fix", "a second"),
    });
    await apply(w.context, check);
    expect(edited(w).at(-1)).toMatch(/• a second[\s\S]*🚀 On its way/);
    hub.mergeable = "clean";
    expect(await apply(w.context, check)).toBe("#30 merges by itself");
    Object.assign(hub, { state: "closed", merged: true });
    await apply(w.context, { ...at, type: "release-merged", number: 30 });
    const published: Signal = {
      ...at,
      type: "release-published",
      tag: "v1.2.3",
    };
    await apply(w.context, published);
    expect(sent(w).slice(1)).toEqual([
      {
        text: `🎉 <b>Release 1.2.3</b> is out: <a href="https://github.com/${REPO}/releases/tag/v1.2.3">v1.2.3</a>`,
        rings: false,
        buttons: [],
      },
    ]);
    // The same event again says it no second time.
    await apply(w.context, published);
    expect(sent(w)).toHaveLength(2);
    expect(await release(w)).not.toHaveProperty("asked");
  });

  it("does nothing the second time, and says that the release is on its way", async () => {
    const { w } = await shown();
    const data = callbackData("merge", await release(w));
    await press(w, "merge", data);
    expect(await press(w, "merge", data)).toEqual({
      text: "Nothing done, since this moved on: 🚀 On its way: it goes out by itself once its checks are green, with all that merges until then.",
      alert: true,
    });
    expect(mutations(w.net)).toHaveLength(1);
  });

  it("says that somebody merged it in between, and so does its message", async () => {
    const { w, hub } = await shown();
    Object.assign(hub, { state: "closed", merged: true });
    expect(await press(w, "merge")).toEqual({
      text: "Nothing done, since this moved on: 🔀 Merged: the release is being published…",
      alert: true,
    });
    expect(await release(w)).toMatchObject({ state: "merged" });
    expect(mutations(w.net)).toEqual([]);
  });

  it("releases nothing whose pull request was closed, or whose version isn't the one of the button", async () => {
    const { w, hub } = await shown();
    hub.state = "closed";
    expect((await press(w, "merge")).text).toBe("Not merged: it isn't open.");
    hub.state = "open";
    const { id } = await release(w);
    const moved =
      "This release changed since this message: use its newest message.";
    expect(
      (await press(w, "merge", `merge:${id}:${headTag("1.2.2")}`)).text,
    ).toBe(moved);
    // The event of the new version is still on its way.
    hub.version = "1.3.0";
    expect((await press(w, "merge", `merge:${id}`)).text).toBe(moved);
    expect(mutations(w.net)).toEqual([]);
  });

  it("finds auto-merge on already, which somebody turned on in the same moment", async () => {
    const { w, hub } = await shown();
    hub.auto = true;
    expect((await press(w, "merge")).text).toBe(
      "Auto-merge is on already: it goes out by itself once its checks are green.",
    );
    expect(mutations(w.net)).toEqual([]);
    expect(await release(w)).toMatchObject({ state: "wanted", asked: true });
  });

  it("merges one that is green by now, whether the pager or GitHub sees it first", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const mergeable of ["clean", "blocked"]) {
      const { w, hub } = await shown();
      Object.assign(hub, {
        sha: "day",
        waits: false,
        mergeable,
        refuses: "Pull request Pull request is in clean status",
      });
      expect((await press(w, "merge")).text).toBe("Merging.");
      expect(merges(w.net).map(({ body }) => body.sha)).toEqual(["day"]);
      expect(await release(w)).toMatchObject({ state: "merging" });
    }
  });

  it("carries it where GitHub takes no auto-merge from the app: a run in the maintainer's name, and the merge once it is green", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await shown({ refuses: REFUSED });
    expect((await press(w, "merge")).text).toBe(
      "On its way: it goes out by itself once its checks are green.",
    );
    expect(starts(w.net)).toMatchObject([
      {
        body: { ref: "main" },
        headers: { authorization: "Bearer user-token" },
      },
    ]);
    // The head whose checks were started already starts none again.
    await apply(w.context, check);
    expect(starts(w.net)).toHaveLength(1);
    // The run brings a head whose checks run.
    Object.assign(hub, { sha: "def", waits: false });
    await apply(w.context, check);
    expect(merges(w.net)).toEqual([]);
    hub.mergeable = "clean";
    expect(await apply(w.context, check)).toBe(
      "#30 merged, since its checks are green",
    );
    expect(merges(w.net).map(({ body }) => body)).toEqual([
      { merge_method: "squash", sha: "def" },
    ]);
    expect(await release(w)).toMatchObject({ state: "merging", asked: true });
    // Another check of the same head that ends in this moment merges nothing twice.
    expect(await apply(w.context, check)).toBe("#30 shown already");
    expect(sent(w)).toHaveLength(1);
  });

  it("asks the release bot for the checks as the app, where it takes that, without the maintainer's token", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await shown(
      { refuses: REFUSED, takesWanted: true },
      { userToken: null },
    );
    expect((await press(w, "merge")).text).toBe(
      "On its way: it goes out by itself once its checks are green.",
    );
    const runs = () => w.net.github("/workflows/release.yml/dispatches");
    expect(runs()).toMatchObject([
      {
        body: { ref: "main", inputs: { wanted: "true" } },
        headers: { authorization: expect.stringMatching(/^Bearer ghs_test_/) },
      },
    ]);
    expect(starts(w.net)).toEqual([]);
    expect(await release(w)).toMatchObject({ state: "wanted", carried: true });
    // The next head of the pull request gets its checks the same way.
    hub.sha = "def";
    await apply(w.context, check);
    expect(runs()).toHaveLength(2);
  });

  it("carries one whose checks run already without another run", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await shown({ refuses: REFUSED });
    Object.assign(hub, { sha: "day", waits: false });
    await press(w, "merge");
    expect(starts(w.net)).toEqual([]);
    expect(await release(w)).toMatchObject({ state: "wanted", carried: true });
  });

  it("says where to do it when nothing may start its checks, and keeps its button", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w } = await shown({ refuses: REFUSED }, { userToken: null });
    expect(await press(w, "merge")).toEqual({
      text: "Not started: GitHub lets neither the app nor GITHUB_USER_TOKEN do it. Turn auto-merge on in the pull request.",
      alert: true,
    });
    expect(await release(w)).toMatchObject({ state: "waits" });
    expect(await release(w)).not.toHaveProperty("carried");
    expect(w.net.telegram("editMessageReplyMarkup")).toEqual([]);
  });

  it("names a token that expired, and an answer that didn't come", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w } = await shown({ refuses: REFUSED });
    w.net.on("POST", "/workflows/release.yml/dispatches", () =>
      json({ message: "Bad credentials" }, 401),
    );
    expect((await press(w, "merge")).text).toMatch(
      /^GitHub refuses GITHUB_USER_TOKEN: it expired or was revoked\./,
    );
    const { NoAnswer } = await import("../src/github-errors.ts");
    vi.spyOn(w.context.github, "startRelease").mockRejectedValueOnce(
      new NoAnswer(),
    );
    expect((await press(w, "merge")).text).toMatch(/^⏳ GitHub gave no answer/);
    vi.spyOn(w.context.github, "startRelease").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(press(w, "merge")).rejects.toThrow("lost");
    vi.spyOn(w.context.github, "autoMerge").mockRejectedValueOnce(
      new NoAnswer(),
    );
    expect((await press(w, "merge")).text).toMatch(/^⏳ GitHub gave no answer/);
    vi.spyOn(w.context.github, "autoMerge").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(press(w, "merge")).rejects.toThrow("lost");
    expect(await release(w)).toMatchObject({ state: "waits" });
  });

  it("is what the control repository's proposal to merge does too, by the version", async () => {
    const { w } = await shown();
    const item = await release(w);
    const { text, keyboard: buttons } = proposalMessage(
      {
        text: "It is ready.",
        action: "merge",
        target: { kind: "release", repo: REPO },
      },
      item,
      w.context.t,
    );
    expect(text).toContain("👉 🚀 Release 1.2.3");
    expect(buttons).toEqual([
      [
        {
          text: "✅ Confirm",
          callback_data: `merge:${item.id}:${headTag("1.2.3")}`,
        },
      ],
    ]);
  });
});

describe("a text in the topic of a release", () => {
  const proposed = async (w: World, action: "hold" | "rerun" | "fix") =>
    proposalMessage(
      { text: "Yes.", action, target: { kind: "release", repo: REPO } },
      await release(w),
      w.context.t,
    );

  it("can hold it back, and run the check again or fix it that stops it", async () => {
    const { w } = await shown();
    const item = await release(w);
    // One that nobody wants yet has nothing to hold back.
    expect((await proposed(w, "hold")).text).toContain(
      "doesn't offer ✋ Hold back now",
    );
    await w.context.store.put({ ...item, state: "wanted" });
    expect((await proposed(w, "hold")).keyboard).toEqual([
      [{ text: "✅ Confirm", callback_data: `hold:${item.id}` }],
    ]);
    await w.context.store.put({
      ...item,
      state: "stopped",
      stopped: { sha: "abc", runs: [5], url: `${RUNS}/5`, jobs: [] },
    });
    for (const action of ["rerun", "fix"] as const) {
      const { text, keyboard: buttons } = await proposed(w, action);
      expect(text).toContain("1.2.3: ");
      expect(buttons).toEqual([
        [{ text: "✅ Confirm", callback_data: `${action}:${item.id}` }],
      ]);
    }
  });

  it("comes with the run and the jobs that stop it", async () => {
    const { w } = await shown();
    const item = await release(w);
    const pull = `https://github.com/${REPO}/pull/30`;
    expect(about(item, START, w.context.t).links).toEqual([pull]);
    const url = `${RUNS}/5`;
    const stopped = {
      sha: "abc",
      runs: [5],
      url,
      jobs: [{ name: "check", url: `${url}/job/7` }],
    };
    expect(
      about({ ...item, state: "stopped", stopped }, START, w.context.t).links,
    ).toEqual([pull, url, `${url}/job/7`]);
  });
});

describe("a release that the pager carries", () => {
  it("gets its checks anew with each head that a merge into main gives it", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted({ refuses: REFUSED });
    Object.assign(hub, { sha: "def", version: "1.3.0" });
    expect(await apply(w.context, check)).toBe(
      "#30 not ready: its checks wait; its checks start",
    );
    expect(await apply(w.context, check)).toMatch(/merges by itself/);
    expect(starts(w.net)).toHaveLength(1);
    expect(await release(w)).toMatchObject({
      version: "1.3.0",
      state: "wanted",
      carried: true,
      started: "def",
    });
  });

  it("comes back, which notifies, when its checks can't start any more", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted({ refuses: REFUSED });
    w.net.on("POST", "/workflows/release.yml/dispatches", () =>
      json({ message: "Workflow was disabled" }, 422),
    );
    hub.sha = "def";
    expect(await apply(w.context, check)).toBe(
      "#30 not ready: its checks wait; its checks can't start: Workflow was disabled",
    );
    expect(sent(w)).toEqual([
      {
        text: expect.stringContaining(
          "<i>⚠️ Its checks didn't start: GitHub refused a run of Release (Workflow was disabled).</i>",
        ),
        rings: true,
        buttons: ["🚀 Release", "⏰ Later", "✖ Ignore"],
      },
    ]);
    // A network that fails has GitHub deliver the event again.
    await press(w, "merge").catch(() => undefined);
    const again = await wanted({ refuses: REFUSED });
    again.hub.sha = "ghi";
    vi.spyOn(again.w.context.github, "startRelease").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(apply(again.w.context, check)).rejects.toThrow("lost");
    await apply(again.w.context, check);
    expect(await release(again.w)).toMatchObject({ started: "ghi" });
  });

  it("merges with checks that no rule requires still red, as GitHub's auto-merge does", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted({ refuses: REFUSED });
    Object.assign(hub, { sha: "def", waits: false, mergeable: "unstable" });
    expect(await apply(w.context, check)).toBe(
      "#30 merged, since its checks are green",
    );
    // Where no rule requires any, GitHub calls it so while they run.
    const loose = await wanted({ refuses: REFUSED, required: [] });
    Object.assign(loose.hub, {
      sha: "def",
      waits: false,
      mergeable: "unstable",
    });
    expect(await apply(loose.w.context, check)).toMatch(/^#30 not ready/);
    expect(merges(loose.w.net)).toEqual([]);
  });

  it("leaves one that somebody merged or pushed to in this moment to its next event, and gives back any other", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const next of [
      { state: "closed" as const, merged: true },
      { sha: "newer", mergeable: "blocked" },
      {},
    ]) {
      const { w, hub } = await wanted({ refuses: REFUSED });
      Object.assign(hub, { sha: "def", waits: false, mergeable: "clean" });
      w.net.on("PUT", `/repos/${REPO}/pulls/30/merge`, () => {
        Object.assign(hub, next);
        return json({ message: "Pull Request is not mergeable" }, 405);
      });
      const outcome = await apply(w.context, check);
      if (Object.keys(next).length > 0) {
        expect(outcome).toBe("#30 moved on while the pager merged it");
        expect(await release(w)).toMatchObject({ state: "wanted" });
        expect(sent(w)).toEqual([]);
      } else {
        expect(outcome).toBe(
          "#30 not merged: GitHub answered 405: Pull Request is not mergeable",
        );
        expect(sent(w)).toEqual([
          {
            text: expect.stringContaining(
              "<i>GitHub didn't merge it: Pull Request is not mergeable</i>",
            ),
            rings: true,
            buttons: ["🔀 Merge", "⏰ Later", "✖ Ignore"],
          },
        ]);
      }
    }
    const { w, hub } = await wanted({ refuses: REFUSED });
    Object.assign(hub, { sha: "def", waits: false, mergeable: "clean" });
    vi.spyOn(w.context.github, "merge").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(apply(w.context, check)).rejects.toThrow("lost");
  });

  it("is merged by the schedule when the event of its last check never came", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted({ refuses: REFUSED });
    Object.assign(hub, { sha: "def", waits: false });
    // It still runs, so it is looked at again.
    await later(w, CARRY_LOOK);
    expect(merges(w.net)).toEqual([]);
    expect(sent(w)).toEqual([]);
    hub.mergeable = "clean";
    await later(w, CARRY_LOOK);
    expect(merges(w.net)).toHaveLength(1);
  });
});

describe("✋ Hold back", () => {
  it("turns auto-merge off, and the release waits again", async () => {
    const { w, hub } = await wanted();
    expect(await press(w, "hold")).toEqual({
      text: "Held back: it goes out once you want it.",
      alert: false,
    });
    expect(mutations(w.net)).toEqual([
      expect.stringContaining("disablePullRequestAutoMerge"),
    ]);
    expect(await release(w)).toMatchObject({ state: "waits" });
    expect(await release(w)).not.toHaveProperty("asked");
    expect(hub.auto).toBe(false);
    // GitHub's event of it changes nothing.
    expect(await apply(w.context, check)).toBe("#30 shown already");
  });

  it("lets go of one that the pager carries, without a word to GitHub", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted({ refuses: REFUSED });
    await press(w, "hold");
    expect(mutations(w.net)).toEqual([]);
    Object.assign(hub, { sha: "def", waits: false, mergeable: "clean" });
    expect(await apply(w.context, check)).toBe("#30 ready");
    expect(merges(w.net)).toEqual([]);
  });

  it("says where to do it when GitHub refuses, and what became of it when it is out", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await wanted();
    hub.refuses = REFUSED;
    expect(await press(w, "hold")).toEqual({
      text: "GitHub doesn't let the app turn auto-merge off: do it in the pull request.",
      alert: true,
    });
    expect(await release(w)).toMatchObject({ state: "wanted" });
    vi.spyOn(w.context.github, "autoMerge").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(press(w, "hold")).rejects.toThrow("lost");
    Object.assign(hub, { state: "closed", merged: true });
    expect((await press(w, "hold")).text).toContain("🔀 Merged");
  });

  it("on GitHub counts too: its checks decide whether it is ready", async () => {
    const { w, hub } = await wanted();
    Object.assign(hub, { auto: false, waits: false });
    // The head that the checks run on is another commit than the one that waited.
    hub.sha = "def";
    expect(await apply(w.context, check)).toBe(
      "#30 not ready: its checks aren't all green (blocked)",
    );
    expect(await release(w)).toMatchObject({ state: "updating" });
    expect(await release(w)).not.toHaveProperty("asked");
    // One whose checks never started waits again.
    const waiting = await wanted();
    waiting.hub.auto = false;
    await apply(waiting.w.context, check);
    expect(await release(waiting.w)).toMatchObject({ state: "waits" });
  });
});

describe("what stops a release", () => {
  /** The end of a run of its checks that failed. */
  const failure = (suite = 600): Signal => ({ ...check, suite }) as Signal;

  /** One on its way, whose checks run. */
  async function running(fields: Partial<Hub> = {}) {
    const { w, hub } = await wanted();
    Object.assign(hub, { waits: false, ...fields });
    return { w, hub };
  }

  it("notifies once a check that it needs failed for good, with what broke", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 1, conclusion: "failure" };
    expect(await apply(w.context, failure())).toBe(
      "#30 a check failed, which waits for its rerun",
    );
    // The bot of the checks runs it again: still running, and red once more.
    hub.runs[600] = { attempt: 2, status: "in_progress", conclusion: null };
    await later(w, WAIT);
    expect(sent(w)).toEqual([]);
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    expect(await apply(w.context, failure())).toBe(
      `#30 stopped by run 600 of ${REPO}#30`,
    );
    expect(sent(w)).toEqual([
      {
        text: `⛔ <b>Release 1.2.3</b> of <a href="https://github.com/${REPO}">${REPO}</a> is stopped: <a href="https://github.com/${REPO}/pull/30">#30</a>\nA check that it needs failed.\nFailed: <a href="${RUNS}/600/job/1">check</a> › Run the tests\n<blockquote>Expected 1, got &lt;2&gt;</blockquote>`,
        rings: true,
        buttons: ["🔁 Rerun", "🛠 Start fix", "⏰ Later", "✖ Ignore"],
      },
    ]);
    expect(await held(w)).toMatchObject([{ why: "wanted" }]);
    // The same end again, and a pass of another check, change nothing.
    expect(await apply(w.context, failure())).toBe(
      "#30 stopped by that run already",
    );
    await apply(w.context, check);
    expect(await release(w)).toMatchObject({ state: "stopped" });
    expect(await open(w.context)).toContain("1.2.3");
    // The control repository reads the error on GitHub itself.
    const item = await release(w);
    expect(JSON.stringify(about(item, START, w.context.t))).not.toContain(
      "Expected 1",
    );
  });

  it("shows after ten minutes when no rerun came, and says nothing when one passed", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 1, conclusion: "failure" };
    hub.runs[601] = { attempt: 1, conclusion: "timed_out" };
    await apply(w.context, failure());
    await apply(w.context, failure(601));
    hub.runs[601] = { attempt: 2, conclusion: "success" };
    await later(w, WAIT);
    expect(sent(w)).toHaveLength(1);
    expect(await release(w)).toMatchObject({
      stopped: { runs: [600], url: `${RUNS}/600/attempts/1` },
    });
  });

  it("lets a release go whose check passed in its rerun, without a word of how long it took", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 1, conclusion: "failure" };
    await apply(w.context, failure());
    hub.runs[600] = { attempt: 2, conclusion: "success" };
    hub.mergeable = "clean";
    await later(w, WAIT);
    expect(sent(w)).toEqual([]);
    expect(await held(w)).toMatchObject([{ why: "green abc" }]);
  });

  it("lists another check that fails on the same head, without a second sound", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    hub.runs[601] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    hub.failed = ["check", "lint"];
    await apply(w.context, failure(601));
    expect(sent(w)).toHaveLength(1);
    expect(edited(w).at(-1)).toMatch(/Failed: .*check<\/a>.*lint<\/a>/);
    expect(await release(w)).toMatchObject({ stopped: { runs: [600, 601] } });
  });

  it("notifies on the next head only when something else stops it there", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    const push = async (sha: string) => {
      hub.sha = sha;
      hub.runs[600] = { attempt: 2, conclusion: "failure" };
      await apply(w.context, {
        ...at,
        type: "release-updated",
        number: 30,
        sha,
      });
      expect(await release(w)).toMatchObject({ state: "wanted" });
      await apply(w.context, failure());
      expect(await release(w)).toMatchObject({ state: "stopped" });
    };
    await push("def");
    expect(sent(w)).toHaveLength(1);
    hub.failed = ["lint"];
    await push("ghi");
    expect(sent(w)).toHaveLength(2);
    // Green after all: it goes out.
    hub.mergeable = "clean";
    await apply(w.context, check);
    Object.assign(hub, { state: "closed", merged: true });
    await apply(w.context, { ...at, type: "release-merged", number: 30 });
    expect(await release(w)).toMatchObject({ state: "merged", asked: true });
  });

  it("is no check that no rule requires, no old head, and no run that GitHub doesn't know", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    hub.failed = ["performance"];
    await apply(w.context, failure());
    hub.failed = ["check"];
    hub.runs[600] = { attempt: 2, conclusion: "failure", sha: "old" };
    await apply(w.context, failure());
    hub.runs = {};
    await apply(w.context, failure());
    // Nor one whose end GitHub doesn't name; one without its attempt is the first.
    hub.runs[600] = { conclusion: null };
    await apply(w.context, failure());
    expect(await held(w)).toHaveLength(1);
    hub.runs[600] = { conclusion: "failure" };
    expect(await apply(w.context, failure())).toBe(
      "#30 a check failed, which waits for its rerun",
    );
    expect(await release(w)).toMatchObject({ state: "wanted" });
    expect(sent(w)).toEqual([]);
  });

  it("counts every check where GitHub names neither the rules nor the jobs", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    w.net
      .on("GET", `/repos/${REPO}/rules/branches/main`, () =>
        json({ message: "no rules" }, 403),
      )
      .on("GET", /\/attempts\/2\/jobs/, () =>
        json({ message: "no jobs" }, 500),
      );
    await apply(w.context, failure());
    expect(sent(w)[0]?.text).toContain(
      `<a href="${RUNS}/600/attempts/2">The run that failed</a>`,
    );
    expect(warn).toHaveBeenCalledWith(
      `The required checks of ${REPO}: GitHub answered 403: no rules`,
    );
    // What Claude gets then names the run.
    await press(w, "fix");
    expect(
      w.net.github("/control/dispatches")[0]?.body.client_payload.entries,
    ).toEqual([
      {
        label: `Release 1.2.3 is stopped: ${RUNS}/600/attempts/2 fails`,
        url: `${RUNS}/600/attempts/2`,
      },
    ]);
    const lost = await running();
    lost.hub.runs[600] = { attempt: 2, conclusion: "failure" };
    vi.spyOn(lost.w.context.github, "requiredChecks").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    await expect(apply(lost.w.context, failure())).rejects.toThrow("lost");
  });

  it("only edits the message of one that nobody wants, and says nothing of one that the chat doesn't show", async () => {
    const { w, hub } = await shown();
    Object.assign(hub, { sha: "day", waits: false });
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    expect(sent(w)).toHaveLength(1);
    expect(edited(w).at(-1)).toContain("is stopped");
    // Its checks run again: they decide whether it is ready.
    expect((await press(w, "rerun")).text).toBe(
      "The failed checks run again: once they are green, the release goes on.",
    );
    expect(await release(w)).toMatchObject({ state: "updating" });
    const other = await served({ waits: false });
    other.hub.runs[600] = { attempt: 2, conclusion: "failure" };
    expect(await apply(other.w.context, failure())).toBe(
      "#30 not ready: its checks aren't all green (blocked)",
    );
    expect(sent(other.w)).toEqual([]);
  });

  it("notifies of one that went by itself and that the chat never showed", async () => {
    const { w, hub } = await served({ auto: true, waits: false });
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    expect(sent(w)).toMatchObject([
      { text: expect.stringContaining("⛔"), rings: true },
    ]);
  });

  it("goes on with 🔁 Rerun, also when its checks passed or run already", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    await press(w, "rerun");
    expect(w.net.github("/actions/runs/600/rerun-failed-jobs")).toHaveLength(1);
    expect(await release(w)).toMatchObject({ state: "wanted" });
    // Red again: the maintainer asked for it, so it is news.
    hub.runs[600] = { attempt: 3, conclusion: "failure" };
    await apply(w.context, failure());
    expect(sent(w)).toHaveLength(2);
    hub.runs[600] = { attempt: 4, status: "in_progress", conclusion: null };
    expect(await press(w, "rerun")).toEqual({
      text: "Nothing was started: they run already, or passed on a retry.",
      alert: true,
    });
    expect(await release(w)).toMatchObject({ state: "wanted" });
  });

  it("goes to Claude with 🛠 Start fix, as an alarm with its one entry", async () => {
    const { w, hub } = await running();
    hub.runs[600] = { attempt: 2, conclusion: "failure" };
    await apply(w.context, failure());
    const { id } = await release(w);
    await press(w, "fix");
    expect(w.net.github("/control/dispatches")[0]?.body).toMatchObject({
      event_type: "pager-fix",
      client_payload: {
        item: id,
        repo: REPO,
        kind: "alarm",
        entries: [
          {
            label: "Release 1.2.3 is stopped: check fails",
            url: `${RUNS}/600/attempts/2`,
          },
        ],
      },
    });
    const item = await release(w);
    expect(item.state).toBe("fixing");
    expect(keyboard(item, w.context.t).flat()).toMatchObject([
      { text: "⏰ Later" },
      { text: "✖ Ignore" },
    ]);
    // The answer didn't come: its buttons are back.
    await later(w, 61 * 60_000);
    expect(await release(w)).toMatchObject({ state: "stopped" });
  });

  it("is said of one that is still open six hours after it was wanted, and again only six hours later", async () => {
    const { w, hub } = await wanted();
    await later(w, OUT_WITHIN);
    expect(sent(w)).toEqual([
      {
        text: expect.stringMatching(
          /^⛔[\s\S]*\nIt is wanted, and still open 6 hours later: look at it on GitHub\.$/,
        ),
        rings: true,
        buttons: ["✋ Hold back", "⏰ Later", "✖ Ignore"],
      },
    ]);
    await apply(w.context, check);
    expect(await release(w)).toMatchObject({ state: "stopped" });
    await apply(w.context, {
      ...at,
      type: "release-updated",
      number: 30,
      sha: "def",
    });
    hub.sha = "def";
    await apply(w.context, check);
    expect(await release(w)).toMatchObject({ state: "wanted" });
    await later(w, OUT_WITHIN - 1);
    expect(sent(w)).toHaveLength(1);
    // Turned off on GitHub, it waits for nothing any more.
    await later(w, OUT_WITHIN);
    expect(sent(w)).toHaveLength(2);
    Object.assign(hub, { auto: false, waits: false, sha: "ghi" });
    await apply(w.context, check);
    expect(await release(w)).toMatchObject({ state: "updating" });
  });

  it("counts the hours from when it was wanted, also when nobody told the pager", async () => {
    const { w, hub } = await served();
    await apply(w.context, check);
    // The event of its auto-merge never came.
    hub.auto = true;
    await later(w, WANTED_WITHIN);
    expect(sent(w)).toEqual([]);
    await later(w, OUT_WITHIN);
    expect(sent(w)).toHaveLength(1);
  });

  it("is said of one that merges by itself and that the chat never showed", async () => {
    const { w } = await served({ auto: true, waits: false });
    await apply(w.context, check);
    await later(w, OUT_WITHIN);
    expect(sent(w)).toMatchObject([
      {
        text: expect.stringContaining("still open 6 hours later"),
        rings: true,
      },
    ]);
  });

  it("is said of one that is green, and that GitHub leaves open", async () => {
    const { w, hub } = await running({ sha: "def", mergeable: "clean" });
    await apply(w.context, check);
    await later(w, MERGES_WITHIN);
    expect(sent(w)).toEqual([
      {
        text: expect.stringContaining(
          "⏳ Auto-merge is on, but GitHub hasn't merged it for half an hour.",
        ),
        rings: true,
        buttons: ["🔀 Merge", "⏰ Later", "✖ Ignore"],
      },
    ]);
    // Once is enough for this head.
    expect(await apply(w.context, check)).toBe("#30 shown already");
    hub.sha = "ghi";
    expect(await apply(w.context, check)).toBe("#30 merges by itself");
  });

  it("is the end of a pull request that somebody closed, when the maintainer wanted it", async () => {
    const { w } = await wanted();
    await apply(w.context, { ...at, type: "release-closed", number: 30 });
    expect(sent(w)).toEqual([
      {
        text: "⛔ Its pull request was closed without a merge, so it doesn't go out.",
        rings: true,
        buttons: [],
      },
    ]);
    expect(await release(w)).toMatchObject({ state: "done" });
    expect(await release(w)).not.toHaveProperty("asked");
    // The same event again says it no second time.
    await apply(w.context, { ...at, type: "release-closed", number: 30 });
    expect(sent(w)).toHaveLength(1);
  });
});

describe("🔀 Merge", () => {
  it("says that somebody merged the release in between", async () => {
    const { w, hub } = await served({ waits: false, mergeable: "clean" });
    await apply(w.context, check);
    Object.assign(hub, { state: "closed", merged: true });
    expect(await press(w, "merge")).toEqual({
      text: "Nothing done, since this moved on: 🔀 Merged: the release is being published…",
      alert: true,
    });
    expect(await release(w)).toMatchObject({ state: "merged" });
    expect(merges(w.net)).toEqual([]);
  });
});

describe("the last commit of a release pull request", () => {
  it("is asked for once, of some two hundred commits", async () => {
    const { w } = await served();
    w.net.on("GET", /\/git\/commits\/none$/, () => json({}));
    const waits = (sha: string) => w.context.github.checksWait(9, REPO, sha);
    expect(await waits("none")).toBe(false);
    for (let index = 0; index < 200; index += 1) {
      expect(await waits(`sha${index}`)).toBe(true);
    }
    const asked = () => w.net.github("/git/commits/sha199").length;
    expect(await waits("sha199")).toBe(true);
    expect(asked()).toBe(1);
    // The others went from the memory, which is no more than that.
    await waits("sha0");
    expect(w.net.github("/git/commits/sha0")).toHaveLength(2);
  });
});

describe("a new head of a release", () => {
  const item = (state: Release["state"], fields: object = {}) =>
    ({ kind: "release", number: 30, sha: "abc", state, ...fields }) as Release;
  const next = (it: Item, sha = "def") =>
    afterPush(it as Release, { number: 30, sha });

  it("has one that was green or stopped wait for its checks, and leaves the others", () => {
    expect(next(item("ready"))).toBe("updating");
    expect(next(item("ready"), "abc")).toBeNull();
    expect(next({ ...item("ready"), number: 29 })).toBeNull();
    expect(next(item("stopped", { wantedAt: 1 }))).toBe("wanted");
    expect(next(item("stopped"))).toBe("updating");
    // A fix that is under way ends with its answer.
    expect(next(item("fixing", { jobStarted: 1 }))).toBeNull();
    expect(next(item("fixing", { stopped: { wanted: true } }))).toBe("wanted");
    expect(next(item("fixing", { stopped: {} }))).toBe("updating");
    for (const state of ["waits", "wanted", "merged"] as const) {
      expect(next(item(state))).toBeNull();
    }
  });
});
