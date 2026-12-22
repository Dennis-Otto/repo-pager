// A stand-in for `npx`, which test/register-app-script.mjs puts first on the PATH of
// scripts/register-app.mjs: it writes its arguments and what it read on stdin as
// one line of JSON to the file STAND_IN_LOG and succeeds, or fails as Wrangler
// would when its arguments start with those of STAND_IN_FAIL, such as
// "--no -- wrangler secret list". `wrangler secret list` prints STAND_IN_SECRETS, the
// JSON of Wrangler, and `wrangler deploy` names STAND_IN_ADDRESS as the address of
// the Worker in the file of WRANGLER_OUTPUT_FILE_PATH, for test/set-up-script.mjs.
import { appendFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const chunks = [];
// A terminal never ends, as that which `wrangler deploy` gets to ask with.
for await (const chunk of process.stdin.isTTY ? [] : process.stdin) {
  chunks.push(chunk);
}
const input = Buffer.concat(chunks).toString("utf8");
appendFileSync(
  process.env.STAND_IN_LOG ?? "",
  `${JSON.stringify({ args, input })}\n`,
);
const fail = process.env.STAND_IN_FAIL;
if (fail && args.join(" ").startsWith(fail)) {
  console.error("✘ [ERROR] A request to the Cloudflare API failed.");
  process.exit(1);
}
const command = args.slice(3).join(" ");
if (command === "secret list") {
  console.log(process.env.STAND_IN_SECRETS ?? "[]");
}
if (command === "deploy" && process.env.STAND_IN_ADDRESS) {
  const lines = [
    { type: "wrangler-session", version: 1 },
    {
      type: "deploy",
      targets: [process.env.STAND_IN_ADDRESS, "schedule: */15 * * * *"],
    },
  ];
  writeFileSync(
    process.env.WRANGLER_OUTPUT_FILE_PATH ?? "",
    lines.map((line) => `${JSON.stringify(line)}\n`).join(""),
  );
}
