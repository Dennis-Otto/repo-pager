# How it works

The pager is a Cloudflare Worker with three doors and a schedule: `/github` for the events of the GitHub App, `/telegram` for the updates of the bot, `/control` for the answers of the private control repository, and a run every 15 minutes. Each request proves where it comes from before anything else runs.

In a run of the schedule, each step and each thing of a step go apart from the others: a thing that Telegram or GitHub refuses, or that a network that breaks stops, costs only itself, goes to the log of the Worker and comes again in the next run, while the other things and the later steps, above all the events that failed, still run.

As many things come again as the calls of a run allow, ten each, and the rest wait for the next run ([decision 0023](decisions/0023-a-thing-that-fails-in-a-run-of-the-schedule-costs-only-itself.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/how-the-pager-works.dark.svg">
  <img src="images/diagrams/how-the-pager-works.svg" alt="How the pager works: GitHub sends the events of the GitHub App to the Worker on Cloudflare, signed with the secret of its webhook. The rules decide what needs the maintainer; everything else ends there. What counts becomes one message in Telegram, edited in place as it changes, with buttons. A button runs an action of the allowlist on GitHub, such as merging a green release. Drafts, fixes and free text go to the workflow of the private control repository, which runs Claude Code with the maintainer's subscription and sends its answer back, signed, as a draft, a note or a proposal that a button has to approve.">
</picture>

Each part has a page of its own. This is the short of it, with the way to the rest.

## Which messages come, and when

### Every message

Each message that the pager sends, when it comes, whether it notifies and what there is to do. **[Every message](messages.md#every-message)**

### What counts

The rules take an event of GitHub only when it needs you: what other people write, what fails on the default branch, a release that is ready, and the security of a repository. What you and your bots do yourselves means nothing. **[Every event, and what becomes of it](messages.md#what-counts)**

### What notifies, and what waits

A message notifies when something is left to do once you read it. What mostly ends by itself, such as a failure whose rerun passes, gets a moment first, and one cause notifies once. **[What waits, and for how long](messages.md#what-notifies-and-what-waits)**

### Quiet hours

Between two times of the day that you choose, each message comes silently, and one message after them lists what still waits. **[Quiet hours](messages.md#quiet-hours)**

### What waits for long

With `WAITING_DAYS`, one message each Monday morning lists what has waited for longer than that. **[What waits for long](messages.md#what-waits-for-long)**

### Texts and languages

Every text comes from one catalog per language, English or German, and `LANGUAGE` chooses it. **[Texts and languages](messages.md#texts-and-languages)**

## Issues, pull requests and discussions

### A discussion

A discussion or a comment on one comes with the draft of a reply at once, and ✅ **Send** posts it as the app, in the thread that it answers. **[A discussion](contributions.md#a-discussion)**

### A comment on an issue or a pull request

A comment or a review of someone else edits the message of its thing and notifies once for a few quick ones; your own reply on GitHub ends the thing. **[A comment or a review](contributions.md#a-comment-on-an-issue-or-a-pull-request)**

### New commits, a reopen and ready for review

What a contributor does without a word, such as the fix after your review, is news of the same thing. **[New commits, a reopen and ready for review](contributions.md#new-commits-a-reopen-and-ready-for-review)**

## Releases, failures and security

### How a release goes out

A release that waits for you comes as one message with its notes. 🚀 **Release** runs its checks and lets it go once they are green, 🔀 **Merge** publishes one that is green already, and ✋ **Hold back** takes the press back. **[How a release goes out](releases-and-failures.md#how-a-release-goes-out)**

### The notes of a release in your language

A pager in German shows the notes of a release in German; GitHub keeps them in English. **[The notes in your language](releases-and-failures.md#the-notes-of-a-release-in-your-language)**

### A workflow that fails on main

One message per workflow, once a rerun didn't help, with the job, the step, the first error and the change that brought it. It turns ✅ by itself. **[A workflow that fails](releases-and-failures.md#a-workflow-that-fails-on-main)**

### The pictures of a visual change

When a pull request of yours changes how something looks, a few of the pictures come into the chat, before and after. **[The pictures](releases-and-failures.md#the-pictures-of-a-visual-change)**

### A vulnerability report and a leaked secret

Either comes at once, the report without a word of what it says, the secret by its kind and its file alone. **[Reports and secrets](releases-and-failures.md#a-vulnerability-report-and-a-leaked-secret)**

## Buttons and commands

### The buttons

Each thing offers the buttons that fit its state, from a fixed list, and a press acts only while the thing still offers it. **[What each button does](buttons.md#the-buttons)**

### /open in the chat

`/open` lists what still waits for you, by repository. **[/open](buttons.md#open-in-the-chat)**

### /releases in the chat

`/releases` lists every release that could go out now, each with a button that lets it go. **[/releases](buttons.md#releases-in-the-chat)**

### /clear in the chat

`/clear` deletes the topics of everything that is done, after a question. **[/clear](buttons.md#clear-in-the-chat)**

## Topics and answers

### A topic per thing

Everything about a thing is in a topic of its own, whose name gets ✅ once it is done. **[A topic per thing](topics.md#a-topic-per-thing)**

### The thread of an answer

The answer to a text goes into the thread that the text came from. **[The thread of an answer](topics.md#the-thread-of-an-answer)**

### The reaction on a text

A text to the bot shows where it is: 👀 while it is worked on, 👍 once its answer came, 😢 when none did. **[The reaction on a text](topics.md#the-reaction-on-a-text)**

## The control repository and your agents

### The control repository

Drafts, fixes and answers to free text are written by Claude Code in a private repository of yours, with your own subscription. What it sends back is signed and only shown: an action always takes your press. **[The contract between both](control-repository.md#the-control-repository)**

### Questions and reports of your agents

An agent of yours can ask you a question, whose options become buttons, and send the report of its run. **[Questions and reports](control-repository.md#questions-and-reports-of-your-agents)**

## When something breaks

### When an event fails

An event that the pager failed to handle comes again by itself, three attempts in all. **[When an event fails](when-something-breaks.md#when-an-event-fails)**

### When the pager breaks

A pager that is dead says nothing, so the control repository asks it once a day how it is and opens an issue when something is wrong. **[When the pager breaks](when-something-breaks.md#when-the-pager-breaks)**

### The tokens that expire

A reminder comes three weeks before a token expires, and closes by itself once it is renewed. **[The tokens](when-something-breaks.md#the-tokens-that-expire)**

### What the GitHub App lacks

The pager compares its GitHub App with what this version needs, and says once what is missing and how to add it. **[What the app lacks](when-something-breaks.md#what-the-github-app-lacks)**

### A setting that is missing or wrong

With a wrong setting, the pager stands still and says in the chat which one it is. **[A wrong setting](when-something-breaks.md#a-setting-that-is-missing-or-wrong)**

### The health of the pager

What the daily check asks, and what the pager answers. **[The health](when-something-breaks.md#the-health-of-the-pager)**

### /status in the chat

`/status` says at once how the pager is, one line for each thing that it needs. **[/status](when-something-breaks.md#status-in-the-chat)**

## State

Workers KV holds one record per thing, and nothing secret:

- **Every thing:** its kind, its state, its repository, the id of its message, when it opened, and the thread and the name of its topic.
- **A contribution:** the start of its text, the draft, and whether the draft is the maintainer's own; for a discussion the ids of it and of the comment that its reply answers, and for an issue or a pull request the id of the newest comment of someone else and when one last notified.
- **A release:** the lines of its notes that the message shows, and their translation.
- **A vulnerability report:** its id, its severity, its day and the day of its reminder, never what it says.
- **The reminder of a token:** the day on which the token expires, and whether it said so. **That of the GitHub App:** what the app lacked, in words.
- **An ignored thing** keeps the state that ✖ Ignore closed it in, for ↩️ Bring back, and **a closed thing** expires after 30 days.

A link from the thread of a topic to its thing, `topic:<thread>`, lets a text in the topic find it: one write when the topic opens and one when it is renamed, and it expires 30 days after its thing is done.

A report of a run in its topic is a record of the kind `report`, with its topic and the moment it came, never its text and no link `topic:`, until its topic goes.

The time of a "Later", that of a job of the control repository while its thing waits for the answer, the day of the reminder of a vulnerability report and the time at which Telegram first refused to rename its topic are in the metadata of its record, so the schedule finds what is due, what waits too long, what to remind of and what to rename with one list, the time at which an alert of secret scanning was resolved, with its number and nothing else, lives for four hours, the prompt of an edit lives for a day, and one record keeps the texts that wait for their answer, with the time that each went and the thread that it came from, so the schedule reads it once per run and writes it only when a text comes or goes.

Each change of a thing is one write, as the free plan of Workers KV wants it. A second write of the same record within a second, which Workers KV refuses, waits for its second and goes again. Nothing secret is stored, and the logs name the answers of the APIs only, never a token or the text of an issue.

Workers KV has no compare-and-swap, and a write shows in other places of the network only after a while. So the Worker hands every request that passed its checks of route and method to one Durable Object, `Serial` in `src/serial.ts`, which runs the changes one after another, in one place: two required checks that fail at the same moment end in one message with both, and a ✅ Send pressed twice posts once. The object is one of SQLite, which the free plan of Workers offers, and its own storage keeps only the pager's notes on itself:

- the time of the schedule's last run, written once per run that came to its end, and the last thing that failed in a run;
- what the pager knows of the tokens of GitHub, their days and the short hash that says which `GITHUB_USER_TOKEN` it checked;
- what the last runs read of the deliveries of GitHub, and when the next thing is due;
- the last daily limit that was used up, the release of the pager that isn't live yet, the last album of photos that it answered, and how far the sweep of the old topics came;
- what waits a moment before it notifies, and which workflows fail, by their repository, their file and their commit;
- when it tells of what waits for long the next time;
- which releases `/releases` listed last;
- when it last compared the GitHub App with its manifest, which messages came in the quiet hours, and the message that told of a wrong setting.

In Workers KV, a write every 15 minutes would take a tenth of its 1000 writes a day.
