# Repo Pager

[![CI](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Dennis-Otto/repo-pager/badge)](https://scorecard.dev/viewer/?uri=github.com/Dennis-Otto/repo-pager)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/16429/badge)](https://www.bestpractices.dev/projects/16429)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/16429/baseline)](https://www.bestpractices.dev/projects/16429)
[![REUSE](https://api.reuse.software/badge/github.com/Dennis-Otto/repo-pager)](https://api.reuse.software/info/github.com/Dennis-Otto/repo-pager)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue)](LICENSE)
[![Documentation](https://img.shields.io/badge/docs-website-526cfe?logo=materialformkdocs&logoColor=white)](https://dennis-otto.github.io/repo-pager/)
[![issues: triaged by issue assistant](https://img.shields.io/badge/issues-triaged%20by%20issue%20assistant-blue)](https://dennis-otto.github.io/issue-assistant/)
[![Sponsor](https://img.shields.io/badge/sponsor-%E2%99%A5-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Dennis-Otto)

A Telegram bot on a Cloudflare Worker that tells its maintainer only what needs them in their GitHub repositories, and acts on it with a button.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-alarm-en.dark.png">
  <img src="docs/images/screenshots/chat-alarm-en.png" alt="A message of Repo Pager in Telegram, in the topic 🚨 repo-blueprint needs you: Dennis-Otto/repo-blueprint needs you, since the release fails and Socket Security fails on main, with the buttons Rerun and Start fix, Later and Ignore">
</picture>

The documentation is on the [website](https://dennis-otto.github.io/repo-pager/). Deutsch: [README.de.md](README.de.md).

<sub>💛 If Repo Pager is useful to you, you can [support its development](https://github.com/sponsors/Dennis-Otto).</sub>

## What it does

The pager writes only when something needs its maintainer, never to say that all is well:

| What happens on GitHub | What the message offers |
| --- | --- |
| Someone other than the maintainer or a bot opens an issue or a pull request | ✍️ **Draft a reply** in the maintainer's voice, which ✅ **Send** posts exactly as shown; 🤖 **Assistant again** for an issue |
| Someone other than the maintainer or a bot comments on such an issue or pull request, reviews it or answers in the thread of a review | The same message, edited in place to name the comment or the review, and one notice in its topic for a few quick comments, which answers the message and has ⬇️ **Show** to bring it back; once its reply went, ✍️ **Draft a reply** again |
| Someone other than the maintainer or a bot pushes new commits to such a pull request, reopens it or the issue, or makes a draft ready for review | The same message, with a note such as *🔁 New commits by octocat.*, and one notice in its topic, with ⬇️ **Show**; a thing that was done, such as after your request for changes, opens again |
| Someone other than the maintainer or a bot opens a discussion or comments on one | Its draft of a reply right away, which ✅ **Send** posts as the pager's app, in the thread of the comment that it answers; ✏️ **Edit** |
| Any workflow fails on `main`, in a push, a schedule, a bot or a start by hand, and its rerun, if one comes, fails too | One message per workflow, with the jobs that failed: each run that fails again edits it, with how often and when, and a run that passes turns it ✅; 🔁 **Rerun** of the failed jobs, ✖ **Ignore**. So the mails of GitHub Actions can go off |
| A release workflow fails, or a required check of an app other than GitHub Actions fails on `main` | 🔁 **Rerun**, which runs the failed jobs of the run again, for a short outage of GitHub; 🛠 **Start fix**, whose answer proposes 🔁 Rerun with one ✅ **Confirm** when the logs show such an outage |
| A code-scanning alert of severity high or critical appears on `main` | 🛠 **Start fix** |
| Secret scanning finds a secret, or finds it in public too | An entry of the security message of the repository, next to its code scanning, with the kind of the secret and its file, never the secret |
| Someone reports a vulnerability privately, as `SECURITY.md` asks | Its severity, its link and the days by which `SECURITY.md` promises an answer, never what it says; one reminder on the day before, while still in triage |
| A release pull request is green and up to date | 🔀 **Merge**, which publishes the release |
| A pull request of the maintainer or a bot changes how something looks, as its visual check finds | One message per pull request, edited by each newer head, with how many pictures look different, and one album of the three largest changes that the eye sees: each as one photo of its changed place before and after, of the same frame, the changes framed in red. A change that nobody sees comes as one quiet line, and a bot's pull request that merges by itself keeps its pictures in its check |
| A token of yours expires in three weeks: that of Claude in the control repository, `GITHUB_USER_TOKEN` of ✅ **Send** or `PAGER_FIX_TOKEN` of 🛠 **Start fix**, or GitHub refuses `GITHUB_USER_TOKEN` | How to renew it; ✅ **Renewed** |

A message shows what its thing says, so you rarely need to open GitHub: the start of an issue, a pull request, a discussion or a comment as a folded quote, and the notes of a release, with *⚠️ Breaking changes* above them when it breaks something, so you know what 🔀 **Merge** publishes.

Every message also has ✖ **Ignore**, which ↩️ **Bring back** takes back, and all but those of a discussion and of pictures ⏰ **Later**, which brings it back after four hours. `/open` in the chat lists what still waits for you, by repository, with when ⏰ Later brings each back. Each thing gets **one message**, which the pager edits in place as the thing changes, such as *Merging… → Merged → ✅ Published*; what fails in one repository is bundled into one message, which turns green again by itself when it is fixed. Only a new thing, a new failure or security alert that joins an open bundle, a new comment on a discussion, an issue or a pull request, a review, new commits or a reopen by a contributor, the answer of a draft or a fix, and the one album of the pictures of a pull request, after a head whose change nobody saw, notifies; a burst of new entries of one bundle, such as a push that breaks a few checks, notifies once, and an entry that fails again only edits the message. Such a notice answers its thing's message and has ⬇️ **Show**, which sends that message with its buttons anew to the end of its topic, for one far above or deleted on your side. A discussion, an issue or a pull request is done by itself once you reply or review on GitHub or it closes, a discussion also once an answer is marked, and a text of ✏️ **Edit** stays your draft, whatever the control repository drafts later.

An event of GitHub that the pager fails to handle, such as in a short outage of Telegram, isn't lost: GitHub never delivers it again by itself, so the schedule has it delivered again, three attempts in all, and an event whose attempts all fail becomes one entry of the alarm of the control repository, *An event of GitHub fails: pull_request.opened*, linked to the recent deliveries on the app's Advanced page. Each signal changes nothing when it comes twice, and a late event that a newer one of its kind in the same repository has overtaken, such as a run that failed before a rerun passed, doesn't come again, so a second delivery can't bring back an older state.

A quiet day doesn't hide a pager that broke: once a day, the private control repository asks it for its health, and its run fails, which GitHub notifies by itself, when the schedule stopped running, Telegram refuses the bot or its webhook reports errors, GitHub refuses the app, or a token expires within a week, and the pager says by itself when a release of its own didn't go live on Cloudflare. The day of a token of GitHub comes from the answers of its API, so no setting names it. `/status` in the chat asks the same at once, with the step of the set-up that fixes each thing that fails, which also checks a new instance before its control repository runs.

Any other text to the bot goes to the private control repository, which answers with Claude Code and the maintainer's own subscription; reply to a message to ask about its thing. The words below a photo or a file go as a text; the pager reads text only, so a photo, a file or a voice message without words gets an answer that says so. An answer that proposes an action, such as merging the release you asked about, comes with one ✅ **Confirm** button, and nothing acts without its press. Your text gets a 👀 when it goes, a 👍 when its answer comes and a 😢 when none came, or at once, with a message that says why, when it couldn't go. Every answer, draft and fix ends with one line on its run of Claude: the model, the effort and the tokens, such as *🧮 Opus 5.5 · high · 48,213 tokens*.

Your own agents ask through the pager too, such as an orchestrator that works through the night on your PC with `gh`: a **question** comes in a topic of its own, such as *🤔 Decision: Which release goes first?*, with its two to four options as buttons, and your press saves the answer in the private control repository, where the agent reads it with `gh`, without a secret of its own. When no option fits, a text in its topic is your answer in your own words, and an agent that no longer needs an answer takes its question back, so its buttons go. The **report of a run** comes in a topic of its own as well, such as *🧾 Run: Night run*, with 🗑 Delete topic, and goes after the hours of `DONE_TOPIC_HOURS` as a done topic does. [How it works](docs/how-it-works.md#questions-and-reports-of-your-agents) has the commands.

With Telegram's threads turned on for the bot, **each thing gets a topic of its own**, such as *🚨 repo-blueprint needs you* or *📦 repo-blueprint 1.11.1*: its message with the buttons comes first, and its drafts, the answer of 🛠 **Start fix**, the prompt of ✏️ **Edit** and the answers to what you ask in it follow there. A question in the topic of a thing goes to the control repository with that thing, so *why?* is enough. A thing that is done gets ✅ in front of its topic and one button, 🗑 **Delete topic**, which deletes the topic with every message at one press; with `DONE_TOPIC_HOURS` in `wrangler.jsonc`, done topics go by themselves after so many hours, a day on the maintainer's own pager, so the list of topics shows what is open. When a thing opens again, such as an issue with a new comment, its next message opens a new topic, with the thing's own message first. A topic that you open yourself, and General, start a conversation of their own, and each answer stays in the thread of the text that it answers. Without topics, everything stays in the main view, as before; when Telegram refuses a new topic, as it did for every bot from 9 November 2026, the thing waits there and moves into a topic of its own with its next change once Telegram opens topics again.

The pager speaks English or German: `LANGUAGE` in `wrangler.jsonc` chooses, `de` for the maintainer's own pager, and English when it is empty; each moment, such as when a workflow failed, is in the time zone of `TIME_ZONE`, UTC when it is empty. Every text that it sends follows it, the buttons and `/help` included, and so do the answers of the control repository; a draft of a reply keeps the language of its issue or pull request, and what comes from GitHub, such as a title, stays as it is. The notes of a release, which the repositories write in English, come in the language of the pager: the headings at once, the items once the control repository translated them, which edits the message in place.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/how-the-pager-works.dark.svg">
  <img src="docs/images/diagrams/how-the-pager-works.svg" alt="How the pager works: GitHub sends the events of the GitHub App to the Worker on Cloudflare, signed with the secret of its webhook. The rules decide what needs the maintainer; everything else ends there. What counts becomes one message in Telegram, edited in place as it changes, with buttons. A button runs an action of the allowlist on GitHub, such as merging a green release. Drafts, fixes and free text go to the workflow of the private control repository, which runs Claude Code with the maintainer's subscription and sends its answer back, signed, as a draft, a note or a proposal that a button has to approve.">
</picture>

[How it works](docs/how-it-works.md) lists the rules, the buttons and what the control repository sends back.

## Security and privacy

- **Only the maintainer:** the Worker serves only the chat whose id `TELEGRAM_CHAT_ID` names, and only its user; every request proves where it comes from first: the secret header of Telegram, the HMAC signature of GitHub, the signature of the control repository with its time.
- **Buttons, not commands:** a button runs one action of a fixed allowlist, and only while its thing still offers it; a merge checks again that the release is green at the head that the message showed. What an issue or a pull request says is data: it is shown, escaped, and never runs.
- **Least privilege:** the GitHub App asks for what the pager uses and nothing else, and each of its tokens is made for one repository and the permissions of one call. Two things act in the maintainer's name, with their own token: a reply on an issue or a pull request that they approved with ✅ **Send**, and the issue assistant past its rule of one comment; a reply in a discussion goes as the app.
- **No secret in the repository or the logs:** the secrets live in Cloudflare, the state in Workers KV holds no secret, and the logs name the answers of the APIs, never a token or the text of an issue.
- **Telegram is not end-to-end encrypted** for chats with a bot: Telegram can read the messages, which show titles of issues and drafts of replies. Free text and drafts run only in the **private** control repository, with Claude Code and the maintainer's own subscription, because the logs of Actions in a public repository are public.

## What a watched repository needs

The pager works in any repository where its app is installed, but a few of its messages and one button follow the conventions of [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint), the template of its maintainer's repositories: its release workflows, its bots and the workflow of its [issue assistant](https://github.com/Dennis-Otto/issue-assistant). In a repository without them, those messages don't come, and everything else works as ever:

| What the pager does | What the watched repository needs |
| --- | --- |
| A contribution, its comments, reviews and new commits; a discussion; a workflow or a required check that fails on `main`; ✍️ **Draft a reply**, ✅ **Send**, 🔁 **Rerun**, 🛠 **Start fix**, ✅ **Confirm**, ⏰ **Later**, ✖ **Ignore** and ↩️ **Bring back** | Nothing but the app |
| A code-scanning alert, a secret that secret scanning found, a private vulnerability report | The features of GitHub that find them: code scanning, secret scanning and private vulnerability reporting, turned on in the settings of the repository |
| The release message with 🔀 **Merge** | [release-please](https://github.com/googleapis/release-please), whose release pull request comes from a branch `release-please--…` of the repository itself, with a title such as `chore: release 1.2.3` |
| A release that fails, as an entry of the alarm | The release workflows of the blueprint, `.github/workflows/release.yml` and `verify-release.yml`, with the build `build-release.yml`, which fails as the run of `release.yml` that calls it; a release workflow of another name pages only when it fails on `main` |
| The pictures of a pull request that changes how something looks | The visual check of the blueprint, `.github/workflows/visual.yml`, whose artifact holds each picture that looks different, before and after |
| A failure of a bot that the pager missed, and *🖼 Upload the new social preview* | The bot-health bot of the blueprint, whose issues carry the label `bot-failure`; without it, a bot that fails on `main` still pages as a workflow that fails there |
| 🤖 **Assistant again** on an issue | The workflow `.github/workflows/issue-assistant.yml` of the issue assistant, which takes the input `override`; without it, the button answers that the repository has no issue assistant, and nothing starts |

## Set up

Repo Pager is self-hosted: everyone who uses it runs an instance of their own, with their own bot, Worker, GitHub App and private control repository. There is no shared app to install, so that your tokens and the events of your repositories stay yours, and each pager serves the one chat of its maintainer; `wrangler.jsonc` holds the values of an instance, which your copy sets for yours. It watches the repositories of your personal account, and those of an organization once `OWNERS` names it and the app is installed there, as [Repositories of an organization](docs/setup.md#repositories-of-an-organization) describes.

The pager runs on the free plans of Cloudflare and Telegram, and stays below a third of each daily limit of Cloudflare on a day of 11,746 runs of GitHub Actions, as [Costs](docs/costs.md) shows. [Set up](docs/setup.md) walks through each step in its order: your copy of this repository, the bot at @BotFather, the Worker on Cloudflare, the GitHub App from its manifest, the secrets, the webhook of Telegram and your private control repository, which you make from [its public template](https://github.com/Dennis-Otto/repo-pager-control-template), whose README describes its jobs. To run it on your machine, at <http://localhost:8787>, with the secrets of `.dev.vars` (see `.dev.vars.example`):

```sh
npm ci --ignore-scripts
npm run dev
```

## Development

Every change goes through a pull request whose title follows [Conventional Commits](https://www.conventionalcommits.org/), with commits that are signed off (`git commit -s`) and signed (`git commit -S`). The checks of the CI run locally with

```sh
bash scripts/check.sh
```

The tests run in workerd, the runtime of Cloudflare, against a simulated Telegram and GitHub, with every line and branch covered. [CONTRIBUTING.md](CONTRIBUTING.md) explains the set-up and the rules, [the architecture](docs/architecture.md) the modules of the Worker and the path of a request through them, and [the roadmap](docs/roadmap.md) what the pager intends to do in the next twelve months, and what it won't.

## Releases

The release bot keeps a pull request for the next release open, with the version and the changelog from the merged pull requests. Merging it publishes the release, with its SBOM and a signed provenance, and Cloudflare deploys it, as [docs/releases.md](docs/releases.md) describes; [CHANGELOG.md](CHANGELOG.md) lists every change.

## Support and security

Questions and problems: see [SUPPORT.md](SUPPORT.md). Report vulnerabilities privately, as [SECURITY.md](SECURITY.md) describes.

## License

AGPL-3.0-or-later; see [LICENSE](LICENSE). Every file names its license in the machine-readable form of [REUSE](https://reuse.software).
