// The menu of commands in Telegram: the pager registers its commands by itself, once
// for each list, for the maintainer's chat alone.
import { describe, expect, it } from "vitest";

import { COMMANDS, commands } from "../src/commands.ts";
import { runSchedule } from "../src/schedule.ts";
import { LANGUAGES, texts } from "../src/texts.ts";
import { handleUpdate } from "../src/updates.ts";
import { CHAT, type World, world } from "./helpers.ts";

const registered = (w: World) =>
  w.net.telegram("setMyCommands").map((call) => call.body);

describe("the menu of Telegram", () => {
  it("gets the commands once, and again when the list changed", async () => {
    const w = await world({ language: "de" });
    await w.context.local.put(COMMANDS, null);
    await runSchedule(w.context);
    await runSchedule(w.context);
    expect(registered(w)).toEqual([
      {
        commands: commands(texts("de")),
        scope: { type: "chat", chat_id: CHAT },
      },
    ]);
    // As after an update that brings a command, or a change of LANGUAGE.
    await w.context.local.put(COMMANDS, JSON.stringify(commands(texts("en"))));
    await runSchedule(w.context);
    expect(registered(w)).toHaveLength(2);
  });

  it("holds what Telegram takes, in every language, and only commands that the pager answers itself", async () => {
    for (const language of LANGUAGES) {
      for (const { command, description } of commands(texts(language))) {
        expect(command).toMatch(/^[a-z0-9_]{1,32}$/);
        expect(description.length).toBeGreaterThan(0);
        expect(description.length).toBeLessThanOrEqual(256);
        const w = await world({ language });
        const outcome = await handleUpdate(w.context, {
          message: {
            message_id: 500,
            chat: { id: CHAT },
            from: { id: CHAT },
            text: `/${command}`,
          },
        });
        expect(outcome).toBe(command);
      }
    }
  });
});
