# Repo Pager

A Telegram bot on a Cloudflare Worker that tells its maintainer only what needs them in their GitHub repositories, and acts on it with a button.

[![Release](https://img.shields.io/github/v/release/Dennis-Otto/repo-pager?label=release)](https://github.com/Dennis-Otto/repo-pager/releases/latest)
[![CI](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml)
[![Documentation](https://img.shields.io/badge/docs-website-526cfe?logo=materialformkdocs&logoColor=white)](https://dennis-otto.github.io/repo-pager/)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue)](LICENSE)

You maintain repositories on GitHub, and their mails bury the few that need you. Repo Pager writes to you in Telegram only when something does, and the message has the buttons that deal with it: merge the release that is green, run the failed jobs again, send the reply to an issue. You run it yourself, on the free plans of Cloudflare and Telegram.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-alarm-en.dark.png">
  <img src="docs/images/screenshots/chat-alarm-en.png" alt="A message of Repo Pager in Telegram, in the topic 🚨 repo-blueprint needs you: Dennis-Otto/repo-blueprint needs you, since the release fails, in the job build at the step Scan the package, with its first error as a quote and the change since which it fails, and since Socket Security fails on main, with the buttons Rerun and Start fix, Later and Ignore">
</picture>

**[Set it up](docs/setup.md)** in about a quarter of an hour, with a script that asks you for what it needs · [How it works](docs/how-it-works.md) · [Website](https://dennis-otto.github.io/repo-pager/) · Deutsch: [README.de.md](README.de.md)

<sub>💛 If Repo Pager is useful to you, you can [support its development](https://github.com/sponsors/Dennis-Otto).</sub>

<!-- --8<-- [start:overview] -->

## What it tells you

- 🙋 **Someone waits for you:** an issue, a pull request or a discussion of someone else, and each comment, review, push or reopen after it.
- 🔴 **Something fails on `main`:** a workflow whose rerun didn't help, or a release. A workflow comes with its step, its first error and the change that broke it. The message turns ✅ by itself once it passes again.
- 📦 **A release is ready:** its pull request of release-please is green and waits for your merge, with the notes that it publishes.
- 🛡 **Security needs you:** a code-scanning alert of severity high or critical, a leaked secret, or a private vulnerability report, without a word of what it says.
- 🖼 **Something looks different:** the pictures that a pull request of yours or of a bot changes, before and after.
- 🔔 **A token of yours expires** in three weeks, with how to renew it.

It never writes to say that all is well. [What counts][what counts] has every rule.

## What you do with a button

- 🚀 **Release** lets a release go out by itself once its checks are green, 🔀 **Merge** publishes a green one, and 🔁 **Rerun** runs the failed jobs again.
- ✍️ **Draft a reply** has Claude write one in your voice. ✅ **Send** posts it exactly as shown, and ✏️ **Edit** makes it yours first.
- 🛠 **Start fix** has Claude read the logs and open a pull request with the fix.
- ⏰ **Later** brings the message back after four hours, in the morning or in a week, ✖ **Ignore** closes it, and ↩️ **Bring back** opens it again.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-contribution-en.dark.png">
  <img src="docs/images/screenshots/chat-contribution-en.png" alt="A new issue in the topic of its contribution: sam-lee reports that the sync of paperless-sync stops when a tag has a slash, quoted in the message, with the buttons Draft a reply, Assistant again, Later and Ignore. A minute after Draft a reply, the same message, edited, shows the draft of a reply in the maintainer's voice, with the buttons Send, Edit, Later and Ignore">
</picture>

Any other text to the bot is a question to Claude, who reads the thing of its topic on GitHub: *why?* in the topic of a failed workflow is enough, and *what can I answer him?* below a comment, or *what can I answer in demo#12?* anywhere in the chat, brings the reply, ready to send. An answer that proposes an action comes with one ✅ **Confirm** button. `/open` lists what still waits for you, `/releases` every release that could go out, each with its button, `/clear` deletes the topics of what is done, and `/status` says how the pager is.

## How it works

- **One message per thing,** edited in place as the thing changes, such as *Merging… → Merged → ✅ Published*. What fails in one repository is bundled into one message.
- **A topic per thing,** once Telegram's threads are on for the bot: its message, its drafts and your questions stay together. A topic that is done goes with 🗑 **Delete topic**, or by itself after the hours that you set.
- **Few notifications:** only what waits for you notifies. What ends by itself, such as a release that GitHub merges on its own or a failure whose rerun passes, says nothing, and one cause notifies once. Every other change edits the message quietly. In your [quiet hours][quiet hours], everything comes silently, and what still waits comes as one message after them.
- **Nothing gets lost:** an event that fails, such as in an outage of Telegram, comes again, and a check from outside tells you once a day when the pager itself is broken. When a setting is wrong or your GitHub App lacks something that a new version reads, the chat says what.
- **Claude only proposes:** it runs in a private repository of yours with your own subscription, and nothing acts on GitHub without your press.
- **English or German,** as you set it, the notes of each release included.
- **Your agents ask you too:** a question of an agent on your PC comes with its options as buttons, and the agent reads your answer with `gh`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/how-the-pager-works.dark.svg">
  <img src="docs/images/diagrams/how-the-pager-works.svg" alt="How the pager works: GitHub sends the events of the GitHub App to the Worker on Cloudflare, signed with the secret of its webhook. The rules decide what needs the maintainer; everything else ends there. What counts becomes one message in Telegram, edited in place as it changes, with buttons. A button runs an action of the allowlist on GitHub, such as merging a green release. Drafts, fixes and free text go to the workflow of the private control repository, which runs Claude Code with the maintainer's subscription and sends its answer back, signed, as a draft, a note or a proposal that a button has to approve.">
</picture>

[How it works][how it works] has the rules, the states of the buttons and what the private repository, the control repository, sends back.

## What you need

- **GitHub:** the account whose repositories the pager watches, or [an organization][organization] in which you may register an app.
- **Telegram and Cloudflare:** an account of each. Their free plans are enough, [also for ten busy repositories][costs].
- **On your computer, for the set-up:** Git, Node 24 and [`gh`](https://cli.github.com), signed in.
- **Optional, a Claude subscription that includes Claude Code:** for the drafts, the fixes and the answers to your questions. The messages and the buttons without Claude work without it.

The pager works in any repository. A few messages, such as those of a release that is ready and of changed pictures, need more there than the app: [What a watched repository needs][watched repository] lists them.

## Set up

There is no shared app to install: everyone runs an instance of their own, so that your tokens and the events of your repositories stay yours.

Fork this repository, then let its script set everything up with you:

```sh
gh repo fork Dennis-Otto/repo-pager --clone
cd repo-pager
npm ci --ignore-scripts
node scripts/set-up.mjs
```

1. It writes your values into `wrangler.jsonc`, and makes your private control repository from [its public template](https://github.com/Dennis-Otto/repo-pager-control-template).
2. It deploys the Worker on Cloudflare, where you sign in once.
3. You make a bot with @BotFather and paste its token, and press *Start* in its chat.
4. You confirm your GitHub App on a page of GitHub, and install it on your repositories.
5. It asks the new pager how it is, and says what is still wrong. From then on, `/status` in the chat does.

It keeps what is there when you run it again, and shows no secret. [Set up][set up] has each step by hand too, with what it is for.

<!-- --8<-- [end:overview] -->

To run the Worker on your machine, at <http://localhost:8787>, with the secrets of `.dev.vars` (see `.dev.vars.example`):

```sh
npm ci --ignore-scripts
npm run dev
```

<!-- --8<-- [start:security] -->

## Security and privacy

- **Only you:** the Worker serves one chat and its one user. Every request proves first where it comes from, by the secret header of Telegram or the signature of GitHub or of the control repository.
- **Buttons, not commands:** a button runs one action of a fixed list, and only while its thing still offers it. What an issue says is data: it is shown, escaped, and never runs.
- **Least privilege:** each token of the GitHub App is made for one repository and the permissions of one call. Only three buttons act in your name, with a token of yours: ✅ **Send** on an issue or a pull request, 🤖 **Assistant again**, and 🚀 **Release** where GitHub refuses auto-merge to the app.
- **No secret in the repository or the logs:** the secrets live in Cloudflare, and the control repository holds its own.
- **Telegram can read the chat,** as it can every chat with a bot: titles of issues, the start of their texts and drafts of replies. Claude runs only in the **private** control repository, because the logs of Actions in a public one are public.

<!-- --8<-- [end:security] -->

[The security design](docs/security.md) has the threats and what counters each.

## Development

Every change goes through a pull request whose title follows [Conventional Commits](https://www.conventionalcommits.org/), with commits that are signed off (`git commit -s`) and signed (`git commit -S`). The checks of the CI run locally with

```sh
bash scripts/check.sh
```

The tests run in workerd, the runtime of Cloudflare, against a simulated Telegram and GitHub, with every line and branch covered. [CONTRIBUTING.md](CONTRIBUTING.md) explains the set-up and the rules, [the architecture](docs/architecture.md) the modules of the Worker and the path of a request through them, and [the roadmap](docs/roadmap.md) what the pager intends to do in the next twelve months, and what it won't.

How the project is kept, by the checks of others:

[![CodeQL](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Dennis-Otto/repo-pager/badge)](https://scorecard.dev/viewer/?uri=github.com/Dennis-Otto/repo-pager)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/16429/badge)](https://www.bestpractices.dev/projects/16429)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/16429/baseline)](https://www.bestpractices.dev/projects/16429)
[![REUSE](https://api.reuse.software/badge/github.com/Dennis-Otto/repo-pager)](https://api.reuse.software/info/github.com/Dennis-Otto/repo-pager)
[![issues: triaged by issue assistant](https://img.shields.io/badge/issues-triaged%20by%20issue%20assistant-blue)](https://dennis-otto.github.io/issue-assistant/)

## Releases

The release bot keeps a pull request for the next release open, with the version and the changelog from the merged pull requests. Merging it publishes the release, with its SBOM and a signed provenance, and Cloudflare deploys it, as [docs/releases.md](docs/releases.md) describes; [CHANGELOG.md](CHANGELOG.md) lists every change.

## Support and security

Questions and problems: see [SUPPORT.md](SUPPORT.md). Report vulnerabilities privately, as [SECURITY.md](SECURITY.md) describes.

## License

AGPL-3.0-or-later; see [LICENSE](LICENSE). Every file names its license in the machine-readable form of [REUSE](https://reuse.software).

<!-- The targets of the links of the part "overview", which docs/index.md includes with targets of its own. -->

[what counts]: docs/messages.md#what-counts
[how it works]: docs/how-it-works.md
[quiet hours]: docs/messages.md#quiet-hours
[organization]: docs/setup.md#repositories-of-an-organization
[costs]: docs/costs.md
[watched repository]: docs/setup.md#what-a-watched-repository-needs
[set up]: docs/setup.md
