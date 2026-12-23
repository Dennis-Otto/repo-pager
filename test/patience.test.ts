// What mostly ends by itself gets a moment before the pager says a word: the first
// attempt of a release workflow that failed, which the bot of the checks runs again,
// and a release pull request with auto-merge on, which GitHub merges in the moment in
// which its checks pass.
import { afterEach, describe, expect, it, vi } from "vitest";

import { SUBREQUESTS } from "../src/deliveries.ts";
import { apply } from "../src/pager.ts";
import { HELD, type Held } from "../src/patience.ts";
import { MERGES_WITHIN } from "../src/releases.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import type { Alarm, Release } from "../src/things.ts";
import { RERUN_FOR, WAIT } from "../src/workflows.ts";
import { json, REPO, START, type World, world } from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const at = { repo: REPO, installation: 9 };
const RELEASE = ".github/workflows/release.yml";
const RUNS = `https://github.com/${REPO}/actions/runs`;

const texts = (w: World, method = "sendMessage") =>
  w.net.telegram(method).map((call) => String(call.body.text));

const held = async (w: World) =>
  (await w.context.local.get<Held[]>(HELD)) ?? [];

describe("a release workflow that fails", () => {
  /** The end of an attempt of the run 3 of the release workflow that failed. */
  const failed = (attempt: number, run = 3): Signal => ({
    ...at,
    type: "failing",
    key: `workflow:${RELEASE}`,
    label: { key: "entry.release", values: { name: "Release" } },
    url: `${RUNS}/${run}/attempts/${attempt}`,
    run,
    attempt,
  });
  const passed = (run: number, dispatched = false): Signal => ({
    ...at,
    type: "recovered",
    key: `workflow:${RELEASE}`,
    release: { run, dispatched },
  });
  /** The run as GitHub shows its newest attempt. */
  const runIs = (w: World, fields: object, run = 3) =>
    w.net.on("GET", `/repos/${REPO}/actions/runs/${run}`, () =>
      json({
        id: run,
        name: "Release",
        path: RELEASE,
        event: "push",
        html_url: `${RUNS}/${run}`,
        ...fields,
      }),
    );
  const alarm = async (w: World) =>
    (await w.context.store.get(await itemId(keys.alarm(REPO)))) as Alarm | null;

  it("says nothing when the rerun of its first attempt passes", async () => {
    const w = await world();
    const put = vi.spyOn(w.context.store, "put");
    expect(await apply(w.context, failed(1))).toBe(
      "a release that failed waits for its rerun",
    );
    expect(await apply(w.context, passed(3))).toBe("no open alarm");
    expect(await held(w)).toEqual([]);
    w.clock.now = START + WAIT;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    expect(put).not.toHaveBeenCalled();
  });

  it("pages at once when the rerun fails too, and forgets that it waited", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    expect(await apply(w.context, failed(2))).toBe("alarm opened");
    expect(texts(w)).toHaveLength(1);
    expect(await held(w)).toEqual([]);
    // A new run of the same workflow edits the entry that the alarm lists already.
    expect(await apply(w.context, failed(1, 4))).toBe("alarm updated");
    expect((await alarm(w))?.entries).toMatchObject([{ run: 4 }]);
  });

  it("pages once its wait is over when no rerun came, by the run as it is then", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    // The same failure again, such as from the issue of the bot-health bot, waits no longer.
    w.clock.now = START + 5 * 60_000;
    await apply(w.context, failed(1));
    expect(await held(w)).toMatchObject([{ until: START + WAIT }]);
    w.clock.now = START + WAIT - 1;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    runIs(w, {
      status: "completed",
      conclusion: "failure",
      run_attempt: 2,
    });
    w.clock.now = START + WAIT;
    await runSchedule(w.context);
    expect(texts(w)).toHaveLength(1);
    expect((await alarm(w))?.entries).toMatchObject([
      { url: `${RUNS}/3/attempts/2`, run: 3 },
    ]);
    expect(await held(w)).toEqual([]);
  });

  it("waits on while the rerun runs, and says nothing once it passed without its event", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    runIs(w, { status: "in_progress", conclusion: null, run_attempt: 2 });
    w.clock.now = START + WAIT;
    await runSchedule(w.context);
    expect(await held(w)).toMatchObject([{ until: START + 2 * WAIT }]);
    runIs(w, { status: "completed", conclusion: "success", run_attempt: 2 });
    w.clock.now = START + 2 * WAIT;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    expect(await held(w)).toEqual([]);
  });

  it("pages after six hours of a rerun that doesn't end, such as one that waits for an approval", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    runIs(w, { status: "waiting", conclusion: null, run_attempt: 2 });
    w.clock.now = START + RERUN_FOR - 1;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    w.clock.now += WAIT;
    await runSchedule(w.context);
    expect(texts(w)).toHaveLength(1);
    // The failure as it came, since the rerun has none yet.
    expect((await alarm(w))?.entries).toMatchObject([
      { url: `${RUNS}/3/attempts/1`, run: 3 },
    ]);
    expect(await held(w)).toEqual([]);
  });

  it("gives the rerun of a failure that an older pager kept its six hours", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    const [{ since: _since, ...older } = {} as Held] = await held(w);
    await w.context.local.put(HELD, [older]);
    runIs(w, { status: "queued", conclusion: null, run_attempt: 2 });
    w.clock.now = START + WAIT;
    await runSchedule(w.context);
    expect(await held(w)).toMatchObject([
      { since: START + WAIT, until: START + 2 * WAIT },
    ]);
  });

  it("pages when GitHub can't tell of the run, and comes again when it can't be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const w = await world();
    await apply(w.context, failed(1));
    w.clock.now = START + WAIT;
    const read = vi
      .spyOn(w.context.github, "workflowRun")
      .mockRejectedValueOnce(new TypeError("lost"));
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    expect(await held(w)).toHaveLength(1);
    read.mockRestore();
    // The fake GitHub knows no run: 404.
    await runSchedule(w.context);
    expect(texts(w)).toHaveLength(1);
    expect((await alarm(w))?.entries).toMatchObject([
      { url: `${RUNS}/3/attempts/1` },
    ]);
  });

  it("keeps waiting when another run passes while its release is still a draft", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    w.net.on("GET", `/repos/${REPO}/releases?per_page=10`, () =>
      json([{ draft: true }]),
    );
    expect(await apply(w.context, passed(4))).toBe(
      "a pass that leaves a release a draft",
    );
    expect(await held(w)).toHaveLength(1);
    // A run started by hand takes the release up, whatever the drafts say.
    expect(await apply(w.context, passed(5, true))).toBe("no open alarm");
    expect(await held(w)).toEqual([]);
  });

  it("leaves what the calls of a run don't reach to the next one", async () => {
    const w = await world();
    await apply(w.context, failed(1));
    w.clock.now = START + WAIT;
    vi.spyOn(w.context, "subrequests").mockReturnValue(SUBREQUESTS);
    await runSchedule(w.context);
    expect(await held(w)).toHaveLength(1);
  });
});

describe("a release with auto-merge on", () => {
  const pull = {
    number: 30,
    state: "open",
    title: "chore: release 1.2.3",
    mergeable_state: "clean",
    html_url: `https://github.com/${REPO}/pull/30`,
    auto_merge: { merge_method: "squash" } as object | null,
    head: {
      ref: "release-please--branches--main",
      sha: "abc",
      repo: { full_name: REPO },
    },
    base: { ref: "main", repo: { full_name: REPO, default_branch: "main" } },
  };
  const check: Signal = { ...at, type: "release-check", numbers: [30] };
  const serve = (w: World, fields: object = {}) =>
    w.net.on("GET", `/repos/${REPO}/pulls/30`, () =>
      json({ ...pull, ...fields }),
    );
  const release = async (w: World) =>
    (await w.context.store.get(
      await itemId(keys.release(REPO)),
    )) as Release | null;

  it("says nothing, since GitHub merges it in this moment", async () => {
    const w = await world();
    serve(w);
    expect(await apply(w.context, check)).toBe("#30 merges by itself");
    serve(w, { state: "closed" });
    expect(
      await apply(w.context, { ...at, type: "release-merged", number: 30 }),
    ).toBe("no release shown");
    w.clock.now = START + MERGES_WITHIN;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([]);
    expect(await release(w)).toBeNull();
    expect(await held(w)).toEqual([]);
  });

  it("comes after half an hour when GitHub left it open, and says so", async () => {
    const w = await world();
    serve(w);
    await apply(w.context, check);
    w.clock.now = START + MERGES_WITHIN;
    await runSchedule(w.context);
    expect(texts(w)).toEqual([
      expect.stringContaining(
        "<i>⏳ Auto-merge is on, but GitHub hasn't merged it for half an hour.</i>",
      ),
    ]);
    expect(w.net.telegram("sendMessage")[0]?.body.reply_markup).toMatchObject({
      inline_keyboard: [[{ text: "🔀 Merge" }, { text: "⏰ Later" }], [{}]],
    });
  });

  it("comes as before once its auto-merge is off again", async () => {
    const w = await world();
    serve(w);
    await apply(w.context, check);
    serve(w, { auto_merge: null });
    expect(await apply(w.context, check)).toBe("#30 ready");
    expect(texts(w)).toHaveLength(1);
    // What waited finds it shown.
    w.clock.now = START + MERGES_WITHIN;
    await runSchedule(w.context);
    expect(texts(w)).toHaveLength(1);
    expect((await release(w))?.note).toBeNull();
  });

  it("comes without a word of auto-merge when that was turned off unheard", async () => {
    const w = await world();
    serve(w);
    await apply(w.context, check);
    serve(w, { auto_merge: null });
    w.clock.now = START + MERGES_WITHIN;
    await runSchedule(w.context);
    expect(texts(w)).toHaveLength(1);
    expect((await release(w))?.note).toBeNull();
  });

  it("follows in place, without a page, when the chat shows the version before", async () => {
    const w = await world();
    serve(w, { auto_merge: null });
    await apply(w.context, check);
    serve(w, {
      title: "chore: release 1.3.0",
      head: { ...pull.head, sha: "def" },
    });
    expect(await apply(w.context, check)).toBe("#30 merges by itself");
    expect(texts(w)).toHaveLength(1);
    expect(texts(w, "editMessageText").at(-1)).toMatch(
      /Release 1\.3\.0[\s\S]*🚀 On its way/,
    );
    expect(await release(w)).toMatchObject({
      version: "1.3.0",
      state: "wanted",
      note: null,
    });
  });
});
