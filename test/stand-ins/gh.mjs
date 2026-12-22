// A stand-in for `gh`, which test/set-up-script.mjs puts first on the PATH of
// scripts/set-up.mjs: it writes its arguments and what it read on stdin as one line of
// JSON to the file STAND_IN_LOG, and answers for the account octocat, whose control
// repository is there when STAND_IN_CONTROL says whether it is private, "true" or
// "false", with the secrets of STAND_IN_CONTROL_SECRETS. It fails when its arguments
// start with those of STAND_IN_FAIL.
import { appendFileSync } from "node:fs";

const args = process.argv.slice(2);
const chunks = [];
// A terminal never ends, as that which `wrangler deploy` gets to ask with.
for await (const chunk of process.stdin.isTTY ? [] : process.stdin) {
  chunks.push(chunk);
}
const input = Buffer.concat(chunks).toString("utf8");
appendFileSync(
  process.env.STAND_IN_LOG ?? "",
  `${JSON.stringify({ gh: args, input })}\n`,
);
const line = args.join(" ");
const fail = process.env.STAND_IN_FAIL;
if (fail && line.startsWith(fail)) {
  console.error("gh: Not Found (HTTP 404)");
  process.exit(1);
}
if (line.startsWith("api user")) {
  console.log("octocat");
} else if (line.startsWith("repo view")) {
  if (!process.env.STAND_IN_CONTROL) {
    process.exit(1);
  }
  console.log(process.env.STAND_IN_CONTROL);
} else if (line.startsWith("secret list")) {
  console.log(process.env.STAND_IN_CONTROL_SECRETS ?? "");
} else if (line.endsWith("--jq .sha")) {
  console.log("0123456789abcdef");
}
