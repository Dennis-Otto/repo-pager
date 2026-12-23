/**
 * Workflows that fail for one reason notify once. A new advisory in a database of
 * vulnerabilities makes the same scanner fail in every repository within the hour,
 * and one push can break the checks, the installers and the website of a repository
 * at once: each failure keeps its own message with its own buttons in its own topic,
 * but only the first of them notifies. The others come quietly and say which one
 * they came with, and one that still fails once that one is green notifies with its
 * next failure (decision 0362).
 *
 * Which workflows fail is a note in the storage of the Durable Object, so that no
 * list of Workers KV is needed; the record of a workflow alone says whether it still
 * does.
 */
import { noteError } from "./broken.ts";
import { type Context, show } from "./pager.ts";
import type { Along, Workflow } from "./things.ts";

/** The key of the workflows that fail, in the storage of the Durable Object. */
export const FAILING = "failingWorkflows";

/** How long after its last failure a workflow still explains that of another, in milliseconds. */
export const EXPLAINS_FOR = 24 * 60 * 60_000;

/** The most workflows that the note keeps, the newest. */
const MAX_NOTED = 50;

/** A workflow that fails, as the note keeps it. */
export interface Noted {
  id: string;
  repo: string;
  path: string;
  /** The commit of its run that failed last. */
  sha?: string;
  at: number;
}

async function noted(context: Context): Promise<Noted[]> {
  return (await context.local.get<Noted[]>(FAILING)) ?? [];
}

/** Note that a workflow fails, in the place of its older note. */
async function note(context: Context, item: Workflow): Promise<void> {
  const others = (await noted(context)).filter(({ id }) => id !== item.id);
  const one: Noted = {
    id: item.id,
    repo: item.repo,
    path: item.path,
    ...(item.sha === undefined ? {} : { sha: item.sha }),
    at: context.now(),
  };
  await context.local.put<Noted[]>(FAILING, [...others, one].slice(-MAX_NOTED));
}

/**
 * The failing workflow that notified already and that explains the failure of this
 * one: another workflow of the same commit of its repository, or the same workflow in
 * another repository; null when it is the first of its kind.
 */
async function company(
  context: Context,
  item: Workflow,
): Promise<Along | null> {
  for (const other of (await noted(context)).reverse()) {
    const push =
      other.repo === item.repo &&
      other.sha !== undefined &&
      other.sha === item.sha;
    const same = other.repo !== item.repo && other.path === item.path;
    if (
      other.id === item.id ||
      !(push || same) ||
      context.now() - other.at >= EXPLAINS_FOR
    ) {
      continue;
    }
    // Only its record says whether it still fails, and only one that notified itself
    // tells the maintainer of the reason.
    const known = await context.store.get(other.id);
    if (
      known?.kind === "workflow" &&
      ["failing", "rerunning", "fixing"].includes(known.state) &&
      known.along === undefined
    ) {
      return { push, repo: known.repo, name: known.name, url: known.url };
    }
  }
  return null;
}

/**
 * Show a workflow that fails. The first message of a failure notifies, unless that of
 * another for the same reason did, and then it comes quietly and says so; a later
 * failure edits the message in place, unless the one that it came with is green by now:
 * then this one is news, in a new message.
 */
export async function showFailing(
  context: Context,
  item: Workflow,
  first: boolean,
): Promise<void> {
  await noteError(context, item);
  if (first || item.along !== undefined) {
    const along = await company(context, item);
    const alone = along === null && item.along !== undefined;
    if (along === null) {
      delete item.along;
    } else {
      item.along = along;
    }
    await show(context, item, !first && alone, along !== null);
  } else {
    await show(context, item);
  }
  await note(context, item);
}
