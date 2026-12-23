/**
 * The routes of the pager: the webhook of Telegram, that of the GitHub App and the
 * answers of the control repository. Each request proves where it comes from
 * first, in the Worker itself: its headers before a byte of its body is read, the
 * body within a limit and a deadline (body.ts), then its signature. A delivery of
 * GitHub is read there too, and only one that means something goes on to the one
 * Durable Object of the pager, since a day of a fleet of repositories brings
 * thousands that mean nothing, and each call of the object counts against its own
 * daily limit (docs/costs.md). What a request then changes runs one at a time,
 * through the exclusive of the context, because the state in Workers KV has no
 * compare-and-swap.
 */
import { MAX_BODY, wholeBody } from "./body.ts";
import { describe } from "./context.ts";
import { handleControl, noSecret, signed, stamped } from "./control.ts";
import { digestOf, safeEqual, verifySignature } from "./crypto.ts";
import { noteLimit } from "./limits.ts";
import { apply, type Context } from "./pager.ts";
import { classify } from "./rules.ts";
import { runSchedule } from "./schedule.ts";
import type { Settings } from "./settings.ts";
import type { Payload, Signal } from "./signals.ts";
import { handleUpdate, type Update } from "./updates.ts";
import { lookAtJobs } from "./waiting.ts";

export type Route = "/telegram" | "/github" | "/control";

/** The routes whose requests the Durable Object handles whole. */
export type Handled = Exclude<Route, "/github">;

/** A delivery of the GitHub App that means something: its event and its signal. */
export interface Delivered {
  event: string;
  signal: Signal;
}

/** The answer to a request that doesn't prove where it comes from. */
function unauthorized(): Response {
  return new Response("Unauthorized", { status: 401 });
}

/** Whether a request carries the secret header of setWebhook. */
function ofTelegram(settings: Settings, request: Request): boolean {
  const secret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  return safeEqual(secret, settings.telegramSecret);
}

/**
 * A request of Telegram or of the control repository, in the Worker, before the
 * Durable Object: the request with its whole body once it proved where it comes
 * from, or the answer that turns it away.
 */
export async function admit(
  settings: Settings,
  route: Handled,
  request: Request,
  now: number,
): Promise<Request | Response> {
  const { controlSecret } = settings;
  if (route === "/control" && controlSecret === null) {
    return noSecret();
  }
  const provable =
    route === "/telegram"
      ? ofTelegram(settings, request)
      : stamped(request.headers, now);
  if (!provable) {
    return unauthorized();
  }
  const body = await wholeBody(request, MAX_BODY[route]);
  if (body instanceof Response) {
    return body;
  }
  if (
    route === "/control" &&
    !(await signed(
      String(controlSecret),
      request.headers,
      new TextDecoder().decode(body),
      now,
    ))
  ) {
    return unauthorized();
  }
  return new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body,
  });
}

async function telegram(context: Context, request: Request): Promise<Response> {
  if (!ofTelegram(context.settings, request)) {
    return unauthorized();
  }
  let update: Update;
  try {
    update = await request.json<Update>();
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  try {
    await context.exclusive(() => handleUpdate(context, update));
  } catch (error) {
    // Telegram sends an update again until it gets a 200, and a button pressed
    // twice could act twice: the error goes to the log, and the update is done.
    console.error("A Telegram update failed:", describe(error));
    await noteLimit(context, error);
  }
  return new Response("ok");
}

/**
 * An answer of the control repository. One that fails is answered with a 500, so
 * that the control repository sends it again, and a daily limit that it hit is told.
 */
async function control(context: Context, request: Request): Promise<Response> {
  try {
    return await handleControl(context, request);
  } catch (error) {
    console.error(
      "An answer of the control repository failed:",
      describe(error),
    );
    await noteLimit(context, error);
    return new Response("failed", { status: 500 });
  }
}

/**
 * A delivery of the GitHub App, in the Worker, before the Durable Object: its
 * signature first, then what it means. The answer, when it means nothing, or what
 * it means, which the Durable Object then applies. The rules read only the event
 * and its payload, so this costs no call of the store and none of the object.
 */
export async function screen(
  settings: Settings,
  request: Request,
): Promise<Response | Delivered> {
  const signature = request.headers.get("x-hub-signature-256");
  if (digestOf(signature) === null) {
    return unauthorized();
  }
  const body = await wholeBody(request, MAX_BODY["/github"]);
  if (body instanceof Response) {
    return body;
  }
  if (!(await verifySignature(settings.githubSecret, body, signature))) {
    return unauthorized();
  }
  const event = request.headers.get("x-github-event") ?? "";
  if (event === "ping") {
    return new Response("pong");
  }
  let payload: Payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(body)) as Payload;
  } catch {
    return new Response("Bad Request", { status: 400 });
  }
  const outcome = classify(
    event,
    payload,
    settings.maintainer,
    settings.owners,
  );
  if ("ignored" in outcome) {
    return new Response(`ignored: ${outcome.ignored}`);
  }
  return { event, signal: outcome.signal };
}

/** Apply what a delivery of the GitHub App means, in the Durable Object. */
export async function deliver(
  context: Context,
  { event, signal }: Delivered,
): Promise<Response> {
  try {
    return new Response(await context.exclusive(() => apply(context, signal)));
  } catch (error) {
    // GitHub never delivers it again by itself: the schedule asks it to, three
    // attempts in all, and then pages (src/deliveries.ts).
    console.error(`A GitHub ${event} failed:`, describe(error));
    await noteLimit(context, error);
    return new Response("failed", { status: 500 });
  }
}

/**
 * Serve a request of Telegram or of the control repository that the Worker let
 * through (admit()), in the Durable Object: its method and route are known. The
 * object checks once more where it comes from, since a Worker of the version before
 * may still call it while a new one is deployed.
 */
export function serve(
  context: Context,
  route: Handled,
  request: Request,
): Promise<Response> {
  return route === "/telegram"
    ? telegram(context, request)
    : control(context, request);
}

/** One run of the schedule; a failure goes to the log. */
export async function schedule(context: Context): Promise<void> {
  try {
    await context.exclusive(() => runSchedule(context));
  } catch (error) {
    console.error("The schedule failed:", describe(error));
    await noteLimit(context, error);
  }
}

/** One look after the jobs of the control repository; a failure goes to the log. */
export async function lookAfterJobs(context: Context): Promise<void> {
  try {
    await context.exclusive(() => lookAtJobs(context));
  } catch (error) {
    console.error("The look after the jobs failed:", describe(error));
    await noteLimit(context, error);
  }
}
