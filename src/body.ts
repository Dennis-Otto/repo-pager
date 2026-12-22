/**
 * The body of a request, read whole, within a limit and a deadline. The Worker reads
 * and checks it (routes.ts) before the request takes its turn among the changes of
 * the Durable Object (serial.ts), which run one after another.
 */
import type { Route } from "./routes.ts";

/**
 * The most bytes of a body that each route reads. GitHub caps the payload of a
 * webhook at 25 MB. An update of Telegram holds a message of 4096 characters and the
 * one that it answers, and an answer of the control repository one text of a few
 * thousand, so a MiB leaves both a wide margin.
 */
export const MAX_BODY: Readonly<Record<Route, number>> = {
  "/github": 25 * 1024 * 1024,
  "/telegram": 1024 * 1024,
  "/control": 1024 * 1024,
};

/**
 * How long a whole body may take, in milliseconds: the ten seconds that GitHub waits
 * for the answer to a delivery, in which each sender is through long before.
 */
export const BODY_WITHIN = 10_000;

/**
 * The bytes that a reader brings, or null once they are more than max: the rest is
 * never read, so that no body takes more of the memory of the Worker.
 */
export async function collect(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  max: number,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    length += value.length;
    if (length > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.length;
  }
  return bytes;
}

/**
 * The whole body of a request of at most max bytes, or the answer that turns it away:
 * 413 for a larger one, and 503 for one that isn't complete in time, which each
 * sender takes as a failure that passes and sends again.
 */
export async function wholeBody(
  request: Request,
  max: number,
  within: number = BODY_WITHIN,
): Promise<Uint8Array<ArrayBuffer> | Response> {
  const tooLarge = () => new Response("Content Too Large", { status: 413 });
  if (Number(request.headers.get("content-length")) > max) {
    return tooLarge();
  }
  if (request.body === null) {
    return new Uint8Array();
  }
  const reader = (request.body as ReadableStream<Uint8Array>).getReader();
  let timer: number | null = null;
  const late = new Promise<"late">((resolve) => {
    timer = setTimeout(() => resolve("late"), within);
  });
  const reading = collect(reader, max);
  try {
    const body = await Promise.race([reading, late]);
    if (body === "late") {
      // Whatever still comes of it is dropped, and how that ends changes nothing.
      void Promise.allSettled([reading, reader.cancel()]);
      return new Response("The body took too long", { status: 503 });
    }
    return body ?? tooLarge();
  } finally {
    clearTimeout(timer);
  }
}
