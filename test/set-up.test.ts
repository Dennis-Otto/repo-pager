// What scripts/set-up.mjs decides: the answers that it takes, how the values of an
// instance get into wrangler.jsonc, and what it reads of Wrangler and of the new pager.
import { describe, expect, it } from "vitest";

import {
  appIn,
  claudeExpires,
  commands,
  deployedAt,
  isOwn,
  language,
  organizations,
  ownerOf,
  quietHours,
  repository,
  secretNames,
  timeZone,
  tokenPage,
  type Values,
  valueIn,
  valuesIn,
  verdict,
  withoutNamespace,
  withValue,
  withValues,
  workerName,
  yesOrNo,
} from "../scripts/set-up.ts";
import wrangler from "../wrangler.jsonc?raw";

const VALUES: Values = {
  name: "my-pager",
  MAINTAINER_LOGIN: "octocat",
  OWNERS: "octo-org,acme",
  CONTROL_REPOSITORY: "octocat/control",
  LANGUAGE: "en",
  TIME_ZONE: "America/New_York",
  QUIET_HOURS: "22:00-07:00",
};

/** The lines of a text that aren't in another. */
function changed(one: string, other: string): string[] {
  const known = new Set(other.split("\n"));
  return one.split("\n").filter((line) => !known.has(line));
}

describe("the values of an instance in wrangler.jsonc", () => {
  it("replace those of another instance, and nothing else", () => {
    const config = wrangler
      .replace(
        /\{ "binding": "PAGER".*\}/,
        '{ "binding": "PAGER", "id": "0123456789abcdef" }',
      )
      .replace(/("CLAUDE_TOKEN_EXPIRES": )".*"/, '$1"2020-01-01"');
    const own = withValues(config, VALUES);
    expect(valuesIn(own)).toEqual(VALUES);
    expect(valueIn(own, "CLAUDE_TOKEN_EXPIRES")).toBe("");
    // Only the lines of these values and that of the namespace changed: its
    // comments, its bindings and every other setting are what they were.
    expect(own).not.toContain("0123456789abcdef");
    expect(own).toContain('{ "binding": "PAGER" }');
    expect(own).toContain('"bindings": [{ "name": "SERIAL"');
    expect(changed(own, config).length).toBeLessThanOrEqual(9);
    expect(own.split("\n")).toHaveLength(config.split("\n").length);
  });

  it("belong to the account that is signed in, whatever its case", () => {
    const own = withValue(wrangler, "MAINTAINER_LOGIN", "Octocat");
    expect(isOwn(own, "octocat")).toBe(true);
    expect(isOwn(own, "hubot")).toBe(false);
    expect(isOwn("{}", "octocat")).toBe(false);
  });

  it("keep what a value holds, and know a key that isn't there", () => {
    const odd = 'a "quoted" $& \\ value';
    const config = withValue(wrangler, "OWNERS", odd);
    expect(valueIn(config, "OWNERS")).toBe(odd);
    expect(valueIn(wrangler, "NOTHING")).toBeNull();
    expect(valuesIn("{}").name).toBe("");
    expect(() => withValue(wrangler, "NOTHING", "x")).toThrow(/"NOTHING"/);
    expect(withoutNamespace("{}")).toBe("{}");
  });
});

describe("the answers", () => {
  const good = (value: string) => ({ value });
  const bad = { wrong: expect.any(String) };

  it("take what each setting takes, and say what it takes otherwise", () => {
    expect(workerName("repo-pager")).toEqual(good("repo-pager"));
    for (const name of ["", "Repo", "-a", "a-", "a b", "a".repeat(64)]) {
      expect(workerName(name), name).toEqual(bad);
    }
    expect(organizations("")).toEqual(good(""));
    expect(organizations("octo-org, acme")).toEqual(good("octo-org,acme"));
    expect(organizations("octo/org")).toEqual(bad);
    expect(repository("octocat/control.1")).toEqual(good("octocat/control.1"));
    for (const name of ["", "octocat", "a/b/c", "a b/c", 'a/"b"', "a/b c"]) {
      expect(repository(name), name).toEqual(bad);
    }
    expect(language("DE")).toEqual(good("de"));
    expect(language("fr")).toEqual(bad);
    expect(timeZone("Europe/Berlin")).toEqual(good("Europe/Berlin"));
    expect(timeZone("Berlin")).toEqual(bad);
    expect(quietHours("")).toEqual(good(""));
    expect(quietHours("22-7")).toEqual(good("22-7"));
    expect(quietHours("at night")).toEqual(bad);
    expect(yesOrNo("Yes")).toEqual(good("y"));
    expect(yesOrNo("n")).toEqual(good("n"));
    expect(yesOrNo("maybe")).toEqual(bad);
  });

  it("decide who owns the GitHub App and the control repository", () => {
    const mine = { login: "octocat", organization: null };
    expect(ownerOf("octocat", "", true)).toEqual(mine);
    expect(ownerOf("octocat", "octo-org", true)).toEqual(mine);
    expect(ownerOf("octocat", "octo-org,acme", false)).toEqual(mine);
    expect(ownerOf("octocat", "octo-org", false)).toEqual({
      login: "octo-org",
      organization: "octo-org",
    });
  });
});

describe("what the script reads", () => {
  it("finds the address of the Worker in the output of a deployment", () => {
    const line = (entry: object) => `${JSON.stringify(entry)}\n`;
    const session = line({ type: "wrangler-session", version: 1 });
    expect(
      deployedAt(
        session +
          line({
            type: "deploy",
            targets: ["schedule: * * * * *", "https://a.b.workers.dev/"],
          }),
      ),
    ).toBe("https://a.b.workers.dev");
    expect(deployedAt(session)).toBeNull();
    expect(deployedAt(line({ type: "deploy", targets: [1] }))).toBeNull();
    expect(
      deployedAt(line({ type: "version-upload", targets: ["https://x"] })),
    ).toBeNull();
    expect(deployedAt("")).toBeNull();
  });

  it("finds the secrets of the Worker, below what Wrangler says before them", () => {
    const list = JSON.stringify([{ name: "A", type: "secret_text" }, {}]);
    expect(secretNames(list)).toEqual(new Set(["A", ""]));
    expect(secretNames(`🌀 [note] Listing\n${list}\n`)).toEqual(
      new Set(["A", ""]),
    );
    expect(secretNames("")).toEqual(new Set());
    expect(secretNames("✘ [ERROR] This Worker does not exist")).toEqual(
      new Set(),
    );
  });

  it("finds the name of the app in the address that installs it", () => {
    expect(
      appIn(
        "Done. Install the app: https://github.com/apps/my-pager/installations/new",
      ),
    ).toBe("my-pager");
    expect(appIn("The app exists")).toBeNull();
  });

  it("says what the health of the new pager means", () => {
    const well = {
      schedule: "2026-12-22T10:00:00Z",
      telegram: { ok: true, webhook: true },
      github: { ok: true },
    };
    expect(verdict(well)).toEqual({
      well: true,
      lines: [
        "✅ Telegram takes the bot.",
        "✅ The webhook of the bot is set.",
        "✅ GitHub takes the app.",
        "✅ The app has all that the pager reads.",
        "✅ The schedule runs.",
      ],
    });
    const fresh = verdict({ ...well, schedule: null });
    expect(fresh.well).toBe(true);
    expect(fresh.lines.at(-1)).toMatch(/^ℹ️ .*within 15 minutes/);
    const broken = verdict({
      telegram: { ok: false, error: "Unauthorized" },
      github: { ok: false, error: "GitHub answered 401" },
    });
    expect(broken.well).toBe(false);
    expect(broken.lines[0]).toContain("Unauthorized");
    expect(broken.lines[1]).toMatch(/^⚠️ The bot has no webhook/);
    expect(broken.lines[2]).toContain("GitHub answered 401");
    expect(verdict({}).well).toBe(false);
    const lacking = verdict({ ...well, github: { ok: true, missing: {} } });
    expect(lacking.well).toBe(false);
    expect(lacking.lines[3]).toMatch(/^⚠️ The app lacks something/);
  });
});

describe("what the script hands out", () => {
  it("opens the page of a token with its permissions filled in", () => {
    expect(
      tokenPage("Repo Pager", "octo-org", { issues: "write", actions: "read" }),
    ).toBe(
      "https://github.com/settings/personal-access-tokens/new?name=Repo+Pager&target_name=octo-org&expires_in=365&issues=write&actions=read",
    );
  });

  it("names the day a year from now, also from a leap day", () => {
    expect(claudeExpires(Date.parse("2026-12-22T23:00:00Z"))).toBe(
      "2027-12-22",
    );
    expect(claudeExpires(Date.parse("2028-02-29T12:00:00Z"))).toBe(
      "2029-03-01",
    );
  });

  it("words the commands of the bot in each language", () => {
    for (const each of ["en", "de"]) {
      expect(commands(each).map(({ command }) => command)).toEqual([
        "open",
        "status",
        "help",
      ]);
    }
    expect(commands("de")[0]?.description).not.toBe(
      commands("en")[0]?.description,
    );
  });
});
