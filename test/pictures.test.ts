// The pictures of a visual change: what the pager reads of the artifact of the
// visual check, the album that it sends, and the thing of the pull request, from
// its first head to its end.
import { describe, expect, it, vi } from "vitest";

import { press } from "../src/actions.ts";
import { allowed } from "../src/buttons.ts";
import { GitHubError } from "../src/github-errors.ts";
import { apply } from "../src/pager.ts";
import {
  album,
  animation,
  largestFirst,
  MAX_PHOTO,
  photoType,
  readArtifact,
  readReport,
  seen,
} from "../src/pictures.ts";
import { picturesText } from "../src/render.ts";
import type { Signal } from "../src/signals.ts";
import { itemId, keys } from "../src/store.ts";
import {
  MAX_MEDIA,
  type Photo,
  Telegram,
  TelegramError,
} from "../src/telegram.ts";
import { type Texts, texts } from "../src/texts.ts";
import type { Changed, Item, Pictures, Release } from "../src/things.ts";
import { about, topicName } from "../src/topics.ts";
import {
  type Call,
  json,
  REPO,
  START,
  type World,
  withDeletedTopic,
  withTopics,
  world,
} from "./helpers.ts";
import { apng, artifact, gif, png, report, webp, zip } from "./zips.ts";

const en = texts("en");
const de = texts("de");
const SHA = "a1b2c3d4e5f60718293a";
const STORAGE = "https://storage.example/artifact.zip?sig=x";
const ARTIFACTS = `/repos/${REPO}/actions/runs/31/artifacts?per_page=100`;
const CHECK = `https://github.com/${REPO}/actions/runs/31`;
/**
 * What a report names of a picture without a comparison and without the word of
 * whether the eye sees its change, as one before them.
 */
const UNCOMPARED = {
  comparison: null,
  frame: null,
  frames: null,
  visible: null,
};

/**
 * The pictures of artifacts as the pager shows them: what changed, and the album,
 * of as many pictures as an album takes, MAX_MEDIA, unless most says fewer.
 */
async function read(bytes: Uint8Array[], t: Texts = en, most = MAX_MEDIA) {
  const found = await Promise.all(bytes.map((each) => readArtifact(each)));
  return album(
    found.flatMap((each) => (each === null ? [] : [each])),
    t,
    most,
  );
}

const signal = (sha = SHA): Signal => ({
  repo: REPO,
  installation: 9,
  type: "pictures",
  number: 8,
  sha,
  run: 31,
});

const changes = [
  { path: "screenshots/small.png", status: "changed", share: 0.0002 },
  { path: "docs/images/demo.gif", status: "changed", share: 0.5 },
  { path: "screenshots/large.png", status: "changed", share: 0.25 },
  { path: "screenshots/added.png", status: "new", share: null },
];

interface Pull {
  sha?: string;
  user?: object;
  /** The auto-merge of the pull request, as GitHub names it, or null. */
  autoMerge?: object | null;
}

/**
 * A world in which the pull request #8 of the maintainer is open at a head, and
 * the visual check of run 31 kept this artifact.
 */
async function withArtifact(
  bytes: Uint8Array,
  {
    sha = SHA,
    user = { login: "Dennis-Otto", type: "User" },
    autoMerge = null,
  }: Pull = {},
  topics = true,
): Promise<World> {
  const w = await world();
  if (topics) {
    withTopics(w.net);
  }
  w.net
    .on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        number: 8,
        state: "open",
        title: "Make the <button> blue",
        html_url: `https://github.com/${REPO}/pull/8`,
        user,
        head: { sha, repo: { full_name: REPO } },
        auto_merge: autoMerge,
      }),
    )
    .on("GET", ARTIFACTS, () =>
      json({
        artifacts: [
          { id: 54, name: "visual", size_in_bytes: 10, expired: true },
          { id: 53, name: "visual-failure-en-1", size_in_bytes: 10 },
          { id: 55, name: "visual", size_in_bytes: bytes.length },
        ],
      }),
    )
    .on(
      "GET",
      `/repos/${REPO}/actions/artifacts/55/zip`,
      () => new Response(null, { status: 302, headers: { location: STORAGE } }),
    )
    .on("GET", STORAGE, () => new Response(bytes as Uint8Array<ArrayBuffer>));
  return w;
}

async function stored(w: World, key: string): Promise<Item | null> {
  return w.context.store.get(await itemId(key));
}

/** The media of the one album that went, as its form names them. */
function media(w: World): { media: string; caption: string }[] {
  const [album] = w.net.telegram("sendMediaGroup");
  return JSON.parse(album?.body.media);
}

describe("the report of a visual check", () => {
  it("names each picture that looks different, checked as the comments of the checks do", () => {
    expect(
      readReport(
        report([
          { path: "screenshots/a.png", status: "changed", share: 0.5 },
          { path: "screenshots/b.png", status: "new", share: null },
          { path: "screenshots/c.png", status: "deleted", share: null },
          null,
          { path: 7, status: "changed", share: 0 },
          { path: "x".repeat(301), status: "new", share: null },
          { path: "../secret.png", status: "new", share: null },
          { path: "a.png", status: 1, share: 0 },
          { path: "a.png", status: "renamed", share: 0 },
          // A name that every object of JavaScript has is no status either.
          { path: "a.png", status: "constructor", share: 0 },
          { path: "a.png", status: "changed", share: 2 },
          { path: "a.png", status: "changed", share: -1 },
          { path: "a.png", status: "changed", share: "half" },
          { path: "a.png", status: "changed" },
        ]),
      ),
    ).toEqual([
      {
        path: "screenshots/a.png",
        status: "changed",
        share: 0.5,
        before: "before/screenshots/a.png",
        after: "after/screenshots/a.png",
        diff: "diff/screenshots/a.png",
        ...UNCOMPARED,
      },
      {
        path: "screenshots/b.png",
        status: "new",
        share: null,
        before: null,
        after: "after/screenshots/b.png",
        diff: null,
        ...UNCOMPARED,
      },
      {
        path: "screenshots/c.png",
        status: "deleted",
        share: null,
        before: "before/screenshots/c.png",
        after: null,
        diff: null,
        ...UNCOMPARED,
      },
    ]);
  });

  it("reads the images of a report per language, with the files that they name", () => {
    expect(
      readReport(
        JSON.stringify({
          languages: ["en"],
          images: [
            {
              path: "en/voice.webp",
              status: "changed",
              share: 0.06,
              before: "en/voice.before.webp",
              after: "en/voice.after.webp",
            },
            { path: "en/new.webp", status: "added", share: 1, after: "../x" },
            { path: "en/old.webp", status: "removed", share: 1 },
          ],
          unchanged: 209,
        }),
      ),
    ).toEqual([
      {
        path: "en/voice.webp",
        status: "changed",
        share: 0.06,
        before: "en/voice.before.webp",
        after: "en/voice.after.webp",
        diff: null,
        ...UNCOMPARED,
      },
      {
        path: "en/new.webp",
        status: "new",
        share: 1,
        before: null,
        after: "after/en/new.webp",
        diff: null,
        ...UNCOMPARED,
      },
      {
        path: "en/old.webp",
        status: "deleted",
        share: 1,
        before: "before/en/old.webp",
        after: null,
        diff: null,
        ...UNCOMPARED,
      },
    ]);
  });

  it("names the difference of a picture that changed, as each check keeps it", () => {
    const found = readReport(
      report([
        // The blueprint's keep, and the checks that take it, name it as diff.
        {
          path: "docs/a.webp",
          status: "changed",
          share: 0.08,
          diff: "diff/docs/a.webp.png",
        },
        {
          path: "docs/b.gif",
          status: "changed",
          share: 0.001,
          diff: "diff/docs/b.gif.png",
        },
        // The visual check of homedarts-for-autodarts names it as difference.
        {
          path: "en/c.webp",
          status: "changed",
          share: 0.2,
          difference: "en/c.difference.png",
        },
        // A name that isn't a plain path counts as none, as for before and after.
        {
          path: "docs/d.png",
          status: "changed",
          share: 0.1,
          diff: "../x.png",
          difference: 7,
        },
        // A check that writes the difference of a PNG by its path, without its name.
        { path: "docs/e.png", status: "changed", share: 0.3 },
        // Its end in capitals is a PNG all the same, as the checks see it.
        { path: "docs/E.PNG", status: "changed", share: 0.3 },
        { path: "docs/e.xpng", status: "changed", share: 0.3 },
        { path: "docs/f.png", status: "changed", share: null },
        { path: "docs/g.webp", status: "changed", share: 0.3 },
        {
          path: "docs/h.png",
          status: "new",
          share: null,
          diff: "diff/docs/h.png",
        },
        {
          path: "docs/i.png",
          status: "deleted",
          share: null,
          diff: "diff/docs/i.png",
        },
      ]),
    );
    expect(found?.map(({ path, diff }) => [path, diff])).toEqual([
      ["docs/a.webp", "diff/docs/a.webp.png"],
      ["docs/b.gif", "diff/docs/b.gif.png"],
      ["en/c.webp", "en/c.difference.png"],
      ["docs/d.png", "diff/docs/d.png"],
      ["docs/e.png", "diff/docs/e.png"],
      ["docs/E.PNG", "diff/docs/E.PNG"],
      ["docs/e.xpng", null],
      ["docs/f.png", null],
      ["docs/g.webp", null],
      ["docs/h.png", null],
      ["docs/i.png", null],
    ]);
  });

  it("reads whether the eye sees the change of each picture, as a report says it", () => {
    const found = readReport(
      report([
        { path: "a.png", status: "changed", share: 0.4, visible: false },
        { path: "b.png", status: "changed", share: 0.01, visible: true },
        { path: "c.png", status: "changed", share: 0.2, visible: "yes" },
        { path: "d.png", status: "new", share: null },
        // In the words of the report of the blueprint.
        { path: "e.png", status: "changed", share: 0.3, seen: false },
        { path: "f.png", status: "changed", share: 0.1, seen: true },
      ]),
    );
    expect(found?.map(({ visible }) => visible)).toEqual([
      false,
      true,
      null,
      null,
      false,
      true,
    ]);
    // A report that doesn't say counts each picture that it names as seen.
    expect(found?.map(seen)).toEqual([false, true, true, true, false, true]);
  });

  it("is no report without its list of pictures", () => {
    expect(readReport("not json")).toBeNull();
    expect(readReport("null")).toBeNull();
    expect(readReport('{"pictures": {}}')).toBeNull();
    expect(readReport('{"images": "none"}')).toBeNull();
  });

  it("puts the largest change first, a picture that is gone after it, and a video last", () => {
    const pictures: (Changed & { diff?: string | null })[] = [
      { path: "gone.png", status: "deleted", share: null },
      { path: "small.png", status: "changed", share: 0.01 },
      { path: "resized.png", status: "changed", share: null },
      { path: "added.png", status: "new", share: null },
      { path: "docs/images/demo.mp4", status: "changed", share: null },
      {
        path: "docs/images/plain.gif",
        status: "changed",
        share: 0.9,
        diff: null,
      },
      { path: "half.png", status: "changed", share: 0.5 },
      // A GIF with its difference, which the album shows, is one of the photos.
      {
        path: "docs/images/demo.gif",
        status: "changed",
        share: 0.3,
        diff: "diff/docs/images/demo.gif.png",
      },
      { path: "shot.WEBP", status: "changed", share: 0.2 },
    ];
    expect(largestFirst(pictures).map(({ path }) => path)).toEqual([
      "resized.png",
      "added.png",
      "half.png",
      "docs/images/demo.gif",
      "shot.WEBP",
      "small.png",
      "gone.png",
      "docs/images/demo.mp4",
      "docs/images/plain.gif",
    ]);
  });
});

describe("a photo for Telegram", () => {
  it("is a PNG of a size that Telegram takes", () => {
    expect(photoType(png(1280, 800))).toBe("image/png");
    expect(photoType(png(100, 2000))).toBe("image/png");
    expect(photoType(png(100, 2001))).toBeNull();
    expect(photoType(png(6000, 4001))).toBeNull();
    expect(photoType(png(0, 800))).toBeNull();
    expect(photoType(png(800, 0))).toBeNull();
    expect(photoType(png(800, 600).subarray(0, 29))).toBeNull();
    const gif = png(800, 600);
    gif[1] = 0x47;
    expect(photoType(gif)).toBeNull();
    const large = new Uint8Array(MAX_PHOTO + 1);
    large.set(png(800, 600));
    expect(photoType(large)).toBeNull();
  });

  it("is a WebP of a size that Telegram takes, of each kind", () => {
    for (const kind of ["VP8X", "VP8L", "VP8 "] as const) {
      expect(photoType(webp(kind, 1280, 720))).toBe("image/webp");
      expect(photoType(webp(kind, 100, 3000))).toBeNull();
    }
    expect(photoType(webp("VP8X", 70000, 1))).toBeNull();
    const signless = webp("VP8L", 800, 600);
    signless[20] = 0;
    expect(photoType(signless)).toBeNull();
    const unknown = webp("VP8X", 800, 600);
    unknown.set(new TextEncoder().encode("ALPH"), 12);
    expect(photoType(unknown)).toBeNull();
    const riff = webp("VP8X", 800, 600);
    riff.set(new TextEncoder().encode("WAVE"), 8);
    expect(photoType(riff)).toBeNull();
  });
});

describe("the artifact of a visual check", () => {
  it("gives the album of the largest changes that Telegram shows, before and after", async () => {
    const found = await read([await artifact(changes)]);
    expect(found.changed.map(({ path }) => path)).toEqual([
      "screenshots/added.png",
      "screenshots/large.png",
      "screenshots/small.png",
      "docs/images/demo.gif",
    ]);
    expect(found.shown).toBe(3);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🆕 New: <code>screenshots/added.png</code>",
      "◀️ Before: <code>screenshots/large.png</code>",
      "▶️ After: <code>screenshots/large.png</code>",
      "◀️ Before: <code>screenshots/small.png</code>",
      "▶️ After: <code>screenshots/small.png</code>",
    ]);
    // The new picture is the one after, the eleventh byte of the last row of each.
    expect(found.photos.map(({ bytes }) => bytes[39])).toEqual([
      103, 2, 102, 0, 100,
    ]);
    // No picture of the artifact has its difference: none of the PNGs has one in diff/.
    expect(found.differences).toBe(0);
  });

  it("shows the changed pixels in red first, then before and after, from each kind of report", async () => {
    const found = await read([
      await artifact(
        [
          {
            path: "docs/a.webp",
            status: "changed",
            share: 0.4,
            diff: "diff/docs/a.webp.png",
          },
          {
            path: "en/b.webp",
            status: "changed",
            share: 0.3,
            difference: "en/b.difference.png",
          },
          // Its check wrote the difference of the PNG by its path, without its name.
          { path: "docs/c.png", status: "changed", share: 0.2 },
          {
            path: "docs/d.png",
            status: "changed",
            share: 0.1,
            diff: "diff/docs/d.png",
          },
        ],
        [{ name: "diff/docs/c.png", data: png(800, 600, 222), deflate: true }],
      ),
    ]);
    // A fourth picture of three photos would no longer fit into the album.
    expect(found.shown).toBe(3);
    expect(found.differences).toBe(4);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels: <code>docs/a.webp</code>",
      "◀️ Before: <code>docs/a.webp</code>",
      "▶️ After: <code>docs/a.webp</code>",
      "🔴 Changed pixels: <code>en/b.webp</code>",
      "◀️ Before: <code>en/b.webp</code>",
      "▶️ After: <code>en/b.webp</code>",
      "🔴 Changed pixels: <code>docs/c.png</code>",
      "◀️ Before: <code>docs/c.png</code>",
      "▶️ After: <code>docs/c.png</code>",
    ]);
    // The difference of each is its own file: the 201st byte of the first, and so on.
    expect(found.photos.map(({ bytes }) => bytes[39])).toEqual([
      200, 0, 100, 201, 1, 101, 222, 2, 102,
    ]);
    // Three pictures of three photos each stay within the ten of an album of Telegram.
    expect(found.photos).toHaveLength(9);
    const german = await read(
      [
        await artifact([
          {
            path: "docs/a.png",
            status: "changed",
            share: 0.4,
            diff: "diff/docs/a.png",
          },
        ]),
      ],
      de,
    );
    expect(german.photos[0]?.caption).toBe(
      "🔴 Geänderte Pixel: <code>docs/a.png</code>",
    );
  });

  it("shows the difference of a GIF alone, among the photos, and a GIF without one last", async () => {
    const found = await read([
      await artifact([
        { path: "docs/plain.gif", status: "changed", share: 0.9 },
        { path: "screenshots/small.png", status: "changed", share: 0.1 },
        {
          path: "docs/demo.gif",
          status: "changed",
          share: 0.5,
          diff: "diff/docs/demo.gif.png",
        },
      ]),
    ]);
    expect(found.changed.map(({ path }) => path)).toEqual([
      "docs/demo.gif",
      "screenshots/small.png",
      "docs/plain.gif",
    ]);
    expect(found.shown).toBe(2);
    expect(found.differences).toBe(1);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels: <code>docs/demo.gif</code>",
      "◀️ Before: <code>screenshots/small.png</code>",
      "▶️ After: <code>screenshots/small.png</code>",
    ]);
  });

  it("shows a picture without its difference when that is missing, broken or too large", async () => {
    const pictures = [
      {
        path: "docs/a.png",
        status: "changed",
        share: 0.5,
        diff: "diff/docs/a.png",
      },
      {
        path: "docs/b.png",
        status: "changed",
        share: 0.4,
        diff: "diff/docs/b.png",
      },
      {
        path: "docs/c.png",
        status: "changed",
        share: 0.3,
        diff: "diff/docs/c.png",
      },
    ];
    const found = await read([
      await zip([
        { name: "report.json", data: report(pictures) },
        ...pictures.flatMap(({ path }) => [
          { name: `before/${path}`, data: png(800, 600) },
          { name: `after/${path}`, data: png(800, 600) },
        ]),
        // The difference of a.png is missing, that of b.png no picture, and that of
        // c.png larger than Telegram takes as a photo.
        { name: "diff/docs/b.png", data: "no picture" },
        { name: "diff/docs/c.png", data: png(6000, 4001) },
      ]),
    ]);
    expect(found.differences).toBe(2);
    expect(found.shown).toBe(3);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "◀️ Before: <code>docs/a.png</code>",
      "▶️ After: <code>docs/a.png</code>",
      "◀️ Before: <code>docs/b.png</code>",
      "▶️ After: <code>docs/b.png</code>",
      "◀️ Before: <code>docs/c.png</code>",
      "▶️ After: <code>docs/c.png</code>",
    ]);
  });

  it("shows no more than the photos of an album, and what was of a deleted picture", async () => {
    const many = Array.from({ length: 5 }, (_, index) => ({
      path: `screenshots/${index}.png`,
      status: "changed",
      share: 0.1,
    }));
    const found = await read(
      [
        await artifact([
          ...many,
          { path: "screenshots/gone.png", status: "deleted", share: null },
        ]),
      ],
      de,
    );
    // Five pictures before and after fill the ten photos of an album, and the
    // deleted one, the smallest change, no longer fits.
    expect(found.changed).toHaveLength(6);
    expect(found.shown).toBe(5);
    expect(found.photos).toHaveLength(MAX_MEDIA);
    expect(found.photos.at(-1)?.caption).toBe(
      "▶️ Nachher: <code>screenshots/4.png</code>",
    );
    const gone = await read(
      [
        await artifact([
          { path: "screenshots/gone.png", status: "deleted", share: null },
        ]),
      ],
      de,
    );
    expect(gone.photos.map(({ caption }) => caption)).toEqual([
      "🗑 Gelöscht: <code>screenshots/gone.png</code>",
    ]);
  });

  it("leaves out a picture that misses a side, is too large, or isn't a photo", async () => {
    const pictures = [
      { path: "screenshots/one.png", status: "changed", share: 0.5 },
      { path: "screenshots/tall.png", status: "changed", share: 0.4 },
      { path: "screenshots/huge.png", status: "changed", share: 0.3 },
    ];
    const bytes = await zip([
      { name: "report.json", data: report(pictures) },
      { name: "after/screenshots/one.png", data: png(800, 600) },
      { name: "before/screenshots/tall.png", data: png(100, 5000) },
      { name: "after/screenshots/tall.png", data: png(100, 5000) },
      { name: "before/screenshots/huge.png", data: png(800, 600) },
      { name: "after/screenshots/huge.png", data: png(800, 600) },
    ]);
    // The directory says that the last picture is larger than a photo may be.
    const view = new DataView(bytes.buffer);
    const end = bytes.length - 22;
    let at = view.getUint32(end + 16, true);
    for (let index = 0; index < 5; index += 1) {
      at += 46 + view.getUint16(at + 28, true);
    }
    view.setUint32(at + 24, MAX_PHOTO + 1, true);
    const found = await read([bytes]);
    expect(found.changed).toHaveLength(3);
    expect(found.shown).toBe(0);
    expect(found.photos).toEqual([]);
  });

  it("leaves out a picture whose file isn't a photo by its name, or doesn't inflate", async () => {
    const pictures = [
      { path: "docs/a.gif", status: "changed", share: 0.5 },
      { path: "docs/b.png", status: "new", share: 0.4 },
    ];
    const bytes = await zip([
      { name: "report.json", data: report(pictures) },
      { name: "before/docs/a.gif", data: png(800, 600) },
      { name: "after/docs/a.gif", data: png(800, 600) },
      { name: "after/docs/b.png", data: "x".repeat(100), deflate: true },
    ]);
    // A deflated block of a type that deflate doesn't have.
    const broken = bytes.slice();
    const at = broken.length - 22;
    const view = new DataView(broken.buffer);
    let entry = view.getUint32(at + 16, true);
    for (let index = 0; index < 3; index += 1) {
      entry += 46 + view.getUint16(entry + 28, true);
    }
    const local = view.getUint32(entry + 42, true);
    broken[local + 30 + "after/docs/b.png".length] = 0xff;
    const found = await read([broken]);
    expect(found.changed).toHaveLength(2);
    expect(found.photos).toEqual([]);
  });

  it("takes the largest changes of every artifact of the check, such as one per language", async () => {
    const english = await zip([
      {
        name: "report.json",
        data: JSON.stringify({
          images: [
            {
              path: "en/a.webp",
              status: "changed",
              share: 0.1,
              before: "en/a.before.webp",
              after: "en/a.after.webp",
            },
          ],
        }),
      },
      { name: "en/a.before.webp", data: webp("VP8 ", 800, 600) },
      { name: "en/a.after.webp", data: webp("VP8 ", 800, 600) },
    ]);
    const german = await artifact([
      { path: "de/b.png", status: "changed", share: 0.2 },
    ]);
    const found = await read([english, new Uint8Array(30), german]);
    expect(found.changed.map(({ path }) => path)).toEqual([
      "de/b.png",
      "en/a.webp",
    ]);
    expect(found.photos.map(({ type }) => type)).toEqual([
      "image/png",
      "image/png",
      "image/webp",
      "image/webp",
    ]);
  });

  it("is nothing without a report that the pager reads, or as a broken ZIP", async () => {
    expect(await readArtifact(await zip([]))).toBeNull();
    expect(
      await readArtifact(await zip([{ name: "report.json", data: "{}" }])),
    ).toBeNull();
    expect(
      await readArtifact(
        await zip([{ name: "report.json", data: " ".repeat(300 * 1024) }]),
      ),
    ).toBeNull();
    expect(await readArtifact(new Uint8Array(64))).toBeNull();
  });
});

/** Where the entry at index of the directory of a ZIP is, and its local header. */
function entryOf(
  bytes: Uint8Array,
  index: number,
): { view: DataView; central: number; local: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let central = view.getUint32(bytes.length - 22 + 16, true);
  for (let at = 0; at < index; at += 1) {
    central += 46 + view.getUint16(central + 28, true);
  }
  return { view, central, local: view.getUint32(central + 42, true) };
}

describe("an animation", () => {
  it("is a WebP with the flag of one, an APNG or a GIF of more than one image", () => {
    expect(animation(webp("VP8X", 800, 600, true))).toBe(true);
    expect(animation(webp("VP8X", 800, 600))).toBe(false);
    expect(animation(webp("VP8L", 800, 600))).toBe(false);
    expect(animation(apng(800, 600))).toBe(true);
    expect(animation(apng(800, 600, ["IDAT", "acTL"]))).toBe(false);
    expect(animation(apng(800, 600, ["tEXt"]))).toBe(false);
    expect(animation(png(800, 600))).toBe(false);
    expect(animation(gif({ images: 2 }))).toBe(true);
    expect(animation(gif({ images: 2, global: false, local: true }))).toBe(
      true,
    );
    expect(animation(gif({ images: 1 }))).toBe(false);
    expect(animation(gif({ images: 1, cut: true }))).toBe(false);
    expect(animation(new TextEncoder().encode("GIF89a"))).toBe(false);
    expect(animation(new TextEncoder().encode("JFIF, not one of them"))).toBe(
      false,
    );
  });
});

describe("the comparison of a changed picture", () => {
  // The case of homedarts-for-autodarts#716: an animation of seven frames whose
  // change, 0.66 % of its pixels, is in its fourth frame.
  const setup = {
    path: "de/setup.webp",
    status: "changed",
    share: 0.0066,
    diff: "diff/de/setup.webp.png",
    comparison: "comparison/de/setup.webp.png",
    frame: 4,
    frames: 7,
  };
  const sides = (path: string) => [
    { name: `before/${path}`, data: webp("VP8X", 800, 600, true) },
    { name: `after/${path}`, data: webp("VP8X", 800, 600, true) },
  ];

  it("is read from the report with the frame that it shows", () => {
    const [read, ...others] =
      readReport(
        report([
          setup,
          { ...setup, path: "a.webp", frame: 8 },
          { ...setup, path: "b.webp", frames: 0, frame: 1 },
          { ...setup, path: "c.webp", frames: 2.5, frame: "1" },
          { ...setup, path: "d.webp", comparison: "../x.png", frame: 7 },
          { ...setup, path: "e.webp", status: "new" },
        ]),
      ) ?? [];
    expect(read).toMatchObject({
      comparison: "comparison/de/setup.webp.png",
      frame: 4,
      frames: 7,
    });
    expect(
      others.map(({ comparison, frame, frames }) => [
        comparison,
        frame,
        frames,
      ]),
    ).toEqual([
      ["comparison/de/setup.webp.png", null, 7],
      ["comparison/de/setup.webp.png", null, null],
      ["comparison/de/setup.webp.png", null, null],
      [null, 7, 7],
      [null, 4, 7],
    ]);
  });

  it("goes alone, with the frame of an animation and how much it changed", async () => {
    const found = await read([
      await zip([
        { name: "report.json", data: report([setup]) },
        ...sides(setup.path),
        { name: setup.diff, data: png(800, 600, 1) },
        { name: setup.comparison, data: png(1600, 600, 2) },
      ]),
    ]);
    expect(found.shown).toBe(1);
    expect(found.differences).toBe(1);
    expect(found.photos).toHaveLength(1);
    expect(found.photos[0]?.bytes[39]).toBe(2);
    expect(found.photos[0]?.caption).toBe(
      "🔍 Before and after, frame 4 of 7: <code>de/setup.webp</code>, changed, 0.66 % of its pixels",
    );
    const german = await read(
      [
        await zip([
          { name: "report.json", data: report([setup]) },
          { name: setup.comparison, data: png(1600, 600) },
        ]),
      ],
      de,
    );
    expect(german.photos.map(({ caption }) => caption)).toEqual([
      "🔍 Vorher und nachher, Einzelbild 4 von 7: <code>de/setup.webp</code>, geändert, 0,66 % seiner Pixel",
    ]);
  });

  it("names no frame of a picture of one, or of a report that doesn't say which", async () => {
    const pictures = [
      { ...setup, path: "docs/a.png", frame: 1, frames: 1, share: 0.5 },
      { ...setup, path: "docs/b.webp", frame: undefined, share: 0.4 },
      { ...setup, path: "docs/c.png", frame: 1, frames: 1, share: null },
    ].map((picture) => ({
      ...picture,
      comparison: `comparison/${picture.path}.png`,
    }));
    const found = await read([
      await zip([
        { name: "report.json", data: report(pictures) },
        ...pictures.map(({ comparison }) => ({
          name: comparison,
          data: png(1600, 600),
        })),
      ]),
    ]);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔍 Before and after: <code>docs/c.png</code>, another size or frames",
      "🔍 Before and after: <code>docs/a.png</code>, changed, 50.00 % of its pixels",
      "🔍 Before and after: <code>docs/b.webp</code>, changed, 40.00 % of its pixels",
    ]);
  });

  it("leaves room for ten changed pictures in one album", async () => {
    const pictures = Array.from({ length: 12 }, (_, index) => ({
      ...setup,
      path: `de/${index}.webp`,
      share: 0.5 - index / 100,
      comparison: `comparison/de/${index}.webp.png`,
    }));
    const found = await read([
      await zip([
        { name: "report.json", data: report(pictures) },
        ...pictures.map(({ comparison }) => ({
          name: comparison,
          data: png(1600, 600),
        })),
      ]),
    ]);
    expect(found.shown).toBe(MAX_MEDIA);
    expect(found.photos).toHaveLength(MAX_MEDIA);
    expect(found.differences).toBe(12);
    expect(found.photos.at(-1)?.caption).toContain("<code>de/9.webp</code>");
  });

  it("gives way to the difference and the sides when it is missing or broken", async () => {
    const still = {
      ...setup,
      path: "docs/a.png",
      diff: "diff/docs/a.png",
      comparison: "comparison/docs/a.png",
      frame: 1,
      frames: 1,
    };
    const found = await read([
      await zip([
        { name: "report.json", data: report([still]) },
        { name: "before/docs/a.png", data: png(800, 600) },
        { name: "after/docs/a.png", data: png(800, 600) },
        { name: still.diff, data: png(800, 600) },
        { name: still.comparison, data: "no picture" },
      ]),
    ]);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels: <code>docs/a.png</code>",
      "◀️ Before: <code>docs/a.png</code>",
      "▶️ After: <code>docs/a.png</code>",
    ]);
    // Without its comparison, an animation shows the difference of its frame alone.
    const animated = await read([
      await zip([
        { name: "report.json", data: report([setup]) },
        ...sides(setup.path),
        { name: setup.diff, data: png(800, 600) },
      ]),
    ]);
    expect(animated.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels, frame 4 of 7: <code>de/setup.webp</code>",
    ]);
  });
});

describe("the difference of an animation in a report without a comparison", () => {
  // The report of homedarts-for-autodarts#716, as the blueprint wrote it before the
  // comparison: the difference of the frame with the most changes, unnamed.
  const older = (path: string, share = 0.0066) => ({
    path,
    status: "changed",
    share,
    diff: `diff/${path}.png`,
  });

  it("goes alone, as one frame of the animation, without the first frame of each side", async () => {
    const pictures = [
      older("de/setup.webp", 0.4),
      older("docs/demo.png", 0.3),
      older("docs/demo.gif", 0.2),
      older("docs/still.gif", 0.1),
    ];
    const found = await read([
      await zip([
        { name: "report.json", data: report(pictures) },
        { name: "before/de/setup.webp", data: webp("VP8X", 800, 600, true) },
        { name: "after/de/setup.webp", data: webp("VP8X", 800, 600, true) },
        { name: "before/docs/demo.png", data: apng(800, 600) },
        { name: "after/docs/demo.png", data: apng(800, 600) },
        { name: "after/docs/demo.gif", data: gif({ images: 3 }) },
        { name: "after/docs/still.gif", data: gif({ images: 1 }) },
        ...pictures.map(({ diff }) => ({ name: diff, data: png(800, 600) })),
      ]),
    ]);
    expect(found.shown).toBe(4);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels of one frame of the animation: <code>de/setup.webp</code>",
      "🔴 Changed pixels of one frame of the animation: <code>docs/demo.png</code>",
      "🔴 Changed pixels of one frame of the animation: <code>docs/demo.gif</code>",
      "🔴 Changed pixels: <code>docs/still.gif</code>",
    ]);
    const [first] = pictures;
    const german = await read(
      [
        await zip([
          { name: "report.json", data: report([first]) },
          { name: "after/de/setup.webp", data: webp("VP8X", 800, 600, true) },
          { name: "diff/de/setup.webp.png", data: png(800, 600) },
        ]),
      ],
      de,
    );
    expect(german.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Geänderte Pixel eines Einzelbilds der Animation: <code>de/setup.webp</code>",
    ]);
  });

  it("names its frame when the report does, and none of a picture of one frame", async () => {
    const pictures = [
      { ...older("de/setup.webp", 0.4), frame: 4, frames: 7 },
      // Its report says that it has one frame, whatever its file says.
      { ...older("de/still.webp", 0.3), frame: 1, frames: 1 },
    ];
    const found = await read([
      await zip([
        { name: "report.json", data: report(pictures) },
        ...pictures.flatMap(({ path, diff }) => [
          { name: `before/${path}`, data: webp("VP8X", 800, 600, true) },
          { name: `after/${path}`, data: webp("VP8X", 800, 600, true) },
          { name: diff, data: png(800, 600) },
        ]),
      ]),
    ]);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "🔴 Changed pixels, frame 4 of 7: <code>de/setup.webp</code>",
      "🔴 Changed pixels: <code>de/still.webp</code>",
      "◀️ Before: <code>de/still.webp</code>",
      "▶️ After: <code>de/still.webp</code>",
    ]);
    const german = await read(
      [
        await zip([
          { name: "report.json", data: report(pictures.slice(0, 1)) },
          { name: "diff/de/setup.webp.png", data: png(800, 600) },
        ]),
      ],
      de,
    );
    expect(german.photos[0]?.caption).toBe(
      "🔴 Geänderte Pixel, Einzelbild 4 von 7: <code>de/setup.webp</code>",
    );
  });

  it("shows the sides of one without a difference, and the difference of one whose file after it can't read", async () => {
    const pictures = [
      { path: "de/plain.webp", status: "changed", share: 0.4 },
      older("de/large.webp", 0.3),
      older("de/broken.webp", 0.2),
      older("de/missing.webp", 0.1),
    ];
    const animated = webp("VP8X", 800, 600, true);
    const bytes = await zip([
      { name: "report.json", data: report(pictures) },
      { name: "before/de/plain.webp", data: animated },
      { name: "after/de/plain.webp", data: animated },
      { name: "before/de/large.webp", data: animated },
      { name: "after/de/large.webp", data: animated },
      { name: "diff/de/large.webp.png", data: png(800, 600) },
      { name: "before/de/broken.webp", data: animated },
      { name: "after/de/broken.webp", data: "x".repeat(100), deflate: true },
      { name: "diff/de/broken.webp.png", data: png(800, 600) },
      { name: "before/de/missing.webp", data: animated },
      { name: "diff/de/missing.webp.png", data: png(800, 600) },
    ]);
    // The directory says that the file of large.webp after is larger than a photo
    // may be, that of broken.webp after doesn't inflate, a deflated block of a type
    // that deflate doesn't have, and missing.webp has none after at all: none of
    // them is known as an animation, and none has both sides.
    const large = entryOf(bytes, 4);
    large.view.setUint32(large.central + 24, MAX_PHOTO + 1, true);
    const broken = entryOf(bytes, 7);
    bytes[broken.local + 30 + "after/de/broken.webp".length] = 0xff;
    const found = await read([bytes]);
    expect(found.photos.map(({ caption }) => caption)).toEqual([
      "◀️ Before: <code>de/plain.webp</code>",
      "▶️ After: <code>de/plain.webp</code>",
      "🔴 Changed pixels: <code>de/large.webp</code>",
      "🔴 Changed pixels: <code>de/broken.webp</code>",
      "🔴 Changed pixels: <code>de/missing.webp</code>",
    ]);
  });
});

describe("the text of the pictures", () => {
  const view = {
    repo: REPO,
    number: 8,
    title: "Make it <b>",
    url: `https://github.com/${REPO}/pull/8`,
    sha: SHA,
    changed: [
      { path: "a.png", status: "changed", share: 0.0231 },
      { path: "b.png", status: "changed", share: null },
      { path: "c.png", status: "new", share: null },
      { path: "d.png", status: "deleted", share: null },
      { path: "e.png", status: "changed", share: 0.00001 },
      { path: "f.png", status: "changed", share: 1 },
    ] as Changed[],
    count: 6,
    shown: 2,
    check: CHECK,
  };

  it("lists each picture with how it changed, and links the artifact", () => {
    expect(picturesText({ ...view, differences: 2 }, en)).toBe(
      [
        `🖼 <b>6 pictures look different</b> in <a href="https://github.com/${REPO}">${REPO}</a> at <code>a1b2c3d</code>: <a href="https://github.com/${REPO}/pull/8">#8 Make it &lt;b&gt;</a>`,
        "• <code>a.png</code>: changed, 2.31 % of its pixels",
        "• <code>b.png</code>: another size or frames",
        "• <code>c.png</code>: new",
        "• <code>d.png</code>: deleted",
        "• <code>e.png</code>: changed, < 0.01 % of its pixels",
        "• <code>f.png</code>: changed, 100 % of its pixels",
        "📸 The album below: 2 of 6.",
        `<a href="${CHECK}">All of them before and after, the changes in red</a>`,
      ].join("\n"),
    );
  });

  it("says when there are more, one, none for the album, or none at all", () => {
    const one = picturesText(
      { ...view, changed: view.changed.slice(0, 1), count: 1, shown: 0 },
      de,
    );
    expect(one).toContain("<b>1 Bild sieht anders aus</b>");
    expect(one).toContain("geändert, 2,31 % seiner Pixel");
    expect(one).toContain("Kein Album");
    expect(picturesText({ ...view, count: 9 }, en)).toContain("… and 3 more");
    expect(picturesText({ ...view, changed: [], count: 0 }, en)).toBe(
      `🖼 <b>Every picture looks as committed again</b> in <a href="https://github.com/${REPO}">${REPO}</a> at <code>a1b2c3d</code>: <a href="https://github.com/${REPO}/pull/8">#8 Make it &lt;b&gt;</a>`,
    );
    expect(de.percent(0.00001)).toBe("< 0,01 %");
  });

  it("says in one line how many differ and by how much when the eye sees none", () => {
    const unseen = { ...view, changed: [], seen: 0, largest: 0.0065 };
    expect(picturesText({ ...unseen, count: 1 }, de)).toBe(
      `🖼 <b>1 Bild weicht um höchstens 0,65 % ab, was niemand sieht</b>, in <a href="https://github.com/${REPO}">${REPO}</a> bei <code>a1b2c3d</code>: <a href="https://github.com/${REPO}/pull/8">#8 Make it &lt;b&gt;</a> · <a href="${CHECK}">Alle vorher und nachher</a>`,
    );
    expect(picturesText({ ...unseen, largest: null }, en)).toMatch(
      /^🖼 <b>6 pictures differ, which nobody sees<\/b> in .* · <a href="[^"]+">All of them before and after<\/a>$/,
    );
    expect(picturesText({ ...unseen, count: 64 }, de)).toContain(
      "<b>64 Bilder weichen um höchstens 0,65 % ab, was niemand sieht</b>",
    );
  });

  it("names the album of an earlier head, and no album with PICTURES 0", () => {
    const earlier = picturesText({ ...view, album: "f00dfeed", shown: 0 }, de);
    expect(earlier).toContain(
      "📸 Das Album unten zeigt einen früheren Head, <code>f00dfee</code>",
    );
    expect(picturesText({ ...view, shown: 0, most: 0 }, en)).not.toContain(
      "📸",
    );
    expect(
      picturesText({ ...view, seen: 2, largest: 0.5, shown: 1 }, de)
        .split("\n")
        .slice(1, 3),
    ).toEqual([
      "📏 Die größte Änderung: 50,00 % der Pixel eines Bildes.",
      "👁 Sichtbar ist es bei 2 davon:",
    ]);
  });

  it("promises the changed pixels in red only when the artifacts hold the difference of one", () => {
    const last = (text: string) => text.split("\n").at(-1);
    const plain = `<a href="${CHECK}">All of them before and after</a>`;
    expect(last(picturesText({ ...view, differences: 0 }, en))).toBe(plain);
    // A record from before the pager read the differences promises no red either.
    expect(last(picturesText(view, en))).toBe(plain);
    expect(last(picturesText(view, de))).toBe(
      `<a href="${CHECK}">Alle vorher und nachher</a>`,
    );
    expect(last(picturesText({ ...view, differences: 1 }, de))).toBe(
      `<a href="${CHECK}">Alle vorher und nachher, die Änderungen rot</a>`,
    );
  });
});

describe("the album", () => {
  const photos: Photo[] = [
    { bytes: png(800, 600), type: "image/png", caption: "◀️ Before" },
    { bytes: webp("VP8X", 800, 600), type: "image/webp", caption: "▶️ After" },
  ];

  it("goes as one album into its thread, or as one photo", async () => {
    const w = await world();
    await w.context.telegram.album(photos, 900, 7, true);
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).toMatchObject({
      chat_id: "4242",
      message_thread_id: "900",
      disable_notification: "true",
      p0: { file: "p0.png", type: "image/png", size: 40 },
      p1: { file: "p1.webp", type: "image/webp" },
    });
    expect(album?.body.reply_parameters).toBeUndefined();
    expect(JSON.parse(album?.body.media)).toEqual([
      {
        type: "photo",
        media: "attach://p0",
        caption: "◀️ Before",
        parse_mode: "HTML",
      },
      {
        type: "photo",
        media: "attach://p1",
        caption: "▶️ After",
        parse_mode: "HTML",
      },
    ]);
    await w.context.telegram.album(photos.slice(1), null, null, false);
    const [photo] = w.net.telegram("sendPhoto");
    expect(photo?.body).toEqual({
      chat_id: "4242",
      disable_notification: "false",
      photo: { file: "photo.webp", type: "image/webp", size: 40 },
      caption: "▶️ After",
      parse_mode: "HTML",
    });
  });

  it("goes into the main view, in reply to its message, without its thread", async () => {
    const w = await world();
    w.net.on("POST", /\/sendMediaGroup$/, () =>
      json({ ok: false, description: "Bad Request: message thread not found" }),
    );
    let tries = 0;
    w.net.on("POST", /\/sendMediaGroup$/, () => {
      tries += 1;
      return tries === 1
        ? json({
            ok: false,
            description: "Bad Request: message thread not found",
          })
        : json({ ok: true, result: [] });
    });
    await w.context.telegram.album(photos, 900, 7, false);
    const [first, second] = w.net.telegram("sendMediaGroup");
    expect(first?.body.message_thread_id).toBe("900");
    expect(second?.body.message_thread_id).toBeUndefined();
    expect(JSON.parse(second?.body.reply_parameters)).toEqual({
      message_id: 7,
      allow_sending_without_reply: true,
    });
  });

  it("fails when Telegram refuses it for another reason", async () => {
    const w = await world();
    w.net.on("POST", /\/sendMediaGroup$/, () =>
      json({ ok: false, description: "Bad Request: PHOTO_INVALID_DIMENSIONS" }),
    );
    await expect(
      w.context.telegram.album(photos, 900, 7, false),
    ).rejects.toThrow(TelegramError);
    const telegram = new Telegram("123:test", 1, async () =>
      json({ ok: false, description: "Bad Request: PHOTO_INVALID_DIMENSIONS" }),
    );
    await expect(telegram.album(photos, null, null, false)).rejects.toThrow(
      "Telegram sendMediaGroup: Bad Request: PHOTO_INVALID_DIMENSIONS",
    );
  });
});

describe("the artifact on GitHub", () => {
  it("is listed with the run, unless it expired", async () => {
    const w = await withArtifact(await artifact(changes));
    w.net.on("GET", ARTIFACTS, () =>
      json({
        artifacts: [
          { id: 55, name: "visual", size_in_bytes: 10 },
          { id: 56, name: "visual-en", size_in_bytes: 10, expired: false },
          { id: 57, name: "visual", size_in_bytes: 10, expired: true },
          { id: "58", name: "visual", size_in_bytes: 10 },
          { id: 59, name: 7, size_in_bytes: 10 },
          { id: 60, name: "visual" },
        ],
      }),
    );
    expect(await w.context.github.artifacts(9, REPO, 31)).toEqual([
      { id: 55, name: "visual", size: 10 },
      { id: 56, name: "visual-en", size: 10 },
    ]);
    w.net.on("GET", ARTIFACTS, () => json({}));
    expect(await w.context.github.artifacts(9, REPO, 31)).toEqual([]);
    const [token] = w.net.github("/access_tokens");
    expect(token?.body).toEqual({
      repositories: ["demo"],
      permissions: { actions: "read" },
    });
  });

  it("comes from its storage, without the token", async () => {
    const bytes = await artifact(changes);
    const w = await withArtifact(bytes);
    const got = await w.context.github.artifactZip(9, REPO, 55, bytes.length);
    expect(got).toEqual(bytes);
    const [link] = w.net.github("/actions/artifacts/55/zip");
    expect(link?.headers.authorization).toMatch(/^Bearer ghs_test_/);
    const storage = w.net.calls.find((call) => call.url === STORAGE);
    expect(storage?.headers).toEqual({ "user-agent": "repo-pager" });
  });

  it("is refused when GitHub names no storage, or the storage refuses, or it is too large", async () => {
    const bytes = await artifact(changes);
    const w = await withArtifact(bytes);
    await expect(
      w.context.github.artifactZip(9, REPO, 55, bytes.length - 1),
    ).rejects.toMatchObject({ status: 413 });
    w.net.on("GET", STORAGE, () => new Response("no", { status: 403 }));
    await expect(
      w.context.github.artifactZip(9, REPO, 55, bytes.length),
    ).rejects.toThrow(
      "GitHub answered 403: the storage of the artifact refused",
    );
    for (const answer of [
      () => new Response(null, { status: 302 }),
      () =>
        new Response(null, {
          status: 302,
          headers: { location: "http://storage.example/a.zip" },
        }),
      () => json({}),
    ]) {
      w.net.on("GET", `/repos/${REPO}/actions/artifacts/55/zip`, answer);
      await expect(
        w.context.github.artifactZip(9, REPO, 55, bytes.length),
      ).rejects.toThrow("no address of the artifact");
    }
    w.net.on("GET", `/repos/${REPO}/actions/artifacts/55/zip`, () =>
      json({ message: "Artifact has expired" }, 410),
    );
    const expired = w.context.github.artifactZip(9, REPO, 55, bytes.length);
    await expect(expired).rejects.toThrow(GitHubError);
    await expect(expired).rejects.toThrow("Artifact has expired");
  });
});

describe("the pictures of a pull request", () => {
  it("open a thing of their own, with its message first and the album below", async () => {
    const w = await withArtifact(await artifact(changes));
    expect(await apply(w.context, signal())).toBe("pictures shown");
    const [topic] = w.net.telegram("createForumTopic");
    expect(topic?.body).toMatchObject({
      name: "🖼 demo#8 Make the <button> blue",
    });
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body.message_thread_id).toBe(900);
    expect(message?.body.text).toContain("<b>4 pictures look different</b>");
    expect(message?.body.text).toContain("📸 The album below: 3 of 4.");
    // The artifact holds no difference, so the link promises no red.
    expect(message?.body.text).toContain(
      `<a href="${CHECK}">All of them before and after</a>`,
    );
    expect(message?.body.reply_markup.inline_keyboard).toEqual([
      [
        {
          text: "✖ Ignore",
          callback_data: `ignore:${await itemId(keys.pictures(REPO, 8))}`,
        },
      ],
    ]);
    const [album] = w.net.telegram("sendMediaGroup");
    // The new message notified; the album below it comes quietly, in the topic.
    expect(album?.body).toMatchObject({
      message_thread_id: "900",
      disable_notification: "true",
    });
    expect(media(w)).toHaveLength(5);
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      kind: "pictures",
      state: "open",
      number: 8,
      title: "Make the <button> blue",
      sha: SHA,
      count: 4,
      shown: 3,
      differences: 0,
      messageId: 100,
      check: CHECK,
      topic: { thread: 900 },
    });
  });

  it("show the changed pixels in red first, as their message promises", async () => {
    const w = await withArtifact(
      await artifact([
        ...changes,
        {
          path: "docs/images/b.webp",
          status: "changed",
          share: 0.1,
          diff: "diff/docs/images/b.webp.png",
        },
      ]),
    );
    expect(await apply(w.context, signal())).toBe("pictures shown");
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body.text).toContain(
      `<a href="${CHECK}">All of them before and after, the changes in red</a>`,
    );
    expect(media(w).map(({ caption }) => caption)).toEqual([
      "🆕 New: <code>screenshots/added.png</code>",
      "◀️ Before: <code>screenshots/large.png</code>",
      "▶️ After: <code>screenshots/large.png</code>",
      "🔴 Changed pixels: <code>docs/images/b.webp</code>",
      "◀️ Before: <code>docs/images/b.webp</code>",
      "▶️ After: <code>docs/images/b.webp</code>",
    ]);
    // The three largest changes, whatever room the album would have.
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      count: 5,
      seen: 5,
      shown: 3,
      album: SHA,
      differences: 1,
    });
  });

  it("go at most once per head, and a newer head edits their message alone, without a second album", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const calls = w.net.calls.length;
    expect(await apply(w.context, signal())).toBe("pictures shown already");
    expect(w.net.calls).toHaveLength(calls);
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        number: 8,
        state: "open",
        title: "Make it blue",
        html_url: `https://github.com/${REPO}/pull/8`,
        user: { login: "Dennis-Otto" },
        head: { sha: "newer", repo: { full_name: REPO } },
      }),
    );
    expect(await apply(w.context, signal("newer"))).toBe("pictures shown anew");
    const [edit] = w.net.telegram("editMessageText");
    expect(edit?.body).toMatchObject({ message_id: 100 });
    expect(edit?.body.text).toContain("<code>newer</code>");
    expect(edit?.body.text).toContain(
      "📸 The album below shows an earlier head, <code>a1b2c3d</code>",
    );
    // One album per message: the newer head goes with the link of its check.
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(1);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      sha: "newer",
      album: SHA,
      shown: 0,
    });
  });

  it("send no second album when a push takes the branch back to the head of the first", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const head = (sha: string) =>
      w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
        json({
          state: "open",
          title: "Make it blue",
          user: { login: "Dennis-Otto" },
          head: { sha, repo: { full_name: REPO } },
        }),
      );
    head("newer");
    await apply(w.context, signal("newer"));
    head(SHA);
    expect(await apply(w.context, signal())).toBe("pictures shown anew");
    // The album below is the one of this head again, and the message says so.
    const text = w.net.telegram("editMessageText").at(-1)?.body.text;
    expect(text).toContain("📸 The album below: 3 of 4.");
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(1);
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      sha: SHA,
      album: SHA,
      shown: 3,
    });
  });

  it("go with their album into a new topic when the maintainer deleted theirs", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    withDeletedTopic(w.net, 900, [100]);
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        number: 8,
        state: "open",
        title: "Make it blue",
        html_url: `https://github.com/${REPO}/pull/8`,
        user: { login: "Dennis-Otto" },
        head: { sha: "newer", repo: { full_name: REPO } },
      }),
    );
    expect(await apply(w.context, signal("newer"))).toBe("pictures shown anew");
    expect(
      w.net.telegram("createForumTopic").map((call) => call.body.name),
    ).toEqual(["🖼 demo#8 Make the <button> blue", "🖼 demo#8 Make it blue"]);
    const [, , message] = w.net.telegram("sendMessage");
    expect(message?.body.message_thread_id).toBe(901);
    // The new message notified already, so its album below it comes quietly.
    const [, album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).toMatchObject({
      message_thread_id: "901",
      disable_notification: "true",
    });
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      messageId: 101,
      topic: { thread: 901, name: "🖼 demo#8 Make it blue" },
    });
  });

  it("name no album of an earlier head in a new message when the album went with the old one", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    withDeletedTopic(w.net, 900, [100]);
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        number: 8,
        state: "open",
        title: "Make it blue",
        html_url: `https://github.com/${REPO}/pull/8`,
        user: { login: "Dennis-Otto" },
        head: { sha: "newer", repo: { full_name: REPO } },
      }),
    );
    // The newer head has no photos to send.
    w.context.settings.pictures = 0;
    expect(await apply(w.context, signal("newer"))).toBe("pictures shown anew");
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(1);
    const texts = [
      ...w.net.telegram("sendMessage"),
      ...w.net.telegram("editMessageText"),
    ].map((call) => String(call.body.text));
    expect(texts.at(-1)).not.toContain("album below");
    const stored8 = await stored(w, keys.pictures(REPO, 8));
    expect(stored8).toMatchObject({ sha: "newer", messageId: 101 });
    expect(stored8).not.toHaveProperty("album");
  });

  it("say in place when the newest head looks as committed again, and nothing for a new one", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const empty = await artifact([]);
    w.net.on(
      "GET",
      STORAGE,
      () => new Response(empty as Uint8Array<ArrayBuffer>),
    );
    w.net.on("GET", ARTIFACTS, () =>
      json({ artifacts: [{ id: 55, name: "visual", size_in_bytes: 1 }] }),
    );
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        state: "open",
        user: { login: "Dennis-Otto" },
        head: { sha: "newer", repo: { full_name: REPO } },
      }),
    );
    expect(await apply(w.context, signal("newer"))).toBe(
      "pictures look as committed again",
    );
    const [edit] = w.net.telegram("editMessageText");
    expect(edit?.body.text).toContain(
      "<b>Every picture looks as committed again</b>",
    );
    // A pull request whose title and address GitHub didn't send shows its number alone.
    expect(edit?.body.text).toMatch(/<\/code>: #8 $/);
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(1);
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      sha: "newer",
      count: 0,
      title: "",
      url: "",
    });

    const fresh = await withArtifact(empty);
    expect(await apply(fresh.context, signal())).toBe(
      "every picture looks as committed",
    );
    expect(fresh.net.telegram("sendMessage")).toHaveLength(0);
    expect(await stored(fresh, keys.pictures(REPO, 8))).toBeNull();
  });

  it("go only to a pull request of the maintainer or a bot, at the head that was checked", async () => {
    const stranger = await withArtifact(await artifact(changes), {
      user: { login: "octocat", type: "User" },
    });
    expect(await apply(stranger.context, signal())).toBe(
      "no pictures: someone else opened it",
    );
    const moved = await withArtifact(await artifact(changes), { sha: "newer" });
    expect(await apply(moved.context, signal())).toBe(
      "no pictures: it moved on to another head",
    );
    expect(moved.net.github(ARTIFACTS)).toHaveLength(0);
    // A bot's pull request that waits for the maintainer, without auto-merge.
    const bot = await withArtifact(await artifact(changes), {
      user: { login: "renovate[bot]", type: "Bot" },
    });
    expect(await apply(bot.context, signal())).toBe("pictures shown");
  });

  it("stay in the report of the check for a bot's pull request that merges by itself", async () => {
    for (const login of [
      "renovate[bot]",
      "dependabot[bot]",
      "blueprint[bot]",
    ]) {
      const bot = await withArtifact(await artifact(changes), {
        user: { login, type: "Bot" },
        autoMerge: { merge_method: "squash" },
      });
      expect(await apply(bot.context, signal())).toBe(
        "no pictures: a bot's that merges by itself",
      );
      expect(bot.net.github(ARTIFACTS)).toHaveLength(0);
      expect(bot.net.telegram("sendMessage")).toHaveLength(0);
    }
  });

  it("come quietly for the maintainer's own pull request that merges by itself", async () => {
    for (const autoMerge of [{ merge_method: "squash" }, null]) {
      const own = await withArtifact(await artifact(changes), { autoMerge });
      expect(await apply(own.context, signal())).toBe("pictures shown");
      const { body } = own.net.telegram("sendMessage")[0] as Call;
      expect(body.disable_notification === true).toBe(autoMerge !== null);
      expect(own.net.telegram("sendMediaGroup")[0]?.body).toMatchObject({
        disable_notification: "true",
      });
    }
  });

  it("come from every artifact of the check, such as one per language", async () => {
    const w = await withArtifact(
      await artifact([{ path: "en/a.png", status: "changed", share: 0.1 }]),
    );
    const german = await artifact([
      { path: "de/a.png", status: "changed", share: 0.2 },
    ]);
    const other = "https://storage.example/other.zip";
    w.net
      .on("GET", ARTIFACTS, () =>
        json({
          artifacts: [
            { id: 55, name: "visual-en", size_in_bytes: 1000 },
            { id: 56, name: "visual-de", size_in_bytes: 1000 },
            { id: 57, name: "screenshots", size_in_bytes: 1000 },
            // More than fits with the two before it.
            { id: 58, name: "visual-fr", size_in_bytes: 32 * 1024 * 1024 },
          ],
        }),
      )
      .on(
        "GET",
        `/repos/${REPO}/actions/artifacts/56/zip`,
        () => new Response(null, { status: 302, headers: { location: other } }),
      )
      .on("GET", other, () => new Response(german as Uint8Array<ArrayBuffer>));
    expect(await apply(w.context, signal())).toBe("pictures shown");
    expect(w.net.github("/artifacts/57/zip")).toHaveLength(0);
    expect(w.net.github("/artifacts/58/zip")).toHaveLength(0);
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain("<b>2 pictures look different</b>");
    expect(text.indexOf("de/a.png")).toBeLessThan(text.indexOf("en/a.png"));
    expect(media(w)).toHaveLength(4);
  });

  it("leave out an artifact that GitHub refuses, and read each within what is left", async () => {
    const w = await withArtifact(
      await artifact([{ path: "en/a.png", status: "changed", share: 0.1 }]),
    );
    w.net
      .on("GET", ARTIFACTS, () =>
        json({
          artifacts: [
            { id: 56, name: "visual-de", size_in_bytes: 1000 },
            { id: 55, name: "visual-en", size_in_bytes: 1000 },
          ],
        }),
      )
      .on("GET", `/repos/${REPO}/actions/artifacts/56/zip`, () =>
        json({ message: "Artifact has expired" }, 410),
      );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await apply(w.context, signal())).toBe("pictures shown");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("artifact 56 of"),
    );
    warn.mockRestore();
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain("en/a.png");
    expect(media(w)).toHaveLength(2);
  });

  it("read the next artifact only within what the first left of the limit", async () => {
    const first = await artifact([
      { path: "en/a.png", status: "changed", share: 0.1 },
    ]);
    const w = await withArtifact(first);
    const spy = vi.spyOn(w.context.github, "artifactZip");
    w.net.on("GET", ARTIFACTS, () =>
      json({
        artifacts: [
          { id: 55, name: "visual-en", size_in_bytes: 1000 },
          { id: 56, name: "visual-de", size_in_bytes: 1000 },
        ],
      }),
    );
    await apply(w.context, signal());
    expect(spy.mock.calls.map((call) => call[3])).toEqual([
      32 * 1024 * 1024,
      32 * 1024 * 1024 - first.length,
    ]);
  });

  it("fail on an error of an artifact that isn't GitHub's", async () => {
    const w = await withArtifact(await artifact(changes));
    w.net.on("GET", STORAGE, () => {
      throw new TypeError("network down");
    });
    await expect(apply(w.context, signal())).rejects.toThrow("network down");
  });

  it("need an artifact that the pager reads", async () => {
    const w = await withArtifact(await artifact(changes));
    w.net.on("GET", ARTIFACTS, () => json({ artifacts: [] }));
    expect(await apply(w.context, signal())).toBe(
      "no pictures: the run kept no artifact that the pager reads",
    );
    w.net.on("GET", ARTIFACTS, () =>
      json({
        artifacts: [
          { id: 55, name: "visual", size_in_bytes: 64 * 1024 * 1024 },
        ],
      }),
    );
    expect(await apply(w.context, signal())).toBe(
      "no pictures: the run kept no artifact that the pager reads",
    );
    const broken = await withArtifact(new Uint8Array(100));
    expect(await apply(broken.context, signal())).toBe(
      "no pictures: the artifact holds no report that the pager reads",
    );
    expect(broken.net.telegram("sendMessage")).toHaveLength(0);
  });

  it("say in the message why Telegram refused the album", async () => {
    const w = await withArtifact(await artifact(changes));
    w.net.on("POST", /\/sendMediaGroup$/, () =>
      json({ ok: false, description: "Bad Request: PHOTO_INVALID_DIMENSIONS" }),
    );
    expect(await apply(w.context, signal())).toBe("pictures shown");
    const [edit] = w.net.telegram("editMessageText");
    expect(edit?.body.text).toContain(
      "<i>Telegram refused the pictures: Bad Request: PHOTO_INVALID_DIMENSIONS</i>",
    );
    expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
      sha: SHA,
      note: "Telegram refused the pictures: Bad Request: PHOTO_INVALID_DIMENSIONS",
    });
  });

  it("fail on an error that isn't Telegram's", async () => {
    const w = await withArtifact(await artifact(changes));
    w.net.on("POST", /\/sendMediaGroup$/, () => {
      throw new TypeError("network down");
    });
    await expect(apply(w.context, signal())).rejects.toThrow("network down");
  });

  it("send no album without a picture that Telegram shows, and reply to their message in the main view", async () => {
    const gif = await artifact([
      { path: "docs/images/demo.gif", status: "changed", share: 0.5 },
    ]);
    const w = await withArtifact(gif, {}, false);
    expect(await apply(w.context, signal())).toBe("pictures shown");
    expect(w.net.telegram("sendMessage")[0]?.body.text).toContain(
      "📸 No album",
    );
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(0);
    expect(w.net.telegram("sendPhoto")).toHaveLength(0);

    const one = await withArtifact(
      await artifact([
        { path: "screenshots/a.png", status: "new", share: null },
      ]),
      {},
      false,
    );
    await apply(one.context, signal());
    const [photo] = one.net.telegram("sendPhoto");
    expect(JSON.parse(photo?.body.reply_parameters)).toEqual({
      message_id: 100,
      allow_sending_without_reply: true,
    });
  });

  it("stop with Ignore, and end with their pull request", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const id = await itemId(keys.pictures(REPO, 8));
    const item = (await w.context.store.get(id)) as Pictures;
    expect(allowed(item)).toEqual(["ignore"]);
    expect(
      await press(w.context, item, { action: "ignore", id, version: null }),
    ).toEqual({ text: "Ignored.", alert: false });
    // Ignored in its topic, it may go with its topic as well.
    expect(allowed({ ...item, state: "ignored" })).toEqual([
      "restore",
      "delete",
    ]);
    expect(await apply(w.context, signal("newer"))).toBe("pictures ignored");
    expect(
      await apply(w.context, {
        repo: REPO,
        installation: 9,
        type: "pull-closed",
        number: 8,
        merged: true,
      }),
    ).toBe("no pictures shown");
  });

  it("are done when their pull request merges or closes, and open again with it", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const closed = {
      repo: REPO,
      installation: 9,
      type: "pull-closed",
      number: 8,
    } as const;
    expect(await apply(w.context, { ...closed, merged: false })).toBe(
      "pictures done",
    );
    const done = (await stored(w, keys.pictures(REPO, 8))) as Pictures;
    expect(done).toMatchObject({
      state: "done",
      note: "Closed without a merge.",
    });
    expect(topicName(done, en)).toBe("✅ 🖼 demo#8 Make the <button> blue");
    const [rename] = w.net.telegram("editForumTopic");
    expect(rename?.body.name).toBe("✅ 🖼 demo#8 Make the <button> blue");
    expect(await apply(w.context, { ...closed, merged: true })).toBe(
      "no pictures shown",
    );
    expect(await apply(w.context, { ...closed, number: 9, merged: true })).toBe(
      "no pictures shown",
    );

    // Opened again, with a newer head: a new message in the topic that it had.
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        state: "open",
        title: "Make it blue",
        user: { login: "Dennis-Otto" },
        head: { sha: "newer", repo: { full_name: REPO } },
      }),
    );
    expect(await apply(w.context, signal("newer"))).toBe("pictures shown anew");
    const sent = w.net.telegram("sendMessage");
    expect(sent).toHaveLength(2);
    expect(sent[1]?.body.message_thread_id).toBe(900);
    expect(w.net.telegram("createForumTopic")).toHaveLength(1);

    const merged = await withArtifact(await artifact(changes));
    await apply(merged.context, signal());
    await apply(merged.context, { ...closed, merged: true });
    expect(await stored(merged, keys.pictures(REPO, 8))).toMatchObject({
      state: "done",
      note: "🔀 Merged.",
    });
  });

  it("tell the control repository about their pull request, in their topic", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const item = (await stored(w, keys.pictures(REPO, 8))) as Pictures;
    expect(about(item, START, en)).toMatchObject({
      kind: "pictures",
      number: 8,
      links: [`https://github.com/${REPO}/pull/8`],
    });
  });
});

describe("few pictures that say something", () => {
  /** The pull request #8 of the maintainer at a newer head. */
  const newer = (w: World, sha: string) =>
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        state: "open",
        title: "Make it blue",
        user: { login: "Dennis-Otto" },
        head: { sha, repo: { full_name: REPO } },
      }),
    );
  const six = Array.from({ length: 6 }, (_, index) => ({
    path: `screenshots/${index}.png`,
    status: "changed",
    share: 0.6 - index / 10,
  }));

  it("show the three largest changes, fewer with PICTURES, and none with 0", async () => {
    const w = await withArtifact(await artifact(six));
    expect(await apply(w.context, signal())).toBe("pictures shown");
    const text = w.net.telegram("sendMessage")[0]?.body.text;
    expect(text).toContain("📸 The album below: 3 of 6.");
    expect(text).toContain(
      "📏 The largest change: 60.00 % of the pixels of a picture.",
    );
    // The message lists five, and the report of the check has the rest.
    expect(text).toContain("<code>screenshots/4.png</code>");
    expect(text).not.toContain("<code>screenshots/5.png</code>");
    expect(text).toContain("… and 1 more");
    expect(media(w).map(({ caption }) => caption)).toEqual(
      [0, 1, 2].flatMap((index) => [
        `◀️ Before: <code>screenshots/${index}.png</code>`,
        `▶️ After: <code>screenshots/${index}.png</code>`,
      ]),
    );

    const one = await withArtifact(await artifact(six));
    one.context.settings.pictures = 1;
    await apply(one.context, signal());
    expect(one.net.telegram("sendMessage")[0]?.body.text).toContain(
      "📸 The album below: 1 of 6.",
    );
    expect(media(one)).toHaveLength(2);

    const none = await withArtifact(await artifact(six));
    none.context.settings.pictures = 0;
    expect(await apply(none.context, signal())).toBe("pictures shown");
    const said = none.net.telegram("sendMessage")[0]?.body.text;
    expect(said).toContain("<b>6 pictures look different</b>");
    expect(said).not.toContain("📸");
    expect(none.net.telegram("sendMediaGroup")).toHaveLength(0);
    expect(none.net.telegram("sendPhoto")).toHaveLength(0);
    expect(await stored(none, keys.pictures(REPO, 8))).toMatchObject({
      most: 0,
      shown: 0,
    });
  });

  it("leave out each picture whose change the eye doesn't see, as its report says", async () => {
    const w = await withArtifact(
      await artifact([
        { path: "a.png", status: "changed", share: 0.4, visible: false },
        { path: "b.png", status: "changed", share: 0.01, visible: true },
        { path: "c.png", status: "changed", share: 0.2 },
      ]),
    );
    expect(await apply(w.context, signal())).toBe("pictures shown");
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body).not.toHaveProperty("disable_notification");
    expect(message?.body.text.split("\n").slice(1)).toEqual([
      "📏 The largest change: 40.00 % of the pixels of a picture.",
      "👁 The eye sees it in 2 of them:",
      "• <code>c.png</code>: changed, 20.00 % of its pixels",
      "• <code>b.png</code>: changed, 1.00 % of its pixels",
      "📸 The album below: 2 of 2.",
      `<a href="${CHECK}">All of them before and after</a>`,
    ]);
    expect(media(w).map(({ caption }) => caption)).not.toContain(
      "◀️ Before: <code>a.png</code>",
    );
    expect(media(w)).toHaveLength(4);
  });

  it("come as one quiet line without an album when the eye sees none, and with it once a change shows", async () => {
    // As the visual check of a dependency update reported them, by a report that
    // says what the eye sees.
    const unseen = [
      { path: "docs/images/archive-dark.png", share: 0.0065 },
      { path: "docs/images/archive.png", share: 0.0017 },
      { path: "docs/images/de/trash-dark.png", share: 0.0011 },
      { path: "docs/images/search-and-open-dark.png", share: 0.0008 },
    ].map((picture) => ({ ...picture, status: "changed", visible: false }));
    const w = await withArtifact(await artifact(unseen));
    expect(await apply(w.context, signal())).toBe(
      "pictures shown, none that the eye sees",
    );
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body.disable_notification).toBe(true);
    expect(message?.body.text).toBe(
      `🖼 <b>4 pictures differ by 0.65 % at most, which nobody sees</b> in <a href="https://github.com/${REPO}">${REPO}</a> at <code>a1b2c3d</code>: <a href="https://github.com/${REPO}/pull/8">#8 Make the &lt;button&gt; blue</a> · <a href="${CHECK}">All of them before and after</a>`,
    );
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(0);
    expect(w.net.telegram("sendPhoto")).toHaveLength(0);

    // A newer head whose change shows edits the message, and its album notifies.
    const shown = await artifact([
      { path: "screenshots/a.png", status: "changed", share: 0.02 },
    ]);
    w.net.on(
      "GET",
      STORAGE,
      () => new Response(shown as Uint8Array<ArrayBuffer>),
    );
    newer(w, "newer");
    expect(await apply(w.context, signal("newer"))).toBe("pictures shown anew");
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "📸 The album below: 1 of 1.",
    );
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body.disable_notification).toBe("false");
  });

  it("keep to the one album of a record from before the pager told the pictures apart", async () => {
    for (const [shown, albums] of [
      [2, 0],
      [0, 1],
    ] as const) {
      const w = await withArtifact(await artifact(changes));
      const id = await itemId(keys.pictures(REPO, 8));
      const old: Pictures = {
        id,
        repo: REPO,
        installation: 9,
        messageId: 100,
        note: null,
        snoozedUntil: null,
        topic: { thread: 900, name: "🖼 demo#8 Make it blue" },
        kind: "pictures",
        state: "open",
        number: 8,
        title: "Make it blue",
        url: `https://github.com/${REPO}/pull/8`,
        sha: "older",
        changed: [],
        count: 2,
        shown,
        check: CHECK,
      };
      await w.context.store.put(old);
      expect(await apply(w.context, signal())).toBe("pictures shown anew");
      expect(w.net.telegram("sendMediaGroup")).toHaveLength(albums);
      // Its text, edited after a press, counts every picture as seen.
      const { seen: _, ...unsplit } = (await stored(
        w,
        keys.pictures(REPO, 8),
      )) as Pictures;
      expect(picturesText(unsplit, en)).toContain(
        "<b>4 pictures look different</b>",
      );
    }
  });
});

describe("the pictures of a release", () => {
  /** The release 1.2.0 of the pull request #8, in its topic 800, as message 7. */
  const releaseOf = async (
    state: Release["state"] = "ready",
  ): Promise<Release> => ({
    id: await itemId(keys.release(REPO)),
    repo: REPO,
    installation: 9,
    messageId: 7,
    note: null,
    snoozedUntil: null,
    topic: { thread: 800, name: "📦 demo 1.2.0" },
    kind: "release",
    state,
    number: 8,
    version: "1.2.0",
    sha: SHA,
    url: `https://github.com/${REPO}/pull/8`,
  });

  async function withRelease(state?: Release["state"]) {
    const w = await withArtifact(await artifact(changes));
    await w.context.store.put(await releaseOf(state));
    return w;
  }

  /** The release pull request at a later head. */
  const at = (w: World, sha: string) =>
    w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
      json({
        state: "open",
        title: "chore: release 1.2.0",
        user: { login: "release[bot]", type: "Bot" },
        head: { sha, repo: { full_name: REPO } },
      }),
    );

  it("go into its topic, below a message of their own, once per head", async () => {
    const w = await withRelease();
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body).toMatchObject({
      message_thread_id: 800,
      reply_markup: { inline_keyboard: [] },
    });
    expect(message?.body.text).toContain("<b>4 pictures look different</b>");
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).toMatchObject({
      message_thread_id: "800",
      disable_notification: "true",
    });
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { number: 8, sha: SHA, message: 100, album: SHA },
      messageId: 7,
    });
    expect(await stored(w, keys.pictures(REPO, 8))).toBeNull();
    expect(await apply(w.context, signal())).toBe("pictures shown already");
  });

  it("stay in their own thing when their check passed before the release was ready, and end with its pull request", async () => {
    for (const type of ["release-merged", "release-closed"] as const) {
      const w = await withArtifact(await artifact(changes));
      expect(await apply(w.context, signal())).toBe("pictures shown");
      // The other checks passed since, and the release is ready.
      await w.context.store.put(await releaseOf());
      // A newer head edits the one message that its pictures have, and sends no
      // second one below the release.
      at(w, "newer");
      expect(await apply(w.context, signal("newer"))).toBe(
        "pictures shown anew",
      );
      expect(w.net.telegram("sendMessage")).toHaveLength(1);
      expect(w.net.telegram("editMessageText")[0]?.body.message_id).toBe(100);
      expect(await stored(w, keys.release(REPO))).not.toHaveProperty(
        "pictures",
      );
      const merged = type === "release-merged";
      expect(
        await apply(w.context, {
          repo: REPO,
          installation: 9,
          type,
          number: 8,
        }),
      ).toBe(`release ${merged ? "merged" : "closed"}, pictures done`);
      expect(await stored(w, keys.pictures(REPO, 8))).toMatchObject({
        state: "done",
        note: merged ? "🔀 Merged." : "Closed without a merge.",
      });
      expect(await stored(w, keys.release(REPO))).toMatchObject({
        state: merged ? "merged" : "done",
      });
    }
  });

  it("stop with the Ignore of their own thing also once the release is ready", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    const own = (await stored(w, keys.pictures(REPO, 8))) as Pictures;
    await w.context.store.put({ ...own, state: "ignored" });
    await w.context.store.put(await releaseOf());
    at(w, "newer");
    expect(await apply(w.context, signal("newer"))).toBe("pictures ignored");
  });

  it("end with the pull request of a release that was never ready, and go with the release once it is", async () => {
    const w = await withArtifact(await artifact(changes));
    await apply(w.context, signal());
    expect(
      await apply(w.context, {
        repo: REPO,
        installation: 9,
        type: "release-closed",
        number: 8,
      }),
    ).toBe("no release shown, pictures done");
    // Its pull request is open again, and the release ready.
    await w.context.store.put(await releaseOf());
    at(w, "newer");
    expect(await apply(w.context, signal("newer"))).toBe(
      "pictures shown with the release",
    );
  });

  it("go into a new topic when the maintainer deleted its own, below the release's message anew", async () => {
    const w = await withRelease();
    withDeletedTopic(w.net, 800, [7]);
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    expect(
      w.net.telegram("createForumTopic").map((call) => call.body.name),
    ).toEqual(["📦 demo 1.2.0"]);
    const [refused, own, pictures] = w.net
      .telegram("sendMessage")
      .map((call) => call.body);
    expect(refused?.message_thread_id).toBe(800);
    // The release's own message comes first, with its 🔀 Merge.
    expect(own?.message_thread_id).toBe(900);
    expect(
      own?.reply_markup.inline_keyboard
        .flat()
        .map((button: { text: string }) => button.text),
    ).toContain("🔀 Merge");
    expect(pictures).toMatchObject({
      message_thread_id: 900,
      reply_markup: { inline_keyboard: [] },
    });
    expect(pictures?.text).toContain("<b>4 pictures look different</b>");
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).toMatchObject({
      message_thread_id: "900",
      disable_notification: "true",
    });
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { number: 8, sha: SHA, message: 101, album: SHA },
      messageId: 100,
      topic: { thread: 900, name: "📦 demo 1.2.0" },
    });
    expect((await w.context.store.byTopic(900))?.kind).toBe("release");
    expect(await apply(w.context, signal())).toBe("pictures shown already");
  });

  it("go into the main view, below the release's message anew, when Telegram refuses the new topic", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const w = await withRelease();
    withDeletedTopic(w.net, 800, [7]).on("POST", /\/createForumTopic$/, () =>
      json({ ok: false, description: "Bad Request: CHAT_NOT_FORUM" }, 400),
    );
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    const [, own, pictures] = w.net
      .telegram("sendMessage")
      .map((call) => call.body);
    expect(own).not.toHaveProperty("message_thread_id");
    expect(pictures).not.toHaveProperty("message_thread_id");
    expect(pictures?.reply_parameters).toEqual({
      message_id: 100,
      allow_sending_without_reply: true,
    });
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).not.toHaveProperty("message_thread_id");
    expect(JSON.parse(album?.body.reply_parameters)).toEqual({
      message_id: 101,
      allow_sending_without_reply: true,
    });
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      messageId: 100,
      topic: null,
    });
    warn.mockRestore();
  });

  it("say below their message why Telegram refused the album", async () => {
    const w = await withRelease();
    w.net.on("POST", /\/sendMediaGroup$/, () =>
      json({ ok: false, description: "Bad Request: too big" }),
    );
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    const [edit] = w.net.telegram("editMessageText");
    expect(edit?.body.message_id).toBe(100);
    expect(edit?.body.text).toContain(
      "<i>Telegram refused the pictures: Bad Request: too big</i>",
    );
  });

  it("go at most once for a head that a release record from before their message names", async () => {
    const w = await withRelease();
    const release = (await stored(w, keys.release(REPO))) as Release;
    await w.context.store.put({ ...release, album: SHA });
    const calls = w.net.calls.length;
    expect(await apply(w.context, signal())).toBe("pictures shown already");
    expect(w.net.calls).toHaveLength(calls);
  });

  it("edit their message in place for a newer head, without a second album, and go anew when it is gone", async () => {
    const w = await withRelease();
    await apply(w.context, signal());
    const head = (sha: string) =>
      w.net.on("GET", `/repos/${REPO}/pulls/8`, () =>
        json({
          state: "open",
          title: "chore: release 1.2.0",
          user: { login: "release[bot]", type: "Bot" },
          head: { sha, repo: { full_name: REPO } },
        }),
      );
    head("newer");
    expect(await apply(w.context, signal("newer"))).toBe(
      "pictures shown with the release in place",
    );
    const [edit] = w.net.telegram("editMessageText");
    expect(edit?.body.message_id).toBe(100);
    expect(edit?.body.text).toContain(
      "📸 The album below shows an earlier head, <code>a1b2c3d</code>",
    );
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(1);
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { number: 8, sha: "newer", message: 100, album: SHA },
    });
    expect(await apply(w.context, signal("newer"))).toBe(
      "pictures shown already",
    );

    // The maintainer deleted the message: a new one, with its album.
    w.net.on("POST", /\/editMessageText$/, () =>
      json({
        ok: false,
        description: "Bad Request: message to edit not found",
      }),
    );
    head("newest");
    expect(await apply(w.context, signal("newest"))).toBe(
      "pictures shown with the release",
    );
    expect(w.net.telegram("sendMessage")).toHaveLength(2);
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(2);
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { sha: "newest", message: 101, album: "newest" },
    });
  });

  it("come quietly when the eye sees none, apart from those of an earlier release pull request", async () => {
    const w = await withRelease();
    const unseen = await artifact([
      { path: "a.png", status: "changed", share: 0.001, visible: false },
    ]);
    w.net.on(
      "GET",
      STORAGE,
      () => new Response(unseen as Uint8Array<ArrayBuffer>),
    );
    const release = (await stored(w, keys.release(REPO))) as Release;
    // The message of the pictures of an earlier release pull request stays as it is.
    await w.context.store.put({
      ...release,
      pictures: { number: 6, sha: SHA, message: 50, album: SHA },
    });
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body.disable_notification).toBe(true);
    expect(message?.body.text).toContain("which nobody sees");
    expect(w.net.telegram("editMessageText")).toHaveLength(0);
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(0);
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { number: 8, sha: SHA, message: 100, album: null },
    });
  });

  it("bring their album with the first change that shows, in place, in reply to their message in the main view", async () => {
    const w = await withRelease();
    w.net.on("POST", /\/getMe$/, () =>
      json({ ok: true, result: { id: 1, has_topics_enabled: false } }),
    );
    const release = (await stored(w, keys.release(REPO))) as Release;
    await w.context.store.put({ ...release, topic: null });
    const visible = await artifact(changes);
    const unseen = await artifact([
      { path: "a.png", status: "changed", share: 0.001, visible: false },
    ]);
    w.net.on(
      "GET",
      STORAGE,
      () => new Response(unseen as Uint8Array<ArrayBuffer>),
    );
    await apply(w.context, signal());
    expect(w.net.telegram("sendMediaGroup")).toHaveLength(0);
    w.net
      .on(
        "GET",
        STORAGE,
        () => new Response(visible as Uint8Array<ArrayBuffer>),
      )
      .on("GET", `/repos/${REPO}/pulls/8`, () =>
        json({
          state: "open",
          user: { login: "release[bot]", type: "Bot" },
          head: { sha: "newer", repo: { full_name: REPO } },
        }),
      );
    expect(await apply(w.context, signal("newer"))).toBe(
      "pictures shown with the release in place",
    );
    expect(w.net.telegram("editMessageText")[0]?.body.text).toContain(
      "📸 The album below: 3 of 4.",
    );
    const [album] = w.net.telegram("sendMediaGroup");
    expect(album?.body).not.toHaveProperty("message_thread_id");
    expect(album?.body.disable_notification).toBe("false");
    expect(JSON.parse(album?.body.reply_parameters)).toEqual({
      message_id: 100,
      allow_sending_without_reply: true,
    });
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      pictures: { sha: "newer", message: 100, album: "newer" },
    });
  });

  it("stay away from a release that was ignored", async () => {
    const w = await withRelease("ignored");
    expect(await apply(w.context, signal())).toBe("pictures ignored");
    expect(w.net.calls).toHaveLength(0);
  });

  it("go into a new topic for a release that an earlier pager left in the main view", async () => {
    const w = await withRelease();
    const release = (await stored(w, keys.release(REPO))) as Release;
    // An earlier version of the pager kept a release whose topic was gone in the
    // main view, as topic null, and every later version of it carries that over.
    await w.context.store.put({ ...release, topic: null });
    expect(await apply(w.context, signal())).toBe(
      "pictures shown with the release",
    );
    const [own, pictures] = w.net
      .telegram("sendMessage")
      .map((call) => call.body);
    expect(own?.message_thread_id).toBe(900);
    expect(
      own?.reply_markup.inline_keyboard
        .flat()
        .map((button: { text: string }) => button.text),
    ).toContain("🔀 Merge");
    expect(pictures).toMatchObject({ message_thread_id: 900 });
    expect(pictures?.text).toContain("<b>4 pictures look different</b>");
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      messageId: 100,
      topic: { thread: 900, name: "📦 demo 1.2.0" },
    });
  });

  it("go into the main view, in reply to the release's message, when the chat has no topics", async () => {
    const w = await withRelease();
    w.net.on("POST", /\/getMe$/, () =>
      json({ ok: true, result: { id: 1, has_topics_enabled: false } }),
    );
    const release = (await stored(w, keys.release(REPO))) as Release;
    await w.context.store.put({ ...release, topic: null });
    await apply(w.context, signal());
    expect(w.net.telegram("createForumTopic")).toHaveLength(0);
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body).not.toHaveProperty("message_thread_id");
    expect(message?.body.reply_parameters).toEqual({
      message_id: 7,
      allow_sending_without_reply: true,
    });
    expect(await stored(w, keys.release(REPO))).toMatchObject({
      messageId: 7,
      topic: null,
    });
  });

  it("go into the main view, in reply to the release's message, from before topics", async () => {
    const w = await withRelease();
    const { topic: _, ...old } = (await stored(
      w,
      keys.release(REPO),
    )) as Release;
    await w.context.store.put(old);
    await apply(w.context, signal());
    expect(w.net.telegram("createForumTopic")).toHaveLength(0);
    const [message] = w.net.telegram("sendMessage");
    expect(message?.body).not.toHaveProperty("message_thread_id");
    expect(message?.body.reply_parameters).toEqual({
      message_id: 7,
      allow_sending_without_reply: true,
    });
  });
});
