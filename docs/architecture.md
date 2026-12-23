# Architecture

[← README](https://github.com/Dennis-Otto/repo-pager) · [How it works](how-it-works.md) · [Security design](security.md) · [Roadmap](roadmap.md)

How the pager is built: the services around it, the modules of the Worker in `src/`, the path of a request through them and the decisions behind it. [How it works](how-it-works.md) says what the pager does; this page says where in the code it happens.

## Around the Worker

- **Telegram** sends the updates of the bot to `/telegram`, with the secret header of `setWebhook`. The Worker sends, edits and reacts to the messages of the one chat of the maintainer through the Bot API.
- **The GitHub App** sends its events to `/github`, signed with the secret of its webhook. The Worker calls the REST API and, for a reply in a discussion, the GraphQL API, with a token for one repository and the permissions of one call.
- **The private control repository** runs its workflow when the Worker sends it a `repository_dispatch` for a draft, a fix or a free text, and sends its answer to `/control`, signed with `CONTROL_SECRET` over the time and the body.
- **Cloudflare** runs the Worker on workerd, keeps the state in Workers KV (the binding `PAGER`), runs every change in the Durable Object `Serial` (the binding `SERIAL`) and starts the schedule every 15 minutes. Workers Builds deploys the commit that a release tags; a copy of the pager deploys every push to its own `main` ([decision 0024](decisions/0024-a-copy-of-the-pager-deploys-every-push-to-its-main.md)).

The Worker has no dependency at run time: it uses only the Web APIs of workerd, such as `fetch`, the Web Crypto and the streams that inflate an artifact. The packages of `package.json` are the tools that build, check and test it.

## The path of a request

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-path-of-a-request.dark.svg">
  <img src="images/diagrams/the-path-of-a-request.svg" alt="The path of a request through the Worker: Telegram calls the Worker at /telegram with a button or a text of the maintainer, the GitHub App at /github with an event, and the control repository at /control with an answer. src/index.ts turns away every other path and method. routes.ts checks in the Worker itself where a request comes from, by the secret header of Telegram or the signature of GitHub or of the control repository, and refuses it without a change otherwise. An event of GitHub then meets the rules of rules.ts, still in the Worker, and one that means nothing is answered there, without Workers KV and without the Durable Object. The rest goes to Serial, the one Durable Object of src/serial.ts, which runs one change at a time, as it does with the run of the schedule every 15 minutes. updates.ts, rules.ts, control.ts and schedule.ts decide what it means, and pager.ts and actions.ts apply it: the state of the things in Workers KV, through store.ts, one message per thing in Telegram, through render.ts, texts.ts and telegram.ts, and the action of a button on GitHub, through github.ts.">
</picture>

A request reaches the code of the pager only on one of its three routes and with `POST`; `src/index.ts` answers everything else itself, and `GET /` with `ok` for a check of its health.

Each request is checked in the Worker itself before it takes its turn: its headers first, before its body is read, then the body, whole, of at most 25 MiB from GitHub and 1 MiB from Telegram or the control repository, within ten seconds, then the signature.

An event of GitHub also meets the rules there, and one that means nothing, such as a run that skipped its jobs or a comment of a bot, is answered at once, without a read of Workers KV and without a request of the Durable Object, each of which counts against a daily limit of the free plan ([Costs](costs.md)).

The rest goes to the one Durable Object, which runs one change after the other under one lock, so a button pressed twice and two checks that fail at the same moment each see what the change before them wrote.

An update of Telegram that fails is logged and answered with `200`, so that Telegram doesn't send it again and a button doesn't act twice; an event of GitHub that fails is answered with `500`, and the schedule has GitHub deliver it again, three attempts in all, since GitHub never does it by itself, as [When an event fails](when-something-breaks.md#when-an-event-fails) describes.

## The modules

- `index.ts`: The handlers of the Worker: the three routes, the methods, the settings that have to be there, the events of GitHub that mean nothing, answered without the Durable Object, and the schedule.
- `serial.ts`: The one Durable Object, which runs every request that changes something and every run of the schedule one after another: Workers KV has no compare-and-swap.
- `routes.ts`, `body.ts`: The check of the origin of each request in the Worker itself, with the limit and the deadline of its body, and which module serves it; `screen()` reads an event of GitHub there, and `admit()` lets the requests of Telegram and of the control repository through.
- `limits.ts`, `due.ts`: The daily limits of the free plan of Cloudflare, the message when one is used up, and the note of when the schedule next has something to do, so that a quiet run reads nothing of Workers KV ([Costs](costs.md)).
- `context.ts`: The settings, the state, the APIs and the texts of a request or a run of the schedule, which the tests make with a simulated network and clock, and the count of its calls to the network.
- `settings.ts`, `wrong-settings.ts`: The variables of `wrangler.jsonc` and the secrets, which of them are missing or wrong, and the message that says so while the pager serves nothing.
- `updates.ts`: A pressed button or a text of the maintainer; only the chat of `TELEGRAM_CHAT_ID` and its user are served.
- `rules.ts`, `rules-contributions.ts`, `rules-runs.ts`: What counts: the one place that decides which event of GitHub needs the maintainer, and as what, with the rules of what other people do and of what runs in files of their own. [What counts](messages.md#what-counts) lists the same rules in words.
- `signals.ts`: What the rules read of an event of GitHub, and what they make of it: a signal.
- `content.ts`: What a thing says: the start of an issue, a pull request, a discussion or a comment for its quote, and the notes of a release, read as plain text.
- `control.ts`, `control-body.ts`: The form of each body of the control repository, and its answers of the control repository: a draft, a note, a proposal of one action of the allowlist, or the end of a job that failed.
- `waiting.ts`: The jobs of the control repository that wait for a runner of GitHub, at which the pager looks by the alarm of its Durable Object.
- `schedule.ts`: The run every 15 minutes: what ⏰ Later put aside, a job or a text whose answer didn't come in time, the reminder of a vulnerability report that still waits in triage, and the topics of done things whose hours are over.
- `workflows.ts`: A workflow that fails on `main`: each run of it that failed, passed or was cancelled, and, from the schedule, whether the rerun of its first attempt helped.
- `patience.ts`: What mostly ends by itself and waits a moment before it notifies: the first attempt of a release that failed, and a release that goes out by itself or may be wanted at once.
- `together.ts`: Workflows that fail for one reason, of which only the first notifies.
- `broken.ts`: What broke a workflow: the first error of its job that says more than an exit code.
- `tokens.ts`: The days on which the three tokens of the maintainer expire, and their reminders.
- `app.ts`: What the GitHub App and its installations lack of `github-app.json`, for `/status`, the health and a reminder, with the permission that each event needs from `github-app-events.json`, and what the maintainer put aside of it.
- `sweep.ts`: The one sweep of the topics that were done before `DONE_TOPIC_HOURS` came.
- `advisories.ts`: A private vulnerability report, and its reminder on the day before its acknowledgement is due, which reads only the state of the advisory.
- `deliveries.ts`: The events of GitHub that failed, which the schedule has GitHub deliver again, three attempts in all, within the 50 calls of a request; an event whose attempts all failed is an entry of the alarm of the control repository.
- `pager.ts`: What a signal does to the things: one message per thing, edited in place, and a new message, which notifies, only when something new needs the maintainer. Which module takes which signal, `apply()` says.
- `contributions.ts`: An issue, a pull request or a discussion of someone else, with its comments, its draft and its end.
- `bundles.ts`: The entries of the alarm and of the security message of a repository.
- `visual.ts`: The message of the pictures of a visual change, and its one album.
- `releases.ts`, `release-stops.ts`, `release-ends.ts`: A release pull request as each of its events leaves it: whether it waits until somebody wants it, is on its way or is ready to merge, which check stops it, and how it ends.
- `wanted.ts`: 🚀 Release and ✋ Hold back: GitHub's auto-merge, or the pager itself where GitHub refuses that to the app.
- `buttons.ts`: The allowlist: which buttons each kind of thing offers in each of its states.
- `actions.ts`: What each button of the allowlist does; it checks again what it acts on, such as the head of a release pull request.
- `later.ts`: When ⏰ Later brings a thing back: after its hours, in the morning or in a week.
- `topics.ts`: One topic of the chat per thing, opened, renamed and marked ✅ when its thing is done.
- `pictures.ts`, `zip.ts`: The pictures of a visual change from the artifacts of its check, and a reader of ZIP files that checks every length and refuses what it doesn't know.
- `translations.ts`: The notes of a release in the language of the pager: its headings from the catalog, its items from the control repository, each line checked.
- `health.ts`, `status.ts`: The health of the pager, which the control repository asks for once a day, and the same in words for `/status`.
- `version.ts`: The version that runs, and the release of the pager that didn't go live yet.
- `open.ts`: The answer to `/open`: each thing that still waits for the maintainer; and, after the quiet hours, those that came in them.
- `named.ts`: The contribution that a text from General names, such as `paperless-sync#724`.
- `release-list.ts`: The answer to `/releases`: every release that could go out, of every repository that the pager serves, and what its buttons do.
- `weekly.ts`: The message each Monday with what waits for longer than `WAITING_DAYS`.
- `clear.ts`: The answer to `/clear` and its button, which deletes the topics of everything that is done.
- `commands.ts`: The commands in the menu of Telegram, which the schedule registers.
- `quiet-hours.ts`: The hours of `QUIET_HOURS`, in which every message comes silently, and the note of what came in them.
- `usage.ts`: The line under an answer of Claude that names the models, the effort and the tokens of its run.
- `render.ts`: The text of each message in the HTML of Telegram, with everything from GitHub escaped.
- `texts.ts`, `texts-en.ts`, `texts-de.ts`: The catalog of every text, in English and in German, and how a text takes its values, its times and its numbers.
- `telegram.ts`: The Bot API of Telegram, whose address holds the token of the bot, so no error and no log names it.
- `github.ts`, `github-answers.ts`, `github-errors.ts`: The REST and GraphQL APIs of GitHub, with the tokens of the app, each made for one repository and the permissions of one call, what the pager reads of their answers, and what a refusal is.
- `app-key.ts`: The private key of the GitHub App, and the JWT with which the app signs in.
- `deadlines.ts`: How long a call to the network may take, so that one that hangs holds nothing behind it.
- `store.ts`, `things.ts`: The records of the things in Workers KV: as little as possible, nothing secret, and a closed thing expires after 30 days; and what each kind of thing is, with its states.
- `crypto.ts`: The signatures of GitHub and of the control repository, the secret header of Telegram, compared in constant time, and the short ids of the things, with Web Crypto.

Only `telegram.ts`, `github.ts` and `store.ts` talk to the services, and `context.ts` gives them their network, their store and their clock. So a test replaces those three in one place and runs every other module as it runs on Cloudflare.

## Design decisions

The [decisions](decisions/README.md) record each choice that shapes the pager, with its reasons and what it costs:

- **Buttons of an allowlist act, and Claude only proposes** ([0002](decisions/0002-buttons-of-an-allowlist-act-and-claude-only-proposes.md)): nothing that an issue, a pull request or an answer of Claude says runs; an action needs a button that its thing still offers.
- **The control repository answers the Worker** ([0003](decisions/0003-the-control-repository-answers-the-worker.md)): Claude Code runs in a private repository with the maintainer's subscription, and its answer comes back signed.
- **One language per pager, from a catalog** ([0004](decisions/0004-one-language-per-pager-from-a-catalog.md)), and **one topic per thing, kept when it is done** ([0005](decisions/0005-one-topic-per-thing-kept-when-done.md)).
- **A discussion gets its draft at once, and its reply comes from the app** ([0006](decisions/0006-a-discussion-gets-its-draft-at-once-and-the-reply-of-the-app.md)).
- **The pictures of a visual change come from the artifacts of its check** ([0007](decisions/0007-the-pictures-of-a-visual-change-come-from-the-artifacts-of-its-check.md)), **and their album shows the changed pixels first** ([0016](decisions/0016-the-album-of-a-visual-change-shows-the-changed-pixels-first.md)), **one comparison per picture, of one frame** ([0027](decisions/0027-the-album-of-a-visual-change-shows-one-comparison-per-picture.md)), **one message per pull request, with the few changes that the eye sees** ([0029](decisions/0029-a-visual-change-sends-one-message-per-pull-request-with-the-few-changes-that-the-eye-sees.md)), and **an agent reads its answer from a branch of the control repository** ([0008](decisions/0008-an-agent-reads-its-answer-from-a-branch-of-the-control-repository.md)).

## Tests

The tests in `test/` run in workerd, the runtime of Cloudflare, through the Vitest plugin of Cloudflare, against a simulated Telegram and GitHub and a clock of their own (`test/helpers.ts`). They cover every line, branch, function and statement of `src/`, which `vitest.config.ts` requires; property tests with fast-check feed random input to the rules, to the escaping of every text and to the parsers of what comes in, such as the data of a button. `bash scripts/check.sh` runs them with the compiler in strict mode, Biome and the other checks of the CI, as [CONTRIBUTING.md](https://github.com/Dennis-Otto/repo-pager/blob/main/CONTRIBUTING.md) describes.
