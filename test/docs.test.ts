// The pages of docs/ that name parts of the code, held to the code itself, so that a
// new part can't stay out of the page that explains it.
import { describe, expect, it } from "vitest";

import architecture from "../docs/architecture.md?raw";

/** Every page of docs/, by its name without .md, such as messages or messages.de. */
const PAGES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../docs/*.md", {
      eager: true,
      query: "?raw",
      import: "default",
    }),
  ).map(([path, text]) => [path.slice("../docs/".length, -".md".length), text]),
);

/** The pages that docs/how-it-works.md sums up. */
const PARTS = [
  "messages",
  "contributions",
  "releases-and-failures",
  "buttons",
  "topics",
  "control-repository",
  "when-something-breaks",
];

/** The headings of a page below its title, outside its code. */
function headings(page: string): string[] {
  const text = String(PAGES[page]).replace(/^```[\s\S]*?^```/gm, "");
  return [...text.matchAll(/^#{2,3} (.+)$/gm)].map(([, heading]) =>
    String(heading),
  );
}

/** The anchor of a heading, as GitHub and the website make it. */
function anchor(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, "")
    .replaceAll(" ", "-");
}

describe("the overview How it works", () => {
  it.each(["", ".de"])(
    "has each section of its pages%s, with the way there",
    (language) => {
      const overview = String(PAGES[`how-it-works${language}`]);
      const listed = headings(`how-it-works${language}`);
      for (const part of PARTS) {
        for (const heading of headings(`${part}${language}`)) {
          expect(listed, `${part}${language}`).toContain(heading);
          expect(overview).toContain(
            `](${part}${language}.md#${anchor(heading)})`,
          );
        }
      }
    },
  );

  it("has as many sections in German as in English", () => {
    for (const page of ["how-it-works", ...PARTS]) {
      expect(headings(`${page}.de`), page).toHaveLength(headings(page).length);
    }
  });
});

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
