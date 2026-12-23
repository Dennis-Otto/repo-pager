// The writes of Workers KV: one a second for each key, so the second one of a key
// within a second waits and goes again, rather than failing its event.
import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";

import { BETWEEN_WRITES, Store } from "../src/store.ts";

describe("a write of Workers KV", () => {
  function store(...errors: Error[]) {
    const waits: number[] = [];
    const put = vi.fn(async () => {
      const error = errors.shift();
      if (error !== undefined) {
        throw error;
      }
    });
    const kv = Object.assign(Object.create(env.PAGER), {
      get: async () => null,
      put,
    }) as KVNamespace;
    return {
      put,
      waits,
      store: new Store(
        kv,
        async () => undefined,
        null,
        async (milliseconds) => {
          waits.push(milliseconds);
        },
      ),
    };
  }
  const tooFast = new Error("KV PUT failed: 429 Too Many Requests");

  it("waits for its second and goes again when it comes too soon after the last", async () => {
    const w = store(tooFast);
    await w.store.link(900, "i0123456789abcde", false);
    expect(w.put.mock.calls).toEqual([
      ["topic:900", "i0123456789abcde", {}],
      ["topic:900", "i0123456789abcde", {}],
    ]);
    expect(w.waits).toEqual([BETWEEN_WRITES]);
  });

  it("fails when it is refused twice, or for any other reason, such as the limit of the day", async () => {
    const twice = store(tooFast, tooFast);
    await expect(twice.store.ask(5, 0)).rejects.toThrow("429");
    for (const error of [
      new Error("KV put() limit exceeded for the day. (429)"),
      new Error("KV PUT failed: 500 Internal Server Error"),
    ]) {
      const w = store(error);
      await expect(w.store.ask(5, 0)).rejects.toThrow(error.message);
      expect(w.waits).toEqual([]);
    }
  });
});
