/**
 * Repo Pager: a Telegram bot on a Cloudflare Worker that tells its maintainer
 * only what needs them in their GitHub repositories, and acts on it with a button.
 *
 * The handlers of the Worker: the webhook of Telegram at /telegram, that of the
 * GitHub App at /github, the answers of the control repository at /control, and the
 * schedule. The Worker turns away what no route serves and what doesn't prove where
 * it comes from, and answers each delivery of GitHub that means nothing itself; the
 * one Durable Object of src/serial.ts runs the rest, one change at a time. No log
 * names a secret or what an issue says.
 */
import { describe } from "./context.ts";
import { limitOf, limitText, tellsNow } from "./limits.ts";
import {
  admit,
  type Delivered,
  type Handled,
  type Route,
  screen,
} from "./routes.ts";
import { type PagerEnv, readSettings, type Settings } from "./settings.ts";
import { Telegram } from "./telegram.ts";
import { texts } from "./texts.ts";

export { Serial } from "./serial.ts";

const ROUTES: ReadonlySet<string> = new Set<Route>([
  "/telegram",
  "/github",
  "/control",
]);

function configured(env: PagerEnv): Settings | null {
  const read = readSettings(env);
  if ("missing" in read) {
    console.error("The pager misses settings:", read.missing.join(", "));
    return null;
  }
  return read.settings;
}

/** The one Durable Object of the pager. */
function serial(env: PagerEnv) {
  return env.SERIAL.getByName("pager");
}

/**
 * A request that failed outside a handler that logs its own failures, such as one
 * that the Durable Object refused. Workers Logs keeps no invocation log
 * (wrangler.jsonc turns it off), so this line is the only trace of an exception that
 * would otherwise go uncaught; the 500 is what the runtime would answer anyway, so
 * that the sender delivers it again, for GitHub through the schedule. When the
 * object is over its daily limit, the Worker tells the maintainer itself, once a day
 * as far as it can.
 */
async function failed(
  settings: Settings,
  what: string,
  error: unknown,
): Promise<Response> {
  console.error(`${what} failed:`, describe(error));
  const limit = limitOf(error);
  if (limit !== null && tellsNow(Date.now())) {
    try {
      await new Telegram(settings.telegramToken, settings.chatId, (...call) =>
        fetch(...call),
      ).say(limitText(texts(settings.language, settings.timeZone), limit));
    } catch (untold) {
      console.error(
        `The pager couldn't tell of the limit ${limit}:`,
        describe(untold),
      );
    }
  }
  return new Response("failed", { status: 500 });
}

/** A delivery of the GitHub App: answered here, or in the Durable Object when it means something. */
async function github(
  env: PagerEnv,
  settings: Settings,
  request: Request,
): Promise<Response> {
  let screened: Response | Delivered;
  try {
    screened = await screen(settings, request);
  } catch (error) {
    return failed(settings, "A GitHub delivery", error);
  }
  if (screened instanceof Response) {
    return screened;
  }
  try {
    return await serial(env).deliver(settings, screened);
  } catch (error) {
    return failed(settings, `A GitHub ${screened.event}`, error);
  }
}

/** A request of Telegram or of the control repository: turned away here, or handled in the Durable Object. */
async function handled(
  env: PagerEnv,
  settings: Settings,
  route: Handled,
  request: Request,
): Promise<Response> {
  try {
    const admitted = await admit(settings, route, request, Date.now());
    return admitted instanceof Response
      ? admitted
      : await serial(env).handle(settings, route, admitted);
  } catch (error) {
    return failed(settings, `A request to ${route}`, error);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" && ["GET", "HEAD"].includes(request.method)) {
      return new Response("ok");
    }
    if (!ROUTES.has(url.pathname)) {
      return new Response("Not Found", { status: 404 });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { allow: "POST" },
      });
    }
    const settings = configured(env);
    if (settings === null) {
      return new Response("Service Unavailable", { status: 503 });
    }
    const route = url.pathname as Route;
    return route === "/github"
      ? github(env, settings, request)
      : handled(env, settings, route, request);
  },

  async scheduled(_controller, env, executionContext) {
    const settings = configured(env);
    if (settings !== null) {
      executionContext.waitUntil(
        serial(env)
          .schedule(settings)
          .catch((error: unknown) => {
            console.error("The schedule failed:", describe(error));
          }),
      );
    }
  },
} satisfies ExportedHandler<PagerEnv>;
