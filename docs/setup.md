# Set up

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

Repo Pager is self-hosted: you run an instance of your own, with your own bot of Telegram, your own Worker on Cloudflare, your own GitHub App, a few secrets and your own private control repository. It takes about a quarter of an hour with a script that asks you for what it needs, or half an hour by hand, on the free plans of Cloudflare and Telegram.

**You need:**

- an account on GitHub, on Cloudflare and in Telegram;
- Git, Node 24 and [`gh`](https://cli.github.com), signed in with `gh auth login`, on your computer;
- a Claude subscription that includes Claude Code, and its command line `claude`, for the drafts, the fixes and the answers to your questions. Without them, the script leaves Claude out, and by hand you set only `PAGER_URL` in step 7: the messages, 🔀 Merge, 🔁 Rerun, ⏰ Later and ✖ Ignore work all the same, and so does the daily check of the pager's health.

The secrets of the Worker live in Cloudflare alone, and those of your control repository in that private repository on GitHub.

**On this page:** [The quick way](#the-quick-way) · [By hand](#by-hand) · [Why there is no shared app](#why-there-is-no-shared-app) · [Your copy](#your-copy) · [1. The bot of Telegram](#1-the-bot-of-telegram) · [2. The Worker on Cloudflare](#2-the-worker-on-cloudflare) · [3. The secrets of the Worker](#3-the-secrets-of-the-worker) · [4. The GitHub App](#4-the-github-app) · [5. The webhook of Telegram](#5-the-webhook-of-telegram) · [6. Try it](#6-try-it) · [7. The control repository](#7-the-control-repository) · [Later on](#later-on) · [Keep your copy current](#keep-your-copy-current)

## The quick way

One script does the steps of this page with you, from a copy of this repository to a pager that answers `/status`. Make your copy, a fork as here or a repository of your own, and run the script in its checkout, in any shell:

```sh
gh repo fork Dennis-Otto/repo-pager --clone
cd repo-pager
npm ci --ignore-scripts
node scripts/set-up.mjs
```

It asks for the few things that only you know, one after the other: the name of your Worker, your time zone and your [quiet hours](messages.md#quiet-hours), the token of the bot from @BotFather. With them, it

- writes your values into `wrangler.jsonc`, and makes your private control repository from its template;
- deploys the Worker, for which Wrangler has you sign in to Cloudflare in the browser;
- finds your chat id by itself, once you press **Start** in the chat with your bot, and sets the webhook of the bot;
- makes the random secrets and stores each secret in Cloudflare and in the control repository, never in a file, in the history of your shell or on the screen;
- registers the GitHub App, which you confirm on a page of GitHub and then install;
- offers what is optional, your token for ✅ **Send** and the tokens for Claude, each with the page of GitHub that has its permissions filled in;
- asks the new pager how it is, and says what is still wrong.

Stop it whenever you like and run it again: it keeps what is there and goes on with what is missing. At the end, commit `wrangler.jsonc` and push it, since the next deployment takes your values from there: `git commit --all --message "My values"`, then `git push`. Turn the [workflows of your copy](#your-copy) off, and write how you write into `pager/voice.md` of your control repository.

The rest of this page has the same steps by hand, with what each is for: read a part of it when the script names it, when you want to know what it did, or to do it your own way.

## By hand

Do the steps in this order: each needs the one before. Run the commands in Git Bash or another shell of Unix, in a checkout of your copy of this repository, after `npm ci --ignore-scripts`. Read a secret with `read -rs`, so that it stays out of the history of the shell.

**Run every step in one and the same shell.** The steps keep what the later ones need in variables of the shell: `CONTROL`, your control repository, in [Your control repository](#your-control-repository); `TOKEN`, the token of the bot, in step 1; `WORKER`, the address of the Worker, in step 2; and `WEBHOOK_SECRET` and `CONTROL_SECRET`, the two random secrets, in step 3. A new shell has forgotten them, and a command that needs one stops with what to do: set `CONTROL` and `WORKER` again as their steps do, and read `TOKEN` again as step 1 does. A random secret can't come back, since Cloudflare never shows a secret again: make it anew as step 3 does, as steps 5 and 7 say.

## Why there is no shared app

There is no app of Repo Pager to install and no pager that serves several people, on purpose:

- **Your tokens and your events stay yours.** A shared app would receive the events of every user's repositories, private ones included, and hold the tokens that act in their names. Your own app sends the events of your repositories to your Worker alone, and its secrets live in your account of Cloudflare.
- **One pager serves one chat.** The Worker serves only the chat that `TELEGRAM_CHAT_ID` names and acts for one account, `MAINTAINER_LOGIN`; its state is that of one maintainer.
- **It watches the repositories of your account,** and those of an organization only when you name it in `OWNERS` and its app can be installed there, as [Repositories of an organization](#repositories-of-an-organization) describes. In the organization too, only you are the maintainer: what the other members open pages as a contribution.
- **Your subscription answers.** The drafts, the fixes and the free text run with Claude Code and your own subscription, in your own private control repository, never with the key of a shared service.

## Your copy

Make a copy of this repository: a fork, or a repository of your own. `wrangler.jsonc` is the configuration of an instance, and the values in it are those of the maintainer's own; set yours there and commit them, before step 2:

- **`name`:** The name of your Worker, such as `repo-pager`, which its address takes
- **`kv_namespaces`:** No `id`: the one there names the namespace of the maintainer's instance, and your first deployment creates your own and writes its id there
- **`MAINTAINER_LOGIN`:** Your account on GitHub, the name alone, such as `octocat`: with an `@` or an address, the pager answers no request and its log says so
- **`OWNERS`:** Empty, or the organizations whose repositories the pager watches as well, separated by commas, such as `octo-org`: read [Repositories of an organization](#repositories-of-an-organization) first
- **`CONTROL_REPOSITORY`:** Your private control repository, which you create below and set up in step 7, such as `octocat/repo-pager-control`
- **`LATER_HOURS`:** How many hours ⏰ Later puts a thing aside, from 1 to 336; `4` as it is. Once pressed, it offers the next morning and a week as well
- **`LANGUAGE`:** `de` for German, `en` or empty for English
- **`CLAUDE_TOKEN_EXPIRES`:** The day on which your token of Claude expires, or empty
- **`TIME_ZONE`:** Your time zone, a name of the [IANA](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) such as `Europe/Berlin` or `America/New_York`, in which the pager writes each moment of a message, such as when a workflow failed; empty for UTC
- **`QUIET_HOURS`:** Two times of the day in that time zone between which no message notifies, such as `22:00-07:00`: each comes silently, and what still waits after them comes as one message ([Quiet hours](messages.md#quiet-hours)); empty, as it is, to notify at any hour
- **`WAITING_DAYS`:** After how many days what still waits for you is told of again, in [one message each Monday morning](messages.md#what-waits-for-long), from `1` to `90`, such as `7`; empty, as it is, for no such message
- **`PICTURES`:** How many pictures the album of a [visual change](releases-and-failures.md#the-pictures-of-a-visual-change) shows at most, the largest changes that the eye sees: `3`, or empty, for three, fewer for fewer, `0` for no album, only the message
- **`DONE_TOPIC_HOURS`:** How many hours the [topic of a thing that is done](topics.md#a-topic-per-thing) stays, with ✅ and its button 🗑 Delete topic, before the pager deletes it with every message: `24` for a day, `0` with the next run of the schedule, empty to keep every done topic until you delete it

**The workflows of your copy:** a copy brings the more than thirty workflows of this repository along, most of them on a schedule: its checks, its bots and its release, which serve this repository with its own secrets and apps. The pager needs none of them, since Cloudflare builds and deploys it. A fork starts with GitHub Actions off: leave them off. A repository of your own runs them: turn them off under *Settings* → *Actions* → *General*, or keep only *CI*, which tests a change of your copy, and turn off each of the others with `gh workflow disable NAME`.

The tests of your copy pass with your values: they take them from `wrangler.jsonc`, and `bash scripts/check.sh` runs them once more with those of another instance, so that a change of your own and an update come through a green pull request.

### Your control repository

If the pager watches the repositories of an organization, read [the next section](#repositories-of-an-organization) first: it says where the control repository belongs.

The commands below name your control repository with a variable of the shell. Create it now, private, from [the template of the control repository](https://github.com/Dennis-Otto/repo-pager-control-template), because step 3 gives it a secret and step 4 installs the app on it; step 7 sets up the rest:

```sh
CONTROL=octocat/repo-pager-control   # your account and the name of your control repository
gh repo create "$CONTROL" --private --template Dennis-Otto/repo-pager-control-template
```

Then delete its `.github/dependabot.yml`, as [the README of the template](https://github.com/Dennis-Otto/repo-pager-control-template#readme) asks: the template's Dependabot keeps the actions current, and the pull request of its workflow *Template* brings them to you, while bumps of your own would only fight it. The template counts the file as yours, so it never comes back:

```sh
gh api -X DELETE "repos/$CONTROL/contents/.github/dependabot.yml" \
  -f message="chore: the template keeps the actions current" \
  -f sha="$(gh api "repos/$CONTROL/contents/.github/dependabot.yml" --jq .sha)"
```

The template holds the workflows of the control repository and their scripts, and its README is their guide. Your copy stays private, because the logs of its runs show issues, drafts and what Claude read. Until step 7, its daily check *Health* fails, which opens an issue there; the first run that passes closes it.

### Repositories of an organization

The pager watches the repositories of `MAINTAINER_LOGIN` and of each owner that `OWNERS` names; it drops the events of every other repository without a message ([decision 0025](decisions/0025-the-pager-watches-the-repositories-of-owners-beside-its-maintainer.md)). Who counts as you stays `MAINTAINER_LOGIN`, in the organization's repositories too: what you open there is yours, and what anyone else opens, a member of the organization as well, is a contribution, with its message.

Which repositories send their events is decided by the installations of the GitHub App, and a private app, as `github-app.json` registers it, can only be installed on the account that owns it. So decide before step 4:

- **The repositories of your account**
    - *The GitHub App:* Yours, private, as step 4 registers it
    - *The control repository:* In your account
- **The repositories of one organization**
    - *The GitHub App:* The organization's, private: `node scripts/register-app.mjs "$WORKER" --org ORGANIZATION`, which needs the right to manage the organization's apps
    - *The control repository:* In the organization
- **Those of your account and of organizations**
    - *The GitHub App:* Yours or an organization's, made public in its settings, under *Advanced* → *Make public*, and installed on each account
    - *The control repository:* In your account

A public app can be installed by anyone, yet it holds none of your secrets, and nothing that its other installations send reaches your chat: the Worker serves only the repositories of `MAINTAINER_LOGIN` and `OWNERS`. With a control repository in an organization, the questions and reports of your own agents don't pass: its workflow *Agents* forwards only what the owner of the repository sent, and an organization sends nothing.

A fine-grained token has one owner, your account or one organization, which may have to approve it first: `GITHUB_USER_TOKEN` of step 3 and `PAGER_FIX_TOKEN` of step 7 act only in the repositories of the owner that you choose for them. Choose the organization when the pager watches its repositories alone.

## 1. The bot of Telegram

1. In Telegram, write `/newbot` to [@BotFather](https://t.me/BotFather), and give the bot a name and a user name that ends with `bot`. BotFather answers with the token of the bot: it is a secret. Keep it in a variable of the shell, which steps 3 and 5 take it from:

    ```sh
    read -rs TOKEN   # paste the token of the bot, then Enter
    ```

2. Write any message to the new bot, so that your chat with it exists.
3. Your chat id is your user id of Telegram, a number. [@userinfobot](https://t.me/userinfobot) tells it, or the bot itself, once you wrote to it:

    ```sh
    curl -s "https://api.telegram.org/bot${TOKEN:?read the token of the bot as in step 1}/getUpdates" | grep -o '"chat":{"id":[0-9]*'
    ```

    The chat id is personal: keep it out of the repository. It goes to Cloudflare as a secret in step 3.

4. Give the chat topics, one per thing: open the Mini App of @BotFather, choose the bot, then *Bot Settings* → *Threads Settings*, switch on **Threaded Mode**, and leave **Disallow users to create new threads** off, so that you can open topics of your own.
    - The pager then opens a topic for each new thing and names it, such as *🚨 repo-blueprint needs you*, and a text in it goes to the control repository with that thing; a topic that you open is a conversation of its own. Groups stay off: the pager serves your private chat only.
    - Without Threaded Mode, the pager writes everything into the main view, and works as it does with topics; [A topic per thing](topics.md#a-topic-per-thing) says what happens when Telegram refuses a topic.

## 2. The Worker on Cloudflare

Create the Worker with its first deployment, as [Releases and Cloudflare](releases.md#set-up-cloudflare-once) describes, and connect your copy to Workers Builds there, with the deploy command `npx wrangler deploy`, so that every push to the `main` of your copy goes live: the deploy command `npm run deploy` of this repository deploys only its own releases, and would leave every change of your copy without traffic, as [In a copy of the pager](releases.md#in-a-copy-of-the-pager) explains. Without Workers Builds, you run `npx wrangler deploy` yourself after each change. The first deployment:

```sh
npx wrangler login
npx wrangler deploy
```

The first deployment also creates the namespace of Workers KV that holds the state of the pager, and writes its id into `wrangler.jsonc`: commit it, so that every later deployment stays on that namespace. It creates the Durable Object that runs the changes one at a time as well, and names the address of the Worker, such as `https://repo-pager.ACCOUNT.workers.dev`, which the steps after take from a variable of the shell:

```sh
WORKER=https://repo-pager.ACCOUNT.workers.dev   # the address that the deployment named
```

Until step 4 is done, the Worker answers each webhook with `503`, since it has no secrets yet.

## 3. The secrets of the Worker

Each secret goes to Cloudflare with `npx wrangler secret put NAME`, which asks for its value:

| Secret | What it is |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | The token of the bot, from step 1 |
| `TELEGRAM_CHAT_ID` | Your chat id, from step 1: the only chat that the pager serves |
| `TELEGRAM_WEBHOOK_SECRET` | A random text that Telegram sends with every update, made below |
| `CONTROL_SECRET` | A random text with which the control repository signs its answers, made below |
| `GITHUB_USER_TOKEN` | Your fine-grained token, for the three things in your name, made below |
| `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_WEBHOOK_SECRET` | The GitHub App: step 4 sets them |

The two random secrets, each kept in a variable of the shell for the steps that need it again:

```sh
printf %s "${TOKEN:?read the token of the bot as in step 1}" | npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
WEBHOOK_SECRET=$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")
printf %s "$WEBHOOK_SECRET" | npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
CONTROL_SECRET=$(node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))")
printf %s "$CONTROL_SECRET" | npx wrangler secret put CONTROL_SECRET
printf %s "$CONTROL_SECRET" | gh secret set PAGER_CONTROL_SECRET -R "${CONTROL:?set CONTROL as in Your control repository}"
```

The lines of a random secret make it anew and set it, in the Worker and, for `CONTROL_SECRET`, in the control repository too: for a secret that a new shell has forgotten, run them again, and then the step that needs it.

**`GITHUB_USER_TOKEN`** acts in your name for three buttons only: ✅ **Send**, which posts a reply that you approved on an issue or a pull request, 🤖 **Assistant again**, which starts the issue assistant past its rule of one comment, and 🚀 **Release**, which starts the workflow *Release* where GitHub refuses auto-merge to the app and the release bot doesn't take the word of an app yet; the issue assistant and such a release bot ask GitHub who started them, and an app is no person. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for your account and your repositories, with these permissions and no others:

| Permission | Access | For |
| --- | --- | --- |
| Issues | Read and write | ✅ Send on an issue |
| Pull requests | Read and write | ✅ Send on a pull request |
| Actions | Read and write | 🤖 Assistant again, 🚀 Release |

```sh
npx wrangler secret put GITHUB_USER_TOKEN
```

Without it, the pager works as well, and those buttons say what is missing. A fine-grained token expires, after 30 days unless you choose another day: the pager reads its day from GitHub once a day and reminds you three weeks before, as [Later on](#later-on) says.

## 4. The GitHub App

The app sends the events of your repositories to the Worker and merges a release and reruns the failed jobs of a run with its own, scoped tokens. `github-app.json` is its manifest, with the least permissions that the pager needs. Register it with your Worker's address:

```sh
node scripts/register-app.mjs "$WORKER"
```

For the app of an organization, add `--org ORGANIZATION`, as [Repositories of an organization](#repositories-of-an-organization) says.

Open the address that it prints, in the browser that is signed in to GitHub, and confirm the app. GitHub shows its name, *Repo Pager*, in a field above the button: an app's name is unique on GitHub, so give yours one of your own there, of at most 34 characters, such as *Repo Pager of octocat*.

The script puts its App ID, private key and webhook secret into the secrets of the Worker, without a file, and prints the page that installs it. GitHub hands out the key and the secret only once, so before it sends the manifest, the script asks Wrangler to list the secrets of the Worker, and stops with what to do when Wrangler isn't signed in or the Worker isn't deployed yet.

Should Wrangler still fail to store one, the script names the secrets that are stored and those that are missing, and the page of the app's settings where you make a new private key and set a new webhook secret, or where you delete the app to run the script again.

**Install the app** on the repositories that the pager watches **and on your control repository**, where it sends the drafts, the fixes and the free text. Which messages need more in a watched repository than the app, [What a watched repository needs](#what-a-watched-repository-needs) says.

The app is private, so only the account that owns it can install it: yours, or the organization of `--org`. To install it on more than one account, make it public, as [Repositories of an organization](#repositories-of-an-organization) describes. Its permissions:

- **Actions** (Read and write): A workflow that fails on `main`, and the jobs that failed in it; 🔁 Rerun, which reads a run that failed and runs its failed jobs again; the pictures of a visual check
- **Checks** (Read): The end of each run of a workflow, as the end of its check suite, and the error of one that failed; a release whose checks finished; with the event *Check run*, which only you tick, a required check of another app than GitHub Actions that fails on `main`
- **Code scanning alerts** (Read): An alert of severity high or critical
- **Contents** (Read and write): 🔀 Merge of a release, and its auto-merge with 🚀 Release where GitHub takes that from the app; the last commit of a release pull request, which says whether its checks wait; the events to the control repository; whether a release is still a draft after a failed release, which GitHub lists only to a token that may write the contents
- **Discussions** (Read and write): A new discussion or a comment on one; ✅ Send of a reply in a discussion, as the app
- **Issues** (Read): A new issue, a comment on one or on a pull request, a reopen, and its end; a `bot-failure` issue
- **Metadata** (Read): Required by GitHub; the required checks of `main`
- **Pull requests** (Read): A new pull request, its reviews, the comments in its code, its new commits, a reopen and ready for review; the state of a release pull request; who opened a pull request whose pictures changed, and its head
- **Repository security advisories** (Read): A private vulnerability report and its advisory published; on day 6, whether a report still waits in triage, the one field that the pager reads of it
- **Secret scanning alerts** (Read): An alert of secret scanning and the file of its secret, never the secret

Its events are only those that the rules of the pager read: *Check suite*, *Code scanning alert*, *Discussion*, *Discussion comment*, *Issue comment*, *Issues*, *Pull request*, *Pull request review*, *Pull request review comment*, *Release*, *Repository advisory* and *Secret scanning alert*. Each event that GitHub delivers is a request of the Worker, and the free plan of Cloudflare takes 100,000 a day, so the app asks for none that comes many times per run of GitHub Actions: the end of a run comes once, as the end of its check suite, where *Workflow run* comes three times per run and *Check run* twice per job of it ([Costs](costs.md)).

An app that you registered with an older `github-app.json` lacks some of them, or sends more than the pager reads: [An app from an older manifest](#an-app-from-an-older-manifest) says what to change.

### What a watched repository needs

The pager works in any repository where its app is installed, but a few of its messages and one button follow the conventions of [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint), the template of its maintainer's repositories: its release workflows, its bots and the workflow of its [issue assistant](https://github.com/Dennis-Otto/issue-assistant). In a repository without them, those messages don't come, and everything else works as ever:

- A contribution, its comments, reviews and new commits; a discussion; a workflow or a required check that fails on `main`; ✍️ **Draft a reply**, ✅ **Send**, 🔁 **Rerun**, 🛠 **Start fix**, ✅ **Confirm**, ⏰ **Later**, ✖ **Ignore** and ↩️ **Bring back**
    - *Needs:* Nothing but the app
- A code-scanning alert, a secret that secret scanning found, a private vulnerability report
    - *Needs:* The features of GitHub that find them: code scanning, secret scanning and private vulnerability reporting, turned on in the settings of the repository
- The release message with 🔀 **Merge**
    - *Needs:* [release-please](https://github.com/googleapis/release-please), whose release pull request comes from a branch `release-please--…` of the repository itself, with a title such as `chore: release 1.2.3`
- A release whose checks run once it is wanted, with 🚀 **Release**
    - *Needs:* The release bot of the blueprint from its release after 1.35.0, whose last commit ends with `[skip ci]` until then; with any other, the release shows once it is green
- A release that fails, as an entry of the alarm
    - *Needs:* The release workflows of the blueprint, `.github/workflows/release.yml` and `verify-release.yml`, with the build `build-release.yml`, which fails as the run of `release.yml` that calls it; a release workflow of another name pages only when it fails on `main`
- The pictures of a pull request that changes how something looks
    - *Needs:* The visual check of the blueprint, `.github/workflows/visual.yml`, whose artifact holds each picture that looks different, before and after
- A failure of a bot that the pager missed, and *🖼 Upload the new social preview*
    - *Needs:* The bot-health bot of the blueprint, whose issues carry the label `bot-failure`; without it, a bot that fails on `main` still pages as a workflow that fails there
- 🤖 **Assistant again** on an issue
    - *Needs:* The workflow `.github/workflows/issue-assistant.yml` of the issue assistant, which takes the input `override`; without it, the button answers that the repository has no issue assistant, and nothing starts

## 5. The webhook of Telegram

Tell Telegram where to send the updates, with the secret of step 3. The Worker refuses every update of a webhook without that secret, so the command stops with what to do when a variable is empty, as each is in a new shell: then set `WORKER` again as in step 2, read `TOKEN` as in step 1, and make `WEBHOOK_SECRET` anew with its two lines of step 3, since Cloudflare never shows a secret again:

```sh
curl -s "https://api.telegram.org/bot${TOKEN:?read the token of the bot as in step 1}/setWebhook" \
  -d url="${WORKER:?set WORKER as in step 2}/telegram" \
  -d secret_token="${WEBHOOK_SECRET:?make it anew as in step 3}" \
  -d 'allowed_updates=["message","callback_query"]' \
  -d max_connections=1
curl -s "https://api.telegram.org/bot$TOKEN/getWebhookInfo"
```

`max_connections=1` makes Telegram send one update at a time, so that a button pressed twice acts once. `getWebhookInfo` names the address and, after a failed delivery, the error.

The menu of Telegram gets the commands of the pager, such as `/open`, by itself, with the first run of its schedule.

## 6. Try it

- Write `/status` to the bot: it answers with one line for each thing that the pager needs, read at that moment: when its schedule last ran, whether Telegram takes the bot and its webhook, whether GitHub takes the key of the app, whether the app is installed on your control repository, and the day of each token. Each line that fails names the step of this guide that fixes it, so you know before the control repository runs that the Worker has its secrets. A new Worker has no run of its schedule yet: it runs every 15 minutes, and the step for `PAGER_FIX_TOKEN` comes with step 7.
- Write `/help` to the bot: it answers with what it does.
- Write `/open` to the bot: it lists what still waits for you, one line per thing with a button, by repository; on a new pager it says that nothing waits.
- In the settings of the GitHub App, under *Advanced*, the first delivery is a `ping`, which the Worker answers with `pong`.
- Open an issue in a watched repository from another account: the message comes with its buttons.

## 7. The control repository

Your private control repository, which `CONTROL_REPOSITORY` names, drafts the replies, starts the fixes and answers the free text, with Claude Code and your own subscription.

You made it from the template at the start, so its workflows are there, and [the README of the template](https://github.com/Dennis-Otto/repo-pager-control-template#readme) describes each of its jobs, secrets and variables; [The control repository](control-repository.md#the-control-repository) has the contract between the two: the events that the pager sends it and the signed answers that the pager takes.

Besides `PAGER_CONTROL_SECRET` of step 3, it needs the token of your Claude subscription from `claude setup-token`, the address of the Worker, the name of your app in its address, `github.com/apps/NAME`, which is the only bot whose events start Claude, and for 🛠 **Start fix** a fine-grained token of yours for the watched repositories and for the control repository itself, with *Contents*, *Pull requests* and *Workflows* read and write, which opens the pull request of a fix and that of a change of the template.

In a new shell, set `CONTROL` and `WORKER` again, as in [Your control repository](#your-control-repository) and in step 2, since these lines stop without them. `PAGER_CONTROL_SECRET` stays as step 3 set it; should step 3 have stopped before its last line, make `CONTROL_SECRET` anew with its three lines there, since the Worker and the control repository need the same one:

```sh
: "${CONTROL:?set CONTROL as in Your control repository}" "${WORKER:?set WORKER as in step 2}"
claude setup-token                                   # prints the token of your subscription
gh secret set CLAUDE_CODE_OAUTH_TOKEN -R "$CONTROL"  # paste it
gh variable set PAGER_URL -R "$CONTROL" --body "$WORKER"
gh variable set PAGER_APP -R "$CONTROL" --body repo-pager-of-octocat   # the name of your app in its address
gh secret set PAGER_FIX_TOKEN -R "$CONTROL"
```

**The runner of Claude:** the job that runs Claude takes GitHub's egress-firewall runner, `ubuntu-24.04-firewall`, which lets it reach a few hosts only. GitHub offers it as a technical preview: in an account without it, the job waits for a runner that never comes, and each draft, fix and text ends in 😢 after an hour. Then name another runner, which gives up that wall, as [the README of the template](https://github.com/Dennis-Otto/repo-pager-control-template#what-you-need) explains:

```sh
gh variable set PAGER_AI_RUNNER -R "$CONTROL" --body ubuntu-24.04
```

The same README has two settings of the repository that are worth their minute: which merges it allows and which actions may run.

Then write how you write into `pager/voice.md` of your control repository: a draft of a reply in your name follows it, and the template's copy is only an example. For a pager in German, `gh variable set PAGER_LANGUAGE -R "$CONTROL" --body de` lets the report of a change of the template speak German too. Once a week, the workflow *Template* of your control repository brings what changed in the template as a pull request, and the pager tells you; your README and your voice stay as they are ([decision 0019](decisions/0019-the-control-repository-comes-from-a-public-template-which-every-copy-follows.md)).

Then write a question to the bot, such as *What fails on main?*: the 👀 says that it went to the control repository, and its answer comes in a minute or two and turns it into 👍. A 😢 says that no answer came to be: the job failed, or it didn't answer within an hour, and the run of the workflow in the Actions tab of the control repository says why. Until the control repository is set up, its buttons send their events, and the summary of its run shows the answer instead of the chat.

## Later on

- **Your tokens expire,** and the pager reminds you three weeks before each, in a topic of its own, with how to renew it, and once more on the day it expires; the reminder closes by itself once the pager sees the new day, or before with ✅ **Renewed**:
    - **The token of Claude** in the control repository: `CLAUDE_TOKEN_EXPIRES` in `wrangler.jsonc` names the day. Renew it with `claude setup-token` and `gh secret set CLAUDE_CODE_OAUTH_TOKEN -R "$CONTROL"`, then change the day in a pull request.
    - **`GITHUB_USER_TOKEN`** of the Worker: GitHub names its day in the answers of its API, which the pager reads once a day. Regenerate it on the page of your [fine-grained tokens](https://github.com/settings/personal-access-tokens), with a new day, and set it with `npx wrangler secret put GITHUB_USER_TOKEN`; the pager asks GitHub about a new token at once. When GitHub refuses the token, because it expired or was revoked, the reminder says so, and ✅ **Send** and 🤖 **Assistant again** too.
    - **`PAGER_FIX_TOKEN`** of the control repository: its daily check *Health* reads the day from GitHub and sends it along. Regenerate it the same way and set it with `gh secret set PAGER_FIX_TOKEN -R "$CONTROL"`.
- **The health of the pager:** the workflow *Health* of the control repository asks the pager once a day how it is, as [When the pager breaks](when-something-breaks.md#when-the-pager-breaks) describes, which takes about a minute of its Actions minutes.
    - Its run fails when the schedule stopped, Telegram refuses the bot or its webhook reported an error in the last day, GitHub refuses the app, or a token expires within a week; it then opens an issue in the control repository that mentions you, also when Telegram or the Worker is what broke, and closes it with the next run that passes.
    - Start it by hand in the Actions tab to check the pager after a change, or write `/status` to the bot, which answers with the same at once.
- **A secret that leaked:** set a new one with `npx wrangler secret put NAME`; for the app, make a new private key in its settings and set `GITHUB_APP_PRIVATE_KEY`; for the bot, `/revoke` at @BotFather, then `TELEGRAM_BOT_TOKEN` and step 5 again.
- **How long "Later" waits** is `LATER_HOURS` in `wrangler.jsonc`. A change of `wrangler.jsonc` goes live once it is on the `main` of your copy, as [Keep your copy current](#keep-your-copy-current) says.
- **The mails of GitHub Actions** can go off once the pager pages for every [workflow that fails on `main`](releases-and-failures.md#a-workflow-that-fails-on-main): in the settings of your account on GitHub, under *Notifications*, *System*, *Actions*, turn off *Email*. A failure of the pager itself still reaches you: the daily check *Health* of the control repository opens an issue that mentions you, which GitHub tells you as it tells you of every mention. A run of a pull request still shows on the pull request.
- **The language** of the pager is `LANGUAGE` in `wrangler.jsonc`: `de` for German, `en` or empty for English. It names every text that the pager sends, and the Worker passes it with each job to the control repository, whose answers follow it. In any language but English, the control repository also translates the notes of each release; without it, the headings of the notes come in your language and their items stay English ([how it works](releases-and-failures.md#the-notes-of-a-release-in-your-language)). A message that the pager showed already takes the new words when its thing changes. A change goes live once it is on the `main` of your copy, as [Keep your copy current](#keep-your-copy-current) says.

## Keep your copy current

Each release of Repo Pager is a tag `vX.Y.Z` of this repository, with its notes on the [page of the releases](https://github.com/Dennis-Otto/repo-pager/releases); *Watch*, *Custom* and *Releases* on that page of GitHub tell you of each. Bring a release into the `main` of your copy by its tag, in a checkout of your copy:

```sh
git remote add upstream https://github.com/Dennis-Otto/repo-pager.git   # once
git switch main && git pull
git fetch upstream --tags
git merge --no-edit vX.Y.Z   # the tag of the release
```

- **The tag, never `main`:** the `main` of this repository holds changes that no release has yet. *Sync fork* on GitHub merges that `main`, so bring the releases of a fork in by their tags as well.
- **Your `wrangler.jsonc` stays yours:** where a release changes `wrangler.jsonc` next to one of your values, the merge stops with a conflict there. Keep your values of [Your copy](#your-copy), the name of your Worker, the id of your namespace and your settings, and take everything else that the release changes, such as a new setting or binding; then `git add wrangler.jsonc` and `git commit --no-edit`.
- **Check it:** `npm ci --ignore-scripts && npm test` runs the tests with your values.
- **What the release asks of you:** its notes name each step beyond the code, such as a new permission or event of the GitHub App, which you accept in the settings of your app, or a new secret of the Worker.

Then `git push`: the push to `main` goes live by itself when Workers Builds deploys your copy with `npx wrangler deploy`; without it, run `npx wrangler deploy` now, as [Releases and Cloudflare](releases.md#in-a-copy-of-the-pager) describes. A change of your own values in `wrangler.jsonc`, such as `LANGUAGE` or `LATER_HOURS`, goes live the same way, and `npx wrangler rollback` takes back a version that misbehaves. Your control repository follows its template by itself, with the pull requests of its workflow *Template* (step 7).

### An app from an older manifest

A release may bring a permission or an event that the GitHub App of your instance doesn't have yet. The pager tells you so by itself, in the topic *🔔 GitHub App of the pager* and in `/status`, with what is missing and the page that adds it ([What the GitHub App lacks](when-something-breaks.md#what-the-github-app-lacks)). You add it in the settings of the app, under *Permissions & events*, and an event needs its permission first:

1. Set the permission further up on that page, under *Repository permissions*, such as *Repository security advisories: Read-only* for the event *Repository advisory*. The page lists an event only once the app has the permission that it needs; the reminder names it for each missing event.
2. Tick the event further down, under *Subscribe to events*.
3. If the list doesn't have the event although its permission is set, set that permission to *No access* and back: the list then looks again.
4. Save the changes, and accept a new permission for each installation.
5. If the event still isn't there, leave it and press ✅ **Done** on the reminder. It stays away until something else is missing, over every later version of the pager, and `/status` still names the event. What it stands for, such as a private vulnerability report, then comes at most by mail from GitHub.

This is what each is for:

- **Check run and Workflow run to drop:** such an app has the events *Check run* and *Workflow run*, which used up the free plan of Cloudflare on a busy day of a fleet of repositories: on 2026-11-16, ten repositories ran 11,746 runs of GitHub Actions, which came as about 160,000 deliveries.
    - Drop both in the settings of the app, under *Permissions & events*, at the end of the page under *Subscribe to events*: untick **Check run** and **Workflow run**, keep **Check suite** ticked, and save the changes with the button at the bottom.
    - Neither needs an installation to accept anything, and the pager needs neither since it reads runs from their check suites: it reads each run from its check suite and answers a delivery of either at once.
    - Keep *Check run* only if a ruleset of `main` requires a check of another app than GitHub Actions, such as an outside CI, whose failure should page; it costs two requests per job of every run.
- **🔁 Rerun:** an app from before it has *Actions: Read*: raise it to *Read and write* in the settings of the app, under *Permissions & events*, and accept the new permission for each installation, as GitHub asks you in a mail. Until then, the button says that GitHub refused it.
- **Discussions:** an app from before them has neither *Discussions* nor its events: give it *Discussions: Read and write* in the settings of the app, under *Permissions & events*, subscribe it to the events *Discussion* and *Discussion comment*, and accept the new permission for each installation. Until then, no discussion reaches the pager.
- **Comments:** an app from before them lacks their event: subscribe it to *Issue comment* in the settings of the app, under *Permissions & events*. Its permissions *Issues* and *Pull requests* cover it, so no installation needs to accept anything. Until then, no comment on an issue or a pull request reaches the pager, and a thing still closes with its issue or pull request.
- **Reviews:** an app from before them lacks their events: subscribe it to *Pull request review* and *Pull request review comment* in the settings of the app, under *Permissions & events*. Its permission *Pull requests* covers them, so no installation needs to accept anything. Until then, neither a review nor a reply in the thread of a review reaches the pager, while new commits, a reopen and ready for review come with the events that the app has.
- **Vulnerability reports and secrets:** an app from before them lacks both: give it *Repository security advisories: Read* and *Secret scanning alerts: Read* in the settings of the app, under *Permissions & events*, subscribe it to the events *Repository advisory* and *Secret scanning alert*, and accept the new permissions for each installation. Until then, GitHub tells of a report and a secret only by mail, as before.
