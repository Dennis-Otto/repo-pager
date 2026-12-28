# Changelog

All notable changes, by release. Each pull request that changes something for
users describes it in a file of its own in `changelog.d/`, or under Unreleased. The
release bot makes that text the section of the next release, or lists the pull
requests when there is none.

## Unreleased

## [0.20.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.20.0...v0.20.1) (2026-12-28)

### Bug fixes

* **deps:** let fast-check 5 pass ([#394](https://github.com/Dennis-Otto/repo-pager/issues/394)) ([49daccf](https://github.com/Dennis-Otto/repo-pager/commit/49daccf1e8aad30a0257bf98fedd2bbf5dd2ceb1))

## [0.20.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.19.0...v0.20.0) (2026-12-23)

### Features

- **What waits for more than a week comes again each Monday.** `WAITING_DAYS` in `wrangler.jsonc` is `7` now, so one message on Monday morning names what still waits for you. In your copy, empty the value if you don't want that message.

## [0.19.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.18.1...v0.19.0) (2026-12-23)

### Features

- **`/releases` lists every release that could go out,** of every repository that the pager watches, each with a 🚀 of its own: also one that the chat doesn't show yet, and one that its release bot would publish by itself only once a day. One tap runs its checks and publishes it once they are green.
- **✅ Send answers a comment in the code in its own thread,** where whoever wrote it looks for the answer, in place of a new comment on the pull request. Where the thread takes no reply, such as after the comment was deleted, it goes onto the pull request as before.
- **A text in the topic of a release can do more:** *hold it back*, *run its checks again* or *fix it* brings the button for it, and *why?* is answered from the log of the check that stops it. It needs the newest template in your control repository, which its workflow *Template* brings.
- **A step that a message asks for is a tap away:** `/status`, `/help`, the message of a wrong setting and that of a release that isn't live link to the place in the guide, in your language, where they named a file such as `docs/setup.md`. The commands of a reminder are copied with a tap.
- **`/help` fits on a screen,** and the messages of a limit, a token and a setting say first what happened and then what to do.
- **Every message on one page:** [Which messages come, and when](https://dennis-otto.github.io/repo-pager/messages.html) lists each with when it comes, whether it notifies and what there is to do. The page *How it works* is an overview with a page for each question.
- **🚀 Release needs no `GITHUB_USER_TOKEN`** where the release bot takes the word of the app, as that of a coming release of the blueprint does.
- **A message follows the comment that it quotes** when its author edits it, such as to add the log that he forgot.

### Bug fixes

- **A new discussion whose event failed comes again,** also when another discussion was busy in the meantime, as a new issue and a new pull request do.
- **An answered reminder stays answered:** ✅ Renewed on the reminder of Claude's token is the last word for that day. The same reminder came once more on the day itself, although the token was new, when `CLAUDE_TOKEN_EXPIRES` still had the old day. The message now says to write the new one.
- **A failure no longer hides behind a rerun that waits,** such as for an approval that nobody knows of: it shows after six hours.
- **The pictures of a visual change leave out what nobody sees** also where the report comes from the blueprint's own check, which says so in another word than the pager read.
- **One draft per comment:** when Telegram refused the notice of a comment, the comment came again and asked Claude for a second draft, from your weekly limit.
- **A topic that Telegram refuses to delete or to rename** no longer holds up the others for a day.
- **A day in `CLAUDE_TOKEN_EXPIRES` that the calendar doesn't have,** such as `2027-02-30`, moved the reminder into the next month, too late. It now counts as the last day of its month, and `/status` says so.

## [0.18.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.18.0...v0.18.1) (2026-12-23)

### Bug fixes

- ✅ **Done** on the reminder of what the GitHub App lacks holds: nothing that it named reminds again, also when a part of it is there by now, after a new version of the pager, without its topic and after 30 days. Only something else that is missing does, or what was there in between. `/status` goes on naming what is missing and says that you put it aside.
- The reminder and `/status` say how to subscribe the app to a missing event, one step a line: which permission GitHub's page wants before it lists the event, what to do when the event isn't in the list all the same, and what comes at most by mail from GitHub without it. The set-up guide says the same.

## [0.18.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.17.0...v0.18.0) (2026-12-23)

### Features

- **The alarm of a failed release says what broke it,** as a failing workflow does: the job and its step, the first error, and the change after which the release failed. Whether it needs you no longer takes a look at the log.
- **🚀 Release lets a release go out with one press.** The release bot of the blueprint runs the checks of its pull request only once somebody wants the release. The pager now says that one waits and what is in it. A press turns auto-merge on, and the release goes out by itself once its checks are green; a quiet line says when it is out, and ✋ **Hold back** takes the press back. The GitHub App needs no new permission: where GitHub refuses auto-merge to it, the pager starts the checks with `GITHUB_USER_TOKEN` and merges itself.
- **A release that gets stuck says why.** When a check that it needs fails, also in its rerun, the message says which, with its first error, 🔁 **Rerun** and 🛠 **Start fix**. That holds for every release with auto-merge on, also one that the chat never showed, and one that is still open six hours later says so.

### Bug fixes

- **A release that goes out by itself no longer notifies:** one that the release bot of the blueprint merges in its daily run, and one of nothing but updates of dependencies. It shows only when it is still open two days later.
- **🔀 Merge on a release that somebody else merged in the meantime** says so, and its message follows.
- **The notes of a release stay translated when a change joins them:** the lines that it had keep their translation, and only new ones show in English until theirs comes.

## [0.17.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.16.0...v0.17.0) (2026-12-23)

### Features

- **Your phone rings for what waits for you, and for nothing that ends by itself.** A replay of two busy weeks of ten repositories brings half as many notifications as before, and none of those from people is missing:
  - A release with auto-merge on says nothing any more: GitHub merges it in the moment in which its checks pass. If it is still open half an hour later, its message comes, and says so.
  - A release that fails waits for its rerun, as every other workflow does, and any failure waits while a newer run of its workflow is on its way.
  - A workflow that was green a few hours ago gets an hour before it rings again.
  - The same workflow in several repositories, or several workflows of one push, ring once. The others come quietly, with their own buttons, and name the first.
  - The pictures of your own pull request that merges by itself come quietly, and so does a second comment on a discussion within ten minutes.
- **A failing workflow says what broke:** the step, the first error that says more than an exit code, and the change after which it failed. More often than not, that is all that you would have opened the log for.
- **🛠 Start fix** is there for every failing workflow now, beside 🔁 Rerun. It needs no change in your control repository.
- **Ask about a contribution from anywhere in the chat:** *what can I answer in paperless-sync#724?* in General, or the address of its page, is about that thing now, as in its own topic, and brings the reply as a draft with ✅ **Send**. A reply to a message that names one works as well. Your control repository needs nothing new.
- **What waits for long comes back once a week,** if you want it: set `WAITING_DAYS` in `wrangler.jsonc`, such as `7`, and one message each Monday morning lists what has waited for you for longer than that. Empty, as it comes, nothing changes.
- **🗑 Delete topic** is there in a topic that a thing left as well, *↪️ Moved*, which only went by hand before.

### Bug fixes

- **The daily health check notices that you blocked the bot:** Telegram still takes its token then, so the check passed while no message could reach you.
- **The notes of a release can no longer be translated twice:** a second write of a record within a second, which Cloudflare refuses, waits for its second. The event failed before and came again, and with it a second run of Claude for the same notes.
- **A press that waited too long for its answer** tells you why it did nothing, in a message, and takes its button away all the same.
- **A German line of the notes with a link before a comma** stays German.

## [0.16.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.15.0...v0.16.0) (2026-12-23)

### Features

- **A question in the topic of a thing is answered with the thing at hand:** *what can I answer him?* below a comment, or *why?* below a failure. Claude reads the thread, the notes or the logs on GitHub itself. This part comes with the next pull request of the workflow *Template* in your control repository.
- **And brings the reply:** when you ask what to answer, the reply comes below the answer in the language of the person, with ✅ **Send** and ✏️ **Edit**, also when the thing was done already.
- **❤️ React** answers a comment at one tap: a heart on it on GitHub, and the thing is done. It is there for every comment that waits, and for the thanks with which someone closed their issue.
- **A quote shows more:** up to 1,500 characters of a comment or an issue, and one of up to ten lines is open at once, without a tap to unfold it.
- **The chat says when GitHub has no free runner:** two minutes after your question, or in the message of the thing for a draft and a fix, instead of nothing until the answer comes.
- **⏰ Later with a choice:** a press puts the thing aside for the usual hours, as before, and the message then also offers ⏰ **In the morning** and ⏰ **In a week**. The morning is the end of your quiet hours, or eight o'clock, in your time zone, and the message names the exact time.
- **`/clear` tidies the chat:** it says how many done things still have a topic, and one press deletes all of those topics, those of ignored things and of earlier releases included. What still waits for you stays.
- **The menu of Telegram** gets the commands of the pager by itself, in your language, and a new command with the release that brings it. The step of the set-up for it is gone.

### Bug fixes

- **A comment no longer looks done because someone marked an answer.** Thanks and the mark often come within seconds of each other, and the comment then showed ✅ with 🗑 alone. Now it waits for you, and says that an answer was marked.
- **A comment below a question that has its answer comes at all:** a further question there was dropped without a word.

## [0.15.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.14.0...v0.15.0) (2026-12-22)

### Features

- **Quiet hours:** set `QUIET_HOURS` in `wrangler.jsonc`, such as `22:00-07:00` in your time zone, and no message notifies between these two times. Each still comes at once, silently and with its buttons, and after them one message lists what came and still waits for you; when nothing does, none comes. Empty, as it is, everything stays as it was.
- **The pager says what your GitHub App lacks:** a release that reads a new event or uses a new permission stayed silent about it until you followed its notes. Now the pager compares your app and its installations with its manifest once a day and after each update, and reminds you once, with what is missing and the page of GitHub that adds it. The reminder closes by itself once nothing is missing, and `/status` names the same.
- **A wrong setting says so in the chat:** with a secret that isn't set, or a value in `wrangler.jsonc` that the pager can't take, it used to stand still with a line in the log alone. Now it sends one message that names each such setting and what it takes, answers any text with the same, and marks the message ✅ once the settings are right.
- `/status` names the last daily limit of the free plan of Cloudflare that was used up, for a week.
- **One script sets a pager up:** `node scripts/set-up.mjs` in your copy asks for the few things that only you know, and does the rest of the set-up with them: your values in `wrangler.jsonc`, the private control repository, the Worker on Cloudflare, your chat id, every secret, the webhook and the commands of the bot, and the GitHub App. At the end it asks the new pager how it is. Run it again whenever it stopped: it goes on with what is missing. The steps by hand stay as they were.

### Bug fixes

- **🗑 Delete topic deletes the topic in which you press it, every time.** Once the next version of a repository was ready, the topic of the version before answered *This button is out of date* and stayed, and once that version was published too, the press deleted its topic instead. The same button now also works in the topic of a thing that the pager has forgotten after 30 days, and in that of a workflow that is green again and has just failed anew. Only the topic of a thing that is open again stays, and the press says so. The buttons that are in your chat already work too.
- **A button that no longer does anything says why:** in place of *This button is out of date*, the answer names how the thing is now, such as *✅ Green again*, and its message then has the buttons that act. An older message keeps 🗑 Delete topic.
- The ✅ topic of a workflow that failed once more and then passed on its own goes after `DONE_TOPIC_HOURS` again; it stayed for good.
- 🔁 Rerun on a workflow that passed in the meantime turns its message ✅, instead of only saying so.
- A done thing that Telegram keeps out of its topic no longer shows a 🗑 that has nothing to delete, and one that gets a new topic now has it.
- **A new issue in an outage is no longer lost:** when the pager failed on the event of a new issue or pull request, such as in an outage of Telegram, any newer event of an issue in that repository kept it from coming again, also the label that a bot put on it a minute later. Now it always comes again, with the title and the text that it has by then, unless it was closed in the meantime.

## [0.14.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.13.0...v0.14.0) (2026-12-22)

### Features

- The reminder of a token that expires closes by itself once you renewed the token: the next run of the schedule that sees the new day marks it ✅ in place, without a message, also while ⏰ **Later** has it put aside. Before, it stayed open, with a countdown to a day that no longer applied, until you pressed ✅ **Renewed**. When GitHub refuses the token in the meantime, the reminder of that takes the place of the one of its day, so there is one open reminder per token.
- **Edited issues:** when someone changes the title or the text of an issue, a pull request or a discussion, its message and the name of its topic follow, without a notification.
- **Later:** a thing that ⏰ Later put aside says when it comes back, such as *Back on 2026-11-04 at 12:00 UTC*, in place of the hours counted from the press.

### Changes

- **License:** from this release on, Repo Pager is licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later) instead of MIT. Earlier releases stay under the MIT license that they came with.
- The READMEs and the home page say in half a minute what the pager is, whom it is for and what you need, instead of a table of fourteen rows and seven long paragraphs; the details are on the page *How it works*.
- The set-up lists what you need, and that Claude is optional. The step that makes your control repository stands under a heading of its own, no longer below that of the organizations, and step 7 says what to do when your account has no egress-firewall runner of GitHub, without which every draft and answer ended in 😢 after an hour.
- The pages say how a failure of the daily health check reaches you today: by an issue in your control repository that mentions you, also when the mails of GitHub Actions are off.
- *How it works*, *Set up* and *Costs* read well on a phone: lists in place of tables with paragraphs in their cells, shorter paragraphs, and links to each part at the top. The German pages link German pages on GitHub too.

### Bug fixes

- **An event that failed comes again:** when the pager can't handle an event of GitHub, such as in an outage of Telegram, it has GitHub deliver the event again, three attempts in all, and then tells you with the alarm of your control repository. This did nothing for a while: GitHub numbers its deliveries with more digits than the pager kept, so each attempt asked for a delivery that doesn't exist, and the event was lost without a word. The first run after the update also asks again for the events that failed in its last three hours.
- **An ignored thing stays ignored:** ✖ Ignore on an issue, a pull request or a discussion whose draft was still being written, after a newer comment came, no longer brings the thing back with a second run of Claude.
- **An answer comes once:** an answer to your text no longer comes three times when only its 👍 fails, such as when the daily writes of Workers KV are used up.
- **🔀 Merge waits for GitHub:** while GitHub still works out whether a release can merge, the press waits a few seconds instead of refusing at once, and a refusal says what is wrong: a check that isn't green, a branch that isn't up to date, or a conflict.
- **An alarm gets its buttons back when its fix didn't help:** what fails anew after 🛠 Start fix answered brings 🛠 Start fix and 🔁 Rerun back.
- `/open` lists #2 before #12, the notes of a release show names in code as they are, such as `__init__.py` or `**/*.ts`, and `scripts/register-app.mjs` prints no warning of Node on Windows.
- **A request is checked before it takes its turn:** the Worker now checks by itself where each request comes from, its headers before it reads the body and its signature before the request joins the changes of the pager. A body may have 25 MiB from GitHub and 1 MiB from Telegram or the control repository, far more than any of them sends, and has ten seconds to arrive. Nothing changes for your GitHub App, your bot or your control repository.
- When an answer of the control repository hits a daily limit of the free plan of Cloudflare, the pager tells you once that day, as it does for an event of GitHub.
- **Deleted and moved issues:** an issue that is deleted, such as spam, or moved to another repository no longer stays open in the chat; the same goes for a discussion that moves.
- **Releases:** a release whose pull request was closed without a merge is done, and no longer offers 🔀 Merge.
- **Pictures of a release:** the pictures of a release pull request whose visual check passed before the release was ready no longer stay open for good, and a newer head no longer sends them a second time below the release.
- **Late events:** your reply on GitHub whose event comes late no longer closes a thing that someone answered since, and an older comment on a discussion no longer takes the place of the newest one.
- **Later and the schedule:** a thing that ended or that you put aside again in the minute before its time no longer comes back as a new message.
- **Pictures:** a push that takes a branch back to an earlier head no longer sends its album twice.
- **Set-up:** spaces around `MAINTAINER_LOGIN` and `CONTROL_REPOSITORY` no longer matter, and a `MAINTAINER_LOGIN` that can't be an account of GitHub, such as `@octocat`, is named in the log in place of a pager that stays silent.
- The script that registers your GitHub App names the right command when the Worker isn't deployed yet: `npx wrangler deploy`. Before, it told you to run `npm run deploy`, which refuses on your machine.
- A text to the bot that GitHub didn't answer in time is no longer called *Not sent*, with the advice to write it again, though Claude may have started on it already: it keeps its 👀, waits for its answer in its thread as any other text, and a message says that whether it arrived is uncertain.
- A new text for a draft that Telegram failed to show keeps its prompt, so that you can write it again in reply to it. Before, the prompt was gone, and the text written again went to Claude as a question.
- The ✅ **Confirm** button of a proposal stays after a press that was refused, such as by GitHub for a moment or because a check isn't green yet, as long as its thing still offers the same action. Before, the answer said *press again*, but the button was gone.
- When you reply to a message and pick words in it with *Quote*, Claude gets these words first. Before, it got only the first 1000 characters of the message, so a question about the end of a long report was about words that it never saw.
- An album of photos with words below it gets no *The pager reads text only* for each further photo any more, and one without words gets that answer once.
- The event of an older release of the pager that arrives after a newer one no longer makes the pager wait for the older one and tell you a second time that Workers Builds didn't deploy.
- A topic that you deleted opens anew also when Telegram answers a new message with *TOPIC_DELETED*, and a long answer to a button ends with … instead of in the middle of a sentence or an emoji.

## [0.13.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.12.0...v0.13.0) (2026-11-19)

### Features

- A notice in a topic, such as *🚨 New in this alarm* or a new comment, now answers the message of its thing and has ⬇️ Show, which brings that message with its buttons to the end of its topic. When a message of a thing is sent anew, the old one also loses its buttons when it is older than 48 hours. A topic that a thing left behind is renamed *↪️ Moved*, and its old message there loses its buttons.
- A report of a run in its topic, such as *🧾 Run: Night run*, now has 🗑 Delete topic, and where the instance sets `DONE_TOPIC_HOURS`, its topic goes by itself once those hours are over, as the topic of a done thing does. The topics of the reports from before this version can't be found by the pager: delete those by hand once.

## [0.12.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.11.1...v0.12.0) (2026-11-17)

### Features

- The topics that were done before 0.11.0 now go by themselves, on an instance that sets `DONE_TOPIC_HOURS`: once, starting the hours of the instance after the first run of this version, the pager goes through the topics it still knows and deletes each that is done, with every message of it, also the topic of an older version of a release, which no button reached. Nothing needs to be done by hand. A pile of a few thousand topics is through within days, a few topics every 15 minutes, far below the daily limits of Cloudflare's free plan; the sweep never deletes a topic that still needs you, never touches the main view and sends no message, and once it is through it costs nothing more. An instance without `DONE_TOPIC_HOURS` keeps every done topic, as before. The topic of a published release whose next version comes within the hours of the instance now goes after them as well, where it stayed for good.

## [0.11.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.11.0...v0.11.1) (2026-11-17)

### Bug fixes

- The logs of the Worker no longer use up the daily allowance of Cloudflare's Observability. Workers Logs keeps every line that the pager logs, which it does only when something fails and says why, but no longer an event for each request of the Worker and each call of its Durable Object: a busy day on which nothing fails now writes no event at all, where it wrote about 21,000, and a day on which every delivery fails stays below a third of the allowance, also of the 0.5 GB a day that Cloudflare counts from 2026-12-01. Which deliveries came and how the Worker answered each stays in the recent deliveries of your GitHub App and in the metrics of the Worker, as [Costs](https://dennis-otto.github.io/repo-pager/costs/#what-you-still-see) describes. **Your step,** if your copy keeps a `wrangler.jsonc` of its own: take over its new `observability` block, with `"logs": { "invocation_logs": false }`.

## [0.11.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.10.1...v0.11.0) (2026-11-17)

### Features

- The chat shows what is open: a thing that is done, such as a published release, an alarm that is green again or an issue that closed, gets one button, 🗑 **Delete topic**, which deletes its topic with every message at one press, and so does an ignored thing, beside ↩️ Bring back. With the new setting `DONE_TOPIC_HOURS` in `wrangler.jsonc`, the pager deletes done topics by itself after so many hours, `0` within 15 minutes, in the runs of its schedule and without a request of its own; empty keeps them as before. A thing that opens again, such as an issue with a new comment, opens a new topic. **Your step:** set `DONE_TOPIC_HOURS` in your copy of `wrangler.jsonc`, such as `"24"` to keep a done topic for a day, or leave it empty; topics that were done before the update get their button with their next change, and you delete the rest by hand once.

### Bug fixes

- The pictures of a visual change no longer flood the chat: a pull request gets one message, which each newer commit edits in place, quietly, and one album at most, of the three largest changes that the eye sees, instead of an album of up to ten pictures for every commit. The message says how many pictures differ and by how much at most, and links the report of the check. When the report of the check says that the eye sees none of the changes, the message is one quiet line without an album, and the pull request of a bot that merges by itself, such as Renovate's with auto-merge, keeps its pictures in its check. The new setting `PICTURES` in `wrangler.jsonc` takes the album down, to `0` for none.
- The pager no longer uses up the free plan of Cloudflare on a busy day. It hears of each run of GitHub Actions once, as the end of its check suite, instead of three times for the run and twice for each of its jobs, and the Worker answers every event that means nothing at once, before Workers KV and the Durable Object; on a day with 11,746 runs, that is about 13,000 requests instead of 160,000. A run of the schedule while nothing is due reads nothing of Workers KV. **Your step:** in the settings of your GitHub App, under *Permissions & events*, untick the events **Check run** and **Workflow run** and keep **Check suite**, as [Set up](https://dennis-otto.github.io/repo-pager/setup/#4-the-github-app) describes; until then, their deliveries still count against the requests of the Worker, though they cost nothing else.
- When a daily limit of the free plan is used up all the same, the pager tells you once that day in Telegram, and the health check of the control repository gets the limit in the answer of the pager.

## [0.10.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.10.0...v0.10.1) (2026-11-15)

### Bug fixes

- A new comment or review whose notice Telegram refuses, such as with too many requests at once, now comes again with its notice when GitHub delivers the event again, instead of being taken as noticed and staying quiet.

## [0.10.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.9.1...v0.10.0) (2026-11-13)

### Features

- The pager can watch the repositories of an organization. Before, it served only the repositories of `MAINTAINER_LOGIN`, and the set-up registered the GitHub App only in a personal account, so someone whose repositories live in an organization learned only at the end of the set-up that nothing paged. Now the new variable `OWNERS` of `wrangler.jsonc` names organizations whose repositories the pager watches beside yours, separated by commas, and `node scripts/register-app.mjs "$WORKER" --org ORGANIZATION` registers the app in an organization. Who counts as you stays `MAINTAINER_LOGIN`, so what the other members of the organization open pages as a contribution. The README and the set-up guide say before the set-up which app and which control repository fit your accounts, and what an organization can't do yet. Without `OWNERS`, nothing changes; it needs no new permission and no new secret.
- The words below a photo, a file or a voice message now reach the control repository as a text does, with its 👀 and its answer: a screenshot sent into the topic of an issue with "is this the bug they mean?" is no longer dropped. Before, the pager read only the text of a message, which Telegram leaves empty for a photo or a file, so such a message got no reaction and no answer and looked like a dead pager. A photo, a file or a voice message without words now gets an answer in its thread at once, that the pager reads text only, and `/help` says so too. The picture, the file and the voice itself still stay in Telegram. It needs no new permission and no new secret.
- Write `/status` to the bot, and it tells you at once how your pager is, one line each: when its schedule last ran and the last failure that the runs since haven't got past, whether Telegram takes the bot and its webhook, whether GitHub takes the key of the app and whether the app is installed on your control repository, whether `GITHUB_USER_TOKEN` is set, and how many days each token has left. A line that fails names the step of the set-up guide that fixes it, so a new instance can check itself at step 6, before its control repository runs, and a quiet pager can be asked why without waiting for the daily check *Health* or opening Cloudflare. It only reads, names no secret, and `/help` mentions it. It needs no new permission and no new secret.
- The pager now follows a contribution past its first message also when the contributor answers a review or pushes the fix. Before, only a comment in the conversation reached it: a review of someone else, a reply in the thread of a review comment, new commits on a pull request, a reopened pull request or issue, and a draft made ready for review stayed silent, so a pull request waited unseen after you asked for changes. Now a review and a reply in a review thread come like a comment, quoted in the message with one notice in its topic, and new commits, a reopen and ready for review add a note such as *🔁 New commits by octocat.* with one notice; a thing that was done, such as after your request for changes on GitHub, opens again. Your own reviews end the wait for a reply as your comments do, and your pushes and those of bots mean nothing. Subscribe the app to the events *Pull request review* and *Pull request review comment* under *Permissions & events* in its settings; its permission *Pull requests* covers them, so no installation needs to accept anything.
- The pager now writes each moment of a message in your time zone. Before, *Failed on …* of a failing workflow and every other time came in UTC, so the hour was off and, near midnight, the day too. Set `TIME_ZONE` in `wrangler.jsonc` to a time zone such as `Europe/Berlin` or `America/New_York`; empty, it stays UTC, and a name that the Worker doesn't know is named among the settings that are wrong.
- The pager now notices when a release of its own didn't go live on Cloudflare. Before, Workers Builds deployed outside GitHub, and a build that only uploaded the release as a version without traffic, or one that never started, such as after a rename of the repository, showed only in the dashboard of Cloudflare: the release on GitHub said that a fix was out while the version before kept serving. Now the Worker knows its version, `/status` names it, and the health that the control repository asks for each day carries it as `version`, with `release`, the release of the pager that the Worker doesn't run yet. When the release of the pager's own repository still isn't live 30 minutes after GitHub published it, a message says so, once, with where to look. The pager hears of its releases when its app is installed on its own repository; it needs no new permission and no new secret.
- A text in the topic of a failing workflow can now end in a ✅ **Confirm** button. Before, a proposal of the control repository could name a contribution, an alarm, a security message or a release, but not the failing workflow, the red thing that the pager shows most often, so *run it again* or *ignore it* written there got an answer without a button. Now a proposal names a failing workflow by its file, and 🔁 **Rerun** and ✖ **Ignore** come with their button while the workflow offers them; a text in its topic tells the control repository the file as `path`. A control repository whose template doesn't know the new kind yet keeps working as before.
- A thing that you ignored can come back. Before, ✖ **Ignore** acted at once and left the message without a button, so a press that slipped beside ⏰ **Later** hid an issue and every later comment of its author for 30 days, or muted a workflow that fails on `main`, and the only repair was to remember it and look at GitHub. Now an ignored thing offers ↩️ **Bring back**, which opens it again, in place, as it was when you ignored it: its buttons come back, its topic loses ✅, and it no longer expires. A thing that waited for a draft, a fix or a rerun comes back with the button that starts one again. What happened on GitHub while it was ignored, such as a comment, shows with its next event, and an issue, a pull request or a discussion that ended there meanwhile comes back done. The button comes with what you ignore from this release on: the message of a thing ignored before keeps no button. It needs no new permission and no new secret.
- Write `/open` to the bot, and it lists what still waits for you, in one message: each thing that is open and still offers a button, grouped by repository, linked to its page on GitHub, with when ⏰ **Later** brings it back. Done and ignored things stay out, and with nothing open it says so in one line. Before, the topics of the chat were the only overview, where done, ignored and open things stand side by side. It only reads, acts on nothing and sends nothing to the control repository; `/help` mentions it, and the set-up guide shows how to register `/open`, `/status` and `/help` in the menu of Telegram. It needs no new permission and no new secret.

### Changes

- The README and the setup say what a watched repository needs: which messages work anywhere, and which need release-please, the release workflows, the visual check, the bot-health bot or the issue assistant of repo-blueprint.
- The home page of the website names all three tokens whose expiry the pager reminds you of, the redelivery of failed events and the daily health check.

### Bug fixes

- A failed release now stays in the alarm until the pass that takes it up. Before, any later green run of the release workflow took its entry out and turned the alarm ✅, also the run of the next push or of the morning's schedule that found nothing to release, while the release that failed was still an unpublished draft. Now a later attempt of the run that failed, such as one of 🔁 **Rerun**, and a run of the release workflow started by hand take the entry out, and any other green run takes it out only once none of the ten newest releases of the repository is a draft any more. It needs no new permission and no new secret: the pager reads the releases with the permission of the app to write the contents, which it has already, since GitHub lists drafts only to such a token.
- The reminder of a token that expires now says what is true when it shows. Before, it was written once, three weeks before the day, and never again: ⏰ **Later** brought it back with "expires in 21 days" also two days before the day, and on the day itself no message came for the token of Claude or `PAGER_FIX_TOKEN`, since their reminder of that day already existed. Now a reminder that comes back counts the days that are left then, and on the day a token expires a new message notifies you that it has expired, whether the first reminder is still open, put aside by ⏰ **Later**, or closed by ✅ **Renewed** while the day stayed the same. A token renewed with a new day gets its own reminders, as before, and a reminder of its old day that ⏰ **Later** put aside closes quietly when it comes back, rather than saying that the token expired. It needs no new permission and no new secret.
- The reply to every prompt of ✏️ **Edit** now becomes the new draft of its own thing. Before, the pager remembered only the latest prompt: after ✏️ Edit on a second draft, or on the same draft again, the reply to the earlier prompt went to the control repository as a question, which cost a run of Claude and an answer that nobody asked for, while that draft stayed as it was and its prompt stayed in the chat. Now each prompt waits a day for its reply, apart from the others. A prompt that is still open while you update the pager no longer finds its draft: press ✏️ Edit once more. It needs no new permission and no new secret.
- An event of GitHub that the pager failed to handle is now delivered again, or shown in the alarm, also on a busy day, such as during a rollout over many repositories. Before, the schedule looked only at the 300 newest deliveries of the app, which hundreds of workflow runs fill within one quarter of an hour, so a failed event behind them was lost without a sign. Now each run reads the failures of the last three hours on a list of their own, and the other deliveries back to the run before, and the log of the Worker says when it can't read back as far as it should.
- A button that acted on GitHub now acts once, also when Telegram fails right after. Before, the pager saved what a press did only once Telegram took the change of the message: when Telegram answered with an error, such as in an outage or with a 429 that asks to wait long, the reply was posted, the fix started or the release merged on GitHub, but the message kept its buttons, the press got no answer, and a second press of ✅ **Send** posted the same reply in a discussion again, or 🛠 **Start fix** started a second run of Claude. Now the new state is kept as soon as GitHub has acted, the press gets its answer, a second press is refused as out of date, and the next change of the thing shows the right message. This holds for ✅ **Send**, 🛠 **Start fix**, ✍️ **Draft a reply**, 🔀 **Merge**, 🤖 **Assistant again**, 🔁 **Rerun** and the answer to a question of an agent. It needs no new permission and no new secret.
- One thing that Telegram or GitHub refuses in a run of the schedule, such as a message that is too long, no longer stops the rest of the run. Before, the first such error ended every run at the same thing for as long as it kept failing, so the events of GitHub that failed were not delivered again, and the reminders and the renames of topics waited. Now each thing goes on its own: the one that failed goes to the log and comes again in the next run, and the others, the later steps and the redeliveries still run. The schedule shows only as many things as the calls of a run allow, so a run with many things due no longer stops in the middle of one, and a thing whose new message went out stays at that message, also when the delete of its old message fails, rather than coming again with live buttons on both. The answer to the check of the pager's health names the last thing that failed, as `failure`.
- The tests of a copy now pass with its own values in `wrangler.jsonc`. Before, some tests held on to the maintainer, the control repository and the language of the maintainer's own instance, so a copy that set its own, as the set-up guide asks, failed its required check *check (node)* and couldn't merge a change of its own or take an update through a green pull request. Now the tests take these values from `wrangler.jsonc`, and `bash scripts/check.sh` runs them once more with those of another instance, so that such a test can't come back. The Worker itself is unchanged.
- `node scripts/register-app.mjs` no longer creates the GitHub App when Wrangler couldn't store its secrets. GitHub hands out the private key and the webhook secret of a new app only once, and before, a Wrangler that wasn't signed in or a Worker that wasn't deployed yet left an app on GitHub whose key was lost, with only `wrangler secret put NAME failed` to go on. Now the script checks with `wrangler secret list` that Wrangler reaches the Worker before it sends the manifest to GitHub, and stops with what to do when it can't. Should a secret still fail to reach the Worker, it names the secrets that are stored and those that are missing, and the page of the app's settings where you make a new private key and set a new webhook secret, or delete the app and run the script again.
- A free text of more than 4000 characters, such as a pasted log, now gets an answer in its thread at once that says how long it is and what the control repository takes, and goes nowhere. Before, the pager sent it, the control repository refused it in a run that failed red, and the text showed 👀 for an hour and then 😢 without a reason. 🛠 Start fix now sends only the entries of its repository, each label cut to 300 characters, so a failed event of GitHub in the same alarm, or an alert with a long description, no longer makes the control repository refuse the whole fix and leave the thing in *fixing* for an hour.
- Every button press now gets an answer, and every text a reaction. Before, a press whose handling failed in a way the pager didn't expect, such as when Telegram refused the change of the message with a 5xx before GitHub was asked, or a write of Workers KV failed, left the button in Telegram's loading state until Telegram gave up, and nothing told you whether it had acted. Now such a press gets the alert *😢 The pager failed on this press, and whether it acted is uncertain*: look at the thing on GitHub, then press again. A free text that GitHub refused to pass to the control repository, such as when the app may no longer dispatch there, now gets 😢 and a message in its thread with GitHub's reason, and a text whose handling failed otherwise gets 😢 and a message that the pager failed on it, instead of no answer at all. The error still goes to the log of the Worker. It needs no new permission and no new secret.
- A new failure or security alert that joins an open bundle of its repository now notifies you. Before, only the message that opened the alarm or the security message rang; every entry after that only edited it, and an edit in Telegram notifies nobody, so a failed release, a broken required check, a high alert of code scanning or a leaked secret came without a sound whenever the bundle already held an entry. Now the message still lists the new entry in place, and a short message below it in its thread, *🚨 New in this alarm* or *🛡 New in this security message*, notifies. The new entries of ten minutes after a notice of the bundle, such as a push that breaks a few checks at once or the alerts of a new query of code scanning, notify once, an entry that fails again only edits the message, as before, and a bundle that ⏰ **Later** put aside comes back at once with a new entry. A comment on an issue or a pull request whose thing moves from the main chat into its thread with it now notifies as well. It needs no new permission and no new secret.
- A pull request of someone else from a fork now pages when it opens, also when its branch is named like one of release-please, such as `release-please--branches--main`, which a fork that runs release-please gets by itself and anyone can choose. Before, the pager took every such pull request for a release and stayed quiet: it came without a message and without a draft, its end didn't tick its thing off, and new commits on it brought no news. Now only a branch of release-please of the repository itself makes a release, and every other pull request is a contribution like any other. It needs no new permission and no new secret.
- A high or critical alert of code scanning that was found first in a pull request now pages once the merge brings it to the default branch. GitHub creates such an alert on the branch of the pull request and, after the merge, says only that it appeared on the default branch, which the pager ignored, so the most usual way of a severe alert onto the default branch, a merged pull request, came without a message. An alert that someone dismissed stays quiet, and an alert that paged already isn't listed twice. It needs no new permission and no new secret.
- The website shows the mark of Repo Pager, the speech bubble with a bell of its social preview, as the logo in its header and as the icon of its tab, in place of the stock icon of its theme.
- 🤖 **Assistant again** now starts the issue assistant on the default branch of the repository. Before, it always asked GitHub for `main`, so in a repository whose default branch has another name nothing started, and the button said that the issue assistant didn't take the override yet, which was wrong: every refusal of GitHub other than an unknown input `override` now shows GitHub's own reason.
- The set-up guide no longer leaves the webhook of Telegram without its secret. Its commands kept the token of the bot, the address of the Worker and the random secrets in variables of the shell without saying so, and in a new shell step 5 set the webhook without the secret, so the Worker refused every update. The guide now says to run every step in the same shell, reads the token of the bot in a step of its own, and each command that needs a variable stops with what to do when it is empty, with how to make a random secret anew. It also says to delete `.github/dependabot.yml` of a new control repository, as its template asks, and that a copy of the pager needs none of the workflows that it brings along.
- 🤖 Assistant again in a repository without the issue assistant, or one that `GITHUB_USER_TOKEN` can't see, now answers *… has no issue assistant … Nothing was started.* instead of a bare *GitHub refused: Not Found*.
- The German website has the page *Releases und Cloudflare*, which its guide of the setup links at the step that creates the Worker, German names in its whole menu, a German description for the previews of its links, and says at the links of the architecture and the security design that they are English.
- A call to Telegram or GitHub that hangs no longer holds up the pager. Before, no call had a time limit, and since the pager handles one change after the other, one slow answer kept every event of GitHub, every press of a button and the schedule waiting behind it: the events ran past GitHub's ten seconds and failed, and a button showed its loading state with no answer. Now each call ends after five seconds, with the reading of its answer, and the download of the artifact of a visual check after twenty. An event whose call ends there answers `500` and comes again, and a button answers *⏳ GitHub gave no answer in time, and whether it acted is uncertain*, so that you look on GitHub before you press again; an answer you wrote to an agent's question says the same of its save. It needs no new permission and no new secret.
- The pager now checks on its own that a translated line of the notes of a release adds no link. Before, it kept a line from the control repository when it kept the references and names of code of its English line, also when it added a URL, a host such as `example.com`, an address of e-mail, an `@name` or a `/command`, which Telegram links by itself, and relied on the check of the control repository to refuse such a line. Now such a line shows its English, as a line that lost a reference does, with the same rule as the control repository's.
- A workflow whose rerun from 🔁 Rerun is cancelled, by hand or by the concurrency group of its workflow, no longer stays at *🔁 The failed jobs run again…* without a button until some later run of it ends: its message fails again, edited in place, with 🔁 Rerun back and the note *⏹ The rerun was cancelled.*
- A thing that ends while ⏰ Later has put it aside, such as an issue closed on GitHub, an alarm whose last entry turned green or a release merged on GitHub, no longer keeps the line *⏰ Back in N h* in its finished message, and a release merged within the hours of Later no longer comes back as a new message that notifies. A release that an update takes back to ready still keeps its Later.
- The album of a visual change no longer shows an animation as three pictures that don't fit together. Before, it showed the changed pixels of one frame, such as step 4, beside the first frame of the animation before and after, so the change looked like another picture. Now each changed picture comes as one photo, the place of its change before and after of the same frame with the changes framed in red, captioned with how much it changed and, for an animation, the frame, such as *frame 4 of 7*; this needs the visual check of the next release of the blueprint. With an older visual check, an animation shows its changed pixels alone, captioned as one frame of the animation. With one photo per picture, an album now holds up to ten changed pictures.

## [0.9.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.9.0...v0.9.1) (2026-11-10)

### Bug fixes

- A red workflow on `main`, and any other thing whose topic Telegram refused, now shows in its own thread once Telegram opens threads again. Since 9 November 2026 Telegram refuses every new thread of a bot's private chat (`BOT_TOPIC_WRONG_HOME`, [tdlib/telegram-bot-api#944](https://github.com/tdlib/telegram-bot-api/issues/944)) and still posts *"…" was created* in the main chat, with no thread behind it: the message then had to go into the main chat, and stayed there. Now an open thing that waits there moves into a thread of its own with its next change, such as the next failed run of its workflow, quietly, and its message in the main chat is deleted; Telegram deletes no message older than 48 hours, so such a one only loses its buttons there and shows the thing as it is now. While Telegram refuses threads, the pager asks for none for an hour, then two, then four, so an outage no longer leaves a notice of a thread that isn't there with each message; a passing error of Telegram, such as a 5xx, pauses nothing. A done thing stays where it is. It needs no new permission and no new secret.

## [0.9.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.8.2...v0.9.0) (2026-11-10)

### Features

- A pager in German shows the notes of a release in German: the headings of the kinds of change at once, such as *Neue Funktionen* for *Features*, and the items once the control repository translated them with your Claude subscription, which edits the message in place without a second notification. Links such as #791, scopes such as `deps:` and names of code stay as they are, and a failed or slow translation leaves the English. The control repository needs the job for `pager-translate` from its template for the items.

### Bug fixes

- The topic of a release follows its version and gets its ✅ even when Telegram refused the rename at the moment: the schedule tries a refused rename again for a day, so a topic no longer keeps the name of an older version, such as *📦 repo-blueprint 1.15.1* above the message of 1.16.0.

## [0.8.2](https://github.com/Dennis-Otto/repo-pager/compare/v0.8.1...v0.8.2) (2026-11-09)

### Bug fixes

- An alarm that only asks you to *🖼 Upload the new social preview* no longer offers 🛠 **Start fix**, which can't make that upload and only cost a run of Claude: it offers ⏰ Later and ✖ Ignore, as an alarm of failed events of GitHub alone does. When the alarm lists something that fails as well, 🛠 Start fix sends only that to the control repository. An alarm that your pager shows already loses the button the next time it changes, and until then a press of the button only says that it is out of date.

## [0.8.1](https://github.com/Dennis-Otto/repo-pager/compare/v0.8.0...v0.8.1) (2026-11-09)

### Bug fixes

- The issue of the bot-health bot that asks for an upload of the new social preview no longer reaches you as *A bot fails: Upload the new social preview*, since nothing fails: the alarm says *🖼 Upload the new social preview*, in German *🖼 Lade die neue Social Preview hoch*, and links the issue with the picture and the way to the settings of the repository.

## [0.8.0](https://github.com/Dennis-Otto/repo-pager/compare/v0.7.0...v0.8.0) (2026-11-08)

### Features

- Dennis Otto Pager is now **Repo Pager**, a pager that anyone runs for their own repositories. The repository is [Dennis-Otto/repo-pager](https://github.com/Dennis-Otto/repo-pager) and the website <https://dennis-otto.github.io/repo-pager/>, and the old addresses of the repository lead there. [Set up](https://dennis-otto.github.io/repo-pager/setup.html) starts with your own copy, says what to set in its `wrangler.jsonc`, and why there is no shared app to install: your tokens and the events of your repositories stay yours, each pager serves the one chat of its maintainer, and your own subscription of Claude answers. A new GitHub App of the pager is called *Repo Pager*, which you change to a name of your own when you confirm it. A pager that runs needs no change: it keeps its Worker, its address, its secrets, its state and its GitHub App.

### Bug fixes

- A message about a thing whose topic you deleted opens a new topic instead of landing in the main chat. That holds for every message of the thing: its own message when it changes or ⏰ Later brings it back, and the messages below it, such as the pictures of a release and their album, the notice of a new comment, a draft to read or a proposal with ✅ Confirm, which bring the thing's own message with its buttons into the new topic first. The thing keeps the new topic, so its later messages follow there. A thing that an earlier version left in the main chat after you deleted its topic, such as a release whose pictures kept landing there, moves into a new topic with its next message. The main chat is left for a chat without topics, for a topic that Telegram refuses, and for a thing from before topics, and a comment whose message went anew no longer notifies twice. It needs no new permission and no new secret.

## [0.7.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.6.0...v0.7.0) (2026-11-08)

### Features

- The pager follows the comments of an issue or a pull request of someone else. A new comment of someone else edits the message of its thing to name the comment, and one notice in its topic tells you, once for a few quick comments; a draft that you asked for is written again for the comment, and your own text with ✏️ Edit stays your draft. Once its reply went, the thing opens again with ✍️ Draft a reply, and an issue from before the pager comes as a new thing. Your own comment on GitHub, and the issue or the pull request closed or merged, make the thing done, without buttons, so ✅ Send can't post a second answer. The comments need the event *Issue comment*, which you tick in the settings of the app.
- A message shows what its thing says, so you rarely need to open GitHub. A new issue, pull request, discussion or comment quotes the first 500 characters of its text as a folded quote, without the hidden hints of its form. A release shows its notes from its pull request: the headings in bold, each item with its pull request linked, 15 lines at most and *… and N more* for the rest, and *⚠️ Breaking changes* above them when the notes name breaking changes or the major version goes up from 1 or above, so you know what 🔀 Merge publishes. Notes changed on the pull request show in the message too.
- An event of GitHub that the pager failed to handle, such as in a short outage of Telegram, comes again by itself: GitHub never delivers a failed webhook again on its own, so every 15 minutes the pager has it delivered again, three attempts in all. An event whose attempts all fail shows once in the alarm of the control repository, *🚨 An event of GitHub fails: pull_request.opened*, with a link to the recent deliveries on the app's Advanced page, and an attempt that passes later takes it out. A discussion or a comment that comes twice no longer sends its message again or asks for a second draft. An event that a newer one of its kind in the same repository has overtaken, such as a failed run before a rerun that passed, doesn't come again, so a late copy can't bring back an older state; a short wait that Telegram asks for in a burst of messages is honoured once; and an alarm of such events offers no 🛠 Start fix. It needs no new permission and no new secret.
- The pager tells you of a private vulnerability report and of a secret that secret scanning found, which GitHub announced only by mail. A report gets a message of its own, *🔐 Vulnerability report in demo*, with its severity, its link and the days by which `SECURITY.md` promises to acknowledge and to assess it, and ⏰ Later and ✖ Ignore; what the report says stays on GitHub while it is under embargo, so no message, record or log of the pager names its summary or its description. On the day before its acknowledgement is due, a report that still waits in triage comes again, once, and its advisory published ticks it ✅. A secret is an entry of the security message of its repository, which is what the message of code scanning is called now, *🛡 Security in demo*: the kind of the secret and its file, such as *🔑 Mailchimp API Key in config/.env*, never the secret, and *leaked in public too* when GitHub found it in public; resolved takes it out. The app needs the permissions *Repository security advisories: Read* and *Secret scanning alerts: Read* and the events *Repository advisory* and *Secret scanning alert*, which you give it in the settings of the app, as the setup says.
- The pager tells you before it breaks. Three weeks before `GITHUB_USER_TOKEN` of ✅ Send and 🤖 Assistant again expires, a 🔔 reminder in a topic of its own names the day and how to renew it: the pager reads the day from GitHub once a day, so no setting names it, and a token that GitHub refuses, because it expired or was revoked, gets a reminder too. The same reminder comes for `PAGER_FIX_TOKEN` of 🛠 Start fix, whose day the daily check of the control repository sends along. ✅ Send and 🤖 Assistant again say that GitHub refuses the token, instead of a bare refusal. The control repository can now ask the pager for its health with the signed body `{"type": "health"}`: when its schedule last ran, whether Telegram takes the bot and delivers its webhook, whether GitHub takes the app, and the days of the tokens, without a secret; its daily check fails, which GitHub notifies by itself, when one of them is wrong. It needs no new permission and no new secret.
- Any workflow that fails on `main` pages you once, not as a mail of GitHub per run: a push, a schedule, a bot such as *Findings* or *After the checks*, or a start by hand. Its message, such as *🔴 Docs fails on main in Dennis-Otto/player-switch-for-autodarts*, names the jobs that failed, each linked to its log, and offers 🔁 **Rerun** of the failed jobs and ✖ **Ignore**. Each run that fails again edits it in place, with how often and when, without a notification, and a run that passes the jobs that failed turns it ✅. A first attempt waits ten minutes for the rerun that *After the checks* makes of the tests and of a release, so a rerun that passes never pages. A required job of GitHub Actions now pages as its workflow, and an issue of the bot-health bot as the run that it names, so the same failure no longer pages twice. With this, you can turn off the mails of GitHub Actions in your notification settings; keep *Web and Mobile* on, or keep the mails of the control repository with a filter, since the failed *Health* run of a broken pager reaches you only that way. It needs no new permission and no new event of the app.

### Bug fixes

- The album of a visual change shows the changed pixels in red, as its message promised: each picture whose check drew its difference starts with it, *🔴 Changed pixels*, before and after follow, and a GIF, which can't be a photo, shows its difference alone instead of staying behind the link. The link to the run of the check promises *each changed pixel in red* only when its artifacts have the difference of a picture; otherwise it says *All of them before and after*. Which pictures have a difference depends on the visual check of each repository: most draw it for PNG files only today, and for WebP and GIF files too once they take the difference that the blueprint's `keep` draws. It needs no new permission and no new secret.

## [0.6.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.5.0...v0.6.0) (2026-11-08)

### Features

- When none of the buttons of a question of your agent fits, write your answer in its topic: it reaches the agent in your own words, in the same file as a button, the message shows it, and your text gets 👍.
- An agent can take back a question that it no longer needs, with `node scripts/ask.mjs withdraw` of the control repository: the buttons go, and the message says that the agent took it back, with its reason.
- A discussion that is dealt with on GitHub itself is done in the pager too: when you reply there, someone marks an answer, or the discussion is closed or deleted, its message loses its buttons, says why, and its topic gets ✅, so ✅ Send can't post a second answer. A text that you wrote with ✏️ Edit stays your draft: a draft of the control repository that comes later only shows in the topic to read, and a new comment keeps your text instead of asking for a new draft.

## [0.5.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.4.0...v0.5.0) (2026-11-08)

### Features

- Your own agents, such as an orchestrator that works through the night on your PC with `gh`, can ask you a question through the pager: it comes in a topic of its own, *🤔 Decision: …*, with its two to four options as buttons, and your press saves the answer as `answers/<id>.json` on the branch `pager-answers` of the private control repository, where the agent reads it with `gh`. The answer shows in the message, and the topic gets ✅. A run can also send its report, which comes in a topic of its own, *🧾 Run: …*. The control repository forwards both, signed, and only those that its owner sent; the GitHub App needs no new permission.
- A new discussion, or a comment on one, by someone other than you or a bot pages you as a thing with its own topic, and comes with a draft of a reply in your voice right away. ✅ Send posts the draft as the pager's app, in the thread of the comment that it answers, ✏️ Edit changes it, and ✖ Ignore leaves the discussion alone. A discussion that you started, and one whose answer was chosen, stay quiet. An app registered before needs the permission *Discussions: Read and write* and the events *Discussion* and *Discussion comment*.
- A 🛠 Start fix that finds an outage of GitHub or of a download in the logs, such as a 504, a timeout or a connection to api.github.com that failed, answers in the alarm's topic with one ✅ Confirm button for 🔁 Rerun, which runs the failed jobs again, instead of telling you to rerun them on GitHub. The alarm keeps its message and gets its buttons back. A control repository that doesn't propose it yet still answers with text, as before.
- A pull request of yours or of a bot that changes how something looks now shows its pictures in the chat: when its visual check passes and a picture looks different, the pager sends the largest changes before and after as one album, three at most, into the topic of the pull request, or of its release, with the list of what changed and a link to the run of the check. It comes at most once per head of the pull request and never for someone else's pull request; ✖ Ignore stops it, and the merge or the close of the pull request ticks its topic off. The app reads the pictures with the permission *Actions* that it has already, so nothing new needs to be set up.

## [0.4.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.3.1...v0.4.0) (2026-11-05)

### Features

- An alarm whose entry names a run of GitHub Actions that failed on `main`, such as a required check, a release run or an issue of the bot-health bot, offers 🔁 Rerun. It reads the run first and runs its failed jobs again, as "Re-run failed jobs" on GitHub does, without a run of Claude: for a short outage of GitHub, such as a download that answered 504. A run that still runs, or that passed on a retry, stays as it is, and the button says so. While the jobs run again, the entry says *🔁 running again…*; a pass takes the entry out, and the last one turns the alarm ✅. The GitHub App asks for *Actions: Read and write* for it.

### Bug fixes

- A thing whose job of the control repository sent no answer within the hour, after ✍️ Draft a reply or 🛠 Start fix, gets its buttons back, once, as a new message with the note *⌛ No answer from the control repository*, instead of waiting forever.

## [0.3.1](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.3.0...v0.3.1) (2026-11-05)

### Bug fixes

- The answer of 🛠 Start fix comes into the topic of its thing as a new message that notifies you, also when the fix opened a pull request; only a thing without a topic shows it in the main view. The alarm of a release run that failed names the attempt that failed, so that the fix reads the jobs and logs of that attempt instead of a rerun that still runs, and can say that the rerun is on its way.

## [0.3.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.2.2...v0.3.0) (2026-11-04)

### Features

- Each thing gets a topic of its own in the chat, once Threaded Mode is on for the bot: an alarm, a contribution, a release, code scanning and the reminder of the token. Its message with the buttons comes first, and its drafts, the prompt of ✏️ Edit and the answers to what you ask in the topic follow there. A question in the topic of a thing goes to the control repository with that thing, so "why?" is enough. A done thing gets ✅ in front of its topic, which stays as its history; without topics, everything stays in the main view, as before.

## [0.2.2](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.2.1...v0.2.2) (2026-11-04)

### Bug fixes

- Each answer to your text stays in the thread that you wrote it in, now that the bot has threads: `/help`, an error, and the answer of the control repository with its ✅ Confirm button. A text from General, and an answer whose thread is gone, get theirs in the main view.

## [0.2.1](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.2.0...v0.2.1) (2026-11-04)

### Bug fixes

- Keep the deploys on the namespace the first one created.

## [0.2.0](https://github.com/Dennis-Otto/dennis-otto-pager/compare/v0.1.0...v0.2.0) (2026-11-04)

### Features

- Each answer, draft and fix of Claude ends with one line that names the model, the effort and every token of its run, such as *🧮 Opus 5.5 · high · 48,213 tokens*, or *Opus 5.5 · Hoch · 48.213 Tokens* in German, with the share of each model when more than one worked.
- Your text to the pager shows when it is done: its 👀 turns into 👍 when the answer comes, and into 😢 when the job failed or no answer came within an hour. Telegram lets a bot react only with a fixed set of emojis, which has no ✅.

## 0.1.0 (2026-11-04)

### Features

- Write to the pager in your own words: the private control repository answers with Claude, and a reply to a message asks about its thing. An answer that proposes an action, such as merging the release you asked about, comes with one ✅ **Confirm** button, which acts only while the thing still offers it.
- Every answer, draft and fix shows what its run of Claude took from your weekly limit, and a draft or fix that didn't come to be, such as when the limit is reached, says why and brings its button back.
- The pager tells you on Telegram only what needs you in your repositories: a contribution from outside, a required check or a release that fails on `main`, a code-scanning alert of severity high or critical, a green release pull request, and the token of Claude before it expires. Each thing is one message with buttons, edited in place as it changes, and what fails in a repository is bundled.
- Buttons act from a fixed list: 🔀 **Merge** a green release, ✍️ **Draft a reply** and ✅ **Send** it exactly as shown, 🤖 **Assistant again** on an issue, 🛠 **Start fix**, ⏰ **Later** and ✖ **Ignore**. Drafts, fixes and free text go to the private control repository.
- `scripts/register-app.mjs` registers the GitHub App from its manifest with the least permissions, and puts its secrets straight into the Worker; [Set up](https://dennis-otto.github.io/dennis-otto-pager/setup.html) walks through every step.
- The pager speaks German: set `LANGUAGE` to `de` in `wrangler.jsonc`, and every message, button, `/help`, answer of a button and the reminder of the token come in German, and so do the answers of the control repository. English stays the default, a draft of a reply keeps the language of its thread, and what comes from GitHub, such as a title, stays as it is.
