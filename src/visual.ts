/**
 * The pictures of a visual check as the maintainer sees them: a message of a pull request
 * or of a release, and at most one album below it. Which pictures changed, src/pictures.ts
 * reads.
 */
import { GitHubError } from "./github-errors.ts";
import { base, type Context, show } from "./pager.ts";
import {
  type Album,
  ARTIFACT,
  type Artifact,
  album,
  MAX_ARTIFACT,
  MAX_ARTIFACTS,
  MAX_LISTED,
  readArtifact,
} from "./pictures.ts";
import { releaseItem } from "./releases.ts";
import { html, type PicturesView, picturesText } from "./render.ts";
import { picturesBlocker } from "./rules.ts";
import type { Signal } from "./signals.ts";
import { itemId, keys } from "./store.ts";
import {
  type Photo,
  type Sent,
  TelegramError,
  type Thread,
} from "./telegram.ts";
import { isClosed, type Pictures, type Release } from "./things.ts";
import { postBelow } from "./topics.ts";

/**
 * Send the album of a visual change, if it has photos. Returns why Telegram
 * refused it, as the note of its thing, or null.
 */
async function sendAlbum(
  context: Context,
  photos: readonly Photo[],
  thread: Thread,
  replyTo: number | null,
  silent: boolean,
): Promise<string | null> {
  if (photos.length === 0) {
    return null;
  }
  try {
    await context.telegram.album(photos, thread, replyTo, silent);
    return null;
  } catch (error) {
    if (!(error instanceof TelegramError)) {
      throw error;
    }
    console.warn(`Telegram ${error.method}: ${error.description}`);
    return context.t("note.albumFailed", { detail: error.description });
  }
}

/**
 * The view of the pictures with what the album below shows: the album of an
 * earlier head, if one went, or else the album of this head when it has photos,
 * which went already when a push took the branch back to it.
 */
function withAlbum(
  view: PicturesView,
  read: Album,
  earlier: string | undefined,
): PicturesView {
  if (earlier !== undefined && earlier !== view.sha) {
    return { ...view, album: earlier };
  }
  return read.photos.length > 0
    ? { ...view, shown: read.shown, album: view.sha }
    : view;
}

/**
 * The pictures of a release that the pager shows: a message of their own in its
 * topic, without buttons, since its own message keeps 🔀 Merge, and the album
 * below; a topic that the maintainer deleted opens anew, with the release's own
 * message first. One message per release pull request, which a newer head edits
 * in place, with one album at most; a message that is gone goes anew, with its
 * album. A message whose pictures the eye doesn't see comes quietly. The release
 * keeps the message, its head and the head whose album went.
 */
async function releasePictures(
  context: Context,
  release: Release,
  view: PicturesView,
  read: Album,
): Promise<string> {
  const before =
    release.pictures?.number === release.number ? release.pictures : null;
  const earlier = before?.album ?? undefined;
  let shown = withAlbum(view, read, earlier);
  let text = picturesText(shown, context.t);
  let sent: Sent;
  const edited =
    before !== null && (await context.telegram.edit(before.message, text, []));
  if (edited) {
    sent = { message: before.message, thread: release.topic?.thread ?? null };
  } else {
    // A new message brings its album, also when an older one went with the old.
    shown = withAlbum(view, read, undefined);
    text = picturesText(shown, context.t);
    sent = await postBelow(context, release, text, [], view.seen === 0);
  }
  const went = edited && earlier !== undefined;
  const photos = went ? [] : read.photos;
  // A new message notified already: the album below it comes quietly; the album
  // of a message edited in place notifies.
  const failed = await sendAlbum(
    context,
    photos,
    sent.thread,
    sent.message,
    !edited,
  );
  if (failed !== null) {
    await context.telegram.edit(
      sent.message,
      `${text}
<i>${html(failed, 500)}</i>`,
      [],
    );
  }
  release.pictures = {
    number: release.number,
    sha: view.sha,
    message: sent.message,
    album: failed === null ? (shown.album ?? null) : null,
  };
  await context.store.put(release);
  return edited
    ? "pictures shown with the release in place"
    : "pictures shown with the release";
}

/**
 * The head whose album went with the message of an open thing of pictures, if
 * one did: one album per message at most. A record from before the pager kept it
 * had an album at its head when it showed one.
 */
function albumHead(known: Pictures | null): string | undefined {
  if (known === null) {
    return undefined;
  }
  return (
    known.album ??
    (known.seen === undefined && known.shown > 0 ? known.sha : undefined)
  );
}

/**
 * A visual check that passed on a pull request: when a picture looks different
 * at its head, its pictures go into the topic of its thing, the release that the
 * pager shows or a thing of their own, as one message per pull request, which a
 * newer head edits in place, and at most one album of the few largest changes
 * that the eye sees. The pictures of a release pull request whose check passed
 * before the release was ready have a thing of their own, and stay with it. Only
 * for a pull request of the maintainer or of a bot that waits for him, nothing
 * when every picture looks as committed, and quietly when the eye sees none of the
 * changes; the message of a thing whose newest head looks as committed again says
 * so, in place.
 */
export async function pictures(
  context: Context,
  signal: Extract<Signal, { type: "pictures" }>,
): Promise<string> {
  const release = await releaseItem(context, signal.repo);
  const id = await itemId(keys.pictures(signal.repo, signal.number));
  const own = (await context.store.get(id)) as Pictures | null;
  const ofRelease =
    release?.number === signal.number && (own === null || own.state === "done")
      ? release
      : null;
  const known = ofRelease === null ? own : null;
  if ((ofRelease ?? known)?.state === "ignored") {
    return "pictures ignored";
  }
  const ofThisRelease =
    ofRelease?.pictures?.number === ofRelease?.number
      ? ofRelease?.pictures
      : undefined;
  // A release record from before the pager kept the message of its pictures named
  // only the head whose album went.
  const legacy =
    ofRelease !== null && ofRelease.pictures === undefined
      ? ofRelease.album
      : undefined;
  if ((ofThisRelease?.sha ?? legacy ?? known?.sha) === signal.sha) {
    return "pictures shown already";
  }
  const pull = await context.github.pullRequest(
    signal.installation,
    signal.repo,
    signal.number,
  );
  const blocker = picturesBlocker(
    pull,
    signal.repo,
    signal.sha,
    context.settings.maintainer,
  );
  if (blocker !== null) {
    return `no pictures: ${blocker}`;
  }
  // The artifacts of the check, as many as fit into MAX_ARTIFACT together: the
  // pager holds them in memory for this one request.
  let total = 0;
  const kept = (
    await context.github.artifacts(signal.installation, signal.repo, signal.run)
  )
    .filter(({ name, size }) => {
      const fits = ARTIFACT.test(name) && total + size <= MAX_ARTIFACT;
      total += fits ? size : 0;
      return fits;
    })
    .slice(0, MAX_ARTIFACTS);
  if (kept.length === 0) {
    return "no pictures: the run kept no artifact that the pager reads";
  }
  // Each download may take only what is left of MAX_ARTIFACT, whatever size GitHub
  // listed; one that GitHub or its storage refuses, such as an artifact that expired
  // since the list, leaves out only itself.
  const artifacts: Artifact[] = [];
  let spent = 0;
  for (const { id } of kept) {
    let bytes: Uint8Array;
    try {
      bytes = await context.github.artifactZip(
        signal.installation,
        signal.repo,
        id,
        MAX_ARTIFACT - spent,
      );
    } catch (error) {
      if (!(error instanceof GitHubError)) {
        throw error;
      }
      console.warn(`artifact ${id} of ${signal.repo}: ${error.message}`);
      continue;
    }
    spent += bytes.length;
    const found = await readArtifact(bytes);
    if (found !== null) {
      artifacts.push(found);
    }
  }
  if (artifacts.length === 0) {
    return "no pictures: the artifact holds no report that the pager reads";
  }
  const read = await album(artifacts, context.t, context.settings.pictures);
  const openThing = known !== null && !isClosed(known);
  const open = ofRelease === null ? openThing : ofThisRelease !== undefined;
  if (read.changed.length === 0 && !open) {
    return "every picture looks as committed";
  }
  const view: PicturesView = {
    repo: signal.repo,
    number: signal.number,
    title: pull.title ?? "",
    url: pull.html_url ?? "",
    sha: signal.sha,
    changed: read.seen.slice(0, MAX_LISTED),
    count: read.changed.length,
    seen: read.seen.length,
    largest: read.largest,
    shown: 0,
    most: context.settings.pictures,
    differences: read.differences,
    check: `https://github.com/${signal.repo}/actions/runs/${signal.run}`,
  };
  if (ofRelease !== null) {
    return releasePictures(context, ofRelease, view, read);
  }
  // A pull request of the maintainer that merges by itself waits for no decision
  // either, but he may like to see what changed: its message comes quietly.
  const quiet = (pull.auto_merge ?? null) !== null;
  // One album per message: a newer head edits the message alone.
  const earlier = albumHead(openThing ? known : null);
  const item: Pictures = {
    ...base(id, signal.repo, signal.installation),
    ...withAlbum(view, read, earlier),
    kind: "pictures",
    state: "open",
    // The next head of an open thing edits its message; one whose pull request
    // was closed and opened again gets a new message in the topic that it had.
    messageId: openThing ? known.messageId : null,
    topic: known?.topic ?? null,
  };
  const before = item.messageId;
  // A message whose pictures the eye doesn't see says nothing to act on: quietly.
  await show(context, item, false, quiet || read.seen.length === 0);
  const fresh = item.messageId !== before;
  if (fresh && earlier !== undefined) {
    // A new message in place of one that is gone, such as with a topic that the
    // maintainer deleted, brings its album, which went with the old one; without
    // photos it names no album at all.
    delete item.album;
    Object.assign(item, withAlbum(view, read, undefined));
    await show(context, item);
  }
  // A new message notified already; the album of a message edited in place notifies.
  const went = !fresh && earlier !== undefined;
  const failed = await sendAlbum(
    context,
    went ? [] : read.photos,
    item.topic?.thread ?? null,
    item.messageId,
    quiet || fresh,
  );
  if (failed !== null) {
    // No album went, so the next head may send one.
    delete item.album;
    item.note = failed;
    await show(context, item);
  }
  if (read.changed.length === 0) {
    return "pictures look as committed again";
  }
  const shown = known === null ? "pictures shown" : "pictures shown anew";
  return read.seen.length === 0 ? `${shown}, none that the eye sees` : shown;
}

/** A closed pull request of the maintainer or of a bot: its pictures are done. */
export async function pullClosed(
  context: Context,
  repo: string,
  number: number,
  merged: boolean,
): Promise<string> {
  const known = await context.store.get(
    await itemId(keys.pictures(repo, number)),
  );
  if (known?.kind !== "pictures" || isClosed(known)) {
    return "no pictures shown";
  }
  known.state = "done";
  known.note = context.t(merged ? "note.merged" : "note.closed");
  await show(context, known);
  return "pictures done";
}
