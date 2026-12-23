// A job of the control repository that waits for a runner of GitHub: the pager looks two
// minutes after it went, by the alarm of its Durable Object, and says so once, below the
// text or in the message of the thing, instead of nothing until the answer comes.
import { afterEach, describe, expect, it, vi } from "vitest";

import { handleControl } from "../src/control.ts";
import { hmacHex } from "../src/crypto.ts";
import { apply } from "../src/pager.ts";
import { lookAfterJobs } from "../src/routes.ts";
import { itemId, keys } from "../src/store.ts";
import { texts } from "../src/texts.ts";
import type { Contribution } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  LOOK_EVERY,
  LOOKS_FOR,
  lookAtJobs,
  noteJob,
  SENT,
  type SentJob,
  textAnswered,
} from "../src/waiting.ts";
import {
  base,
  CHAT,
  json,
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

const t = texts("en");
const MINUTE = 60_000;
const CONTROL = "/repos/Dennis-Otto/control";
const RUNS = /\/repos\/Dennis-Otto\/control\/actions\/runs\?/;

const calls = (w: World, method: string) =>
  w.net.telegram(method).map((call) => call.body);

/** What GitHub says of the jobs of the run of an event: their states, and since when. */
interface Queue {
  event: string;
  jobs: { status: string; created_at?: string }[];
}

/** A chat with topics, whose control repository takes every job, and the state of its run. */
async function chat(event = "pager-text"): Promise<World & { queue: Queue }> {
  const w = await world();
  const queue: Queue = { event, jobs: [{ status: "queued" }] };
  withTopics(withControl(w.net))
    .on(
      "POST",
      `${CONTROL}/dispatches`,
      () => new Response(null, { status: 204 }),
    )
    .on("GET", RUNS, () =>
      json({
        workflow_runs: [
          { id: 9, display_title: "pager-other" },
          { id: 8, display_title: `${queue.event} (by itself)` },
          { id: 7, display_title: queue.event },
          { id: 6 },
        ],
      }),
    )
    .on("GET", `${CONTROL}/actions/runs/7/jobs?per_page=100`, () =>
      json({
        jobs: queue.jobs.map((job) => ({
          created_at: new Date(START).toISOString(),
          ...job,
        })),
      }),
    );
  return { ...w, queue };
}

/** Write a text into topic 900. */
const write = (w: World) =>
  handleUpdate(w.context, {
    message: {
      message_id: 500,
      chat: { id: CHAT },
      from: { id: CHAT },
      text: "What can I answer?",
      message_thread_id: 900,
    },
  });

/** The time passes until the alarm of the object, which then rings. */
async function ring(w: World): Promise<void> {
  w.clock.now = (await w.context.local.getAlarm()) as number;
  // An alarm that rings is no longer set, as Cloudflare has it.
  await w.context.local.setAlarm(Number.POSITIVE_INFINITY);
  await lookAtJobs(w.context);
}

const jobs = async (w: World) => w.context.local.get<SentJob[]>(SENT);

describe("a text whose answer waits for a runner", () => {
  it("gets a word after two minutes, quietly in its topic, which goes with the answer", async () => {
    const w = await chat();
    await write(w);
    expect(await w.context.local.getAlarm()).toBe(START + LOOK_EVERY);
    await ring(w);
    expect(calls(w, "sendMessage")).toEqual([
      expect.objectContaining({
        text: t("chat.waits", { minutes: 2 }),
        message_thread_id: 900,
        disable_notification: true,
      }),
    ]);
    const [asked] = w.net.calls.filter((call) => RUNS.test(call.url));
    expect(decodeURIComponent(asked?.url ?? "")).toContain(
      "event=repository_dispatch&created=>=2026-11-04T08:00:00Z",
    );
    // It is said once.
    const told = w.net.calls.length;
    w.clock.now += LOOK_EVERY;
    await lookAtJobs(w.context);
    expect(w.net.calls).toHaveLength(told);
    // The answer comes, and takes the word with it.
    const body = JSON.stringify({
      type: "note",
      text: "Say yes.",
      message: 500,
    });
    const stamp = String(Math.floor(w.clock.now / 1000));
    await handleControl(
      w.context,
      new Request("https://pager.example/control", {
        method: "POST",
        headers: {
          "x-pager-timestamp": stamp,
          "x-pager-signature": `sha256=${await hmacHex("control-secret", `${stamp}.${body}`)}`,
        },
        body,
      }),
    );
    expect(calls(w, "deleteMessage").map((call) => call.message_id)).toEqual([
      100,
    ]);
    expect(await jobs(w)).toEqual([]);
  });

  it("gets none while the job runs or only just came into the queue, and is looked at again", async () => {
    const w = await chat();
    await write(w);
    w.queue.jobs = [
      { status: "completed" },
      { status: "in_progress" },
      { status: "queued" },
    ];
    await ring(w);
    // The next job of the run came into the queue half a minute ago.
    w.queue.jobs = [
      { status: "completed" },
      {
        status: "queued",
        created_at: new Date(START + 2 * LOOK_EVERY - 30_000).toISOString(),
      },
    ];
    await ring(w);
    expect(calls(w, "sendMessage")).toEqual([]);
    // It is still there at the next look.
    await ring(w);
    expect(calls(w, "sendMessage")).toHaveLength(1);
  });

  it("costs two rows of the object and four calls of GitHub for a look, and nothing of Workers KV", async () => {
    const w = await chat();
    await write(w);
    w.queue.jobs = [{ status: "in_progress" }];
    const kv = (["get", "put"] as const).map((name) =>
      vi.spyOn(w.context.store, name),
    );
    const rows = (["put", "setAlarm"] as const).map((name) =>
      vi.spyOn(w.context.local, name),
    );
    w.clock.now += LOOK_EVERY;
    await w.context.local.setAlarm(Number.POSITIVE_INFINITY);
    for (const spy of rows) {
      spy.mockClear();
    }
    const before = w.net.calls.length;
    await lookAtJobs(w.context);
    expect(w.net.calls.length - before).toBeLessThanOrEqual(4);
    expect(rows.map((spy) => spy.mock.calls.length)).toEqual([1, 1]);
    for (const spy of kv) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it("is forgotten after twenty minutes, and its word after a day", async () => {
    const w = await chat();
    w.queue.event = "another";
    await write(w);
    let looks = 0;
    while (((await jobs(w)) ?? []).length > 0 && looks < 100) {
      await ring(w);
      looks += 1;
    }
    expect(w.clock.now - START).toBe(LOOKS_FOR + LOOK_EVERY);
    expect(looks).toBe(LOOKS_FOR / LOOK_EVERY + 1);
    expect(calls(w, "sendMessage")).toEqual([]);
    const text = { message: 500, thread: null };
    await w.context.local.put<SentJob[]>(SENT, [
      { event: "pager-text", since: START, text, told: 7 },
    ]);
    w.clock.now = START + 24 * 60 * MINUTE;
    await lookAtJobs(w.context);
    expect(await jobs(w)).toEqual([]);
  });

  it("leaves nothing to take away when its answer comes in time", async () => {
    const w = await chat();
    await write(w);
    await w.context.store.settle([500]);
    await textAnswered(w.context, 499);
    expect(await jobs(w)).toHaveLength(1);
    await textAnswered(w.context, 500);
    expect(await jobs(w)).toEqual([]);
    expect(calls(w, "deleteMessage")).toEqual([]);
  });
});

describe("a thing whose job waits for a runner", () => {
  const discussion = {
    repo: REPO,
    installation: 9,
    type: "discussion",
    number: 31,
    title: "How do I start?",
    url: `https://github.com/${REPO}/discussions/31`,
    author: "octocat",
    node: "D_1",
  } as const;
  const thing = async (w: World) =>
    (await w.context.store.get(
      await itemId(keys.contribution(REPO, 31)),
    )) as Contribution;

  it("says so in its message, in place, until its answer comes", async () => {
    const w = await chat("pager-draft");
    await apply(w.context, discussion);
    await ring(w);
    const line =
      "⏳ GitHub has no free runner for it yet, since 2026-11-04 at 08:00 UTC.";
    expect(calls(w, "editMessageText").at(-1)?.text).toContain(line);
    expect(calls(w, "sendMessage")).toHaveLength(1);
    expect(await jobs(w)).toEqual([]);
    // The next job of the thing starts anew: it doesn't wait since the first.
    const item = await thing(w);
    item.jobStarted = START + MINUTE;
    await w.context.store.put(item);
    await apply(w.context, { ...discussion, comment: "DC_7" });
    expect(calls(w, "sendMessage").at(-1)?.text).not.toContain("⏳");
  });

  it("says nothing once it went on, and keeps one job per thing", async () => {
    const w = await chat("pager-draft");
    await apply(w.context, discussion);
    const item = await thing(w);
    await w.context.store.put({ ...item, state: "done" });
    await ring(w);
    expect(calls(w, "editMessageText")).toEqual([]);
    expect(await jobs(w)).toEqual([]);
    // A record that expired meanwhile is no error either.
    const job = { event: "pager-fix", since: w.clock.now } as const;
    await noteJob(w.context, { ...job, item: "i0" });
    await noteJob(w.context, { ...job, item: "i0", since: job.since + 1 });
    expect(await jobs(w)).toEqual([
      { ...job, item: "i0", since: job.since + 1 },
    ]);
    // The alarm that is set already comes first.
    expect(await w.context.local.getAlarm()).toBe(w.clock.now + LOOK_EVERY);
  });

  it("looks after a fix as well", async () => {
    const w = await chat("pager-fix");
    const id = "i0123456789abcde";
    await w.context.store.put({
      ...base(id),
      kind: "alarm",
      state: "open",
      entries: [
        {
          key: "check:lint",
          label: "lint",
          url: `https://github.com/${REPO}/runs/1`,
        },
      ],
    });
    await handleUpdate(w.context, {
      callback_query: { id: "q", from: { id: CHAT }, data: `fix:${id}` },
    });
    await ring(w);
    expect(calls(w, "editMessageText").at(-1)?.text).toContain("⏳ GitHub");
  });
});

describe("a look that fails", () => {
  it("is taken again with the next, and ends without the app on the control repository", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await chat();
    await write(w);
    w.net.on("GET", RUNS, () => json({ message: "Server Error" }, 500));
    await ring(w);
    expect(warn).toHaveBeenCalledWith(
      "Whether a job waits for a runner is unknown: GitHub answered 500: Server Error",
    );
    expect(await jobs(w)).toHaveLength(1);
    w.net.on("GET", `${CONTROL}/installation`, () =>
      json({ message: "Not Found" }, 404),
    );
    await ring(w);
    expect(await jobs(w)).toEqual([]);
  });

  it("goes to the log when the storage fails", async () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const w = await chat();
    w.context.local.get = () => Promise.reject(new TypeError("no storage"));
    await lookAfterJobs(w.context);
    expect(error).toHaveBeenCalledWith(
      "The look after the jobs failed:",
      "TypeError",
    );
  });
});
