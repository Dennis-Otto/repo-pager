# Topics and answers

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

Where in the chat each thing is, where the answer to a text goes, and what the reactions on it mean.

**On this page:** [A topic per thing](#a-topic-per-thing) · [The thread of an answer](#the-thread-of-an-answer) · [The reaction on a text](#the-reaction-on-a-text)

## A topic per thing

Telegram's Bot API 9.4 lets a bot open topics in its private chat, with `createForumTopic`, once Threaded Mode is on for the bot in the Mini App of @BotFather ([Set up](setup.md#1-the-bot-of-telegram)). Then the first message of each thing opens a topic of its own, named after its repository, without its owner, and what the thing is, with a color per kind:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-topics-en.dark.png">
  <img src="images/screenshots/chat-topics-en.png" alt="The list of the topics of Repo Pager, the newest first, each in its color with the last line of its message: 🚨 repo-blueprint needs you, 📦 paperless-sync 1.7.0, the issue of paperless-sync, the question of an agent 🤔 Decision: Which release goes first?, and ✅ 🔴 Links in issue-assistant, which is green again">
</picture>

| Thing | Name of its topic | Color |
| --- | --- | --- |
| Contribution | 🙋 demo#12 It breaks | blue |
| Discussion | 💬 demo#31 How do I start? | blue |
| Alarm | 🚨 demo needs you | red |
| Workflow | 🔴 Docs in demo | red |
| Security | 🛡 Security in demo | yellow |
| Vulnerability report | 🔐 Vulnerability report in demo | red |
| Release | 📦 demo 1.2.3 | green |
| Reminder | 🔔 Token of Claude | violet |
| Question of an agent | 🤔 Decision: Which release goes first? | violet |
| Report of a run | 🧾 Run: Night run | green |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-topic-per-thing.dark.svg">
  <img src="images/diagrams/a-topic-per-thing.svg" alt="A topic per thing: A new thing, such as an alarm, a contribution or a release, opens a topic of its own in the chat, named after its repository and what it is. Its message with the buttons comes first, and its changes edit it there. Its drafts, the answer of Fix, the prompt of Edit, what Later brings back and the answers to what the maintainer asks in the topic follow in it; their question goes to the control repository together with the thing. Once the thing is done, its topic gets a check mark in front of its name and the button Delete topic. A press deletes the topic with every message, and so does the schedule once the hours that the instance sets are over; a topic that the maintainer deletes by hand is gone the same way. When the thing opens again, its next message opens a new topic, with the thing's own message first. Without Threaded Mode, or when Telegram refuses the topic or a message in it, the thing goes on in the main view, as before. A refused topic pauses new topics for an hour, doubling up to four hours, and once the pause is over, the next change of an open thing moves it quietly into its own new topic.">
</picture>

- **Everything about the thing is in its topic.** Its message with the buttons comes first, and its changes edit it in place, as before. A draft, the answer of 🛠 Start fix, a job that failed, the message that ⏰ Later brings back, the prompt of ✏️ Edit and the answers to texts written in the topic follow there.
- **A text in the topic of a thing is about that thing.** It goes to the control repository with the thing as `thing`, as [The control repository](control-repository.md#the-control-repository) says, so a question such as *why?* needs no more words. A topic that the maintainer opens, the topic of a report of a run, and General have no thing: a text there is about the contribution that it names, such as *paperless-sync#724*, or else starts a conversation of its own. A text in the topic of an open [question of an agent](control-repository.md#questions-and-reports-of-your-agents) is its answer instead.
- **One topic per thing, never one per change.** The bundle of what fails in a repository keeps its topic, also when it opens again after it turned green, and so does its security message. A new version of a release that is still shown keeps the topic of the one that it replaces, renamed; the next release, after one was published or ignored, gets its own.
- **✅ once it is done.** A thing that is closed, or a release that is merged, gets ✅ in front of the name of its topic with `editForumTopic`, and a bundle that opens again loses it. A rename that Telegram refuses, such as after a burst of calls, marks the thing, and the schedule tries it again every 15 minutes, five topics per run at most, for a day, also once the thing is done: so the topic of a release follows its version and gets its ✅ after all ([decision 0020](decisions/0020-the-notes-of-a-release-come-in-the-language-of-the-pager.md)). Its only button is 🗑 **Delete topic**, which deletes the topic with every message of it ([decision 0031](decisions/0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md)).
- **A done topic goes after the hours of the instance.** `DONE_TOPIC_HOURS` in `wrangler.jsonc` says when the schedule deletes the topic of a thing that is done, or ignored:
    - `24` keeps it for a day after the thing was done, `0` deletes it with the next run of the schedule, within 15 minutes, and an empty value keeps every done topic until you delete it.
    - A thing that opens again in time keeps its topic, which loses its ✅, and no topic of a thing that still waits for something goes: not one put aside with ⏰ Later, a draft, a fix or a question.
    - The deletions go with the runs of the schedule, ten things per run at most, a release with the topics of its versions before, without a request of their own: each costs one read and one write of Workers KV and one call of Telegram, and a topic of a version before one more call, as [Costs](costs.md) says.
    - A topic that Telegram refuses to delete is tried again with each run for a day, then it stays.
    - The topic of a [report of a run](control-repository.md#questions-and-reports-of-your-agents) goes the same way, from the moment the report came: it is done from the start, so its name never gets ✅, and `0` takes it with the next run, within 15 minutes. Its deletion deletes its record too, which costs one delete in place of a write. The topics of the reports from before this version have no record, and nothing can find them: delete those by hand once ([decision 0035](decisions/0035-the-topic-of-a-report-goes-like-the-topic-of-a-done-thing.md)).
    - A new version of a release that comes after one was published, within the hours of the one before, takes over the topic of that one until it goes, so that no button and no mark of a record is needed for it ([decision 0033](decisions/0033-the-topics-done-before-a-version-go-once-by-their-links.md)).
- **The topics that were done before the pager had this setting go once, by themselves.** Such a topic has no mark and no button, and the topic of an older version of a release is known only from the link of the topic to its thing. Telegram lists no topics of a chat, and those links expire 30 days after the topic got its ✅, so the pager goes through them itself, once ([decision 0033](decisions/0033-the-topics-done-before-a-version-go-once-by-their-links.md)):
    - It starts the hours of `DONE_TOPIC_HOURS` after the first run of the schedule of the version that brought it, and takes only the topics that were done before that run. An instance without the setting keeps every done topic, and the sweep does nothing; set the hours later, and it runs once then.
    - A topic whose thing is done and named it goes as after a press of 🗑 Delete topic. A topic whose thing is gone, or has another topic now, such as a release that moved on to its next version, goes without a write. A topic of a thing that is open, or that has its mark already, stays, and so does the main view: the sweep never sends a message.
    - Each run of the schedule takes one page of 20 links, at most ten deletions and three writes, as its last step: a pile of a few thousand topics is through within days, below a third of each daily limit of the free plan, as [Costs](costs.md#the-sweep-of-the-old-topics) says. A topic that Telegram refuses to delete stops the sweep for that run, is tried again for a day and then stays. Once the list is through, or 30 days after the first run, the sweep ends, the log says how many topics it deleted, and it costs nothing more.
- **A deleted topic opens anew.** A topic that the maintainer deleted is done for him, and its messages went with it. So the next message of its thing, whichever it is, opens a new topic, named as the first, which the thing keeps ([decision 0017](decisions/0017-a-topic-that-the-maintainer-deleted-opens-anew-with-the-next-message-of-its-thing.md)): its own message, when it changes or ⏰ Later brings it back, or a message below it, such as the pictures of a release, the notice of a new comment, a draft to read or a proposal with ✅ Confirm, which brings the thing's message with its buttons into the new topic first. A thing that sends nothing more, such as a done one, stays without a topic.
- **A topic that a thing left is renamed ↪️ Moved.** Telegram answers *message thread not found* for a topic that you deleted, and the pager takes it so. Should it give that answer for a topic that is still there, the thing goes on in its new topic, and the old one gets the name *↪️ Moved: 🚨 repo-blueprint needs you*, with one `editForumTopic`, and its old message there keeps one button, 🗑 **Delete topic** ([decision 0034](decisions/0034-a-notice-answers-its-thing-and-brings-its-message-back-with-a-button.md)). The pager never deletes such a topic by itself, which would take its history with it for good. Each notice in it still leads to the thing with ⬇️ Show.
- **A message that you delete on your side only** is still there for the pager, which edits it as before and can't tell: the next notice lands below nothing you see, and its ⬇️ Show brings the message back.
- **Topics of the maintainer.** The service message `forum_topic_created` of a topic that the maintainer opens is passed over, and each text in it is answered in it. Telegram may send the first text of a topic opened on a phone without its thread: its answer then goes into the main view.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-done-en.dark.png">
  <img src="images/screenshots/chat-done-en.png" alt="The topic ✅ 🔴 Links in issue-assistant of Repo Pager: the message of a workflow that failed on main twice and is green again, with its only button, 🗑 Delete topic">
</picture>

Without topics, the pager writes into the main view, as before, and the thing works as it did:

- `getMe` doesn't say `has_topics_enabled`, since Threaded Mode is off;
- Telegram refuses `createForumTopic`, as it did for every new topic of a private chat on 9 and 10 November 2026 with `BOT_TOPIC_WRONG_HOME` ([tdlib/telegram-bot-api#944](https://github.com/tdlib/telegram-bot-api/issues/944)), while it still left its notice *"…" was created* in the main view, with no topic behind it, and the topics from before kept working;
- Telegram opens the topic but refuses the message in it with `message thread not found`, as a rollout of Telegram did in [tdlib/telegram-bot-api#847](https://github.com/tdlib/telegram-bot-api/issues/847): the pager deletes the empty topic again.

No bot can put a message into a topic that Telegram doesn't open, so the pager does two things when it refuses one ([decision 0021](decisions/0021-a-thing-that-telegram-kept-out-of-a-topic-moves-into-it-with-its-next-change.md)):

- **It pauses new topics.** For an hour, the pager asks Telegram for no new topic, so that a burst of new things leaves no burst of notices of topics that aren't there: a new thing, a report of a run and a message below a thing in the main view go there at once. Each refusal in a row doubles the pause, up to four hours, and the first topic that opens ends it.
- **It moves the thing into its topic once Telegram opens topics again.** An open thing that waits in the main view, such as *🔴 Docker E2E fails on main* in the outage above, gets a topic of its own with its next change: its message goes into the new topic, quietly, as an edit does, and the one in the main view is deleted; a message below it, such as the pictures of a release, brings it there first. A thing that is done stays in the main view, edited in place.

That holds for the new topic of a thing whose topic the maintainer deleted as well: when Telegram refuses it, the thing goes on in the main view, and its next message after the pause asks for a topic again. So does a thing that the pager up to 0.7.0 left in the main view when its topic was gone, such as a release whose versions carried that over: its next message opens a topic of its own, with the thing's message first. Only a thing from before topics stays in the main view.

The prompt of ✏️ Edit then answers the message of its thing, so that it is clear what it is about, and a thing from before topics stays in the main view until it closes. Each of these cases logs a warning with Telegram's answer, never the name of the topic or a text.

## The thread of an answer

Telegram's Bot API 9.3 gave the private chat of a bot threads, and with Threaded Mode on for the bot, in the Mini App of @BotFather, each new text of the maintainer can start a thread of its own. An answer to a text goes into the thread that the text came from, read from its `message_thread_id`: the answer to `/help`, an error such as a missing control repository or a draft that is gone, and the answer of the control repository, whether a note, a failure or a proposal with its ✅ Confirm button. The reactions need no thread, since they sit on the text itself.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-thread-of-an-answer.dark.svg">
  <img src="images/diagrams/the-thread-of-an-answer.svg" alt="The thread of an answer: The maintainer writes a text in a thread of the chat. The answer to /help or an error goes into that thread at once. Free text goes to the control repository, and the pager keeps its thread while it waits. The answer of the control repository, a note, a failure or a proposal with its Confirm button, goes into the same thread. General, a text from before threads, an answer more than a day late and a thread that Telegram doesn't find get theirs in the main view.">
</picture>

The control repository never sees the thread: the pager keeps it with the text that waits for its answer, and the `message` of the answer finds it again, so the contract stays as it was. Some answers go into the main view instead:

- a text from General, the first thread, whose messages the Bot API takes without the id of a thread;
- an answer to no text, such as one of a job started by hand;
- an answer to a text that went before the pager knew threads, and one that comes more than a day after its text: the pager keeps the thread of a text that it gave up on for a day, so a late answer still finds it;
- an answer whose thread Telegram doesn't find, with `message thread not found`, such as one that the maintainer deleted: the pager sends it again without the thread and logs that, without its text.

The messages of the things, such as a release or a failing check, go into their topics, as [a topic per thing](#a-topic-per-thing) says.

## The reaction on a text

A text to the bot shows where it is with one reaction, which the pager changes as the job goes on: a bot may set one reaction per message, from the fixed list of `ReactionTypeEmoji` in Telegram's Bot API. That list has no ✅, so 👍 stands for an answer, the closest to it, and 😢 for none.

A text that never reached a job gets its 😢 at once, with a message in its thread that says why: one that GitHub refused, such as when the app may no longer dispatch to the control repository, names GitHub's reason, and one whose handling failed otherwise, such as on a broken network, says that the pager failed on it. Neither waits for an answer.

A text for which GitHub gave no answer in time may have reached its job all the same: it keeps its 👀 and waits for an answer as any other, and a message in its thread says so. A text that did reach its job gets no such message for a failure after that, such as of its 👀: its answer can still come, and writing it again would start a second run of Claude.

**When GitHub has no free runner,** the job waits, on a busy evening for half an hour. The pager looks two minutes after it sent the job, and every two minutes for the next twenty, and says it once (`src/waiting.ts`):

- **For a text,** a message in its thread, *⏳ GitHub has no free runner for your question yet*, silently, which goes once the answer comes.
- **For a draft or a fix,** a line in the message of the thing, in place, until its answer comes.

It asks GitHub for the runs of the control repository, so this needs nothing of its workflow.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-reaction-on-a-text.dark.svg">
  <img src="images/diagrams/the-reaction-on-a-text.svg" alt="The reaction on a text: The maintainer writes a text to the bot, and the pager sends it to the control repository and reacts with 👀. When GitHub refuses the text, it gets 😢 at once instead, and its thread says why. When the answer or a proposal comes, the 👀 becomes 👍. When the job fails, it becomes 😢, and so does it when no answer came within an hour, which the schedule finds every 15 minutes. An answer that comes after that still turns it into 👍.">
</picture>

The jobs of the control repository take 40 minutes at most, so the pager waits an hour for the answer: the schedule, every 15 minutes, gives the 😢 to a text that still waits after that, between 60 and 75 minutes after it went. An answer that comes later still turns it into 👍, in the thread of its text.

The pager reads text only. The words below a photo, a file or a voice message, which Telegram sends as its caption, are its text, with the same reaction, while the picture, the file or the voice itself stays in Telegram: a screenshot with *is this the bug they mean?* reaches the control repository as those words. One that has no words gets no reaction, but an answer in its thread at once, *The pager reads text only: write it as a message, or put your words below the photo or the file.*, and `/help` says the same, so that nothing the maintainer sends goes without a sign.

Telegram sends each photo of an album as a message of its own, with the words below one of them alone, so an album gets one answer, or none when its words went on.

The service message of a topic, such as one that the maintainer opened or renamed, stays without an answer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-reply-en.dark.png">
  <img src="images/screenshots/chat-reply-en.png" alt="The topic of a discussion of paperless-sync in Telegram: a new comment of sam-lee, who says thank you and marked the answer, with the buttons Draft a reply, React and Ignore. The maintainer writes: What can I answer him? The answer of the control repository says that he only says thank you, and below it the message of the discussion has a draft of a reply, with the buttons Send, Edit, React and Ignore">
</picture>
