// A request before it takes its turn: its headers first, then its body, whole, within
// a limit and a deadline, then its signature, all of it outside the queue of the
// Durable Object, which checks once more where a request comes from.
import { afterEach, describe, expect, it, vi } from "vitest";

import { BODY_WITHIN, MAX_BODY, wholeBody } from "../src/body.ts";
import { hmacHex } from "../src/crypto.ts";
import { admit, type Delivered, screen, serve } from "../src/routes.ts";
import { itemId, keys } from "../src/store.ts";
import { START, settings, world } from "./helpers.ts";

const STAMP = String(START / 1000);

/** A body that counts the chunks that someone read of it, and never ends by itself when endless. */
function stream(chunks: number, size: number, endless = false) {
  const read = { chunks: 0, cancelled: false };
  const body = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        if (read.chunks < chunks) {
          read.chunks += 1;
          controller.enqueue(new Uint8Array(size).fill(0x20));
        } else if (endless) {
          await new Promise(() => {});
        } else {
          controller.close();
        }
      },
      cancel() {
        read.cancelled = true;
      },
    },
    { highWaterMark: 0 },
  );
  return { body, read };
}

function post(
  path: string,
  body: BodyInit,
  headers: Record<string, string> = {},
): Request {
  return new Request(`https://pager.example${path}`, {
    method: "POST",
    headers,
    body,
  });
}

/** The headers of the control repository for a body. */
async function control(body: string): Promise<Record<string, string>> {
  return {
    "x-pager-timestamp": STAMP,
    "x-pager-signature": `sha256=${await hmacHex("control-secret", `${STAMP}.${body}`)}`,
  };
}

const TELEGRAM = { "x-telegram-bot-api-secret-token": "telegram-secret" };

afterEach(() => {
  vi.restoreAllMocks();
});

/** What the Worker says of a request, or the text of the body that it lets through. */
async function admitted(
  route: "/telegram" | "/control",
  request: Request,
): Promise<number | string> {
  const answer = await admit(await settings(), route, request, START);
  return answer instanceof Response ? answer.status : answer.text();
}

describe("the body of a request", () => {
  it("comes whole, also none and one of exactly the limit", async () => {
    const read = async (request: Request, max: number) => {
      const body = await wholeBody(request, max);
      return body instanceof Response
        ? body.status
        : new TextDecoder().decode(body);
    };
    expect(await read(post("/", "Grüße"), 7)).toBe("Grüße");
    expect(await read(post("/", "Grüße"), 6)).toBe(413);
    expect(await read(post("/", stream(3, 2).body), 6)).toBe("      ");
    expect(
      await read(new Request("https://pager.example/", { method: "POST" }), 1),
    ).toBe("");
  });

  it("is turned away by the length that it names, or once it is longer", async () => {
    const named = stream(1, 1);
    const long = post("/", named.body, { "content-length": "11" });
    expect(await wholeBody(long, 10)).toMatchObject({ status: 413 });
    expect(named.read.chunks).toBe(0);
    const unnamed = stream(100, 4);
    expect(await wholeBody(post("/", unnamed.body), 10)).toMatchObject({
      status: 413,
    });
    // The rest was never read.
    expect(unnamed.read).toEqual({ chunks: 3, cancelled: true });
  });

  it("has a deadline as a whole, however often a part of it comes", async () => {
    // A byte every few milliseconds, without an end: never silent for long.
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        controller.enqueue(new Uint8Array(1));
      },
    });
    expect(await wholeBody(post("/", body), 1e6, 60)).toMatchObject({
      status: 503,
    });
    const silent = stream(1, 1, true);
    expect(await wholeBody(post("/", silent.body), 1e6, 20)).toMatchObject({
      status: 503,
    });
    // GitHub waits ten seconds for the answer to a delivery.
    expect(BODY_WITHIN).toBe(10_000);
  });
});

describe("a request in the Worker", () => {
  it("isn't read without the headers that can prove where it comes from", async () => {
    const signature = `sha256=${"0".repeat(64)}`;
    for (const [route, headers] of [
      ["/telegram", {}],
      ["/telegram", { "x-telegram-bot-api-secret-token": "guess" }],
      ["/control", {}],
      ["/control", { "x-pager-timestamp": STAMP }],
      [
        "/control",
        { "x-pager-timestamp": STAMP, "x-pager-signature": "sha256=00" },
      ],
      [
        "/control",
        { "x-pager-timestamp": "soon", "x-pager-signature": signature },
      ],
      [
        "/control",
        {
          "x-pager-timestamp": String(START / 1000 - 301),
          "x-pager-signature": signature,
        },
      ],
    ] as ["/telegram" | "/control", Record<string, string>][]) {
      const { body, read } = stream(1, 1, true);
      expect(await admitted(route, post(route, body, headers))).toBe(401);
      expect(read.chunks).toBe(0);
    }
    for (const headers of [{}, { "x-hub-signature-256": "sha1=00" }]) {
      const { body, read } = stream(1, 1, true);
      expect(
        await screen(await settings(), post("/github", body, headers)),
      ).toMatchObject({ status: 401 });
      expect(read.chunks).toBe(0);
    }
  });

  it("goes on with its whole body once it proved where it comes from", async () => {
    expect(await admitted("/telegram", post("/telegram", "{}", TELEGRAM))).toBe(
      "{}",
    );
    const note = JSON.stringify({ type: "note", text: "Grüße" });
    const headers = await control(note);
    expect(await admitted("/control", post("/control", note, headers))).toBe(
      note,
    );
    expect(await admitted("/control", post("/control", "{}", headers))).toBe(
      401,
    );
    const mute = await settings({ controlSecret: null });
    expect(
      await admit(mute, "/control", post("/control", note, headers), START),
    ).toMatchObject({ status: 503 });
  });

  it("may be as large as its sender makes it, and no larger", async () => {
    const mebibyte = 1024 * 1024;
    expect(MAX_BODY).toEqual({
      // GitHub caps the payload of a webhook at 25 MB.
      "/github": 25 * mebibyte,
      "/telegram": mebibyte,
      "/control": mebibyte,
    });
    const large = () => stream(3, mebibyte / 2).body;
    expect(
      await admitted("/telegram", post("/telegram", large(), TELEGRAM)),
    ).toBe(413);
    const signature = await control("");
    expect(
      await admitted("/control", post("/control", large(), signature)),
    ).toBe(413);
    const secret = await settings();
    const hub = { "x-hub-signature-256": `sha256=${"0".repeat(64)}` };
    expect(
      await screen(secret, post("/github", stream(26, mebibyte).body, hub)),
    ).toMatchObject({ status: 413 });
    // The largest one of GitHub is still read, and checked.
    const event = JSON.stringify({ zen: "x".repeat(24 * 1_000_000) });
    const ping = await screen(
      secret,
      post("/github", event, {
        "x-github-event": "ping",
        "x-hub-signature-256": `sha256=${await hmacHex("github-secret", event)}`,
      }),
    );
    expect(await (ping as Exclude<typeof ping, Delivered>).text()).toBe("pong");
  });
});

describe("a request in the Durable Object", () => {
  it("proves once more where it comes from, before it takes its turn", async () => {
    const w = await world();
    const turns = vi.spyOn(w.context, "exclusive");
    expect(
      (await serve(w.context, "/telegram", post("/telegram", "{}"))).status,
    ).toBe(401);
    expect(
      (await serve(w.context, "/control", post("/control", "{}"))).status,
    ).toBe(401);
    const broken = post("/control", "{", await control("{"));
    expect((await serve(w.context, "/control", broken)).status).toBe(400);
    expect(turns).not.toHaveBeenCalled();
    const note = JSON.stringify({ type: "note", text: "Done." });
    const signed = post("/control", note, await control(note));
    expect((await serve(w.context, "/control", signed)).status).toBe(200);
    expect(turns).toHaveBeenCalledTimes(1);
    expect(w.net.telegram("sendMessage")).toHaveLength(1);
  });

  it("answers 500 when it fails, so that it comes again, and tells of a daily limit that it hit", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const w = await world();
    vi.spyOn(w.context.store, "get").mockRejectedValue(
      new Error("KV get() limit exceeded for the day."),
    );
    const item = await itemId(keys.alarm("Dennis-Otto/demo"));
    const note = JSON.stringify({ type: "note", item, text: "Done." });
    for (let time = 0; time < 2; time += 1) {
      const request = post("/control", note, await control(note));
      expect((await serve(w.context, "/control", request)).status).toBe(500);
    }
    expect(errors).toHaveBeenCalledWith(
      "An answer of the control repository failed:",
      "the daily limit of the free plan of Cloudflare: kvReads",
    );
    // Once a day, as after an event of GitHub.
    const sent = w.net.telegram("sendMessage").map((call) => call.body.text);
    expect(sent).toEqual([expect.stringContaining("the reads of Workers KV")]);
  });
});
