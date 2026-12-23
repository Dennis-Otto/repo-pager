// The manifest of the GitHub App: the least permissions that the pager needs, and
// exactly the events that its rules read, so that the app asks for nothing more.
import { describe, expect, it } from "vitest";

import text from "../github-app.json?raw";
import needs from "../github-app-events.json";
import { classify } from "../src/rules.ts";

const manifest = JSON.parse(text) as {
  name: string;
  description: string;
  public: boolean;
  default_permissions: Record<string, string>;
  default_events: string[];
};

/**
 * The events of a webhook that GitHub sends to an app, from its page "Webhook events
 * and payloads", in the order of the alphabet, as the manifest lists its own.
 */
const EVENTS = [
  "branch_protection_configuration",
  "branch_protection_rule",
  "check_run",
  "check_suite",
  "code_scanning_alert",
  "commit_comment",
  "create",
  "custom_property",
  "custom_property_values",
  "delete",
  "dependabot_alert",
  "deploy_key",
  "deployment",
  "deployment_protection_rule",
  "deployment_review",
  "deployment_status",
  "discussion",
  "discussion_comment",
  "fork",
  "github_app_authorization",
  "gollum",
  "installation",
  "installation_repositories",
  "installation_target",
  "issue_comment",
  "issue_dependencies",
  "issues",
  "label",
  "marketplace_purchase",
  "member",
  "membership",
  "merge_group",
  "meta",
  "milestone",
  "org_block",
  "organization",
  "package",
  "page_build",
  "personal_access_token_request",
  "ping",
  "project",
  "project_card",
  "project_column",
  "projects_v2",
  "projects_v2_item",
  "projects_v2_status_update",
  "public",
  "pull_request",
  "pull_request_review",
  "pull_request_review_comment",
  "pull_request_review_thread",
  "push",
  "registry_package",
  "release",
  "repository",
  "repository_advisory",
  "repository_dispatch",
  "repository_import",
  "repository_ruleset",
  "repository_vulnerability_alert",
  "secret_scanning_alert",
  "secret_scanning_alert_location",
  "secret_scanning_scan",
  "security_advisory",
  "security_and_analysis",
  "sponsorship",
  "star",
  "status",
  "sub_issues",
  "team",
  "team_add",
  "watch",
  "workflow_dispatch",
  "workflow_job",
  "workflow_run",
] as const;

describe("the manifest of the GitHub App", () => {
  it("names the product, which each user registers as an app of their own", () => {
    // GitHub shows the name on the page of the manifest, where the user changes it
    // to one of their own: an app's name is unique on GitHub, at most 34 characters.
    expect(manifest.name).toBe("Repo Pager");
    expect(manifest.name.length).toBeLessThanOrEqual(34);
    // The description speaks of whoever runs the pager, not of one person.
    expect(manifest.description).toMatch(/^Pages its maintainer /);
    expect(manifest.description).not.toMatch(/dennis/i);
  });

  it("is private and asks only for what the pager uses", () => {
    expect(manifest.public).toBe(false);
    expect(manifest.default_permissions).toEqual({
      // The run of a check suite that ended, the jobs of a run that failed, and
      // 🔁 Rerun, which runs its failed jobs again.
      actions: "write",
      // The events of check suites: the end of each run of a workflow, and a
      // release whose checks finished.
      checks: "read",
      // The merge of a release, and the events to the control repository.
      contents: "write",
      // The events of discussions, and ✅ Send of a reply in one, as the app.
      discussions: "write",
      // The events of issues and of their comments.
      issues: "read",
      metadata: "read",
      // The events of pull requests, of their reviews and of the comments in
      // their code.
      pull_requests: "read",
      // The private vulnerability reports, and the state of one in triage,
      // which the reminder on the day before its acknowledgement reads.
      repository_advisories: "read",
      // The alerts of secret scanning, and the file of each.
      secret_scanning_alerts: "read",
      // The events of code scanning.
      security_events: "read",
    });
  });

  it("subscribes to exactly the events that the rules read", () => {
    const read = EVENTS.filter((event) => {
      const outcome = classify(
        event,
        {
          repository: { full_name: "a/b", owner: { login: "a" } },
          installation: { id: 1 },
        },
        "a",
      );
      return !(
        "ignored" in outcome && outcome.ignored === `the event ${event}`
      );
    });
    // An event that the rules read and the app doesn't send would leave the pager
    // silent in every new instance. Check run is the one that they read only for an
    // app whose owner ticked it by hand, as docs/setup.md says.
    expect(read.filter((event) => event !== "check_run")).toEqual(
      manifest.default_events,
    );
  });

  it("knows the permission that GitHub's page wants before it offers each event", () => {
    // From GitHub's page "Webhook events and payloads", which says for each event the
    // permission that "a GitHub App must have at least read-level access for". Without
    // it here, the reminder of a missing event couldn't say what to set first.
    expect(Object.keys(needs)).toEqual(manifest.default_events);
    for (const permission of Object.values(needs)) {
      expect(manifest.default_permissions).toHaveProperty(permission);
    }
  });

  it("leaves out the events that come many times per run of GitHub Actions", () => {
    // A run brings three events workflow_run and two events check_run per job,
    // where its check suite brings one: the free plan of Cloudflare takes 100,000
    // requests a day, and a fleet of repositories runs thousands of runs a day
    // (docs/costs.md, test/costs.test.ts).
    expect(manifest.default_events).toContain("check_suite");
    expect(manifest.default_events).not.toContain("workflow_run");
    expect(manifest.default_events).not.toContain("check_run");
  });
});
