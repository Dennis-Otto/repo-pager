# When something breaks

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

What the pager does when an event, a token, a setting or the pager itself fails, and how you hear of it.

**On this page:** [When an event fails](#when-an-event-fails) · [When the pager breaks](#when-the-pager-breaks)

## When an event fails

GitHub never delivers an event of a webhook again by itself. When handling one fails, such as when Telegram answers `429` or a `5xx`, or GitHub a `5xx` while the pager reads a pull request, the pager answers `500`, and the schedule takes it from there, in `src/deliveries.ts`:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/when-an-event-fails.dark.svg">
  <img src="images/diagrams/when-an-event-fails.svg" alt="When an event of GitHub fails: GitHub delivers an event to the pager, and handling it fails, such as in an outage of Telegram, so the pager answers 500, or no answer comes in time. GitHub never delivers it again by itself. Every 15 minutes, the schedule reads the deliveries of the app's webhook of the last three hours, and has GitHub deliver the event again, up to three attempts in all and ten events per run. An attempt that passes ends it, and since each signal changes nothing when it comes twice, a redelivery is safe. When the third attempt fails as well, the alarm of the control repository gets one entry, An event of GitHub fails, linked to the recent deliveries on the app's Advanced page. The maintainer can deliver it again there, and an attempt that passes takes the entry out.">
</picture>

- **Each run reads the deliveries of the app's webhook** of the last three hours, newest first, with `GET /app/hook/deliveries`, 100 per page, on two lists, since a busy fleet brings more than one run can read: hundreds of workflow runs in a quarter of an hour, each with deliveries of its own.
    - First the failures, `status=failure`, three pages at most, which reach back hours also on a busy day; then the deliveries of every outcome only back to the newest that the run before read, twenty pages at most, which bring the answers that didn't come in time, which the list of the failures leaves out, and the attempts that passed.
    - What the next runs need of these, the answers that didn't come in time, the attempts asked for again that passed and the newest event that passed of each kind and repository, the run keeps for three hours in the storage of the Durable Object.
    - When the pages end before they reach three hours, or the run before, the log of the Worker says so, with how far they reached. The attempts of an event share its `guid`, and each has an id of its own.
- **An event whose newest attempt failed comes again:** a `5xx` of the pager, or `0`, when no answer came within the ten seconds of GitHub. A `2xx` passed, and a `4xx` is a refusal of the pager, such as of a wrong signature, which it would refuse again. The schedule asks with `POST /app/hook/deliveries/{id}/attempts`, the oldest first, for ten events per run at most and three attempts per event, its first delivery included. It counts only an event whose first delivery it read, so that it knows all its attempts: an event older than three hours gets no more.
- **A second delivery is safe:** each signal leaves the same state when it comes twice, as `test/deliveries.test.ts` checks for every kind of signal.
    - A contribution that is shown already, the same discussion or comment, the same entry of a bundle, a release at the same head and the pictures of the same head change nothing the second time, and no message goes.
    - A notice below a message that fails, such as when Telegram answers `429` to a new comment, a new entry of a bundle or a push to a pull request, takes back what its signal saved: the thing forgets the comment, the entry or the activity, so that the next delivery finds it new and sends the notice.
- **A late event that a newer one overtook doesn't come again:** a redelivery comes up to 45 minutes late, and its signal would trust a payload that may be stale by then, such as a run that failed before a rerun passed, which would open the alarm again, or a release at a head that has moved since.
    - So an event of a run or a check, an alert of code scanning, an issue, a pull request, a discussion or a release doesn't come again once a newer event of the same kind in the same repository passed, which the list shows by its `event` and `repository_id`; the newer one stands, as before the pager asked for any event again.
    - A comment adds to its thing and overtakes nothing, so it always comes again, and so do a vulnerability report, which a second copy shows once and none would miss, and an alert of secret scanning: one push brings one event per alert, a leak missed is worse than a late copy, and the time of a resolution keeps a late copy out ([A vulnerability report and a leaked secret](releases-and-failures.md#a-vulnerability-report-and-a-leaked-secret)).
    - A check suite overtakes nothing either: a newer one of the repository is mostly the suite of another run, and the pager reads the current state of the run of a suite when it comes, so a late copy brings back nothing old, and a failure on `main` whose delivery failed still pages.
    - The opening of an issue, a pull request or a discussion is never overtaken: the newer event of its repository is mostly another's, or the label that a bot put on it a minute later, and nobody would hear of who waits for an answer. When it comes more than five minutes late, the pager asks GitHub how the issue or the pull request is now: one that was closed, deleted or moved in the meantime shows nothing, any other shows with the title and the text that it has by then. Of a discussion it asks whether it was closed or answered.
    - The rule is coarse: a newer event of another check or another pull request of the repository counts as well, and the failed one is then left out, as it was before. An app that still sends the events of runs and jobs has them answered in the Worker, which takes nothing else.
- **A burst of messages waits a little:** when Telegram answers `429` and asks to wait three seconds at most (`retry_after`), the call waits and tries once more, which keeps a burst of events, also of those that come again, within the limit of the chat.
- **No call waits forever:** the pager handles one change after the other, so a call to Telegram or GitHub that hangs would hold every event, every press of a button and the schedule behind it. Each call ends after five seconds, with the reading of its answer, and the download of an artifact after twenty (`src/deadlines.ts`). A call that ends there is an error of its API like a `5xx`: the event answers `500` and comes again, and a button answers *⏳ GitHub gave no answer in time*.
- **An event whose third attempt fails** is an entry of the alarm of the control repository, the pager's own: *🚨 An event of GitHub fails: pull_request.opened*, linked to the Advanced page of the app, where GitHub shows each delivery with the answer of the pager and offers **Redeliver**.
    - It comes once, by the `guid` of the event, and an attempt that passes later, such as one asked for there, takes it out, which turns the alarm green when it was the last entry. An entry that the alarm shows already, also one that was ignored, stays as it is.
    - An alarm with only such entries offers no 🛠 Start fix, since Claude sees neither the deliveries nor the logs of the Worker.
- **Within the free plan:** a request of a Worker makes 50 calls to the network at most.
    - The deliveries come last in a run and count the calls of the steps before them: the pages of the failures and the redeliveries take what is left, and the pages of every outcome leave the calls of ten redeliveries and one change of the alarm, so that what they can't read waits for the next run; a run without room for a single one of them sees no pass since the run before, so it has nothing delivered again and leaves the alarm as it is, and the next run decides.
    - Each change of the alarm needs room for fourteen calls; what doesn't fit comes in the next run. The pager writes nothing to Workers KV for the attempts, since the list of the deliveries counts them, and it signs one JWT of the app for all the calls of seven minutes.

This needs no permission of the app and no secret: the JWT of the app reads and asks for the deliveries of its own webhook.

## When the pager breaks

The pager writes only when something needs its maintainer, so a quiet day looks the same whether all is well or the pager is dead: a token of the bot that Telegram no longer takes, a webhook that stopped delivering, a schedule that no longer runs, a key of the app that GitHub refuses, or a token of the maintainer that expired.

Two things tell the maintainer before that: the reminders of the tokens that expire, and a check of the pager's health once a day, from the control repository, whose failure opens an issue there. The issue mentions the maintainer, so GitHub tells of it also when the mails of GitHub Actions are off ([Set up](setup.md#later-on)) and when Telegram or the Worker is what broke. While Telegram takes the bot, the chat says it as well.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/when-the-pager-breaks.dark.svg">
  <img src="images/diagrams/when-the-pager-breaks.svg" alt="When the pager breaks: Once a day, the workflow Health of the private control repository sends the pager the signed body health. The pager answers with when its schedule last ran, whether Telegram takes the token of the bot and delivers to its webhook, whether GitHub takes the key of the app, and when the tokens expire, without a secret. When all is well, the run passes and nothing is said. When something is wrong, or the pager doesn't answer, the run fails with an error that names it, and opens an issue in the control repository that mentions the maintainer, also when Telegram or the Worker is what broke; the next run that passes closes it. Besides, the schedule reads the day of GITHUB_USER_TOKEN from GitHub once a day, and three weeks before a token expires a reminder comes in a topic of its own, with how to renew it.">
</picture>

### The tokens that expire

- **`CLAUDE_CODE_OAUTH_TOKEN` of the control repository**
    - *Used by:* every job of Claude
    - *Its day comes from:* `CLAUDE_TOKEN_EXPIRES` in `wrangler.jsonc`
    - *Renew it:* `claude setup-token`, `gh secret set CLAUDE_CODE_OAUTH_TOKEN`, and the new day in `wrangler.jsonc`
- **`GITHUB_USER_TOKEN` of the Worker**
    - *Used by:* ✅ Send on an issue or a pull request, 🤖 Assistant again
    - *Its day comes from:* the header `github-authentication-token-expiration` of GitHub, which the schedule reads once a day
    - *Renew it:* regenerate it on GitHub, then `npx wrangler secret put GITHUB_USER_TOKEN`
- **`PAGER_FIX_TOKEN` of the control repository**
    - *Used by:* the pull request of 🛠 Start fix
    - *Its day comes from:* `tokens.fix`, which the check *Health* of the control repository reads from the same header once a day
    - *Renew it:* regenerate it on GitHub, then `gh secret set PAGER_FIX_TOKEN`

- **Three weeks before a token's day,** a 🔔 reminder comes in a topic of its own, such as *🔔 GitHub token of the pager*, with the day and how to renew the token; ⏰ Later puts it aside, and when it comes back, it says how many days are left then.
    - It closes by itself, without a page, once the token has a new day or is no longer watched, with the next run of the schedule that sees it, and says so; ✅ Renewed closes it before.
    - It comes once per token and day, so a renewed token with a new day reminds again three weeks before that day, and once more on the day itself, as a new message that notifies and says that the token has expired: whether the first is still open, put aside by ⏰ Later, or closed by ✅ Renewed while GitHub still names the same day.
    - The day of the token of Claude is only what you wrote into `CLAUDE_TOKEN_EXPIRES`, so there ✅ Renewed is the last word: nothing more comes for that day, and the message reminds you to write the new one, without which the pager can't remind you next year.
    - A day that the calendar doesn't have, such as `2027-02-30`, counts as the last one of its month, and `/status` says so.
    - A token without a day, or a header that the pager can't read, reminds of nothing.
- **Once a day,** by the day in UTC, the schedule asks GitHub about `GITHUB_USER_TOKEN` with `GET /rate_limit`, which counts against no limit of the API, and reads the header of its answer: a fine-grained token expires after 30 days unless its maintainer chose another day. A new token is asked about at once, which the pager tells by a short hash of it in the storage of the Durable Object; the token itself is kept nowhere but in the secrets of Cloudflare. When GitHub fails to answer, the log says so and the next run asks again.
- **A token that GitHub refuses** with `401`, because it expired or was revoked, gets a reminder of its own, once until GitHub takes it again, which closes it. It takes the place of the reminder of the token's day, if that is still open. ✅ Send, 🤖 Assistant again and a 🚀 Release that the pager carries then answer *GitHub refuses GITHUB_USER_TOKEN: it expired or was revoked*, instead of a bare refusal.

### What the GitHub App lacks

A release of the pager can read an event or use a permission that the GitHub App of an instance doesn't have yet. GitHub then sends nothing and refuses nothing, so the pager would only be quiet. So it compares the app with [`github-app.json`](https://github.com/Dennis-Otto/repo-pager/blob/main/github-app.json), its manifest, itself (`src/app.ts`):

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-app-en.dark.png">
  <img src="images/screenshots/chat-app-en.png" alt="The reminder in the topic 🔔 GitHub App of the pager: GitHub keeps something from the pager, so what depends on it never comes. The app isn't subscribed to the event Repository advisory. Six steps say how to add it: open the page of the app, set the permission Repository security advisories, tick the event, set the permission anew when the list doesn't have the event, save, and leave it when that doesn't help. The buttons are Done and Later">
</picture>

- **When:** with the first run of the schedule after a new version and of each day in UTC, with two calls of GitHub, `GET /app` and `GET /app/installations`; and whenever `/status` asks.
- **What it names:** each permission that the app lacks or has only to read, each event that it isn't subscribed to, and each account that hasn't accepted a permission yet or where the app is suspended, with the page of GitHub that fixes it. An installation of a stranger on a public app counts for nothing.
- **How an event comes back:** the page of the app lists an event only once the app has the permission that it needs, which [`github-app-events.json`](https://github.com/Dennis-Otto/repo-pager/blob/main/github-app-events.json) names for each. So the reminder and `/status` say, one step a line, which permission has to stand there first, what to do when the list still doesn't have the event, and what comes at most by mail from GitHub without it.
- **As a reminder,** once: *🔔 GitHub App of the pager*, in a topic of its own, with ✅ Done and ⏰ Later. While it is open, the schedule looks again each hour, edits it in place when a part of it is there, and ends it by itself once nothing is missing.
- **Put aside with ✅ Done,** nothing that it named reminds again, whatever a new version of the pager, a deleted topic or the time that passed: only something else that is missing does, or what was there in between. The storage of the Durable Object keeps that list, and `/status` goes on naming what is missing, with a line that you put it aside.

An event more than the manifest names, such as *Check run*, is no mistake and is not named.

### A setting that is missing or wrong

Without a secret, or with a variable of `wrangler.jsonc` that it can't take, such as `LATER_HOURS` of `four`, the pager serves nothing, since it would act on a guess: it answers `503`, and the events of GitHub of the last three hours come again once the setting is right ([When an event fails](#when-an-event-fails)). As long as the token of the bot and the chat id are there, it says so in the chat (`src/wrong-settings.ts`):

- **The next run of the schedule** sends one message, *🛑 The pager stands still*, with each setting by its name and what it takes, never its value. It is edited in place as the list changes, and turns ✅ with the first run whose settings are right.
- **A text to the bot,** such as `/status`, gets the same list as its answer, and a press of a button an alert that names the way to it, once the secret of the webhook is there as well.

### The health of the pager

The workflow *Health* of the control repository runs once a day and by hand, with `permissions: {}` at the top and only what its checkout and its issue need, `contents: read` and `issues: write`, and sends `{"type": "health"}` to `/control`, signed as every answer of the control repository. The pager answers with JSON that names no secret:

```json
{
  "version": "1.2.3",
  "release": null,
  "schedule": "2026-11-08T06:45:00.000Z",
  "failure": null,
  "limit": null,
  "telegram": {
    "ok": true,
    "webhook": true,
    "pending": 0,
    "lastError": {"at": "2026-11-07T21:12:03.000Z", "message": "Wrong response from the webhook: 502 Bad Gateway"}
  },
  "github": {"ok": true},
  "tokens": {
    "claude": {"expires": "2027-10-07"},
    "user": {"expires": "2026-12-03"},
    "fix": {"expires": "2026-12-04"}
  }
}
```

- `version` is the version of the pager that runs, from `package.json`, which the release raises in the commit that Workers Builds deploys.
- `release` is the release of the pager's own repository, the one that `package.json` names, that the Worker doesn't run yet: `version` and `at`, when GitHub published it; `null` when the Worker runs the latest release that it heard of. The pager hears of the release through the event `release`, as for the message of any release, when its app is installed on its own repository. When the release didn't go live 30 minutes after it, the schedule says so once, in a message of its own: a build of Workers Builds that only uploaded the release, or one that never started, shows nowhere else. A Worker of that release or a newer one takes it back.
- `schedule` is when the schedule last ran to its end, which it notes in the storage of the Durable Object, or `null` when it never did. A run in which a thing failed doesn't come to its end, so a thing that keeps failing makes the schedule older than an hour.
- `failure` is the last thing that failed in a run of the schedule, or `null` when none ever did: `at`, when; `what`, the step and the thing by its id, such as `the things that come back, thing i3f0c9a1b2d4e5f6`; and `error`, the answer of Telegram or GitHub, such as `Telegram sendMessage: Bad Request: message is too long`. One after `schedule` is what the runs since haven't got past.
- `limit` is the last daily limit of the free plan of Cloudflare that the pager used up, or `null` when it never did: `limit`, which, such as `kvWrites`, and `at`, when ([Costs](costs.md)).
- `telegram` says whether Telegram takes the token of the bot, with `getMe`, whether it may write into your chat, with `sendChatAction`, which shows *typing* there for a moment and fails once you blocked the bot, and from `getWebhookInfo` whether a webhook is set, how many updates still wait for it, and its last error, if Telegram keeps one. A refusal is `{"ok": false, "error": "Telegram getMe: Unauthorized"}`.
- `github` says whether GitHub takes the key of the app, with `GET /app` and the JWT of the app; a refusal names GitHub's answer. When the app or an installation lacks something of `github-app.json`, `missing` names it: `permissions` and `events` of the app, the `url` of the page that adds them, and `installations`, each with its `account`, its `url`, `suspended` and its `permissions` ([above](#what-the-github-app-lacks)).
- `tokens` names what the pager knows of each token: its day, `null` for none, and for `user` also `refused`, the day since which GitHub refuses it. A token that the pager knows nothing of yet is left out.

The run fails, with an `::error::` that names what is wrong, when the pager doesn't answer, the schedule is older than an hour, Telegram refuses the bot, no webhook is set or it reported an error in the last day, GitHub refuses the app, or a token expires within a week or is refused.

A failed run opens one issue in the control repository, *The health check of the pager fails*, which names what is wrong and mentions the maintainer, each further failure adds a comment, and the next run that passes closes it. While Telegram takes the bot, the pager says the same in the chat.

The check takes about a minute of the private repository's Actions minutes a day, one more on a day that fails, and no secret beyond the one that signs its answers and `PAGER_FIX_TOKEN`, whose day it reads.

### /status in the chat

`/status` asks the pager the same at once, from the chat: `src/status.ts` calls the same `health()` and words its answer in the language of the pager, one line each, ✅ for what works, ⚠️ for what fails and ℹ️ for what is missing but optional, with a link to the step of [Set up](setup.md) that fixes it.

It says which version runs, and a release of the pager that is on its way through Workers Builds or, after 30 minutes, didn't go live; when the schedule last ran to its end, the last failure of a run that the runs since haven't got past, whether Telegram takes the bot and a webhook is set, and an error of the webhook in the last day; for a week, the last daily limit of the free plan of Cloudflare that was used up; whether GitHub takes the key of the app, what the app [lacks](#what-the-github-app-lacks), and whether it is installed on `CONTROL_REPOSITORY`, as free text needs; whether `GITHUB_USER_TOKEN` is set, and the days until each token expires, with ⚠️ from three weeks before, when its reminder comes.

The bounds are those of the check *Health*: a schedule older than an hour and a webhook error of the last day. It is read-only, sends nothing to the control repository and names no secret, and the answer goes into the thread that the question came from.

It serves two people: someone who sets up an instance, whose control repository comes only in step 7, and who learns at step 6 whether the key of the app, its installation and the webhook work; and the maintainer who wonders why the pager is quiet. It is an answer to a question, not a message that all is well, which [decision 0013](decisions/0013-the-control-repository-checks-the-health-of-the-pager-once-a-day.md) turned down: a pager that is dead can't answer, so the check from outside stays what catches it.
