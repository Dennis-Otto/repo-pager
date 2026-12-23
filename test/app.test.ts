// The GitHub App against github-app.json, its manifest: what the app or one of its
// installations lacks for this version of the pager, in /status, in the health and as
// a reminder that comes once and ends by itself.
import { describe, expect, it, vi } from "vitest";

import { ASIDE, APP as LOOK, LOOK_AGAIN, type Look } from "../src/app.ts";
import { CLEAR } from "../src/clear.ts";
import { health } from "../src/health.ts";
import { runSchedule } from "../src/schedule.ts";
import type { Settings } from "../src/settings.ts";
import { LANGUAGES, texts } from "../src/texts.ts";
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

/** Press a button of the reminder, in its own message. */
async function press(w: World, data: string): Promise<string> {
  return handleUpdate(w.context, {
    callback_query: { id: "1", from: { id: CHAT }, data },
  });
}

/** The answer to /status, line by line. */
async function status(w: World): Promise<string[]> {
  w.net.calls = [];
  await handleUpdate(w.context, {
    message: {
      message_id: 1,
      chat: { id: CHAT },
      from: { id: CHAT },
      text: "/status",
    },
  });
  return (sent(w)[0] ?? "").split("\n");
}

/** What the next look at the app sends, as after a new version of the pager. */
async function newVersion(w: World, hours = 1): Promise<string[]> {
  const look = (await w.context.local.get<Look>(LOOK)) as Look;
  await w.context.local.put<Look>(LOOK, { ...look, version: "0.0.1" });
  w.clock.now += hours * LOOK_AGAIN;
  w.net.calls = [];
  await runSchedule(w.context);
  return sent(w);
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
        "• The GitHub App isn't subscribed to events that this version of the pager reads: Discussion, Discussion comment.",
        `1. Open ${PAGE}`,
        "2. Under “Repository permissions”, this has to be set:",
        "– Discussions: at least Read and write, for Discussion, Discussion comment",
        "3. Tick each missing event further down, under “Subscribe to events”. The list only has it once its permission is set.",
        "4. It isn't there although the permission is set? Set that to “No access” and back, and the list looks again.",
        "5. Save the changes.",
        "6. If it still isn't there, leave it. Then at most a mail from GitHub tells you of: new discussions, comments on discussions.",
        "You can't fix it? ✅ Done keeps this quiet until something else is missing, and /status still shows it.",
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
    await press(w, `done:${id}`);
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

  it("names the permission of each missing event, the lowest level that it needs, in German too", async () => {
    const w = await appWorld(
      app({}, ["repository_advisory", "issue_comment", "issues"]),
      [],
      { language: "de" },
    );
    await runSchedule(w.context);
    expect(sent(w)).toEqual([
      [
        "🔔 GitHub hält etwas vom Pager fern, also kommt nie, was davon abhängt:",
        "• Die GitHub-App hat Ereignisse nicht abonniert, die diese Version des Pagers liest: Issue comment, Issues, Repository advisory.",
        `1. Öffne ${PAGE}`,
        "2. Unter „Repository permissions“ muss gesetzt sein:",
        "– Issues: mindestens Read-only, für Issue comment, Issues",
        "– Repository security advisories: mindestens Read-only, für Repository advisory",
        "3. Hak jedes fehlende Ereignis weiter unten an, unter „Subscribe to events“. Es steht erst in der Liste, wenn seine Berechtigung gesetzt ist.",
        "4. Es fehlt dort, obwohl die Berechtigung gesetzt ist? Stell sie auf „No access“ und wieder zurück, dann sieht die Liste neu nach.",
        "5. Speichere die Änderungen.",
        "6. Fehlt es immer noch, lass es. Dann meldet dir höchstens eine Mail von GitHub: Kommentare zu Issues und Pull Requests, neue Issues, private Meldungen von Sicherheitslücken.",
        "Es geht nicht? ✅ Erledigt hält das still, bis etwas anderes fehlt, und /status zeigt es weiter.",
      ].join("\n"),
    ]);
  });

  it("shows every step, in the reminder and in /status, for an app that lacks everything", async () => {
    for (const language of LANGUAGES) {
      const w = await appWorld(
        {
          slug: "a-repo-pager-whose-name-is-as-long",
          owner: {
            login: "an-organization-whose-name-is-long-too",
            type: "Organization",
          },
        },
        [],
        { language },
      );
      await runSchedule(w.context);
      const [text = ""] = sent(w);
      const t = texts(language);
      expect(text).toContain(t("app.lost.secret_scanning_alert"));
      expect(text).toContain(
        t("reminder.appQuiet", { done: t("button.doneApp") }),
      );
      expect(text).not.toContain("…");
      const lines = (await status(w)).join("\n");
      expect(lines).toContain(`${t("app.lost.secret_scanning_alert")}.`);
      // Telegram takes no longer message.
      expect(lines.length).toBeLessThan(4096);
    }
  });

  it("says once what comes only by mail when it is put aside, and /status that it is", async () => {
    const w = await appWorld(app({}, ["repository_advisory"]));
    const [id] = await runSchedule(w.context);
    const line =
      "🔕 Put aside with ✅ Done: the pager reminds of it only when something else is missing.";
    expect(await status(w)).not.toContain(line);

    w.net.calls = [];
    await press(w, `done:${id}`);
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "<i>🔕 Put aside until something else is missing; /status still shows it. Until then, at most a mail from GitHub tells you of: private vulnerability reports.</i>",
    );
    const lines = await status(w);
    expect(lines).toContain(
      "⚠️ The GitHub App isn't subscribed to events that this version of the pager reads: Repository advisory.",
    );
    expect(lines).toContain(line);

    // Without an event, no mail of GitHub stands in for what is missing.
    const other = await appWorld(app({ actions: "read" }));
    const [permission] = await runSchedule(other.context);
    other.net.calls = [];
    await press(other, `done:${permission}`);
    expect(other.net.telegram("editMessageText")[0]?.body.text).toContain(
      "<i>🔕 Put aside until something else is missing; /status still shows it.</i>",
    );
  });

  it("stays quiet after ✅ Done with each new version, also without its topic and its record", async () => {
    const w = await appWorld(app({}, ["repository_advisory"]));
    const [id] = await runSchedule(w.context);
    await press(w, `done:${id}`);
    expect(await newVersion(w)).toEqual([]);
    // 🗑 Delete topic, /clear and DONE_TOPIC_HOURS delete the topic with its message.
    await press(w, `delete:${id}`);
    await press(w, CLEAR);
    expect((await w.context.store.get(id as string))?.cleared).toBe(true);
    expect(await newVersion(w)).toEqual([]);
    // The record of a done thing goes after 30 days.
    await w.context.store.forget(id as string);
    expect(await newVersion(w, 31 * 24)).toEqual([]);
    expect(await newVersion(w)).toEqual([]);
    expect(await reminders(w)).toEqual([]);
  });

  it("stays quiet after ✅ Done when a part of what was missing is there", async () => {
    const w = await appWorld(
      app({ secret_scanning_alerts: undefined }, [
        "repository_advisory",
        "secret_scanning_alert",
      ]),
    );
    const [id] = await runSchedule(w.context);
    await press(w, `done:${id}`);
    answers(w, app({}, ["repository_advisory"]));
    expect(await newVersion(w)).toEqual([]);
    expect(await w.context.local.get(ASIDE)).toEqual([
      "event Repository advisory",
    ]);
  });

  it("comes again after ✅ Done with something else, or with what was there in between", async () => {
    const without = app({}, ["repository_advisory"]);
    const w = await appWorld(without);
    const [id] = await runSchedule(w.context);
    await press(w, `done:${id}`);

    // Something else: the new reminder names all of it.
    answers(w, app({}, ["repository_advisory", "issues"]));
    expect((await newVersion(w))[0]).toContain(
      "reads: Issues, Repository advisory.",
    );
    // Once that is there, only what was put aside is left: the reminder ends in place.
    answers(w, without);
    expect(await newVersion(w)).toEqual([]);
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "🔕 Put aside until something else is missing",
    );
    expect(await reminders(w)).toEqual([]);

    // There in between, and missing again: the same reminder opens again.
    answers(w, APP);
    expect(await newVersion(w)).toEqual([]);
    expect(await w.context.local.get(ASIDE)).toEqual([]);
    answers(w, without);
    expect(await newVersion(w)).toHaveLength(1);
    const [open] = await reminders(w);
    expect(open?.id).toBe(id);
    expect(open?.note).toBeNull();
  });

  it("is edited in place while it is open, when a part is there or the pager has other words", async () => {
    const w = await appWorld(OLD);
    const [id] = await runSchedule(w.context);
    answers(w, app({}, ["discussion"]));
    expect(await newVersion(w)).toEqual([]);
    const [open] = await reminders(w);
    expect(open?.id).toBe(id);
    expect(open?.text).toContain("reads: Discussion.");
    expect(w.net.telegram("editMessageText")).toHaveLength(1);
    // The same words again cost no edit.
    expect(await newVersion(w)).toEqual([]);
    expect(w.net.telegram("editMessageText")).toEqual([]);

    // ⏰ Later brings it back once, with the words of now.
    await press(w, `later:${id}`);
    w.clock.now += 4 * LOOK_AGAIN;
    w.net.calls = [];
    await runSchedule(w.context);
    expect(sent(w)).toEqual([`🔔 ${open?.text}`]);
  });

  it("keeps what was closed or is open from before the pager noted what it named", async () => {
    const found = app({}, ["repository_advisory"]);
    const old = async (w: World, id: string, change: Partial<Reminder>) => {
      const item = (await w.context.store.get(id)) as Reminder;
      delete item.lacks;
      await w.context.store.put({ ...item, ...change });
    };
    // Closed with ✅ Done by that version, whose note of the look has no word of it.
    const w = await appWorld(found);
    const [id = ""] = await runSchedule(w.context);
    await old(w, id, { state: "done" });
    expect(await newVersion(w)).toEqual([]);
    await w.context.store.forget(id);
    expect(await newVersion(w)).toEqual([]);

    // Open: it gets the words of this version, in place, and ✅ Done holds.
    const open = await appWorld(found);
    const [other = ""] = await runSchedule(open.context);
    await old(open, other, { text: "Tick them and save." });
    expect(await newVersion(open)).toEqual([]);
    expect(open.net.telegram("editMessageText")[0]?.body.text).toContain(
      "1. Open ",
    );
    await press(open, `done:${other}`);
    await open.context.store.forget(other);
    expect(await newVersion(open)).toEqual([]);

    // Pressed before the first look of this version, which knows it by its record then.
    const early = await appWorld(found);
    const [pressed = ""] = await runSchedule(early.context);
    await old(early, pressed, {});
    await press(early, `done:${pressed}`);
    expect(await newVersion(early)).toEqual([]);

    // Ended by that version itself, since nothing was missing: it opens again.
    const ended = await appWorld(found);
    const [last = ""] = await runSchedule(ended.context);
    await old(ended, last, {
      state: "done",
      note: "✅ The GitHub App has all that it needs now.",
    });
    expect(await newVersion(ended)).toHaveLength(1);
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
