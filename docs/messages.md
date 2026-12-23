# Which messages come, and when

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

What the pager tells you and what it keeps to itself: the events of GitHub that count, which messages notify, and when they come.

**On this page:** [Every message](#every-message) · [What counts](#what-counts) · [What notifies, and what waits](#what-notifies-and-what-waits) · [Quiet hours](#quiet-hours) · [What waits for long](#what-waits-for-long) · [Texts and languages](#texts-and-languages)

## Every message

🔔 notifies you, 🔕 comes quietly. In your [quiet hours](#quiet-hours) everything comes quietly. Each thing has one message, which changes in place as the thing does; that never notifies, except where it says so here.

**What other people write:**

- 🔔 **🙋 New issue, New pull request, 💬 New discussion**
    - *When:* somebody who is neither you nor a bot opens one
    - *To do:* ✍️ Draft a reply, or ✖ Ignore; the draft of a discussion comes by itself
- 🔔 **💬 New comment, New review**
    - *When:* somebody else comments on one of these or reviews it, and it waits for nothing yet
    - *To do:* ✍️ Draft a reply, or ❤️ React when thanks are all it says
- 🔔 **💬 … commented, … reviewed, 🔁 … pushed new commits, 🔓 … reopened, 👀 … made it ready for review**
    - *When:* the same on a thing that is open in the chat already; a few within ten minutes notify once
    - *To do:* ⬇️ Show brings the message with its buttons to the end of the topic
- 🔔 **The draft of a reply,** in the message of the thing
    - *When:* the control repository wrote it
    - *To do:* ✅ Send or ✏️ Edit
    - Beside a text that you wrote yourself it comes as **🤖 Another draft came**, only to read

**Your repositories:**

- 🔔 **🔴 … fails on main**
    - *When:* a workflow fails on the default branch, and a rerun didn't help
    - *To do:* 🔁 Rerun for an outage, 🛠 Start fix for the rest; it turns ✅ by itself
    - 🔕 when another failure of the same push, or the same workflow elsewhere, notified already
- 🔔 **🚨 … needs you**
    - *When:* a release fails, a bot of the repository does, a check that the rules require, or an event that the pager couldn't handle
    - *To do:* 🔁 Rerun or 🛠 Start fix; the line of an entry leads to it
    - A further one notifies as **🚨 New in this alarm**, once in ten minutes
- 🔔 **📦 Release …**
    - *When:* a release waits for you: green, or with checks that run once you want it
    - *To do:* 🔀 Merge or 🚀 Release; **⚠️ Breaking changes** stands above its notes when it has some
- 🔔 **⛔ Release … is stopped**
    - *When:* a release that is wanted can't go out: a check failed, or it is still open after six hours
    - *To do:* 🔁 Rerun or 🛠 Start fix
- 🔕 **🎉 Release … is out**
    - *When:* a release that you let go was published
- 🔔 **🖼 … pictures look different**
    - *When:* the visual check of a pull request of yours or of a bot shows a change that the eye sees
    - *To do:* look; ✖ Ignore stops its pictures
    - 🔕 when it merges by itself, and as **pictures differ, which nobody sees** or **Every picture looks as committed again**

**Security:**

- 🔔 **🛡 Security in …**
    - *When:* code scanning finds something high or critical, or secret scanning a secret
    - *To do:* revoke a secret where it was issued, first of all; 🛠 Start fix for the code
    - A further one notifies as **🛡 New in this security message**, once in ten minutes
- 🔔 **🔐 Vulnerability report in …**
    - *When:* somebody reports a vulnerability privately, and once more a day before you promised to acknowledge it
    - *To do:* answer it on GitHub, where what it says stays

**Your agents and your texts:**

- 🔔 **🤔 A decision for you**
    - *When:* an agent of yours asks
    - *To do:* press an option, or write your answer in the topic
- 🔔 **🧾 The report of a run**
    - *When:* an agent of yours ended its run
- 🔔 **🤖 The answer to your text,** with ✅ Confirm when it proposes an action
- 🔕 **⏳ GitHub has no free runner**
    - *When:* your question waits for more than two minutes; it goes once the answer comes
- 🔔 **What your button started, once it ended:** the thing again, with its note, such as the pull request of a fix, why there is none, or *⌛ No answer came within the hour*

**The pager itself:**

- 🔔 **🔔 The token … expires**
    - *When:* three weeks before its day, and on the day when it wasn't renewed
    - *To do:* the steps are in the message; it closes by itself, or with ✅ Renewed
- 🔔 **🔔 GitHub keeps something from the pager**
    - *When:* the GitHub App lacks a permission or an event that this version uses
    - *To do:* the steps are in the message; ✅ Done keeps it quiet until something else is missing
- 🔔 **🌅 Came in your quiet hours, and still waits for you**
    - *When:* the quiet hours are over
- 🔔 **📅 Waiting for you for more than … days**
    - *When:* on Monday morning, with [`WAITING_DAYS`](#what-waits-for-long)
- 🔔 **⚠️ Version … of the pager isn't live**
    - *When:* its release wasn't deployed within half an hour, told once
- 🔔 **🪫 A daily limit of Cloudflare is used up**
    - *When:* once on that day; nothing to do
- 🔔 **🛑 The pager stands still: a setting is missing or wrong**
    - *When:* after a deploy with a setting that it can't take
    - *To do:* the message names the setting and what it takes

**Only when you ask:** 📋 What waits for you (`/open`), 📦 Open releases (`/releases`), 🧹 Done things that still have a topic (`/clear`), 🩺 The status of your pager (`/status`) and 👋 This is your pager (`/help`).

**Never:** that all is well, a second time what you answered, and what a bot or you did yourselves.

## What counts

`src/rules.ts` is the one place that decides; its tests go through each rule. The pager serves the repositories of the maintainer, `MAINTAINER_LOGIN`, and of the further owners that `OWNERS` names, such as an organization; an event of a repository of another owner, or of a kind that isn't listed here, ends without a message. Who counts as the maintainer stays `MAINTAINER_LOGIN`, in the repositories of `OWNERS` too.

The end of a run of GitHub Actions comes as the end of its check suite, `check_suite` completed, which GitHub sends once per run, where the events of the run itself and of its jobs come several times. The Worker answers a suite that can mean nothing at once, such as a run that skipped its jobs; for the others, the pager reads the run of the suite, and the events below that say *A run ended* go by that run ([Costs](costs.md)).

- **`issues` opened, `pull_request` opened**
    - *Counts when:* Its author is neither the maintainer (`MAINTAINER_LOGIN`) nor a bot; a pull request from a fork counts too when its branch is named like one of release-please, since only a branch of the repository itself makes a release
    - *Becomes:* A contribution, one message each
- **`discussion` created, `discussion_comment` created**
    - *Counts when:* Its author is neither the maintainer nor a bot, the discussion isn't one of the maintainer, and no answer of Q&A was chosen
    - *Becomes:* A contribution with its draft at once, one per discussion; a new comment makes itself the message that the reply answers ([A discussion](contributions.md#a-discussion))
- **`discussion` answered, closed, deleted or transferred; `discussion_comment` created by the maintainer**
    - *Counts when:* The discussion isn't one of the maintainer
    - *Becomes:* Its open thing is done, and its message says why ([A discussion](contributions.md#a-discussion))
- **`issue_comment` created, `pull_request_review` submitted, `pull_request_review_comment` created**
    - *Counts when:* Its author is neither the maintainer nor a bot, on an issue or a pull request of neither; a review that says nothing but its comments in the code comes as those comments
    - *Becomes:* The newest message of its contribution: an open thing names it in place and notifies once, a thing whose reply went or that GitHub dealt with opens again, and an unknown one comes as new ([A comment on an issue or a pull request](contributions.md#a-comment-on-an-issue-or-a-pull-request))
- **`pull_request` synchronize, reopened or ready_for_review; `issues` reopened**
    - *Counts when:* Someone other than the maintainer or a bot did it, on a pull request or an issue of neither
    - *Becomes:* News of its contribution, without a draft: an open thing names it in its note and notifies once, a thing whose reply went or that GitHub dealt with opens again, and an unknown one comes as new ([New commits, a reopen and ready for review](contributions.md#new-commits-a-reopen-and-ready-for-review))
- **`issue_comment` created, `pull_request_review` submitted or `pull_request_review_comment` created by the maintainer; `issues` closed, deleted or transferred; `pull_request` closed and merged or not**
    - *Counts when:* The issue or the pull request is neither of the maintainer nor of a bot
    - *Becomes:* Its open thing is done, and its message says why ([A comment on an issue or a pull request](contributions.md#a-comment-on-an-issue-or-a-pull-request))
- **`issues`, `pull_request` or `discussion` edited, by anyone**
    - *Counts when:* It is neither of the maintainer nor of a bot
    - *Becomes:* Its open thing shows the new title and text, edited in place, which notifies nobody; the quote of a comment and a draft stay
- **`issue_comment`, `pull_request_review`, `pull_request_review_comment` or `discussion_comment` edited**
    - *Counts when:* Its author is neither the maintainer nor a bot, on an issue, a pull request or a discussion of neither
    - *Becomes:* The message that quotes it follows, in place, such as when its author adds the log that he forgot; an edit of an older comment changes nothing
- **`check_run` completed on the default branch, for an app that keeps the event *Check run*, which `github-app.json` no longer asks for**
    - *Counts when:* The check is required by the rulesets of the branch and failed, timed out or didn't start, and isn't a job of GitHub Actions, whose run pages as its workflow
    - *Becomes:* An entry of the alarm of the repository; a pass of the same check takes it out
- **A run ended**
    - *Counts when:* `release.yml` or `verify-release.yml` failed, outside a pull request; the build of a release, `build-release.yml`, is a reusable workflow that fails as the run of `release.yml`
    - *Becomes:* An entry of the alarm, that of a first attempt once its rerun didn't help ([below](#what-notifies-and-what-waits)); a pass that belongs to the failure takes it out: a later attempt of the run that failed, a run started by hand, or any pass after which no release is a draft any more
- **A run ended on the default branch**
    - *Counts when:* Any other workflow failed, timed out or didn't start, in a run of the repository itself outside a pull request, such as one of a push, a schedule, a bot or a start by hand
    - *Becomes:* One message per workflow, once a rerun didn't help; each run that fails again edits it, and a run that passes the jobs that failed turns it ✅ ([A workflow that fails on main](releases-and-failures.md#a-workflow-that-fails-on-main))
- **`issues` opened by a bot**
    - *Counts when:* It has the label `bot-failure` of the bot-health bot
    - *Becomes:* The pager reads the run that the issue names and takes it as the end of that run of its workflow, also at each edit, as the bot makes one at each new failure: a failure that the pager had changes nothing, and one that it missed pages now. Without a run that it can read, an entry of the alarm, which an edit changes and the closing of the issue takes out.
- **`code_scanning_alert` created, appeared_in_branch or reopened on the default branch**
    - *Counts when:* Its severity is high or critical, and nobody dismissed it
    - *Becomes:* An entry of the security message of the repository; fixed or dismissed takes it out. An alert that code scanning found first in a pull request comes as appeared_in_branch once the merge brings it to the default branch
- **`secret_scanning_alert` created, reopened or publicly_leaked**
    - *Counts when:* The alert isn't resolved
    - *Becomes:* An entry of the security message of the repository, with the kind of its secret and its file, never the secret; resolved takes it out ([A vulnerability report and a leaked secret](releases-and-failures.md#a-vulnerability-report-and-a-leaked-secret))
- **`repository_advisory` reported**
    - *Counts when:* A private vulnerability report
    - *Becomes:* A thing of its own, *🔐 Vulnerability report*, with its severity, its link and the days of `SECURITY.md`, never what it says ([A vulnerability report and a leaked secret](releases-and-failures.md#a-vulnerability-report-and-a-leaked-secret))
- **`repository_advisory` published**
    - *Counts when:* It is a report that the pager shows
    - *Becomes:* The same message: *✅ Published*
- **`check_suite` completed on a branch of release-please, or its `pull_request` edited, auto_merge_enabled or auto_merge_disabled**
    - *Counts when:* The pull request is a release: open, of the repository itself, no draft, into the default branch; and GitHub calls it clean, with every required check green and up to date, or its checks run only once it is wanted ([How a release goes out](releases-and-failures.md#how-a-release-goes-out))
    - *Becomes:* The release message with its notes and 🔀 **Merge**, or 🚀 **Release** while its checks wait; new notes edit it in place. One with auto-merge on says nothing, since GitHub merges it by itself ([below](#what-notifies-and-what-waits)), unless a check that it needs fails: *⛔ Release 1.2.3 is stopped*
- **`pull_request` synchronize, closed and merged or not; `release` published**
    - *Counts when:* It is the release that the message shows
    - *Becomes:* The same message: *updated*, *merged*, *✅ published*, or, closed without a merge, *✅ Done* without 🔀 Merge; once it is open and green again, or a new one is, a new message comes
- **A run ended**
    - *Counts when:* `visual.yml`, the visual check, passed on a pull request of the repository at its head, which is one of the maintainer or of a bot, and a picture looks different
    - *Becomes:* The pictures that look different, their changed pixels in red first, then before and after, in the topic of the release or of a thing of their own ([The pictures of a visual change](releases-and-failures.md#the-pictures-of-a-visual-change))
- **`pull_request` closed**
    - *Counts when:* It is one of the maintainer or of a bot, a release pull request included, whose pictures the pager shows
    - *Becomes:* Its pictures are done: ✅ in front of their topic

The issue *Upload the new social preview*, with the key `social-preview` in its marker, names no run and fails nothing: the bot keeps it open while GitHub shows another picture than the committed `.github/social-preview.png`, which only a person can upload, so its entry says *🖼 Upload the new social preview* and links the issue, with the picture to save and the way to the settings. 🛠 Start fix can't make the upload: an alarm with only this entry, or this entry and events of GitHub that fail, offers none, and 🛠 Start fix of an alarm with other entries leaves it out

A bundle whose last entry is gone turns green by itself, and a new failure after that opens a new message, which notifies.

A new entry of an open bundle, such as a release that fails while a check of the alarm waits for its fix, or a leaked secret while a code-scanning alert does, is news as well ([decision 0022](decisions/0022-a-new-entry-of-an-open-bundle-notifies-once.md)): the message, edited in place, lists it, and a short message below it in its topic, *🚨 New in this alarm* or *🛡 New in this security message* with the entry, notifies, since an edit notifies nobody.

It answers the bundle's message and has ⬇️ **Show**, which brings that message back to the end of the topic. The new entries of the ten minutes after a notice of the bundle, such as a push that breaks a few checks or the alerts of a new query of code scanning, come quietly, and a bundle that ⏰ **Later** put aside comes back at once.

An entry that is there already and changes, such as a check that fails again, edits the message, quietly, and GitHub's second delivery of the same event changes nothing.

An entry of the alarm keeps the run of GitHub Actions that failed, where it names one: a release run by its id, and an issue of the bot-health bot whose run the pager can't read by the run in the marker of its body, `<!-- bot-health {"run": 31, …} -->`, which the bot writes anew at each failure. Such an entry gives the alarm 🔁 **Rerun**.

A release that fails says below its entry what broke it, as [a workflow that fails](releases-and-failures.md#a-workflow-that-fails-on-main) does: the job that failed and its step, the first error of the job, and the change after which the release failed first, when a push brought it. The notice of a new entry says it as well, and the control repository gets no word of the error.

The entry of a release leaves the alarm only with a pass that belongs to its failure: a run of a push or of the schedule passes as soon as it finds nothing to release, also while the release that failed is still a draft, which only a run started by hand or a later attempt of the failed run takes up.

So a later attempt of the run that failed, such as one of 🔁 Rerun, and a run started by hand take the entry out; any other pass takes it out only when none of the ten newest releases of the repository is a draft any more, which the pager reads with a token of the app for `contents: write`, since GitHub lists drafts only to a token that may write the contents.

Releases that can't be read keep the entry. A draft that the maintainer keeps on purpose, such as one started by hand, holds the entry of a release in the same way, until a later attempt of the failed run or a run started by hand takes it out.

A message shows what its thing says, so that it needs no visit to GitHub. A contribution quotes the first 1500 characters of its issue, pull request, discussion or comment, without the HTML comments of its form, escaped and folded as `<blockquote expandable>`, in the room that its draft and its note leave below the 4096 characters of Telegram. A quote of up to 600 characters and ten lines is open; Telegram folds a longer one, which a tap unfolds.

A release shows the notes of its pull request, after `<!-- The notes of the release follow. -->` or else the first `---`: headings in bold, items as *• text #56* with the number linked and the links to commits left out, at most 15 lines or 1200 characters and *… and N more* for the rest, below *⚠️ Breaking changes* when the notes have a section of breaking changes or the major version goes up from 1 or above.

A pager that speaks another language than English shows them in its own, as [the notes of a release in your language](releases-and-failures.md#the-notes-of-a-release-in-your-language) says.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-contribution-en.dark.png">
  <img src="images/screenshots/chat-contribution-en.png" alt="A new issue in the topic of its contribution: sam-lee reports that the sync of paperless-sync stops when a tag has a slash, quoted in the message, with the buttons Draft a reply, Assistant again, Later and Ignore. A minute after Draft a reply, the same message, edited, shows the draft of a reply in the maintainer's voice, with the buttons Send, Edit, Later and Ignore">
</picture>

## What notifies, and what waits

A message is worth its notification when something is left for you to do once you read it. So the pager gives what mostly ends by itself a moment, and tells of one cause once ([decision 0362](decisions/0362-only-what-waits-for-the-maintainer-notifies.md)):

- **A release that merges by itself says nothing.** GitHub merges a pull request with auto-merge on within seconds of its last check, so its message would offer 🔀 Merge for something that is over. When it is still open half an hour later, the message comes after all, with the note that auto-merge is on; and it comes at once when auto-merge is turned off. Neither does one that the release bot of the blueprint releases by itself in its daily run: where it says so in its pull request, or a release of nothing but updates of dependencies. Such a release shows when it is still open two days later.
- **A release whose checks wait gets half an hour,** in which it may be wanted on GitHub already. Then its message comes once, and grows in place with each merge ([How a release goes out](releases-and-failures.md#how-a-release-goes-out)).
- **A release that fails waits for its rerun,** as the failure of any other workflow does: ten minutes for one to start, and as long as it runs, for six hours at most. A rerun that failed too pages at once.
- **A failure waits for a newer run of its workflow** that is queued or runs already, such as that of the push with the fix, for an hour after it failed first at most.
- **A workflow that comes and goes gets an hour.** When it was green less than twelve hours before, you saw its last failure today: the next one is news only if it stays.
- **One cause notifies once.** When one push breaks several workflows, or the same workflow fails in several repositories, such as a scanner that a new advisory reached, the first message notifies. The others come quietly, each with its own buttons in its own topic, and name the one that they came with. When that one is green and another still fails, its next failure is a new message, which notifies.
- **The pictures of your own pull request that merges by itself** come quietly.
- **A second comment on a discussion** within ten minutes of the first replaces its message quietly, as the quick comments on an issue notify once.

Nothing is lost: what came quietly is in its topic, and [/open](buttons.md#open-in-the-chat) lists whatever still waits.

## Quiet hours

With `QUIET_HOURS` in `wrangler.jsonc`, such as `22:00-07:00` in your `TIME_ZONE`, no message of the pager notifies between these two times ([Set up](setup.md#your-copy)). Empty, as it comes, every message notifies at its hour.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-night-en.dark.png">
  <img src="images/screenshots/chat-night-en.png" alt="The message of Repo Pager at 07:00, after the quiet hours: Came in your quiet hours, and still waits for you: 3, with the issue Sync stops when a tag has a slash and the release 1.7.0 of paperless-sync, and the alarm of repo-blueprint, each a link">
</picture>

- **Nothing waits:** each message comes at once, with its buttons and in its topic, as Telegram delivers a silent one. Whoever is awake sees and presses as by day.
- **After them, one message:** *🌅 Came in your quiet hours, and still waits for you*, which notifies, with the first run of the schedule after they end. It lists what came or had news in them, as [/open](buttons.md#open-in-the-chat) does.
- **Only what still needs you:** a thing that is done by then, such as a workflow that passed again, and one that you put aside with ⏰ Later are left out, and when nothing is left, no message comes at all.
- **Everything is quiet,** a leaked secret and a vulnerability report too: an hour at which you would act on one belongs outside the quiet hours. Only a pager that [stands still](when-something-breaks.md#a-setting-that-is-missing-or-wrong) says so at any hour.

The pager keeps the ids of the messages and the topics that came silently, 200 of each at most, in the storage of the Durable Object, and nothing of what they say (`src/quiet-hours.ts`). A night in which something came costs a row of that storage per message, and one list of Workers KV with a read of each open thing in the morning.

## What waits for long

A contribution that nobody answered sinks below the topics of a busy week. With `WAITING_DAYS` in `wrangler.jsonc`, such as `7`, one message comes each Monday morning, at the end of your [quiet hours](#quiet-hours) or at eight o'clock: *📅 Waiting for you for more than 7 days*, with what is open since then, as `/open` lists it ([decision 0363](decisions/0363-what-waits-for-long-is-told-of-once-a-week.md)).

What you put aside with ⏰ Later is left out until it comes back, and when nothing waits so long, nothing comes. Empty, as it is, the pager tells of nothing a second time. A thing counts from the moment it came or opened again, and one from before the pager kept that moment counts as waiting for long. It costs one list of Workers KV a week, with a read of each open thing.

## Texts and languages

Every text that the pager sends comes from one catalog per language, `src/texts-en.ts` and `src/texts-de.ts`, and `LANGUAGE` in `wrangler.jsonc` chooses one: the messages and their states, the buttons, `/help`, the answers of the buttons, the errors that it shows and the reminder of the token.

A text names its parts in braces, such as `{repo}`, and what fills them, such as the title of an issue or the name of a check, goes in as GitHub says it. The rules hand on what they mean, such as why a release may not merge yet, as a key of the catalog with its values, and the pager words it; the logs stay in English.

Both catalogs have the same keys, which the compiler checks, and the same placeholders, tags and emojis, which `test/texts.test.ts` checks: a new text takes an entry in both.

After a change of `LANGUAGE`, a message speaks the new language once its thing changes; what its record keeps as text, such as its note, the entries of a bundle and the reminder of a token that GitHub refuses, keeps the words that it was written with; the reminder of a token's day is written anew whenever it comes again.
