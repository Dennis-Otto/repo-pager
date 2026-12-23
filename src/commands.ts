/**
 * The commands of the pager in the menu of Telegram, in the language of the pager,
 * for the maintainer's chat alone. The pager registers them by itself, once for each
 * list, so that a release that brings a command brings it into the menu too, and no
 * step of the set-up does.
 */
import type { Context } from "./pager.ts";
import type { Texts } from "./texts.ts";

/** The key of the list that Telegram has, in the storage of the Durable Object. */
export const COMMANDS = "commands";

/** A command as Telegram takes it: its name, and what the menu says of it. */
interface Command {
  command: string;
  description: string;
}

/** The commands of the pager, the one that is asked most first. */
export function commands(t: Texts): Command[] {
  return (["open", "releases", "clear", "status", "help"] as const).map(
    (command) => ({ command, description: t(`command.${command}`) }),
  );
}

/**
 * Register the commands, as a step of the schedule, when Telegram has none of the
 * pager or another list, such as after an update or a change of LANGUAGE: one call,
 * and otherwise only the look at the note.
 */
export async function registerCommands(context: Context): Promise<void> {
  const list = commands(context.t);
  const known = JSON.stringify(list);
  if ((await context.local.get<string>(COMMANDS)) === known) {
    return;
  }
  await context.telegram.offerCommands(list);
  await context.local.put(COMMANDS, known);
}
