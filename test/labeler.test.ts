// The area labels of pull requests, .github/labeler.yml: each file of the Worker and
// each of its tests is named by an area, so that a new one can't stay without a label,
// and each name has its file, so that a renamed one can't leave its old name behind.
import { describe, expect, it } from "vitest";

import labeler from "../.github/labeler.yml?raw";

/** The paths that the globs of the areas name in src/ and test/, each set of braces spelled out. */
function named(): string[] {
  const globs = [
    ...labeler.matchAll(/^ +- "?((?:src|test)\/[^"\n]+)"?$/gm),
  ].map(([, glob = ""]) => glob);
  return globs.flatMap((glob) => {
    const [, before = "", names, after = ""] =
      /^([^{]*)\{([^}]*)\}(.*)$/.exec(glob) ?? [];
    return names === undefined
      ? [glob]
      : names.split(",").map((name) => `${before}${name}${after}`);
  });
}

/** The files of src/ and the tests, by their paths; Vite leaves this file out of its own list. */
const files = [
  "test/labeler.test.ts",
  ...Object.keys(import.meta.glob("../src/*.ts")).map((path) =>
    path.slice("../".length),
  ),
  ...Object.keys(import.meta.glob("./*.test.ts")).map(
    (path) => `test/${path.slice("./".length)}`,
  ),
];

describe("the areas of a pull request", () => {
  it("name every file of the Worker and every test, once", () => {
    expect(files).toContain("src/index.ts");
    expect(files).toContain("test/index.test.ts");
    const paths = named();
    const times = files.map((file) => [
      file,
      paths.filter((path) => path === file).length,
    ]);
    expect(times).toEqual(files.map((file) => [file, 1]));
  });

  it("name no file that is gone", () => {
    const gone = named().filter(
      (path) =>
        (path.startsWith("src/") || path.endsWith(".test.ts")) &&
        !files.includes(path),
    );
    expect(gone).toEqual([]);
  });
});
