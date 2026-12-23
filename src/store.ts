/**
 * The things that the pager shows, one message of Telegram each, in a topic of
 * their own where the chat has topics, and their state in Workers KV: as little as
 * possible, nothing secret, and a closed thing expires after 30 days.
 */
import { sha256Hex } from "./crypto.ts";
import { limitOf } from "./limits.ts";
import type { Thread } from "./telegram.ts";
import {
  firstDone,
  type Item,
  isClosed,
  type TopicLink,
  type TopicPause,
} from "./things.ts";

/** The id of the thing with this key: short enough for the data of a button. */
export async function itemId(key: string): Promise<string> {
  return `i${(await sha256Hex(key)).slice(0, 15)}`;
}

/**
 * The start of the key of an entry of an alarm for an event of GitHub that the
 * pager failed to handle, which src/deliveries.ts writes.
 */
export const DELIVERY_ENTRY = "delivery:";

/**
 * The start of the key of an entry of the security message of a repository for an
 * alert of secret scanning, whose numbers GitHub counts apart from code scanning.
 */
export const SECRET_ENTRY = "secret:";

/**
 * The key of each kind of thing: one thing per issue, pull request or discussion,
 * whose numbers GitHub counts together, one bundle per repository, one thing per
 * vulnerability report, one thing per workflow of a repository, the pictures of
 * one pull request, one question of an agent per id, and one report of a run per
 * random value, since nothing names a report twice.
 */
export const keys = {
  contribution: (repo: string, number: number) => `c:${repo}#${number}`,
  alarm: (repo: string) => `a:${repo}`,
  workflow: (repo: string, path: string) => `w:${repo}:${path}`,
  alert: (repo: string) => `s:${repo}`,
  advisory: (repo: string, ghsa: string) => `v:${repo}#${ghsa}`,
  release: (repo: string) => `r:${repo}`,
  pictures: (repo: string, number: number) => `p:${repo}#${number}`,
  reminder: (name: string) => `t:${name}`,
  decision: (ask: string) => `d:${ask}`,
  report: (random: string) => `n:${random}`,
  /** When an alert of secret scanning was resolved, a mark of its own, no thing. */
  secretResolved: (repo: string, number: number) => `x:${repo}#${number}`,
};

/**
 * How long the pager remembers that an alert of secret scanning was resolved, in
 * seconds: longer than the schedule asks for an event again (LOOK_BACK of
 * src/deliveries.ts), with the time that a redelivery takes.
 */
export const SECRET_MEMORY = 4 * 60 * 60;

/** How long a link of a done topic lives, and a closed record after its last write, in seconds. */
export const MONTH = 30 * 24 * 60 * 60;

/** The key of the pause of new topics, one for the chat. */
const TOPIC_PAUSE_KEY = "pause:topics";

/**
 * How long Workers KV keeps a pause of new topics, in seconds: a day, so that the
 * next refusal within it doubles the pause, and one after it starts short again.
 */
const TOPIC_PAUSE_MEMORY = 24 * 60 * 60;

/**
 * A text of the maintainer that waits for the answer of the control repository:
 * when it went, and the thread of the chat that it came from, where the answer goes.
 */
export interface Asked {
  since: number;
  thread: Thread;
  /** The schedule gave up on its answer: its 😢 came, and its thread stays for a late answer. */
  late?: true;
}

/** How long a prompt of ✏️ Edit waits for its answer, in seconds: a day. */
const EDIT_PROMPT = 24 * 60 * 60;

/** A text that the maintainer is writing in reply to a prompt of the pager. */
export interface PendingEdit {
  item: string;
  prompt: number;
}

/** What the schedule has to look at, from one list of the records. */
export interface Pending {
  /** The things whose "Later" is over. */
  due: string[];
  /** The things whose job of the control repository went before a time and didn't answer. */
  waiting: string[];
  /** The vulnerability reports whose reminder is due. */
  remind: string[];
  /** The things whose topic Telegram refused to rename. */
  rename: string[];
  /** The things that are done, whose topic is due to go with its messages. */
  clear: string[];
  /**
   * The earliest moment at which one of the things listed is due, those due now
   * included, or null when none waits for a time.
   */
  next: number | null;
}

/** The metadata of the record of a thing, which the list reads. */
interface Marks {
  /** When its "Later" is over. */
  until?: number;
  /** When its job went to the control repository. */
  job?: number;
  /** When the reminder of a vulnerability report is due. */
  remind?: number;
  /** When Telegram first refused to rename its topic. */
  rename?: number;
  /** When it was done in its topic, which goes once the hours of the instance are over. */
  done?: number;
}

/**
 * The labels that pagers up to 0.8.1 gave the entry of the issue of the bot-health
 * bot that asks for an upload of the social preview, before such an entry had its
 * mark, in English and in German: as a bot that fails up to 0.8.0, with the title
 * that the bot gives the issue (PREVIEW_TITLE of the blueprint's bot_health.py),
 * and by what to do in 0.8.1. Each comes from that one issue alone, and they stay
 * as those pagers wrote them, whatever the catalogs say now.
 */
const UPLOAD_LABELS: ReadonlySet<string> = new Set([
  "A bot fails: Upload the new social preview",
  "Ein Bot scheitert: Upload the new social preview",
  "🖼 Upload the new social preview",
  "🖼 Lade die neue Social Preview hoch",
]);

/**
 * A thing as the pager keeps it now. An entry of an alarm that asks for the upload
 * of the social preview, kept before such an entry had its mark, gets the mark by
 * its label, so that the alarm offers no 🛠 Start fix from its next read on; its
 * record keeps the mark from the next write of the thing, and a read alone writes
 * nothing.
 */
function current(item: Item): Item {
  if (item.kind === "alarm") {
    for (const entry of item.entries) {
      if (UPLOAD_LABELS.has(entry.label)) {
        entry.upload = true;
      }
    }
  }
  return item;
}

/** How long a write waits after one of the same key, in milliseconds: a bit more than the second of Workers KV. */
export const BETWEEN_WRITES = 1100;

/** Whether Workers KV refused a write since the last of its key was less than a second ago. */
function isTooFast(error: unknown): boolean {
  return (
    error instanceof Error &&
    /\b429\b/.test(error.message) &&
    limitOf(error) === null
  );
}

/**
 * What the store tells the schedule when it writes a record that waits for a time:
 * that the schedule has something to look at no later than at.
 */
export type Soon = (at: number) => Promise<void>;

export class Store {
  private readonly kv: KVNamespace;
  private readonly soon: Soon;
  /**
   * How long the topic of a done thing stays, in milliseconds, from
   * DONE_TOPIC_HOURS, or null when it stays for good.
   */
  readonly clearAfter: number | null;
  private readonly wait: (milliseconds: number) => Promise<void>;

  constructor(
    kv: KVNamespace,
    soon: Soon,
    clearAfter: number | null,
    wait: (milliseconds: number) => Promise<void>,
  ) {
    this.kv = kv;
    this.soon = soon;
    this.clearAfter = clearAfter;
    this.wait = wait;
  }

  /**
   * One write. Workers KV takes one a second for each key and refuses the next with a
   * 429, such as for a release whose message went and whose notes were sent to be
   * translated in the same second: that one waits for its second and goes again, so
   * that the event doesn't fail and come a second time.
   */
  private async write(
    key: string,
    value: string,
    options: KVNamespacePutOptions = {},
  ): Promise<void> {
    try {
      await this.kv.put(key, value, options);
    } catch (error) {
      if (!isTooFast(error)) {
        throw error;
      }
      await this.wait(BETWEEN_WRITES);
      await this.kv.put(key, value, options);
    }
  }

  async get(id: string): Promise<Item | null> {
    const item = await this.kv.get<Item>(`item:${id}`, "json");
    return item === null ? null : current(item);
  }

  /**
   * Keep a thing, with one write: the time of its "Later", that of its job of the
   * control repository and that of the reminder of a vulnerability report go into
   * the metadata of its record, which the list of pending() reads without a read of
   * each record, and so do the time of a refused rename and the moment at which a
   * done thing was done in its topic.
   */
  async put(item: Item): Promise<void> {
    const options: KVNamespacePutOptions = {};
    const marks: Marks = {};
    if (isClosed(item)) {
      // A done thing waits for nothing but the rename of its topic, with ✅, and
      // the end of that topic.
      options.expirationTtl = MONTH;
    } else {
      if (item.snoozedUntil !== null) {
        marks.until = item.snoozedUntil;
      }
      if (item.jobStarted !== undefined) {
        marks.job = item.jobStarted;
      }
      if (item.kind === "advisory" && item.remindAt !== undefined) {
        marks.remind = item.remindAt;
      }
    }
    if (item.renameRefused !== undefined) {
      marks.rename = item.renameRefused;
    }
    // Only a thing that is done in its topic keeps doneAt (noteDone() of src/topics.ts),
    // and a release the topics of its versions before that wait to go.
    const done = firstDone(item);
    if (done !== undefined) {
      marks.done = done;
    }
    if (Object.keys(marks).length > 0) {
      options.metadata = marks;
    }
    await this.write(`item:${item.id}`, JSON.stringify(item), options);
    const { done: _done, ...timed } = marks;
    const times = Object.values(timed) as number[];
    if (done !== undefined && this.clearAfter !== null) {
      times.push(done + this.clearAfter);
    }
    if (times.length > 0) {
      await this.soon(Math.min(...times));
    }
  }

  /**
   * The ids of the things whose "Later" is over at now, of those whose job of the
   * control repository went before jobsBefore, of the vulnerability reports
   * whose reminder is due at now, of those whose topic Telegram refused to
   * rename, and of the done things whose topic is due to go, page by page of one
   * list: the free plan of KV allows a thousand lists a day, and the schedule runs
   * 96 times.
   */
  async pending(
    now: number,
    jobsBefore: number,
    limit = 1000,
  ): Promise<Pending> {
    const pending: Pending = {
      due: [],
      waiting: [],
      remind: [],
      rename: [],
      clear: [],
      next: null,
    };
    const at = (time: number) => {
      pending.next =
        pending.next === null ? time : Math.min(pending.next, time);
    };
    for await (const { id, marks } of this.records(limit)) {
      const { until, job, remind, rename, done } = marks;
      if (until !== undefined) {
        at(until);
        if (until <= now) {
          pending.due.push(id);
        }
      }
      if (job !== undefined) {
        // A job is due once it went before jobsBefore, as long before now.
        at(job + now - jobsBefore);
        if (job < jobsBefore) {
          pending.waiting.push(id);
        }
      }
      if (remind !== undefined) {
        at(remind);
        if (remind <= now) {
          pending.remind.push(id);
        }
      }
      if (rename !== undefined) {
        at(now);
        pending.rename.push(id);
      }
      // Without DONE_TOPIC_HOURS, the topic of a done thing stays for good.
      if (done !== undefined && this.clearAfter !== null) {
        at(done + this.clearAfter);
        if (done + this.clearAfter <= now) {
          pending.clear.push(id);
        }
      }
    }
    return pending;
  }

  /**
   * The ids of the things that may still be open, page by page of one list: the
   * record of a closed thing expires, as put() keeps it, so a record with a time
   * of expiration is left out without a read of it. Only the record says whether
   * the thing offers a button.
   */
  async unclosed(limit = 1000): Promise<string[]> {
    const ids: string[] = [];
    for await (const { id, expires } of this.records(limit)) {
      if (!expires) {
        ids.push(id);
      }
    }
    return ids;
  }

  /**
   * The ids of the things that were done in a topic that they still have, or of
   * releases whose earlier versions were, the longest ago first, with one list and
   * no read. Only the record says whether that still holds.
   */
  async done(): Promise<string[]> {
    const done: { id: string; since: number }[] = [];
    for await (const { id, marks } of this.records()) {
      if (marks.done !== undefined) {
        done.push({ id, since: marks.done });
      }
    }
    return done.sort((a, b) => a.since - b.since).map(({ id }) => id);
  }

  /**
   * Each record of a thing as the list of Workers KV names it, without a read of it,
   * page by page of limit records.
   */
  private async *records(
    limit = 1000,
  ): AsyncGenerator<{ id: string; marks: Marks; expires: boolean }> {
    let cursor: string | null = null;
    do {
      const listed: KVNamespaceListResult<Marks> = await this.kv.list({
        prefix: "item:",
        limit,
        ...(cursor === null ? {} : { cursor }),
      });
      for (const key of listed.keys) {
        yield {
          id: key.name.slice("item:".length),
          marks: key.metadata ?? {},
          expires: key.expiration !== undefined,
        };
      }
      cursor = listed.list_complete ? null : listed.cursor;
    } while (cursor !== null);
  }

  /**
   * The texts of the maintainer that went to the control repository and wait for
   * its answer: the id of each message, when it went and its thread. One record for
   * them all, which the schedule reads once per run, and a write only when one comes
   * or goes. A text kept before the pager knew threads has only its time, and its
   * answer goes into the main view, as it did then.
   */
  private async asked(): Promise<Record<string, Asked>> {
    const kept =
      (await this.kv.get<Record<string, number | Asked>>("asked", "json")) ??
      {};
    return Object.fromEntries(
      Object.entries(kept).map(([message, asked]) => [
        message,
        typeof asked === "number" ? { since: asked, thread: null } : asked,
      ]),
    );
  }

  /** Keep a text of the maintainer that waits for the answer of the control repository. */
  async ask(
    message: number,
    now: number,
    thread: Thread = null,
  ): Promise<void> {
    const asked = await this.asked();
    asked[message] = { since: now, thread };
    await this.write("asked", JSON.stringify(asked));
    await this.soon(now);
  }

  /** The texts that wait for their answer since before a time, other than those given up on. */
  async waiting(before: number): Promise<number[]> {
    return Object.entries(await this.asked())
      .filter(([, asked]) => asked.late === undefined && asked.since < before)
      .map(([message]) => Number(message));
  }

  /**
   * Give up on the texts whose answer didn't come in time, those that went before
   * before: they wait no longer, but keep their thread for an answer that comes
   * late, until they went before forget, when the pager forgets them. Each that
   * it gives up on goes to giving first, which may fail, and then the text waits
   * as before. One read, and a write only when one changes. Returns when the
   * earliest of the rest went, of those that wait and of those given up on, each
   * null when none is left.
   */
  async overdue(
    before: number,
    forget: number,
    giving: (message: number) => Promise<void>,
  ): Promise<{ waiting: number | null; kept: number | null }> {
    const asked = await this.asked();
    const late: number[] = [];
    let changed = false;
    for (const [message, entry] of Object.entries(asked)) {
      if (entry.late !== undefined && entry.since < forget) {
        delete asked[message];
        changed = true;
      } else if (entry.late === undefined && entry.since < before) {
        late.push(Number(message));
      }
    }
    for (const message of late) {
      await giving(message);
      asked[message] = { ...(asked[message] as Asked), late: true };
      changed = true;
    }
    if (changed) {
      await this.keepAsked(asked);
    }
    const since = (wanted: boolean) => {
      const times = Object.values(asked)
        .filter((entry) => (entry.late !== undefined) === wanted)
        .map((entry) => entry.since);
      return times.length === 0 ? null : Math.min(...times);
    };
    return { waiting: since(false), kept: since(true) };
  }

  /** Write the record of the texts that wait, or delete it when none is left. */
  private async keepAsked(asked: Record<string, Asked>): Promise<void> {
    if (Object.keys(asked).length === 0) {
      await this.kv.delete("asked");
    } else {
      await this.write("asked", JSON.stringify(asked));
    }
  }

  /**
   * The thread that the answer to a text of the maintainer goes into: the one that
   * the text came from, also when its answer is late, or null for the main view.
   */
  async thread(message: number): Promise<Thread> {
    return (await this.asked())[message]?.thread ?? null;
  }

  /** Forget the texts that got their answer; a write only when one waited. */
  async settle(messages: number[]): Promise<void> {
    const asked = await this.asked();
    const left = Object.entries(asked).filter(
      ([message]) => !messages.includes(Number(message)),
    );
    if (left.length !== Object.keys(asked).length) {
      await this.keepAsked(Object.fromEntries(left));
    }
  }

  /**
   * Keep which thing a topic of the chat belongs to, so that a text in it goes with
   * that thing: one write when the topic opens and one when it is renamed. Once its
   * thing is done, the link expires after 30 days, as the record of a closed thing
   * does.
   */
  async link(thread: number, id: string, done: boolean): Promise<void> {
    await this.write(
      `topic:${thread}`,
      id,
      done ? { expirationTtl: MONTH } : {},
    );
  }

  /**
   * The thing whose topic a thread is, or null: for a topic that the maintainer
   * opened, and for one whose thing is gone or has another topic now, such as the
   * release of a repository that moved on to its next version.
   */
  async byTopic(thread: number): Promise<Item | null> {
    const id = await this.linked(thread);
    const item = id === null ? null : await this.get(id);
    return item?.topic?.thread === thread ? item : null;
  }

  /** The id of the thing that a topic was linked to last, or null for none, with one read. */
  async linked(thread: number): Promise<string | null> {
    return this.kv.get(`topic:${thread}`);
  }

  /**
   * One page of the links of the topics, in the order of their keys, with one list
   * and no read: from the start, or from where the cursor of the page before ends.
   * Returns the cursor of the next page, or null when this one was the last.
   */
  async topicLinks(
    cursor: string | null,
    limit: number,
  ): Promise<{ links: TopicLink[]; cursor: string | null }> {
    const listed = await this.kv.list({
      prefix: "topic:",
      limit,
      ...(cursor === null ? {} : { cursor }),
    });
    return {
      links: listed.keys.map((key) => ({
        key: key.name,
        thread: Number(key.name.slice("topic:".length)),
        expires: key.expiration === undefined ? null : key.expiration * 1000,
      })),
      cursor: listed.list_complete ? null : listed.cursor,
    };
  }

  /** The pause of new topics after Telegram refused one, or null when there is none. */
  async topicPause(): Promise<TopicPause | null> {
    return this.kv.get<TopicPause>(TOPIC_PAUSE_KEY, "json");
  }

  /** Pause new topics, after Telegram refused one. */
  async pauseTopics(pause: TopicPause): Promise<void> {
    await this.write(TOPIC_PAUSE_KEY, JSON.stringify(pause), {
      expirationTtl: TOPIC_PAUSE_MEMORY,
    });
  }

  /** End the pause of new topics, once Telegram opened one again. */
  async resumeTopics(): Promise<void> {
    await this.kv.delete(TOPIC_PAUSE_KEY);
  }

  /** Remember when an alert of secret scanning was resolved: its number and that time, nothing else. */
  async resolveSecret(
    repo: string,
    number: number,
    time: number,
  ): Promise<void> {
    await this.write(keys.secretResolved(repo, number), String(time), {
      expirationTtl: SECRET_MEMORY,
    });
  }

  /** When an alert of secret scanning was resolved, within SECRET_MEMORY, or null. */
  async secretResolvedAt(repo: string, number: number): Promise<number | null> {
    const kept = await this.kv.get(keys.secretResolved(repo, number));
    return kept === null ? null : Number(kept);
  }

  /**
   * The draft whose new text a prompt of ✏️ Edit waits for, by the message id of that
   * prompt, or null. Each prompt has a key of its own, so that a press on ✏️ Edit
   * of another draft, or of the same one again, leaves the earlier prompt working.
   */
  async pendingEdit(prompt: number): Promise<PendingEdit | null> {
    return this.kv.get<PendingEdit>(`edit:${prompt}`, "json");
  }

  /** Keep a prompt of ✏️ Edit for a day, the time a maintainer has to answer it. */
  async setPendingEdit(edit: PendingEdit): Promise<void> {
    await this.write(`edit:${edit.prompt}`, JSON.stringify(edit), {
      expirationTtl: EDIT_PROMPT,
    });
  }

  /**
   * Forget a thing for good, with one delete: a report of a run, whose topic
   * went, which can never open again (clearTopic() of src/topics.ts).
   */
  async forget(id: string): Promise<void> {
    await this.kv.delete(`item:${id}`);
  }

  /** Forget a prompt of ✏️ Edit once its answer came. */
  async clearPendingEdit(prompt: number): Promise<void> {
    await this.kv.delete(`edit:${prompt}`);
  }
}
