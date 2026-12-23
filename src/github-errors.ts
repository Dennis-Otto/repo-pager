/** What a call to GitHub that failed says: a refusal, or no answer in time. */
import { inTime, NO_ANSWER } from "./deadlines.ts";

export class GitHubError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(`GitHub answered ${status}: ${detail}`);
    this.status = status;
    this.detail = detail;
  }
}

/** A call in the maintainer's name without GITHUB_USER_TOKEN, which never reaches GitHub. */
export class NoUserToken extends GitHubError {
  constructor() {
    super(
      401,
      "GITHUB_USER_TOKEN isn't set, so nothing can act in the maintainer's name",
    );
  }
}

/** GitHub refuses GITHUB_USER_TOKEN with a 401: it expired, or it was revoked. */
export class UserTokenRefused extends GitHubError {
  constructor(detail: string) {
    super(401, detail);
  }
}

/**
 * A call to GitHub, or to the storage of its artifacts, that ran past its deadline:
 * an error of the API like any refusal, with the status of a gateway that waited
 * in vain, so that a webhook answers 500 and comes again and a button answers.
 */
export class NoAnswer extends GitHubError {
  constructor() {
    super(504, NO_ANSWER);
    this.message = `GitHub gave ${NO_ANSWER}`;
  }
}

/** The work of a call to GitHub, whose end at its deadline is a NoAnswer. */
export function answered<T>(work: Promise<T>): Promise<T> {
  return inTime(work, () => new NoAnswer());
}

/** What GitHub says of a call that it refused: its message, or the start of its text. */
export async function detailOf(response: Response): Promise<string> {
  const text = await response.text();
  try {
    return (
      (JSON.parse(text) as { message?: string }).message ?? text.slice(0, 200)
    );
  } catch {
    // Not JSON: the start of the text says enough.
    return text.slice(0, 200);
  }
}
