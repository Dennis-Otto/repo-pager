// The GitHub App against github-app.json, its manifest: what the app or one of its
// installations lacks for this version of the pager, in /status, in the health and as
// a reminder that comes once and ends by itself.
import { describe, expect, it, vi } from "vitest";

import { APP as LOOK, LOOK_AGAIN, type Look } from "../src/app.ts";
import { health } from "../src/health.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Settings } from "../src/settings.ts";
import type { Reminder } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import { VERSION } from "../src/version.ts";
import {
  APP,
  CHAT,
  INSTALLATIONS,
  json,
  START,
  type World,
  withTopics,
  world,
} from "./helpers.ts";

const PAGE = "https://github.com/settings/apps/repo-pager/permissions";
const INSTALLED = "https://github.com/settings/installations/9";

/** The app without some of its permissions and events, or with others of them. */
function app(
  permissions: Record<string, string | undefined>,
  without: string[] = [],
) {
  return {
    ...APP,
    permissions: JSON.parse(
      JSON.stringify({ ...APP.permissions, ...permissions }),
    ),
    events: APP.events.filter((event) => !without.includes(event)),
  };
}

/** An app from before discussions, which reruns nothing either. */
const OLD = app({ discussions: undefined, actions: "read" }, [
  "discussion",
  "discussion_comment",
]);

function installation(extra: object = {}) {
  return {
    account: { login: "dennis-otto" },
    html_url: INSTALLED,
    suspended_at: null,
    permissions: APP.permissions,
    ...extra,
  };
}

function answers(w: World, found: object, installations: object[] = []): void {
  w.net
    .on("GET", "/app", () => json(found))
    .on("GET", "/app/installations?per_page=100", () => json(installations));
}

async function appWorld(
  found: object,
  installations: object[] = [],
  overrides: Partial<Settings> = {},
): Promise<World> {
  const w = await world({ userToken: null, ...overrides });
  withTopics(w.net);
  answers(w, found, installations);
  return w;
}

/** The texts of the messages that the run sent. */
function sent(w: World): string[] {
  return w.net.telegram("sendMessage").map((call) => String(call.body.text));
}

async function reminders(w: World): Promise<Reminder[]> {
  const ids = await w.context.store.unclosed();
  const items = await Promise.all(ids.map((id) => w.context.store.get(id)));
  return items.filter((item) => item?.kind === "reminder") as Reminder[];
}

describe("the GitHub App against its manifest", () => {
  it("is complete with every permission and event, also with more than it needs", async () => {
    const w = await appWorld(
      {
        ...app({ issues: "write", administration: "read", metadata: "admin" }),
        events: [...APP.events, "check_run"],
      },
      [installation(), installation({ permissions: OLD.permissions })].slice(
        0,
        1,
      ),
    );
    expect((await health(w.context)).github).toEqual({ ok: true });
    await runSchedule(w.context);
    expect(sent(w)).toEqual([]);
    expect(await w.context.local.get<Look>(LOOK)).toEqual({
      at: START,
      version: VERSION,
    });
  });

  it("names what the app lacks, in the words of GitHub's page", async () => {
    const w = await appWorld(
      app({ repository_advisories: undefined, security_events: undefined }, [
        "repository_advisory",
      ]),
    );
    expect((await health(w.context)).github).toEqual({
      ok: true,
      missing: {
        url: PAGE,
        permissions: [
          "Repository security advisories: Read",
          "Code scanning alerts: Read",
        ],
        events: ["Repository advisory"],
        installations: [],
      },
    });
  });

  it("names the installations that lack a permission of the app or are suspended, and no stranger's", async () => {
    const w = await appWorld(
      // The app itself has only Actions: Read yet, so no installation can accept more.
      app({ actions: "read" }),
      [
        installation({
          permissions: { ...OLD.permissions, contents: "read" },
        }),
        installation({
          account: { login: "octo-org" },
          html_url:
            "https://github.com/organizations/octo-org/settings/installations/10",
          suspended_at: "2026-11-01T00:00:00Z",
        }),
        installation({ account: { login: "stranger" }, permissions: {} }),
        // What GitHub leaves out of an answer is nobody's installation.
        {},
      ],
      { owners: ["octo-org"] },
    );
    expect((await health(w.context)).github).toEqual({
      ok: true,
      missing: {
        url: PAGE,
        permissions: ["Actions: Read and write"],
        events: [],
        installations: [
          {
            account: "dennis-otto",
            url: INSTALLED,
            suspended: false,
            permissions: [
              "Contents: Read and write",
              "Discussions: Read and write",
            ],
          },
          {
            account: "octo-org",
            url: "https://github.com/organizations/octo-org/settings/installations/10",
            suspended: true,
            permissions: [],
          },
        ],
      },
    });
    await handleUpdate(w.context, {
      message: {
        message_id: 1,
        chat: { id: CHAT },
        from: { id: CHAT },
        text: "/status",
      },
    });
    const lines = (sent(w)[0] ?? "").split("\n");
    expect(lines).toContain(
      `⚠️ The GitHub App lacks permissions that this version of the pager uses: Actions: Read and write. Add them at ${PAGE} and then accept them for each installation.`,
    );
    expect(lines).toContain(
      `⚠️ dennis-otto hasn&#39;t accepted permissions that the GitHub App asks for: Contents: Read and write, Discussions: Read and write. Accept them at ${INSTALLED}.`.replace(
        "&#39;",
        "'",
      ),
    );
    expect(lines).toContain(
      "⚠️ The GitHub App is suspended on octo-org, so no event of its repositories comes. End that at https://github.com/organizations/octo-org/settings/installations/10.",
    );
  });
});

describe("the reminder of what the GitHub App lacks", () => {
  it("comes once, and ends by itself once nothing is missing", async () => {
    const w = await appWorld(OLD);
    const [id] = await runSchedule(w.context);
    expect(sent(w)).toEqual([
      [
        "🔔 GitHub keeps something from the pager, so what depends on it never comes:",
        `• The GitHub App lacks permissions that this version of the pager uses: Actions: Read and write, Discussions: Read and write. Add them at ${PAGE} and then accept them for each installation.`,
        `• The GitHub App isn't subscribed to events that this version of the pager reads: Discussion, Discussion comment. Tick them under “Subscribe to events” at ${PAGE} and save.`,
      ].join("\n"),
    ]);
    const message = w.net.telegram("sendMessage")[0]?.body;
    expect(message.reply_markup.inline_keyboard).toEqual([
      [
        { text: "✅ Done", callback_data: `done:${id}` },
        { text: "⏰ Later", callback_data: `later:${id}` },
      ],
    ]);
    expect(w.net.telegram("createForumTopic")[0]?.body.name).toBe(
      "🔔 GitHub App of the pager",
    );

    // While it is open, the app is looked at again each hour, and not before.
    w.net.calls = [];
    w.clock.now += LOOK_AGAIN - 1;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.github("/app")).toHaveLength(0);
    w.clock.now += 1;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(w.net.github("/app")).toHaveLength(1);
    expect(sent(w)).toEqual([]);

    answers(w, APP);
    w.clock.now += LOOK_AGAIN;
    expect(await runSchedule(w.context)).toEqual([]);
    expect(sent(w)).toEqual([]);
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "✅ The GitHub App has all that it needs now.",
    );
    expect(await reminders(w)).toEqual([]);

    // Then with the first run of a day, as before.
    w.net.calls = [];
    w.clock.now = Date.parse("2026-11-04T23:59:00Z");
    await runSchedule(w.context);
    expect(w.net.github("/app")).toHaveLength(0);
    w.clock.now = Date.parse("2026-11-05T00:00:00Z");
    await runSchedule(w.context);
    expect(w.net.calls.some((call) => call.url === INSTALLATIONS)).toBe(true);
  });

  it("gives way to a new one when something else is missing", async () => {
    const w = await appWorld(OLD);
    const [first] = await runSchedule(w.context);
    answers(w, APP, [installation({ permissions: OLD.permissions })]);
    w.clock.now += LOOK_AGAIN;
    const [second] = await runSchedule(w.context);
    expect(second).toBeDefined();
    expect(second).not.toBe(first);
    expect((await w.context.store.get(first as string))?.state).toBe("done");
    expect((await w.context.store.get(first as string))?.note).toBeNull();
    expect((await reminders(w)).map((item) => item.id)).toEqual([second]);
  });

  it("stays closed with ✅ Done while the same is missing, and is looked at once a day", async () => {
    const w = await appWorld(OLD);
    const [id] = await runSchedule(w.context);
    await handleUpdate(w.context, {
      callback_query: { id: "1", from: { id: CHAT }, data: `done:${id}` },
    });
    w.clock.now += LOOK_AGAIN;
    expect(await runSchedule(w.context)).toEqual([]);
    expect((await w.context.local.get<Look>(LOOK))?.reminded).toBeUndefined();
    w.net.calls = [];
    w.clock.now += LOOK_AGAIN;
    await runSchedule(w.context);
    expect(w.net.github("/app")).toHaveLength(0);

    // A closed one that is complete by now has nothing left to end.
    await w.context.local.put<Look>(LOOK, {
      at: START,
      version: VERSION,
      reminded: id as string,
    });
    answers(w, APP);
    w.net.calls = [];
    await runSchedule(w.context);
    expect(w.net.telegram("editMessageText")).toEqual([]);
  });

  it("looks at once with a new version, and never without the calls for a message", async () => {
    const w = await appWorld(APP);
    await w.context.local.put<Look>(LOOK, { at: START, version: "0.0.1" });
    await runSchedule(w.context);
    expect(w.net.github("/app")).toHaveLength(1);
    expect((await w.context.local.get<Look>(LOOK))?.version).toBe(VERSION);

    const busy = await appWorld(OLD);
    busy.context.subrequests = () => 45;
    await runSchedule(busy.context);
    expect(busy.net.github("/app")).toHaveLength(0);
  });

  it("asks again with the next run when GitHub fails, and fails on what is no answer", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const w = await appWorld(OLD);
    w.net.on("GET", "/app", () => json({ message: "Server Error" }, 502));
    expect(await runSchedule(w.context)).toEqual([]);
    expect(error).toHaveBeenCalledWith(
      "The look at the GitHub App failed:",
      "GitHub answered 502: Server Error",
    );
    expect(await w.context.local.get(LOOK)).toBeUndefined();
    w.net.on("GET", "/app", () => {
      throw new TypeError("Network connection lost");
    });
    await runSchedule(w.context);
    expect(error).toHaveBeenCalledWith(
      "The schedule failed at the GitHub App:",
      "TypeError",
    );
    vi.restoreAllMocks();
  });
});
