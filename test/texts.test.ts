// The texts of the pager: both catalogs say the same with the same parts, the
// placeholders take what GitHub says as it is, and with LANGUAGE "de" every text
// that the maintainer gets is German, while what comes from GitHub stays as it is.
import { describe, expect, it } from "vitest";

import { handleControl } from "../src/control.ts";
import { hmacHex } from "../src/crypto.ts";
import { apply, show } from "../src/pager.ts";
import { runSchedule } from "../src/schedule.ts";
import { itemId, keys } from "../src/store.ts";
import { MAX_CALLBACK_ANSWER } from "../src/telegram.ts";
import {
  CATALOGS,
  type Key,
  LANGUAGES,
  languageOf,
  texts,
} from "../src/texts.ts";
import type { Contribution, Release } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  base,
  CHAT,
  json,
  REPO,
  START,
  type World,
  withControl,
  world,
} from "./helpers.ts";

const KEYS = Object.keys(CATALOGS.en).sort() as Key[];

/** The parts of a text that every language keeps, each sorted. */
function parts(text: string) {
  return {
    placeholders: [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(),
    tags: [...text.matchAll(/<\/?[a-z]+>/g)].map((m) => m[0]),
    emojis: [...text.matchAll(/\p{Extended_Pictographic}/gu)]
      .map((m) => m[0])
      .sort(),
  };
}

describe("the catalogs", () => {
  it("have the same keys in every language", () => {
    for (const language of LANGUAGES) {
      expect(Object.keys(CATALOGS[language]).sort()).toEqual(KEYS);
    }
  });

  it("name ⬇️ Show, its answer and a topic that a thing left in every language", () => {
    expect(
      LANGUAGES.map((language) => {
        const t = texts(language);
        return [
          t("button.show"),
          t("answer.shown"),
          t("topic.moved", { name: "🚨 demo" }),
        ];
      }),
    ).toEqual([
      ["⬇️ Show", "⬇️ Sent anew.", "↪️ Moved: 🚨 demo"],
      ["⬇️ Zeigen", "⬇️ Neu gesendet.", "↪️ Umgezogen: 🚨 demo"],
    ]);
  });

  it("keep the placeholders, the tags and the emojis of each text", () => {
    for (const language of LANGUAGES) {
      for (const key of KEYS) {
        const text = CATALOGS[language][key];
        expect(text.trim(), `${language} ${key}`).not.toBe("");
        expect(parts(text), `${language} ${key}`).toEqual(
          parts(CATALOGS.en[key]),
        );
      }
    }
  });

  it("lead to a section of a page that is there, in the language of the text", () => {
    const pages = import.meta.glob("../docs/*.md", {
      eager: true,
      query: "?raw",
      import: "default",
    });
    let links = 0;
    for (const language of LANGUAGES) {
      const [folder, suffix] = language === "en" ? ["", ""] : ["de/", ".de"];
      for (const key of KEYS) {
        const text = CATALOGS[language][key];
        // No name of a file, which leads nowhere on a phone.
        expect(text, `${language} ${key}`).not.toContain("docs/");
        for (const [, address] of text.matchAll(/<a href="([^"]+)">/g)) {
          const [, page, anchor] =
            /^https:\/\/dennis-otto\.github\.io\/repo-pager\/([\w/-]+)\.html(?:#(.+))?$/.exec(
              String(address),
            ) ?? [];
          expect(page?.startsWith(folder), String(address)).toBe(true);
          const name = `../docs/${page?.slice(folder.length)}${suffix}.md`;
          const anchors = [
            ...String(pages[name]).matchAll(/^#{2,3} (.+)$/gm),
          ].map(([, heading]) =>
            String(heading)
              .toLowerCase()
              .replace(/[^\p{L}\p{N}_\- ]/gu, "")
              .replaceAll(" ", "-"),
          );
          expect(anchors.length, name).toBeGreaterThan(0);
          if (anchor !== undefined) {
            expect(anchors, `${language} ${key}`).toContain(decodeURI(anchor));
          }
          links += 1;
        }
      }
    }
    expect(links).toBeGreaterThan(20);
  });

  it("answer a button in as many characters as Telegram shows, also for a long name of a repository", () => {
    for (const language of LANGUAGES) {
      for (const key of KEYS.filter((each) => each.startsWith("answer."))) {
        const text = CATALOGS[language][key].replace(
          "{repo}",
          "Dennis-Otto/player-switch-for-autodarts",
        );
        expect(text.length, `${language} ${key}`).toBeLessThanOrEqual(
          MAX_CALLBACK_ANSWER,
        );
      }
    }
  });

  it("hold only the HTML that Telegram reads", () => {
    for (const language of LANGUAGES) {
      for (const key of KEYS) {
        const bare = CATALOGS[language][key]
          .replace(/<\/?(b|i|blockquote|code)>/g, "")
          .replace(/<a href="https:\/\/[^"<>]+">([^<]+)<\/a>/g, "$1")
          .replace(/\{\w+\}/g, "");
        expect(bare, `${language} ${key}`).not.toMatch(/[<>&]/);
      }
    }
  });
});

describe("the texts", () => {
  it("fill each placeholder once, with what GitHub says as it is", () => {
    const t = texts("en");
    expect(t("entry.bot", { title: "{title} costs $& and $1" })).toBe(
      "A bot fails: {title} costs $& and $1",
    );
    expect(t("message.back", { time: "2026-11-04 at 12:00 UTC" })).toBe(
      "⏰ Back on 2026-11-04 at 12:00 UTC.",
    );
    expect(t.phrase({ key: "blocker.draft" })).toBe("it is a draft");
    expect(t.phrase({ key: "blocker.base", values: { branch: "main" } })).toBe(
      "it doesn't go into main",
    );
    expect(t.language).toBe("en");
  });

  it("write a day as each language does", () => {
    expect(texts("en").date("2027-10-07")).toBe("2027-10-07");
    expect(texts("de").date("2027-10-07")).toBe("07.10.2027");
  });

  it("write a moment in the time zone of TIME_ZONE, UTC without one", () => {
    // 2026-11-08 at 23:20 UTC, an hour before midnight in Berlin, which is
    // already the next day there, and in winter time.
    const late = Date.UTC(2026, 10, 8, 23, 20);
    expect(texts("en").time(late)).toBe("2026-11-08 at 23:20 UTC");
    expect(texts("de").time(late)).toBe("08.11.2026 um 23:20 UTC");
    expect(texts("en", "Europe/Berlin").time(late)).toBe(
      "2026-11-09 at 00:20 GMT+1",
    );
    expect(texts("de", "Europe/Berlin").time(late)).toBe(
      "09.11.2026 um 00:20 GMT+1",
    );
    // Summer time, and a zone behind UTC, which is the day before.
    const summer = Date.UTC(2026, 6, 1, 2, 5);
    expect(texts("en", "Europe/Berlin").time(summer)).toBe(
      "2026-07-01 at 04:05 GMT+2",
    );
    expect(texts("en", "America/New_York").time(summer)).toBe(
      "2026-06-30 at 22:05 EDT",
    );
  });

  it("take the language of LANGUAGE, English when it is empty", () => {
    expect(languageOf(undefined)).toBe("en");
    expect(languageOf(" ")).toBe("en");
    expect(languageOf(" de ")).toBe("de");
    expect(languageOf("en")).toBe("en");
    expect(languageOf("fr")).toBeNull();
  });
});

const ID = "i0123456789abcde";

function issue(extra: Partial<Contribution> = {}): Contribution {
  return {
    ...base(ID),
    kind: "contribution",
    state: "new",
    number: 12,
    pull: false,
    title: "It breaks",
    url: `https://github.com/${REPO}/issues/12`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    ...extra,
  };
}

async function german(): Promise<World> {
  return world({ language: "de" });
}

async function press(w: World, data: string) {
  await handleUpdate(w.context, {
    callback_query: { id: "q1", from: { id: CHAT }, data },
  });
  return w.net.telegram("answerCallbackQuery").at(-1)?.body.text;
}

async function control(w: World, value: unknown) {
  const body = JSON.stringify(value);
  const stamp = String(START / 1000);
  return handleControl(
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
}

describe("the pager in German", () => {
  it("answers /help in German", async () => {
    const w = await german();
    await handleUpdate(w.context, {
      message: {
        message_id: 1,
        chat: { id: CHAT },
        from: { id: CHAT },
        text: "/help",
      },
    });
    expect(w.net.telegram("sendMessage")[0]?.body.text).toBe(
      `${CATALOGS.de["chat.help"]}\n\n${CATALOGS.de["chat.helpKeep"]}`,
    );
  });

  it("says in /help what becomes of a done topic on the instance", async () => {
    const help = async (doneTopicHours: number | null) => {
      const w = await world({ language: "de", doneTopicHours });
      await handleUpdate(w.context, {
        message: {
          message_id: 1,
          chat: { id: CHAT },
          from: { id: CHAT },
          text: "/start",
        },
      });
      return w.net.telegram("sendMessage")[0]?.body.text.split("\n\n").at(-1);
    };
    expect(await help(null)).toBe(CATALOGS.de["chat.helpKeep"]);
    expect(await help(0)).toBe(CATALOGS.de["chat.helpClearNow"]);
    expect(await help(24)).toContain(
      "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, 24 Stunden nachdem die Sache erledigt war.",
    );
    expect(await help(1)).toBe(CATALOGS.de["chat.helpClearHour"]);
    expect(await help(0.5)).toContain(
      "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, 0,5 Stunden nachdem die Sache erledigt war.",
    );
  });

  it("shows a contribution and its buttons in German, its title as it is", async () => {
    const w = await german();
    await apply(w.context, {
      repo: REPO,
      installation: 9,
      type: "contribution",
      number: 12,
      pull: true,
      title: "Add a dark mode",
      url: `https://github.com/${REPO}/pull/12`,
      author: "octocat",
    });
    const sent = w.net.telegram("sendMessage")[0]?.body;
    expect(sent.text).toContain("🙋 <b>Neuer Pull Request</b> in ");
    expect(sent.text).toContain(" von <b>octocat</b>");
    expect(sent.text).toContain("#12 Add a dark mode");
    expect(
      sent.reply_markup.inline_keyboard
        .flat()
        .map((b: { text: string }) => b.text),
    ).toEqual(["✍️ Antwort entwerfen", "⏰ Später", "✖ Ignorieren"]);
  });

  it("answers the buttons in German and says so in the message", async () => {
    const w = await german();
    await w.context.store.put(issue());
    expect(await press(w, `later:${ID}`)).toBe("Zurück in 4 Std.");
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "⏰ Zurück am 04.11.2026 um 12:00 UTC.",
    );
    expect(await press(w, `send:${ID}:1`)).toBe(
      "Nichts getan: Die Sache ist inzwischen weiter, wie ihre Nachricht jetzt zeigt.",
    );
    expect(await press(w, "nonsense")).toBe("Diesen Knopf kenne ich nicht.");
    await w.context.store.put(issue({ state: "draft", draft: "Danke!" }));
    expect(await press(w, `edit:${ID}`)).toBe(
      "Schreib den neuen Text als Antwort.",
    );
    const prompt = w.net.telegram("sendMessage").at(-1)?.body;
    expect(prompt.text).toContain(
      `Antwort an ${REPO}#12. Die Nachricht des Entwurfs`,
    );
    expect(prompt.reply_markup.input_field_placeholder).toBe("Antwort");
    await show(w.context, issue({ state: "draft", draft: "Danke!" }));
    expect(w.net.telegram("editMessageText").at(-1)?.body.text).toContain(
      "<b>Entwurf einer Antwort</b>, den „Senden“ genau so in deinem Namen postet:\n<blockquote>Danke!</blockquote>",
    );
  });

  it("says in German why a release doesn't merge", async () => {
    const w = await german();
    const release: Release = {
      ...base(ID),
      kind: "release",
      state: "ready",
      number: 30,
      version: "1.2.3",
      sha: "abc",
      url: `https://github.com/${REPO}/pull/30`,
    };
    await w.context.store.put(release);
    w.net.on("GET", `/repos/${REPO}/pulls/30`, () =>
      json({
        state: "open",
        title: "chore: release 1.2.3",
        mergeable_state: "behind",
        head: { ref: "release-please--branches--main", sha: "abc" },
        base: { ref: "main", repo: { default_branch: "main" } },
      }),
    );
    expect(await press(w, `merge:${ID}`)).toBe(
      "Nicht gemergt: er ist nicht auf dem Stand von main.",
    );
  });

  it("words the entries of an alarm in German, and sends the language to the control repository", async () => {
    const w = await german();
    await apply(w.context, {
      repo: REPO,
      installation: 9,
      type: "failing",
      key: "issue:5",
      label: { key: "entry.bot", values: { title: "Renovate fails" } },
      url: `https://github.com/${REPO}/issues/5`,
    });
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain(`🚨 <b>${REPO} braucht dich</b>`);
    expect(text).toContain("Ein Bot scheitert: Renovate fails");
    withControl(w.net).on(
      "POST",
      "/repos/Dennis-Otto/control/dispatches",
      () => new Response(null, { status: 204 }),
    );
    const alarm = await itemId(keys.alarm(REPO));
    expect(await press(w, `fix:${alarm}`)).toBe(
      "Ans Steuer-Repository geschickt: Claude sucht einen Fix, von deinem Wochenlimit.",
    );
    expect(w.net.github("/dispatches")[0]?.body.client_payload).toMatchObject({
      entries: [{ label: "Ein Bot scheitert: Renovate fails" }],
      language: "de",
    });
  });

  it("asks for the upload of the social preview in each language, with the link of its issue, and calls nothing a failure", async () => {
    expect(texts("en").phrase({ key: "entry.preview" })).toBe(
      "🖼 Upload the new social preview",
    );
    const w = await german();
    const url = `https://github.com/${REPO}/issues/123`;
    await apply(w.context, {
      repo: REPO,
      installation: 9,
      type: "failing",
      key: "issue:123",
      label: { key: "entry.preview" },
      url,
    });
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain(`🚨 <b>${REPO} braucht dich</b>`);
    expect(text).toContain(
      `• <a href="${url}">🖼 Lade die neue Social Preview hoch</a>`,
    );
    expect(text).not.toContain("scheitert");
  });

  it("shows the answers of the control repository with German buttons and usage", async () => {
    const w = await german();
    const id = await itemId(keys.contribution(REPO, 12));
    await w.context.store.put(issue({ id }));
    await control(w, {
      type: "proposal",
      text: "Ich entwerfe eine Antwort.",
      action: "draft",
      target: { kind: "contribution", repo: REPO, number: 12 },
      usage: { turns: 1, seconds: 5 },
    });
    const proposal = w.net.telegram("sendMessage")[0]?.body;
    expect(proposal.text).toContain("👉 ✍️ Antwort entwerfen: ");
    expect(proposal.text).toContain(
      "🧮 Claude: 1 Runde, 5 s, von deinem Wochenlimit",
    );
    expect(proposal.reply_markup.inline_keyboard[0][0].text).toBe(
      "✅ Bestätigen",
    );
    await control(w, {
      type: "proposal",
      text: "Mergen?",
      action: "merge",
      target: { kind: "release", repo: REPO },
      usage: { turns: 3, seconds: 9 },
    });
    const none = w.net.telegram("sendMessage")[1]?.body.text;
    expect(none).toContain(
      "<i>Kein Knopf: Für 🔀 Mergen zeigt der Pager in Dennis-Otto/demo nichts (Release).</i>",
    );
    expect(none).toContain("3 Runden");
  });

  it("reminds of the token of Claude in German, with the German date", async () => {
    const soon = await world({ language: "de", tokenExpires: "2026-11-25" });
    await runSchedule(soon.context);
    expect(soon.net.telegram("sendMessage")[0]?.body.text).toContain(
      "Das Claude-Token in Dennis-Otto/control läuft in 21 Tagen ab, am 25.11.2026.",
    );
    const tomorrow = await world({
      language: "de",
      tokenExpires: "2026-11-05",
    });
    await runSchedule(tomorrow.context);
    expect(tomorrow.net.telegram("sendMessage")[0]?.body.text).toContain(
      "läuft in 1 Tag ab, am 05.11.2026.",
    );
  });
});
