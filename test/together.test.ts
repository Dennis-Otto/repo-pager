// Workflows that fail for one reason notify once: those of one push, and the same
// workflow in several repositories. The others come quietly, name the one that they
// came with, and are news once that one is green and they still fail. And a failure
// that may end by itself waits: for a newer run that is on its way, and for an hour
// when its workflow was green a moment ago.
import { afterEach, describe, expect, it, vi } from "vitest";

import { apply } from "../src/pager.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import type { Item, Workflow } from "../src/things.ts";
import { EXPLAINS_FOR } from "../src/together.ts";
import { NEWER_FOR, RELAPSE, RELAPSE_WAIT, WAIT } from "../src/workflows.ts";
import { json, REPO, START, type World, withTopics, world } from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

const OTHER = "Dennis-Otto/other";
const MINUTE = 60_000;

interface Run {
  repo?: string;
  name?: string;
  run?: number;
  attempt?: number;
  sha?: string;
  failed?: boolean;
}

/** The end of a run of a workflow on main, of a second attempt that failed too unless it says so. */
function ran({
  repo = REPO,
  name = "Docs",
  run = 60,
  attempt = 2,
  sha,
  failed = true,
}: Run): Signal {
  return {
    repo,
    installation: 9,
    type: "workflow",
    path: `.github/workflows/${name.toLowerCase()}.yml`,
    name,
    branch: "main",
    failed,
    run,
    attempt,
    url: `https://github.com/${repo}/actions/runs/${run}/attempts/${attempt}`,
    ...(sha === undefined ? {} : { sha }),
  };
}

const sent = (w: World) =>
  w.net.telegram("sendMessage").map(({ body }) => body);

const thing = async (w: World, name = "Docs", repo = REPO) =>
  (await w.context.store.get(
    await itemId(
      keys.workflow(repo, `.github/workflows/${name.toLowerCase()}.yml`),
    ),
  )) as Workflow;

describe("workflows that fail for one reason", () => {
  it("notify once for one push, and name the first below the others", async () => {
    const w = await world();
    await apply(w.context, ran({ sha: "abc" }));
    await apply(w.context, ran({ name: "CI", run: 61, sha: "abc" }));
    await apply(w.context, ran({ name: "Links", run: 62, sha: "def" }));
    const [first, second, third] = sent(w);
    expect(first).not.toHaveProperty("disable_notification");
    expect(second).toMatchObject({ disable_notification: true });
    expect(second.text).toMatch(
      /\n🔗 The same push broke <a href="[^"]+\/runs\/60\/attempts\/2">Docs<\/a> too, so this one came quietly\.$/,
    );
    expect(third).not.toHaveProperty("disable_notification");
    // Each keeps its own buttons.
    expect(second.reply_markup.inline_keyboard[0]).toHaveLength(2);
  });

  it("notify once for the same workflow of several repositories", async () => {
    const w = await world();
    await apply(w.context, ran({}));
    await apply(w.context, ran({ repo: OTHER, run: 70 }));
    // Another workflow without a commit in common is news of its own.
    await apply(w.context, ran({ repo: OTHER, name: "CI", run: 71 }));
    const [first, second, third] = sent(w);
    expect(first).not.toHaveProperty("disable_notification");
    expect(second).toMatchObject({ disable_notification: true });
    expect(second.text).toContain(
      `>Docs</a> fails in <a href="https://github.com/${REPO}">${REPO}</a> too, so this one came quietly.`,
    );
    expect(third).not.toHaveProperty("disable_notification");
  });

  it("notify again when the first is green and another fails on", async () => {
    const w = await world();
    withTopics(w.net);
    await apply(w.context, ran({}));
    await apply(w.context, ran({ repo: OTHER, run: 70 }));
    // While the first fails, the next failure of the other edits its message.
    await apply(w.context, ran({ repo: OTHER, run: 71 }));
    expect(sent(w)).toHaveLength(2);
    expect((await thing(w, "Docs", OTHER)).along).toMatchObject({ repo: REPO });
    await apply(w.context, ran({ run: 61, failed: false }));
    await apply(w.context, ran({ repo: OTHER, run: 72 }));
    expect(sent(w)).toHaveLength(3);
    expect(sent(w)[2]).not.toHaveProperty("disable_notification");
    expect(sent(w)[2].text).not.toContain("🔗");
    expect(await thing(w, "Docs", OTHER)).not.toHaveProperty("along");
    // From then on it edits in place, as any other.
    await apply(w.context, ran({ repo: OTHER, run: 73 }));
    expect(sent(w)).toHaveLength(3);
  });

  it("are news each when the other failed a day ago or came quietly itself", async () => {
    const w = await world();
    await apply(w.context, ran({}));
    w.clock.now = START + EXPLAINS_FOR;
    await apply(w.context, ran({ repo: OTHER, run: 70 }));
    expect(sent(w)[1]).not.toHaveProperty("disable_notification");
    await apply(w.context, ran({ repo: "Dennis-Otto/third", run: 80 }));
    expect(sent(w)[2]).toMatchObject({ disable_notification: true });
    // Both that notified are green now: the one that came quietly explains nothing.
    await apply(w.context, ran({ repo: OTHER, run: 71, failed: false }));
    await apply(w.context, ran({ repo: "Dennis-Otto/fourth", run: 90 }));
    expect(sent(w)[3]).not.toHaveProperty("disable_notification");
  });

  it("say nothing of one whose record is gone", async () => {
    const w = await world();
    await apply(w.context, ran({}));
    await w.context.store.forget((await thing(w)).id);
    await apply(w.context, ran({ repo: OTHER, run: 70 }));
    expect(sent(w)[1]).not.toHaveProperty("disable_notification");
  });
});

/** The run 60 as GitHub shows it: failed, without a rerun. */
function failedRun(w: World): void {
  w.net.on("GET", `/repos/${REPO}/actions/runs/60`, () =>
    json({
      id: 60,
      status: "completed",
      conclusion: "failure",
      run_attempt: 1,
    }),
  );
}

describe("a failure while a newer run is on its way", () => {
  const newest =
    /\/actions\/workflows\/docs\.yml\/runs\?branch=main&exclude_pull_requests=true&per_page=1$/;

  /** The newest run of the workflow, as GitHub lists it. */
  const newestIs = (w: World, run: object | null) =>
    w.net.on("GET", newest, () =>
      json(run === null ? {} : { workflow_runs: [run] }),
    );

  it("waits for that run, and says nothing when it passes", async () => {
    const w = await world();
    failedRun(w);
    newestIs(w, { id: 61, status: "queued" });
    await apply(w.context, ran({ attempt: 1 }));
    w.clock.now = START + WAIT;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(await thing(w)).toMatchObject({
      state: "waiting",
      snoozedUntil: START + 2 * WAIT,
    });
    expect(
      await apply(w.context, ran({ run: 61, attempt: 1, failed: false })),
    ).toBe("workflow passed before it showed");
    expect(sent(w)).toEqual([]);
    expect(await thing(w)).not.toHaveProperty("greenAt");
  });

  it("shows when the newest run is its own, ended or unknown, and an hour after it anyway", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    for (const run of [
      { id: 60, status: "completed" },
      { id: 61, status: "completed" },
      null,
    ]) {
      const w = await world();
      failedRun(w);
      newestIs(w, run);
      await apply(w.context, ran({ attempt: 1 }));
      w.clock.now = START + WAIT;
      expect(await runSchedule(w.context)).toHaveLength(1);
      expect(sent(w)).toHaveLength(1);
    }
    // GitHub finds no such workflow, such as one of its own without a file.
    const none = await world();
    failedRun(none);
    await apply(none.context, ran({ attempt: 1 }));
    none.clock.now = START + WAIT;
    expect(await runSchedule(none.context)).toHaveLength(1);
    const busy = await world();
    failedRun(busy);
    newestIs(busy, { id: 61, status: "in_progress" });
    await apply(busy.context, ran({ attempt: 1 }));
    busy.clock.now = START + NEWER_FOR;
    expect(await runSchedule(busy.context)).toHaveLength(1);
  });

  it("comes again in the next run when GitHub can't be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const w = await world();
    failedRun(w);
    await apply(w.context, ran({ attempt: 1 }));
    w.clock.now = START + WAIT;
    vi.spyOn(w.context.github, "newerRun").mockRejectedValueOnce(
      new TypeError("lost"),
    );
    expect(await runSchedule(w.context)).toEqual([]);
    expect(await runSchedule(w.context)).toHaveLength(1);
  });
});

describe("a workflow that comes and goes", () => {
  /** A workflow that failed, was seen and is green again. */
  async function green(): Promise<World> {
    const w = await world();
    await apply(w.context, ran({}));
    await apply(w.context, ran({ run: 61, failed: false }));
    expect(await thing(w)).toMatchObject({
      state: "recovered",
      greenAt: START,
    });
    return w;
  }

  it("gets an hour when it fails again soon after it was green, reruns included", async () => {
    const w = await green();
    w.clock.now = START + RELAPSE - 1;
    expect(await apply(w.context, ran({ run: 62 }))).toBe("workflow waiting");
    expect(await thing(w)).toMatchObject({
      state: "waiting",
      relapsed: true,
      snoozedUntil: START + RELAPSE - 1 + RELAPSE_WAIT,
    });
    // It passes before it shows: the maintainer hears nothing, and it still comes and goes.
    w.clock.now += 30 * MINUTE;
    expect(await apply(w.context, ran({ run: 63, failed: false }))).toBe(
      "workflow passed before it showed",
    );
    expect(sent(w)).toHaveLength(1);
    const item: Item = await thing(w);
    expect(item).toMatchObject({ greenAt: w.clock.now });
    expect(item).not.toHaveProperty("relapsed");
  });

  it("shows when it still fails after that hour", async () => {
    const w = await green();
    await apply(w.context, ran({ run: 62 }));
    w.net.on("GET", `/repos/${REPO}/actions/runs/62`, () =>
      json({
        id: 62,
        status: "completed",
        conclusion: "failure",
        run_attempt: 2,
      }),
    );
    w.clock.now = START + RELAPSE_WAIT;
    expect(await runSchedule(w.context)).toHaveLength(1);
    expect(sent(w)).toHaveLength(2);
    expect(await thing(w)).not.toHaveProperty("relapsed");
  });

  it("is news at once when it was green for half a day", async () => {
    const w = await green();
    w.clock.now = START + RELAPSE;
    expect(await apply(w.context, ran({ run: 62 }))).toBe("workflow failing");
    expect(sent(w)).toHaveLength(2);
  });
});
