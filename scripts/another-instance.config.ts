// The tests of the Worker once more, as another instance would run them: with the
// bindings of wrangler.jsonc, but another maintainer, another control repository,
// the other language, no day for the token of Claude, another time for "Later" and
// another time zone, quiet hours, a weekly reminder, another number of pictures in an
// album and other hours for the topics of done things.
// wrangler.jsonc holds the values of one instance, those of the maintainer's own,
// and docs/setup.md asks everyone who runs a copy to set theirs there, so the tests
// have to pass with any of them: scripts/check-project.sh runs them with this
// configuration, and a test that holds on to the values of one instance fails there.
//
// `npx vitest run --config scripts/another-instance.config.ts` runs it alone. It
// measures no coverage: vitest.config.ts, the configuration of `npm test`, does.
import { readFileSync } from "node:fs";

import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The language of wrangler.jsonc decides the other one: "de" there runs these in
// English, any other value in German, so that both languages run, whichever the
// instance sets.
const wrangler = readFileSync("wrangler.jsonc", "utf8");
const language = /"LANGUAGE"\s*:\s*"([^"]*)"/.exec(wrangler)?.[1];
// So does its time zone: New York, unless the instance has it, then Tokyo.
const timeZone = /"TIME_ZONE"\s*:\s*"([^"]*)"/.exec(wrangler)?.[1];
// And how many pictures an album shows: one, unless the instance has it, then two.
const pictures = /"PICTURES"\s*:\s*"([^"]*)"/.exec(wrangler)?.[1];
// And how long a done topic stays: an hour, unless the instance has it, then two.
const doneHours = /"DONE_TOPIC_HOURS"\s*:\s*"([^"]*)"/.exec(wrangler)?.[1];

// The values of an instance that nobody runs, for each var of wrangler.jsonc that
// docs/setup.md asks a copy to set, so that none of them is that of wrangler.jsonc.
const ANOTHER_INSTANCE = {
  MAINTAINER_LOGIN: "another-maintainer",
  OWNERS: "another-organization",
  CONTROL_REPOSITORY: "another-maintainer/pager-control",
  LANGUAGE: language?.trim().toLowerCase() === "de" ? "en" : "de",
  CLAUDE_TOKEN_EXPIRES: "",
  LATER_HOURS: "1",
  TIME_ZONE:
    timeZone?.trim() === "America/New_York" ? "Asia/Tokyo" : "America/New_York",
  // All day but for one minute, so that a test that counts on a notification fails.
  QUIET_HOURS: "00:01-00:00",
  WAITING_DAYS: "2",
  PICTURES: pictures?.trim() === "1" ? "2" : "1",
  DONE_TOPIC_HOURS: doneHours?.trim() === "1" ? "2" : "1",
};

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "wrangler.jsonc" },
      miniflare: { bindings: ANOTHER_INSTANCE },
    }),
  ],
  test: {
    include: ["test/**/*.test.ts"],
  },
});
