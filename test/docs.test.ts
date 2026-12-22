// The pages of docs/ that name parts of the code, held to the code itself, so that a
// new part can't stay out of the page that explains it.
import { describe, expect, it } from "vitest";

import architecture from "../docs/architecture.md?raw";

describe("the page of the architecture", () => {
  it("names each module of the Worker once, and none that is gone", () => {
    const section = /^## The modules$([\s\S]*?)^## /m.exec(architecture)?.[1];
    const named = [...(section ?? "").matchAll(/^- (`[^:]*`):/gm)].flatMap(
      ([, names = ""]) => [...names.matchAll(/`([^`]+)`/g)].map(([, n]) => n),
    );
    const modules = Object.keys(import.meta.glob("../src/*.ts")).map((path) =>
      path.slice("../src/".length),
    );
    expect(modules).toContain("index.ts");
    expect(named.toSorted()).toEqual(modules.toSorted());
  });
});
