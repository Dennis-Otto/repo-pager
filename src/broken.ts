/**
 * What broke a workflow that fails: the step of each job that failed, the first error
 * that says more than an exit code, and the change after which it failed. Without
 * them, the message of a failure only named a job, and whether it needs the maintainer
 * at all took a look at the log on GitHub.
 *
 * The errors are those that GitHub shows on the page of a run, the annotations of its
 * jobs: a workflow writes them on purpose, one line that names the cause, so nothing of
 * a log is read here. They are data like every text of GitHub, shown escaped.
 */
import { cut } from "./content.ts";
import { GitHubError } from "./github-errors.ts";
import type { Context } from "./pager.ts";
import type { Where } from "./signals.ts";
import type { Job, Workflow } from "./things.ts";

/** The longest error that a message quotes, in characters: about six lines of a phone. */
export const MAX_BROKE = 300;

/** An error, a warning or a note that a job left on its run. */
export interface Annotation {
  level: string;
  title: string;
  message: string;
}

/** The end of every step that failed, which says nothing of why. */
const EXIT_CODE = /^Process completed with exit code -?\d+\.?$/;

/** What the workflows of the blueprint say of a check in general, for whoever sees it fail. */
const COACH = "PR coach:";

/** A text on one line. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** The first error of a job that says what broke, on one line, or null when none does. */
export function firstError(annotations: readonly Annotation[]): string | null {
  for (const { level, title, message } of annotations) {
    const said = oneLine(message);
    if (
      level !== "failure" ||
      said === "" ||
      EXIT_CODE.test(said) ||
      title.startsWith(COACH)
    ) {
      continue;
    }
    const name = oneLine(title);
    return cut(
      name === "" || said.startsWith(name) ? said : `${name}: ${said}`,
      MAX_BROKE,
    );
  }
  return null;
}

/** The job of the address of its log, whose number is also that of its check. */
function checkOf(url: string): number | null {
  const id = Number(/\/job\/(\d+)$/.exec(url)?.[1]);
  return Number.isSafeInteger(id) ? id : null;
}

/**
 * What broke a run: the first error of the first of its jobs that failed, with one
 * call and one token that reads the checks alone. A job without such an error, and one
 * that GitHub doesn't tell of, leave the step as all that is known.
 */
export async function errorOf(
  context: Context,
  { repo, installation }: Where,
  jobs: readonly Job[],
): Promise<{ error?: string }> {
  const check = checkOf(jobs[0]?.url ?? "");
  if (check === null) {
    return {};
  }
  try {
    const error = firstError(
      await context.github.annotations(installation, repo, check),
    );
    return error === null ? {} : { error };
  } catch (error) {
    if (!(error instanceof GitHubError)) {
      throw error;
    }
    console.warn(`The errors of job ${check} of ${repo}: ${error.message}`);
    return {};
  }
}

/** Say what broke a workflow in its record. */
export async function noteError(
  context: Context,
  item: Workflow,
): Promise<void> {
  delete item.error;
  Object.assign(item, await errorOf(context, item, item.jobs));
}
