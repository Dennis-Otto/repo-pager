/**
 * What still waits for the maintainer, as the answer to /open and, for what came in
 * the quiet hours, as one message after them (tellNight()): one line per thing that
 * offers a button, grouped by repository, each linked to its page on GitHub, with
 * when ⏰ Later brings it back. The topics of the chat keep done and ignored things
 * beside the open ones (decision 0005) until 🗑 Delete topic or the hours of
 * DONE_TOPIC_HOURS take them, so the list answers on demand what they show only to
 * a reader who tells ✅ from open by eye. It reads the records and nothing else,
 * acts on nothing and sends nothing to the control repository: an answer to a
 * question, or news that came silently, never a message that all is well.
 */
import { allowed } from "./buttons.ts";
import type { Context } from "./pager.ts";
import { cameIn, isQuiet, NIGHT, type Night } from "./quiet-hours.ts";
import { html, link, MAX_MESSAGE, securityPage, visible } from "./render.ts";
import { type Item, isDone, type Report } from "./things.ts";
import { topicName } from "./topics.ts";

/**
 * A thing that may wait for the maintainer: any but a report of a run, which is
 * done from the start, so the list never holds one.
 */
type Waiting = Exclude<Item, Report>;

/** The page of a thing on GitHub, or null for one that has none, such as a reminder. */
function page(item: Waiting): string | null {
  switch (item.kind) {
    case "alarm":
      return `https://github.com/${item.repo}/actions`;
    case "alert":
      return securityPage(item.repo);
    case "reminder":
    case "decision":
      return null;
    default:
      return item.url;
  }
}

/** What a list needs of the context: the texts and the clock. */
type Listed = Pick<Context, "t" | "now">;

/** The line of a thing: its name as its topic says it, linked, and when Later brings it back. */
function line(context: Listed, item: Waiting): string {
  const name = topicName(item, context.t);
  const url = page(item);
  const thing = url === null ? html(name) : link(name, url);
  const until = item.snoozedUntil;
  return until !== null && until > context.now()
    ? context.t("open.later", { thing, time: context.t.time(until) })
    : thing;
}

/** The things that still wait for the maintainer: open, and with a button. */
export async function waiting(context: Context): Promise<Waiting[]> {
  const ids = await context.store.unclosed();
  const items = await Promise.all(ids.map((id) => context.store.get(id)));
  // The list may lag behind a write: only the record says whether it is open. A
  // thing that offers no button, such as a workflow whose rerun of After the
  // checks may still pass or a release that merges, waits for GitHub, not for him,
  // and the 🗑 Delete topic of a done thing, such as a merged release, is no
  // reason to wait.
  return items
    .filter(
      // A thing that isn't done is no report.
      (item): item is Waiting =>
        item !== null &&
        !isDone(item) &&
        // A release that is on its way waits for its checks, not for him.
        item.state !== "wanted" &&
        allowed(item).length > 0,
    )
    .sort(
      (a, b) =>
        a.repo.localeCompare(b.repo) ||
        // By number, so that #2 comes before #12.
        topicName(a, context.t).localeCompare(
          topicName(b, context.t),
          context.t.language,
          { numeric: true },
        ),
    );
}

/** The last line of a list that has no room for the rest. */
function more(context: Listed, count: number): string {
  return context.t("open.more", { count });
}

/**
 * A list of things below its title, by repository, within the characters of one
 * message: the things that don't fit are counted in its last line.
 */
export function list(context: Listed, title: string, items: Waiting[]): string {
  const lines = [title];
  let length = visible(lines[0] as string);
  let repo: string | null = null;
  for (const [index, item] of items.entries()) {
    const added: string[] = [];
    if (item.repo !== repo) {
      added.push(
        "",
        `<b>${link(item.repo, `https://github.com/${item.repo}`)}</b>`,
      );
    }
    added.push(line(context, item));
    // Each line costs its newline too, and while things follow, the line that
    // counts them must still fit after it.
    const cost = added.reduce((sum, each) => sum + 1 + visible(each), 0);
    const left = items.length - index - 1;
    const rest = left === 0 ? 0 : 2 + visible(more(context, left));
    if (length + cost + rest > MAX_MESSAGE) {
      lines.push("", more(context, left + 1));
      break;
    }
    lines.push(...added);
    length += cost;
    repo = item.repo;
  }
  return lines.join("\n");
}

/** The answer to /open: every thing that still waits for the maintainer. */
export async function open(context: Context): Promise<string> {
  const items = await waiting(context);
  return items.length === 0
    ? context.t("open.none")
    : list(context, context.t("open.title", { count: items.length }), items);
}

/** What came in the quiet hours and still waits, as the one message after them. */
export function nightText(context: Listed, items: Waiting[]): string {
  const title = context.t("open.night", { count: items.length });
  return list(context, title, items);
}

/**
 * Tell once, after the quiet hours, what came in them without a notification and
 * still waits for the maintainer: a list as that of /open, in a message that
 * notifies. A thing that is done by then, or that he put aside with ⏰ Later, which
 * he did after he saw it, is left out, and nothing is said when no thing is left.
 * The note goes last, so that a message that Telegram refuses comes with the next
 * run. It costs one list and a read of each open thing, after a night in which
 * something came.
 */
export async function tellNight(context: Context): Promise<void> {
  const night = (await context.local.get<Night | null>(NIGHT)) ?? null;
  const { quietHours, timeZone } = context.settings;
  if (night === null || isQuiet(quietHours, context.now(), timeZone)) {
    return;
  }
  const items = (await waiting(context)).filter(
    (item) => item.snoozedUntil === null && cameIn(night, item),
  );
  if (items.length > 0) {
    await context.telegram.send(nightText(context, items), []);
  }
  await context.local.put<Night | null>(NIGHT, null);
}
