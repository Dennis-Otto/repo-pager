# Buttons and commands

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

What each button does and when a thing offers it, and the commands of the chat. `/status`, which says how the pager is, is under [When something breaks](when-something-breaks.md#status-in-the-chat).

**On this page:** [The buttons](#the-buttons) · [/open in the chat](#open-in-the-chat) · [/releases in the chat](#releases-in-the-chat) · [/clear in the chat](#clear-in-the-chat)

## The buttons

`src/buttons.ts` is the allowlist: each kind of thing offers these buttons in these states, and a press runs only when the thing, as it is at the time of the press, still offers it; 🗑 Delete topic alone asks the topic that it is in.

- **Contribution**, *new*: ✍️ Draft a reply, 🤖 Assistant again (issues only), ⏰ Later, ✖ Ignore
- **Contribution, discussion**, with a comment of someone else, while it waits or once it is *done* without an answer of yours: ❤️ React as well
- **Contribution**, *drafting*: ⏰ Later, ✖ Ignore
- **Contribution**, *draft*: ✅ Send, ✏️ Edit, ⏰ Later, ✖ Ignore
- **Discussion**, *new*: ✍️ Draft a reply, ✖ Ignore, only when its draft couldn't be asked for, or its job failed or didn't answer within the hour
- **Discussion**, *drafting*: ✖ Ignore
- **Discussion**, *draft*: ✅ Send, ✏️ Edit, ✖ Ignore
- **Contribution, discussion**, *sent, done*: 🗑 Delete topic
- **Alarm**, *open*: 🔁 Rerun (where an entry names a run), 🛠 Start fix (unless Claude can fix no entry), ⏰ Later, ✖ Ignore
- **Security**, *open*: 🛠 Start fix (unless every entry is a secret), ⏰ Later, ✖ Ignore
- **Alarm, security**, *fixing*: ⏰ Later, ✖ Ignore; what fails anew once the fix answered brings the buttons of *open* back
- **Vulnerability report**, *open*: ⏰ Later, ✖ Ignore
- **Workflow**, *failing*: 🔁 Rerun, 🛠 Start fix, ✖ Ignore
- **Workflow**, *rerunning, fixing*: ✖ Ignore
- **Release**, *ready*: 🔀 Merge, ⏰ Later, ✖ Ignore
- **Release**, *waits*: 🚀 Release, ⏰ Later, ✖ Ignore
- **Release**, *wanted*: ✋ Hold back
- **Release**, *stopped*: 🔁 Rerun, 🛠 Start fix, ⏰ Later, ✖ Ignore; without a check that failed: ✋ Hold back, ⏰ Later, ✖ Ignore
- **Release**, *fixing*: ⏰ Later, ✖ Ignore
- **Pictures**, *open*: ✖ Ignore
- **Reminder**, *open*: ✅ Renewed, ⏰ Later
- **Question of an agent**, *open*: One button per option (no ⏰ Later, no ✖ Ignore)
- **Every thing that offers ✖ Ignore**, *ignored*: ↩️ Bring back, 🗑 Delete topic
- **Every thing that is done: closed, a merged release, a reminder that is renewed, an answered question**, *done*: 🗑 Delete topic
- **[Report of a run](control-repository.md#questions-and-reports-of-your-agents) in its topic**, *done from the start*: 🗑 Delete topic

A thing that ⏰ Later put aside offers two more buttons until it comes back, ⏰ In the morning and ⏰ In a week.

A new comment of someone else opens a contribution that was *sent* or *done* again: an issue or a pull request with the buttons of *new*, a discussion with its draft at once (*drafting*). Claude can't fix two kinds of entries of an alarm: an event of GitHub that fails and the upload of the social preview.

- **🔀 Merge** asks GitHub for the pull request again and squash-merges it only at the head that the message showed, while it is still clean; a changed release goes back to waiting for its checks. While GitHub works out whether it can merge, the press waits a few seconds and asks again, and one that can't merge says why: a check that isn't green, a branch that is behind, or a conflict.
- **🚀 Release** and **✋ Hold back** let a release go whose checks wait, and take it back ([How a release goes out](releases-and-failures.md#how-a-release-goes-out)). The button names the version that its message showed, so an old one never releases another. A second press, and one after somebody else merged it, change nothing and say what became of the release.
- **✅ Send** posts the draft whose version its button carries, exactly as the message showed it, in the maintainer's name, and in a discussion as the app; an older button of the same thing refuses. The reply to a comment in the code of a pull request goes into the thread of that comment, where whoever wrote it looks for the answer, or onto the pull request when that thread takes none. **✏️ Edit** asks for the new text in reply to its prompt, and shows it as the next draft, which is the maintainer's own from then on: no draft of the control repository replaces it, not even that of a job which still runs.
    - Each prompt waits a day for its answer, apart from the others, so prompts of several drafts, or two of one draft, can wait at once, and a reply to any of them becomes the draft of its own thing, never a question to the control repository.
- **❤️ React** puts a ❤️ on the comment that the message shows, in your name, or in a discussion as the app, as ✅ Send posts. It is all the answer that thanks need, so the thing is done with it ([decision 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)). Its button names the comment, so a ❤️ never lands on a newer one that the message didn't show.
- **🤖 Assistant again** starts the workflow `issue-assistant.yml` of the repository on the issue with `override`, in the maintainer's name. A repository whose issue assistant doesn't take the override yet answers 422, and the button says so; a repository without the workflow of the issue assistant, or one that `GITHUB_USER_TOKEN` can't see, answers 404, and the button says that it has no issue assistant and that nothing was started. Only a repository with the issue assistant of [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint) has the workflow, as [What a watched repository needs](setup.md#what-a-watched-repository-needs) shows.
- **🔁 Rerun** reads each run that the entries name, with a token of the app for `actions: read`, and runs its failed jobs again, as *Re-run failed jobs* on GitHub does, with a token for `actions: write`.
    - A run that still runs, or whose newer attempt runs, and one that passed on a retry stay as they are, and the button says so; the message of a workflow whose run passed turns ✅ with it.
    - The entries of a run that runs again show *🔁 running again…* in the message, edited in place, until the run fails again or passes: a pass closes the issue of the bot-health bot or ends the failure of the release, which takes the entry out, and the last one turns the alarm ✅.
    - It costs no run of Claude, so it comes first, for a short outage of GitHub, such as a download that answered 504.
    - On the message of a [workflow](releases-and-failures.md#a-workflow-that-fails-on-main), it runs the failed jobs of the newest run that failed again, after the same look, and the message says *🔁 The failed jobs run again…* until the run fails again, which edits it, passes, which turns it ✅, or is cancelled, by hand or by the concurrency group of its workflow, which brings 🔁 Rerun back with the note *⏹ The rerun was cancelled.*
- **✍️ Draft a reply** and **🛠 Start fix** send the thing to the control repository, whose answer comes back as below.
    - Each is a run of Claude with the maintainer's subscription, which counts against its weekly limit, and the answer names its model, its effort and its tokens; a fix that finds an outage of GitHub or of a download in the logs, such as a 504, a timeout or `error connecting to api.github.com`, changes nothing and proposes 🔁 **Rerun** with one ✅ **Confirm** button; a job that fails brings its button back, and so does a job that sent no answer within the hour: the schedule gives its thing the buttons back once, as a new message with the note *⌛ No answer from the control repository*.
- **One button per option** answers the [question of an agent](control-repository.md#questions-and-reports-of-your-agents) and saves the answer; a text in its topic answers it in the maintainer's own words.
- **⏰ Later** brings the thing back as a new message after `LATER_HOURS`, unless it ends before: a thing that GitHub ends meanwhile, such as an issue closed there, an alarm whose last entry passed or a release merged on GitHub, forgets its Later, so its message promises no return and nothing comes back; a release that an update takes back to ready keeps it. Until then, the message says when it comes back, in the time zone of `TIME_ZONE`: *⏰ Back on 2026-11-04 at 12:00 UTC.*
    - Once pressed, it offers other moments below the buttons ([decision 0356](decisions/0356-later-offers-other-moments-once-pressed-and-clear-asks-first.md)): ⏰ **In the morning**, the next one, which is the end of your [quiet hours](messages.md#quiet-hours) if they end between 4:00 and 12:00, or 8:00, and ⏰ **In a week**, that morning a week later. At night it is the morning ahead, and in the three hours before one the next. ⏰ Later itself brings back its hours.
- **✖ Ignore** closes it, and an ignored workflow stays quiet until a run of it passes.
- **↩️ Bring back** is the button of an ignored thing, beside 🗑 Delete topic, for a press of ✖ Ignore that slipped or an issue that turned out to matter ([decision 0028](decisions/0028-an-ignored-thing-comes-back-with-a-button.md)).
    - It opens the thing again, in place, in the state that ✖ Ignore closed it in, with its buttons, a topic without ✅ and a record that no longer expires.
    - A thing that waited for a job of the control repository or for a rerun comes back with the button that starts one, ✍️ Draft a reply, 🛠 Start fix or 🔁 Rerun, since an ignored thing takes no answer of a job; a draft that a job sends after all is shown.
    - What GitHub did while it was ignored, such as a comment, the pager didn't follow: the next event of the thing shows it, and the message links to GitHub.
    - Only the end of an issue, a pull request or a discussion, such as its closing, its merge or a reply of the maintainer there, the ignored thing remembers, without a word in the chat, so that ↩️ Bring back brings it back done, with the reason, and not as an open thing that no event would ever end.
    - A thing ignored before this button existed shows it only if its message is written again; it then comes back in its open state, such as *new* for a contribution.
- **🗑 Delete topic** is the button of a thing that is done in a topic of its own, and of an ignored one: it deletes the topic with every message at one press, with `deleteForumTopic`, at any age, and answers *Topic deleted.*
    - It deletes the topic in which you press it, whatever became of its thing since ([decision 0355](decisions/0355-the-button-of-a-topic-deletes-that-topic.md)): that of a release whose next version has a topic of its own already, or that of a thing that the pager forgot after 30 days. Only the topic of a thing that is open again stays, and the press says so.
    - The thing forgets its topic: it shows nothing more while it stays done, and when it opens again, as an issue with a new comment of someone else does, its next message opens a new topic.
    - A topic that is gone already, such as one deleted by hand, is no error; when Telegram refuses, such as with a 429 that asks to wait long, the topic stays and the press says so. Without topics, a done thing has no button.
    - The topic of a report of a run has it too, and its press deletes the small record of the report with the topic. Where the instance sets `DONE_TOPIC_HOURS`, the schedule deletes the topics of done things and of reports by itself, as [A topic per thing](topics.md#a-topic-per-thing) says.
- **⬇️ Show** is the button of a notice below a thing's message, such as *🚨 New in this alarm* or *💬 hubot commented*, never of the thing's own message ([decision 0034](decisions/0034-a-notice-answers-its-thing-and-brings-its-message-back-with-a-button.md)).
    - Each notice answers that message, in its topic as in the main view, so a tap on the quote leads to it; when it is far above, deleted on your side only, which the bot doesn't see, or in a topic that the thing left, ⬇️ Show sends it anew at the end of the thing's topic, quietly, with all its buttons, and answers *⬇️ Sent anew.*
    - The thing keeps its state, a ⏰ Later too, its old message goes, and the notice loses its button. On a thing that is done, ignored or whose topic went with 🗑 Delete topic, the press is refused, says so and sends nothing.
- **A new message of a thing replaces its old one.** When ⏰ Later, ⬇️ Show, a reminder or a job that ended sends a thing's message anew, the old one is deleted, and since Telegram deletes no message older than 48 hours, an older one is edited to the thing as it is, without buttons: no two messages of a thing offer buttons.
- **Once GitHub has acted,** the pager keeps it, whatever Telegram answers. A button that merged, posted, started a run of Claude, a rerun or the issue assistant, or saved the answer to a question, keeps the new state of its thing also when Telegram refuses the change of the message, such as in an outage or with a 429 that asks to wait long: the press still gets its answer, a second press of a button that the old message still shows is refused instead of acting on GitHub twice, and brings the message up to date, as does the next change of the thing.
- **A press that is refused says how the thing is now,** such as *Nothing done, since this moved on: ✅ Green again.*, and its message then has the buttons that act. An older message loses its buttons, all but 🗑 Delete topic. A press on a thing that was done more than 30 days ago says that the pager has forgotten it.
- **Every press gets an answer.** A press whose handling fails unexpectedly, such as when Telegram refuses the change of the message before GitHub was asked, Workers KV fails or GitHub can't be reached, gets the alert *😢 The pager failed on this press, and whether it acted is uncertain*, instead of a button that shows its loading state until Telegram gives up; look at the thing on GitHub, then press again.
    - The error goes to the log of the Worker, as before.
    - A press that GitHub gives no answer to before the deadline of its call gets *⏳ GitHub gave no answer in time, and whether it acted is uncertain* in the same way, and so does an answer written to an agent's question, or a request for a draft, that GitHub gives no answer to: neither says that GitHub refused it, because it may have landed.
    - A press that waited so long, such as behind a run of the schedule, that Telegram takes no answer to it any more shows what it did in the message of its thing, and says why it did nothing in a message of its own.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-later-en.dark.png">
  <img src="images/screenshots/chat-later-en.png" alt="The message of a new issue in its topic, and the same message after a press of Later: it says Back on 2026-11-04 at 12:32 UTC, and below the buttons Draft a reply, Assistant again, Later and Ignore it has two more, In the morning and In a week">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-alarm-en.dark.png">
  <img src="images/screenshots/chat-alarm-en.png" alt="A message of Repo Pager in Telegram, in the topic 🚨 repo-blueprint needs you: Dennis-Otto/repo-blueprint needs you, since the release fails, in the job build at the step Scan the package, with its first error as a quote and the change since which it fails, and since Socket Security fails on main, with the buttons Rerun and Start fix, Later and Ignore">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-fix-en.dark.png">
  <img src="images/screenshots/chat-fix-en.png" alt="The topic 🚨 repo-blueprint needs you in Telegram: the message of the alarm with the buttons Rerun and Start fix, Later and Ignore, and twelve minutes after Start fix a new message of the alarm, which says that a fix is under way in the control repository, with the note of the fix: the lock file pinned tar 6.2.0, which Socket Security flags, the fix moves it to 7.4.3, and the link to its pull request Dennis-Otto/repo-blueprint/pull/482, then the model, the effort and the tokens of the run, with the buttons Later and Ignore">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-rerun-of-a-run.dark.svg">
  <img src="images/diagrams/the-rerun-of-a-run.svg" alt="The rerun of a run that failed: A message names a run of GitHub Actions that failed on main: that of a workflow, or an entry of the alarm, such as a release. The maintainer presses Rerun, and the pager reads the run. While it still runs, or once it passed on a retry, the button says so and nothing starts. Otherwise its failed jobs run again, and the message says so. When they fail again, the message shows the failure, and Rerun can run them once more. When they pass, the workflow turns green, or the entry goes, and the last one turns the alarm green.">
</picture>

## /open in the chat

The topics of the chat are its overview, and a done or ignored thing keeps its topic ([decision 0005](decisions/0005-one-topic-per-thing-kept-when-done.md)), so after a few days away the question *what still needs me?* would mean scrolling them and telling ✅ from open by eye. `/open` answers it in one message, from `src/open.ts`: one line per thing that is open and still offers a button, grouped by repository, each with the name of its topic and linked to its page on GitHub, and *⏰ back on …* for one that ⏰ Later put aside.

A thing that offers no button, such as a workflow whose rerun of *After the checks* may still pass or a release that merges, waits for GitHub, not for the maintainer, and stays out, as do done and ignored things. With nothing open it says so in one line, and a list too long for one message counts the rest in its last line.

It costs one list of Workers KV, which leaves out every closed record by its time of expiration, and one read per open thing, which a command of the maintainer asks for rarely enough for the free plan. It acts on nothing and sends nothing to the control repository, and its answer goes into the thread that the question came from: like `/status`, it is the answer to a question, not a message that all is well.

## /releases in the chat

The pager says nothing of a release that goes out by itself, such as with the daily run of the release bot of the blueprint, and it shows one that waits for you only half an hour after it was first seen. `/releases` is for the one that you want now: it lists every open release pull request of the repositories that the pager serves, with a button for each (`src/release-list.ts`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-releases-en.dark.png">
  <img src="images/screenshots/chat-releases-en.png" alt="The answer of Repo Pager to /releases: Open releases: 3. issue-assistant 2.3.0 is on its way, paperless-sync 1.7.0 waits for you, and repo-blueprint 1.30.0 is green, with breaking changes. Below, that the button publishes a release once its checks are green and runs them if they wait, and one button each for paperless-sync 1.7.0 and repo-blueprint 1.30.0">
</picture>

- **What a line says:** 🕐 its checks wait for your word, ✅ it is green, ⏳ its checks aren't green yet, 🚀 it is on its way, or ⛔ a check stops it. *⚠️ breaking changes* stands beside a release that has some, and the name of each links to its pull request.
- **🚀 with the name of a release** lets it go, as 🚀 **Release** of its own message does ([How a release goes out](releases-and-failures.md#how-a-release-goes-out)): its checks run if they wait, and it is published once they are green; one that is green already merges at once. The list then says that it is on its way, and the release gets its message and its topic, quietly, with ✋ **Hold back** for a press that slipped.
- **Without a button** are a release that is on its way and one that a check stops, whose own message has 🔁 **Rerun** and 🛠 **Start fix**.
- **A button names the version that the list showed.** When a merge made another version of it since, the press releases nothing and says so.

It costs one search of GitHub for each account that the pager serves, and one read of Workers KV for each release. It lists up to 20 and links to the rest.

## /clear in the chat

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-clear-en.dark.png">
  <img src="images/screenshots/chat-clear-en.png" alt="The answer of Repo Pager to /clear: Done things that still have a topic: 9, the question whether to delete their topics with every message in them, that those of ignored things go too and that what still waits stays, and one button, Delete them">
</picture>

🗑 Delete topic takes one topic, so after a day of releases or some days away the list of topics means as many presses. `/clear` answers with how many done things still have a topic and one button, 🗑 **Delete them**, whose press deletes those topics with every message, as 🗑 does (`src/clear.ts`, [decision 0356](decisions/0356-later-offers-other-moments-once-pressed-and-clear-asks-first.md)).

- **It asks first,** since the menu of Telegram sends a command at a tap, and a topic that is gone doesn't come back.
- **It takes** the topics of done and of ignored things and those of the earlier versions of a release, the longest done first. A thing that still waits for you keeps its topic, one put aside with ⏰ Later too, and so does one that opened again since the question.
- **At most 20 topics a press:** the message then says how many went, and has the button again while some are left. A refusal of Telegram, such as after many calls at once, ends the run there and keeps the rest.

It costs a list of Workers KV for the question and one for the press, and a read and a write for each thing. Where `DONE_TOPIC_HOURS` is set, the schedule takes the topics by itself, and `/clear` only sooner.

The menu of Telegram has `/open`, `/releases`, `/clear`, `/status` and `/help`, in the language of the pager: the schedule registers them once for each list, for your chat alone (`src/commands.ts`).
