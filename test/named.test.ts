// A text in General, or in a topic that the maintainer opened, that names a
// contribution is about that thing, as a text in its topic is, so its answer brings a
// reply that is ready to send.
import { afterEach, describe, expect, it, vi } from "vitest";

import { named, namesIn } from "../src/named.ts";
import { show } from "../src/pager.ts";
import { itemId, keys } from "../src/store.ts";
import type { Contribution } from "../src/things.ts";
import { handleUpdate } from "../src/updates.ts";
import {
  base,
  CHAT,
  REPO,
  type World,
  withControl,
  withTopics,
  world,
} from "./helpers.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the names in a text", () => {
  it("are the short ones and the addresses of GitHub, each once", () => {
    expect(
      namesIn(
        "What can I answer in demo#12, octo-org/tool.js#7 and (demo#12)? See https://github.com/octocat/demo/issues/3#issuecomment-9 and https://github.com/o/r/discussions/31.",
      ),
    ).toEqual([
      { owner: "octocat", repo: "demo", number: 3 },
      { owner: "o", repo: "r", number: 31 },
      { owner: null, repo: "demo", number: 12 },
      { owner: "octo-org", repo: "tool.js", number: 7 },
    ]);
    for (const none of [
      "#12",
      "merge it",
      "C#7a",
      "a/b/c#1",
      "https://github.com/o/r/pulls",
      "https://example.com/o/r/issues/3",
    ]) {
      expect(namesIn(none), none).toEqual([]);
    }
    expect(namesIn("a#1 b#2 c#3 d#4 e#5 f#6")).toHaveLength(5);
  });
});

/** A contribution of the pager, kept in the store. */
async function kept(w: World, over: Partial<Contribution> = {}) {
  const { repo = REPO, number = 12 } = over;
  const item: Contribution = {
    ...base(await itemId(keys.contribution(repo, number))),
    repo,
    kind: "contribution",
    state: "new",
    number,
    pull: false,
    title: "It breaks",
    url: `https://github.com/${repo}/issues/${number}`,
    author: "octocat",
    draft: null,
    draftVersion: 0,
    ...over,
  };
  await w.context.store.put(item);
  return item;
}

describe("the thing that a text names", () => {
  it("is found by its repository in any letters, with its owner or without", async () => {
    const w = await world({ owners: ["octo-org"] });
    const mine = await kept(w);
    const theirs = await kept(w, { repo: "octo-org/tool", number: 7 });
    for (const text of [
      "demo#12?",
      "Demo#12 what can I say",
      "dennis-otto/demo#12",
      `https://github.com/${REPO}/issues/12`,
    ]) {
      expect(await named(w.context, text), text).toEqual(mine);
    }
    expect(await named(w.context, "tool#7")).toEqual(theirs);
  });

  it("is none when the pager doesn't know it, or when the text names several", async () => {
    const w = await world();
    await kept(w);
    await kept(w, { number: 13 });
    expect(await named(w.context, "demo#99")).toBeNull();
    expect(await named(w.context, "stranger/demo#12")).toBeNull();
    expect(await named(w.context, "demo#12 or demo#13")).toBeNull();
    expect(await named(w.context, "demo#12 or demo#99")).not.toBeNull();
    expect(await named(w.context, "hello")).toBeNull();
  });
});

describe("a text in General", () => {
  const sentThing = (w: World) =>
    w.net.github("/dispatches").at(-1)?.body.client_payload.thing;
  const write = (w: World, message: object) =>
    handleUpdate(w.context, {
      message: {
        message_id: 5,
        chat: { id: CHAT },
        from: { id: CHAT },
        ...message,
      },
    });
  async function chat(): Promise<World> {
    const w = await world();
    withTopics(withControl(w.net)).on(
      "POST",
      "/repos/Dennis-Otto/control/dispatches",
      () => new Response(null, { status: 204 }),
    );
    return w;
  }

  it("goes to the control repository with the thing that it names, or that the message it answers names", async () => {
    const w = await chat();
    const item = await kept(w);
    await show(w.context, { ...item, messageId: null });
    await write(w, { text: "What can I answer in demo#12?" });
    expect(sentThing(w)).toMatchObject({ id: item.id, drafts: true });
    await write(w, {
      text: "And there?",
      reply_to_message: { message_id: 4, text: "🙋 demo#12 It breaks" },
    });
    expect(sentThing(w)).toMatchObject({ id: item.id });
    await write(w, { text: "Which release goes first?" });
    expect(sentThing(w)).toBeUndefined();
  });
});
