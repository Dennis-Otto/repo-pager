/**
 * The release pull request of a repository, as each of its events leaves it: whether
 * it waits until somebody wants it, is on its way, is ready to merge, or is stopped.
 *
 * A release bot of the blueprint may run the checks of its pull request only once the
 * release is about to merge (decision 1472 of repo-blueprint). Until then its last
 * commit starts none, so the required checks are missing: that is no failure, and it is
 * not green either. Such a release waits for one word of the maintainer, which 🚀
 * Release gives (src/wanted.ts). In any other repository the checks run with each push,
 * and the release shows once they are green.
 */
import type { Reply } from "./actions.ts";
import { NOTES_MARK, type ReleaseNotes, releaseNotes } from "./content.ts";
import type { PullRequest } from "./github-answers.ts";
import { GitHubError } from "./github-errors.ts";
import { base, type Context, show, toControl } from "./pager.ts";
import { givenTimeFor, giveTime, noMoreTime } from "./patience.ts";
import { settled } from "./release-ends.ts";
import { requiredOf, stop } from "./release-stops.ts";
import { OUT_HOURS } from "./render.ts";
import { releaseBlocker, releaseVersion } from "./rules.ts";
import type { Signal, Where } from "./signals.ts";
import { itemId, keys } from "./store.ts";
import { type Phrase, texts } from "./texts.ts";
import { type Former, isClosed, type Release } from "./things.ts";
import {
  keptOver,
  NOTES_LANGUAGE,
  notesKey,
  toTranslate,
  translates,
} from "./translations.ts";

const HOUR = 60 * 60_000;

/** How long GitHub may take to merge a release that is green and has auto-merge on, in milliseconds. */
export const MERGES_WITHIN = HOUR / 2;

/**
 * How long a release that waits may be wanted on GitHub, or by an agent, before the
 * chat asks: right after a merge, whoever merged often wants the release as well.
 */
export const WANTED_WITHIN = HOUR / 2;

/**
 * How long a release that the release bot merges by itself in its daily run may take:
 * GitHub starts that run hours late, and one release a day moves the next one to
 * another day.
 */
export const ITSELF_WITHIN = 48 * HOUR;

/** How long a release may be on its way before the chat says that it is still open. */
export const OUT_WITHIN = OUT_HOURS * HOUR;

/** How often the pager looks at a release that it merges itself, should an event of its checks be lost. */
export const CARRY_LOOK = HOUR;

export type Check = Extract<Signal, { type: "release-check" }>;

/** The words of the log, which stays in English. */
const english = texts("en");

/**
 * What GitHub says of a release pull request whose checks aren't through: any other
 * reason why it may not merge says that it is no release, or none that is open.
 */
const UNFINISHED: ReadonlySet<string> = new Set([
  "blocker.behind",
  "blocker.conflict",
  "blocker.unknown",
  "blocker.checks",
]);

/** Whether a release pull request is a release that is open, whatever its checks say. */
export function isOpenRelease(blocker: Phrase | null): boolean {
  return blocker === null || UNFINISHED.has(blocker.key);
}

/** Whether GitHub merges a pull request by itself once its checks pass. */
export function mergesByItself(pull: PullRequest): boolean {
  return (pull.auto_merge ?? null) !== null;
}

/** The default branch into which a release pull request goes. */
export function baseOf(pull: PullRequest): string {
  return pull.base?.repo?.default_branch ?? "main";
}

/**
 * Whether the checks of a release pull request wait until somebody wants it. When
 * GitHub doesn't show the commit, they count as checks that run, as everywhere else.
 */
export async function checksWait(
  context: Context,
  { installation, repo }: { installation: number; repo: string },
  sha: string,
): Promise<boolean> {
  try {
    return await context.github.checksWait(installation, repo, sha);
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(`The last commit of a release of ${repo}: ${error.message}`);
    return false;
  }
}

/** What one look at a release pull request knows of it. */
export interface Look {
  context: Context;
  signal: Check;
  number: number;
  pull: PullRequest;
  sha: string;
  version: string;
  notes: ReleaseNotes | undefined;
  /** The record of the repository, whichever release it is of. */
  known: Release | null;
  /** The record of this version, while its message still changes. */
  same: Release | null;
  /** The record of another version that is still shown, whose message this one takes over. */
  replaced: Release | null;
  /** The one of both that waits for the same decision: none once its release merges. */
  shown: Release | null;
}

/** The release as this look finds it, in a state. */
export async function release(
  {
    context,
    signal,
    number,
    pull,
    sha,
    version,
    notes,
    known,
    same,
    replaced,
  }: Look,
  state: Release["state"],
): Promise<Release> {
  const { repo, installation } = signal;
  // The release of this version, also one whose pull request was closed and is open again.
  const ofVersion = known?.version === version ? known : null;
  // A translation of the same notes stays, so that no edit asks for it again, and of
  // notes that changed what is still in them.
  const key = notes === undefined ? null : notesKey(notes);
  const before = [ofVersion, replaced].filter((each) => each !== null);
  const translation =
    before
      .map((each) => each.translation)
      .find((kept) => translates(kept, key, context.t.language)) ??
    (notes === undefined || before[0] === undefined
      ? undefined
      : keptOver(before[0], notes, context.t.language));
  const formers = formerTopics(
    context,
    known,
    ofVersion === null && replaced === null,
  );
  const shown = same ?? replaced;
  // Who wanted a pull request wants it with every version that it becomes.
  const wish = shown?.number === number ? shown : null;
  return {
    ...base(await itemId(keys.release(repo)), repo, installation),
    kind: "release",
    state,
    number,
    version,
    sha,
    url: pull.html_url ?? "",
    ...(notes === undefined ? {} : { notes }),
    ...(translation === undefined ? {} : { translation }),
    // The message of the pictures of the pull request stays, for its next head.
    ...(known?.pictures === undefined ? {} : { pictures: known.pictures }),
    ...(formers.length === 0 ? {} : { formers }),
    ...(wish?.wantedAt === undefined ? {} : { wantedAt: wish.wantedAt }),
    ...(wish?.asked === undefined ? {} : { asked: wish.asked }),
    ...(wish?.carried === undefined ? {} : { carried: wish.carried }),
    ...(wish?.started === undefined ? {} : { started: wish.started }),
    ...(wish?.stopped === undefined ? {} : { stopped: wish.stopped }),
    // The same release, ready again after an update, keeps its message; a new
    // version keeps the topic of the one that it replaces, renamed.
    messageId: shown?.messageId ?? null,
    snoozedUntil: shown?.snoozedUntil ?? null,
    topic: ofVersion?.topic ?? replaced?.topic ?? null,
  };
}

/** Whether the record of this version shows a state with these notes already. */
function shows(
  { same, number, notes }: Look,
  state: Release["state"],
): boolean {
  return (
    same?.state === state &&
    same.number === number &&
    sameNotes(same.notes, notes)
  );
}

/**
 * Whether the release bot of the blueprint merges a release by itself in its daily run:
 * where it releases once a day, as its pull request says, or a release of nothing but
 * updates of dependencies. Neither waits for anybody.
 */
async function goesByItself(look: Look): Promise<boolean> {
  const { context, signal, number, pull, notes } = look;
  const lines = notes?.lines.filter((line) => !("heading" in line)) ?? [];
  if (
    pull.body?.includes(NOTES_MARK) === true &&
    notes?.more === 0 &&
    lines.length > 0 &&
    lines.every((line) => "item" in line && /^deps(?:-dev)?: /.test(line.item))
  ) {
    return true;
  }
  try {
    return await context.github.releasesDaily(
      signal.installation,
      signal.repo,
      number,
    );
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(
      `The comments of ${signal.repo}#${number} can't be read: ${error.message}`,
    );
    return false;
  }
}

/**
 * Whether a release that the chat doesn't show yet gets a moment first: one that goes
 * out by itself, and one whose checks wait, which may be wanted at once. The release bot
 * says only after it opened its pull request that it releases it by itself, so that is
 * asked again before the release shows. Returns what the moment is for, for the log, or
 * null when it shows now.
 */
async function patient(look: Look, within: number): Promise<string | null> {
  const { context, signal, number, replaced, shown } = look;
  // A release that is green while the one before it is still being published replaces
  // it at once, as ever; one whose checks wait has time until that one is out.
  if (shown !== null || (within === 0 && replaced !== null)) {
    return null;
  }
  const given = await givenTimeFor(context, signal.repo, number);
  if (given === "itself") {
    return signal.waited === true ? null : "goes out by itself";
  }
  if (await goesByItself(look)) {
    await giveTime(context, signal, "itself", ITSELF_WITHIN);
    return "goes out by itself";
  }
  if (within === 0 || signal.waited === true) {
    return null;
  }
  await giveTime(context, signal, "waits", within);
  return "may be wanted at once";
}

/** Show a release that nobody wants yet, as one whose checks wait or one that is green. */
async function open(look: Look, state: "waits" | "ready"): Promise<string> {
  const { context, signal, number, sha, same, replaced, shown } = look;
  if (
    shows(look, state) &&
    (state === "waits" || (same as Release).sha === sha)
  ) {
    // An ask for its translation that failed, such as on a broken network, goes
    // again with the event that GitHub delivers again, or the next check.
    await askForTranslation(context, same as Release);
    return "shown already";
  }
  const moment = await patient(look, state === "waits" ? WANTED_WITHIN : 0);
  if (moment !== null) {
    return moment;
  }
  const item = await release(look, state);
  settled(item);
  if (
    shown === null &&
    (await givenTimeFor(context, signal.repo, number)) === "itself"
  ) {
    item.note = context.t("note.itself");
  }
  await noMoreTime(context, signal.repo, number);
  // Another version is news, unless the maintainer has the release before him already
  // and it only grew while its checks wait.
  const news =
    replaced !== null &&
    (shown === null ||
      (state === "ready" && ["ready", "updating"].includes(replaced.state)));
  await show(context, item, news);
  await askForTranslation(context, item);
  return state === "ready" ? "ready" : "waits until somebody wants it";
}

/** What the log says of a release that somebody wants. */
const ON_ITS_WAY = "merges by itself once its checks pass";

/** Show a release that is on its way, if the chat shows it: anybody else hears nothing of it. */
async function onItsWay(look: Look): Promise<string> {
  const { context, number, sha, same, shown } = look;
  if (shown === null) {
    return ON_ITS_WAY;
  }
  const stopped =
    (same?.state === "stopped" || same?.state === "fixing") &&
    same.sha === sha &&
    same.number === number;
  if (stopped || shows(look, "wanted")) {
    return ON_ITS_WAY;
  }
  const item = await release(look, "wanted");
  item.wantedAt ??= context.now();
  item.snoozedUntil = null;
  await show(context, item);
  await askForTranslation(context, item);
  return `${ON_ITS_WAY}, as its message says now`;
}

/**
 * Merge a release that the pager carries, now that its checks are green. One that
 * somebody else merged in this moment, or that got another head, is left to its next
 * event; any other refusal of GitHub gives it back to the maintainer.
 */
async function carry(look: Look): Promise<string> {
  const { context, signal, number, sha } = look;
  const { installation, repo } = signal;
  const item = await release(look, "merging");
  try {
    await context.github.merge(installation, repo, number, sha);
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    const now = await context.github.pullRequest(installation, repo, number);
    if (now.state !== "open" || now.head?.sha !== sha) {
      return "moved on while the pager merged it";
    }
    item.state = "ready";
    settled(item);
    item.note = context.t("note.notMerged", { detail: error.detail });
    await noMoreTime(context, repo, number);
    await show(context, item, true);
    return `not merged: ${error.message}`;
  }
  delete item.carried;
  await show(context, item);
  return "merged, since its checks are green";
}

/** A release that somebody wants and whose checks are green. */
async function green(look: Look): Promise<string> {
  const { context, signal, sha, same, shown } = look;
  if (!mergesByItself(look.pull)) {
    return carry(look);
  }
  if (shows(look, "ready") && same?.sha === sha) {
    // GitHub left it open before, and the maintainer knows.
    await askForTranslation(context, same);
    return "shown already";
  }
  if (signal.waited !== true) {
    // GitHub merges it in this moment, so its message would offer 🔀 Merge for
    // something that is over when it is read.
    await giveTime(context, signal, `green ${sha}`, MERGES_WITHIN);
    await onItsWay(look);
    return "merges by itself";
  }
  const item = await release(look, "ready");
  settled(item);
  item.note = context.t("note.autoMerge");
  // It was on its way, so that it isn't out is news.
  await show(context, item, shown !== null);
  await askForTranslation(context, item);
  return "ready";
}

/**
 * Have the release bot run the checks of a release that the pager carries. Returns why
 * GitHub refused, or null.
 */
async function startChecks(
  context: Context,
  { installation, repo }: Where,
  branch: string,
): Promise<string | null> {
  try {
    await context.github.startRelease(installation, repo, branch);
    return null;
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    return error.detail;
  }
}

/** A release that somebody wants and whose checks aren't green yet. */
async function underWay(look: Look, waits: boolean): Promise<string> {
  const { context, signal, number, sha, shown } = look;
  const carried = shown?.carried === true;
  const since = shown?.wantedAt;
  if (
    signal.waited === true &&
    // Of one that the chat doesn't show, only the time that it was given says how long.
    (since === undefined
      ? (await givenTimeFor(context, signal.repo, number)) === "wanted"
      : context.now() - since >= OUT_WITHIN)
  ) {
    const item = await release(look, "stopped");
    // The same hours again before the chat says so once more, on another head.
    item.wantedAt = context.now();
    delete item.stopped;
    await show(context, item, item.messageId !== null);
    return "still open hours after it was wanted";
  }
  await giveTime(context, signal, "wanted", carried ? CARRY_LOOK : OUT_WITHIN);
  if (carried && waits && shown.started !== sha) {
    // Each merge into main gives the pull request a head whose checks wait again.
    const item = await release(look, "wanted");
    const refused = await startChecks(context, signal, baseOf(look.pull));
    if (refused !== null) {
      item.state = "waits";
      settled(item);
      item.note = context.t("note.notStarted", { detail: refused });
      await noMoreTime(context, signal.repo, number);
      await show(context, item, true);
      return `its checks can't start: ${refused}`;
    }
    item.started = sha;
    await show(context, item);
    return "its checks start";
  }
  return onItsWay(look);
}

/** What a look at a release pull request that is open knows, with the record of its repository. */
function lookOf(
  context: Context,
  signal: Check,
  pull: PullRequest,
  known: Release | null,
): Look {
  const { number } = pull;
  const version = releaseVersion(String(pull.title)) as string;
  // A release whose pull request was closed without a merge, and is open again or has
  // a new one: it comes as a new message, in the topic that it had.
  const same =
    known?.version === version && known.state !== "done" ? known : null;
  // A new version of a release that is still shown, such as 0.10.0 after a feat on top
  // of 0.9.0: its message replaces the old one, which goes, buttons and all.
  const replaced =
    known !== null && same === null && !isClosed(known) ? known : null;
  const merges = replaced?.state === "merging" || replaced?.state === "merged";
  return {
    context,
    signal: { ...signal, numbers: [number] },
    number,
    pull,
    sha: pull.head?.sha ?? "",
    version,
    notes: releaseNotes(pull.body, version),
    known,
    same,
    replaced,
    shown: same ?? (merges ? null : replaced),
  };
}

/**
 * A release that the chat doesn't show, as one that waits, for a press in the list of
 * /releases (src/release-list.ts), or why its pull request is none that can go out.
 */
export async function unseen(
  context: Context,
  { repo, installation }: Where,
  number: number,
): Promise<Release | Reply> {
  const pull = await settledPull(context, installation, repo, number);
  const blocker = releaseBlocker(pull, baseOf(pull));
  if (blocker !== null && !isOpenRelease(blocker)) {
    const why = context.t.phrase(blocker);
    return { text: context.t("answer.notMerged", { why }), alert: true };
  }
  const signal: Check = {
    type: "release-check",
    repo,
    installation,
    numbers: [number],
  };
  const known = await releaseItem(context, repo);
  return release(lookOf(context, signal, pull, known), "waits");
}

/** Look at one release pull request. */
async function lookAt(
  context: Context,
  signal: Check,
  number: number,
): Promise<string> {
  const { installation, repo } = signal;
  const pull = await settledPull(context, installation, repo, number);
  const blocker = releaseBlocker(pull, baseOf(pull));
  const why = blocker === null ? "" : english.phrase(blocker);
  if (!isOpenRelease(blocker)) {
    return `not ready: ${why}`;
  }
  const look = lookOf(context, signal, pull, await releaseItem(context, repo));
  const { sha, same, shown } = look;
  if (same?.state === "ignored") {
    return "ignored";
  }
  if (
    same !== null &&
    (isClosed(same) || (same.state === "merging" && same.sha === sha))
  ) {
    return "shown already";
  }
  const carried = shown?.number === number && shown.carried === true;
  const wanted = mergesByItself(pull) || carried;
  // One with auto-merge on needs no look at its commit: the release bot starts its
  // checks, or has them run already.
  const waits =
    !mergesByItself(pull) && (await checksWait(context, signal, sha));
  if (signal.suite !== undefined) {
    const stopped =
      blocker === null ? null : await stop(look, signal.suite, wanted);
    if (stopped !== null) {
      return stopped;
    }
    // A failure that stops nothing is the end of a check like any other: what waited
    // was that failure, not the release.
    look.signal = {
      type: "release-check",
      repo,
      installation,
      numbers: [number],
    };
  }
  if (wanted) {
    const passed =
      blocker === null ||
      // Only checks that no rule requires are missing or red, for which GitHub's own
      // auto-merge doesn't wait either.
      (carried &&
        pull.mergeable_state === "unstable" &&
        (await requiredOf(context, signal, pull)).length > 0);
    return passed && !waits
      ? green(look)
      : `not ready: ${waits ? "its checks wait" : why}; ${await underWay(look, waits)}`;
  }
  if (waits) {
    return open(look, "waits");
  }
  if (blocker === null) {
    return open(look, "ready");
  }
  if (
    shown?.number === number &&
    (shown.state === "wanted" ||
      (shown.state === "stopped" && shown.stopped === undefined))
  ) {
    // Auto-merge was turned off while its checks run: they decide whether it is ready.
    const item = await release(look, "updating");
    settled(item);
    await show(context, item);
  }
  return `not ready: ${why}`;
}

/**
 * Look at each release pull request whose checks finished, whose text changed or that
 * somebody wants or no longer wants: what does it wait for?
 */
export async function releaseCheck(
  context: Context,
  signal: Check,
): Promise<string> {
  const outcomes: string[] = [];
  for (const number of signal.numbers) {
    outcomes.push(`#${number} ${await lookAt(context, signal, number)}`);
  }
  return outcomes.join("; ");
}

/** How often to ask again while GitHub still works out whether a pull request can merge. */
export const MERGEABLE_TRIES = 3;

/** Whether two notes of a release are the same, such as before and after an edit of its title alone. */
export function sameNotes(
  one: ReleaseNotes | undefined,
  other: ReleaseNotes | undefined,
): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

export async function releaseItem(
  context: Context,
  repo: string,
): Promise<Release | null> {
  const known = await context.store.get(await itemId(keys.release(repo)));
  return known?.kind === "release" ? known : null;
}

/**
 * Ask the control repository for the notes of a release in the language of the
 * pager, once for each notes: its message shows them in English until the answer
 * edits it in place (src/control.ts). A pager in English, notes with nothing but
 * headings, and notes asked for already ask nothing; an ask that can't go leaves the
 * English, and the log says why.
 */
export async function askForTranslation(
  context: Context,
  item: Release,
): Promise<void> {
  const lines = toTranslate(item.notes);
  if (
    context.t.language === NOTES_LANGUAGE ||
    item.notes === undefined ||
    lines.length === 0
  ) {
    return;
  }
  const of = notesKey(item.notes);
  const known = translates(item.translation, of, context.t.language)
    ? item.translation
    : undefined;
  // Asked for already, or a release that nobody wants yet, whose notes change with
  // each merge into main.
  if (
    known !== undefined &&
    (known.due === undefined ||
      (item.state !== "ready" && context.now() < known.due))
  ) {
    return;
  }
  // The log stays in English, without the words of the catalog that toControl() answers.
  let failed: string | null;
  try {
    const why = await toControl(context, "pager-translate", {
      item: item.id,
      repo: item.repo,
      number: item.number,
      version: item.version,
      of,
      lines,
    });
    failed =
      why === null ? null : "the app isn't installed on the control repository";
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    failed = error.detail;
  }
  if (failed !== null) {
    console.warn(
      `The notes of ${item.repo}#${item.number} stay in English: ${failed}`,
    );
    return;
  }
  item.translation = {
    of,
    language: context.t.language,
    ...(known?.kept === undefined ? {} : { kept: known.kept }),
    at: context.now(),
  };
  await context.store.put(item);
}

/**
 * A pull request once GitHub worked out whether it can merge. GitHub does so only
 * when it is asked, and answers "unknown" until then, so the pager asks again a
 * moment later, as GitHub's docs advise. One that is closed stays "unknown".
 */
export async function settledPull(
  context: Context,
  installation: number,
  repo: string,
  number: number,
): Promise<PullRequest> {
  const read = () => context.github.pullRequest(installation, repo, number);
  let pull = await read();
  for (
    let tries = 1;
    pull.state === "open" &&
    (pull.mergeable_state ?? "unknown") === "unknown" &&
    tries < MERGEABLE_TRIES;
    tries += 1
  ) {
    await context.sleep(2000 * tries);
    pull = await read();
  }
  return pull;
}

/**
 * The most topics of its earlier versions that a release keeps, the newest: where
 * the instance keeps its done topics, only /clear and 🗑 Delete topic take them.
 */
export const MAX_FORMERS = 50;

/**
 * The topics of the earlier versions of a release that its new record keeps until
 * the schedule (clearTopics() of src/schedule.ts) or /clear (src/clear.ts) deleted
 * them: those that the record before kept, and, when a new version follows one that
 * is done, such as published, the topic of that one, which no record would know any
 * more.
 */
export function formerTopics(
  context: Context,
  known: Release | null,
  follows: boolean,
): Former[] {
  if (known === null) {
    return [];
  }
  const formers = [...(known.formers ?? [])];
  const thread = known.topic?.thread;
  if (follows && thread !== undefined) {
    formers.push({ thread, doneAt: known.doneAt ?? context.now() });
  }
  return formers.slice(-MAX_FORMERS);
}
