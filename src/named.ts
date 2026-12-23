/**
 * The contribution that a text names, such as paperless-sync#724 or its address on
 * GitHub, for a text that comes from no topic of a thing: General, or a topic that the
 * maintainer opened. *What can I answer in paperless-sync#724?* is then about that
 * thing, as if it came from its topic, so its answer brings the reply too.
 */
import type { Context } from "./pager.ts";
import { itemId, keys } from "./store.ts";
import type { Contribution } from "./things.ts";

/** An issue, a pull request or a discussion by its repository, whose owner may be left out, and its number. */
export interface Named {
  owner: string | null;
  repo: string;
  number: number;
}

/** The most names of a text that the pager looks up, each with a read of Workers KV or two. */
const MAX_NAMED = 5;

const PAGE =
  /https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/(?:issues|pull|discussions)\/(\d{1,9})(?!\d)/g;

const SHORT = /(?<![\w./#-])(?:([\w-]+)\/)?([\w.-]+)#(\d{1,9})(?!\w)/g;

/** The issues, pull requests and discussions that a text names, each once, in their order. */
export function namesIn(text: string): Named[] {
  const found = new Map<string, Named>();
  for (const pattern of [PAGE, SHORT]) {
    for (const [, owner = null, repo, number] of text.matchAll(pattern)) {
      const named = { owner, repo: String(repo), number: Number(number) };
      found.set(`${owner}/${repo}#${number}`.toLowerCase(), named);
    }
  }
  return [...found.values()].slice(0, MAX_NAMED);
}

/**
 * The repositories that a name may mean: those of the maintainer and of OWNERS, in the
 * letters that their owner has, and in small ones as well, since a phone writes the
 * first letter of a text large.
 */
function repositories(context: Context, { owner, repo }: Named): string[] {
  const { maintainer, owners } = context.settings;
  const served = [maintainer, ...owners].filter(
    (each) => owner === null || each.toLowerCase() === owner.toLowerCase(),
  );
  return served.flatMap((each) =>
    [...new Set([repo, repo.toLowerCase()])].map((name) => `${each}/${name}`),
  );
}

/**
 * The one contribution of the pager that a text names, or null: for a text that names
 * none, one that the pager doesn't know, or several, of which it could mean any.
 */
export async function named(
  context: Context,
  text: string,
): Promise<Contribution | null> {
  const things = new Map<string, Contribution>();
  for (const name of namesIn(text)) {
    for (const repo of repositories(context, name)) {
      const item = await context.store.get(
        await itemId(keys.contribution(repo, name.number)),
      );
      if (item?.kind === "contribution") {
        things.set(item.id, item);
        break;
      }
    }
  }
  const [only, ...others] = things.values();
  return others.length > 0 ? null : (only ?? null);
}
