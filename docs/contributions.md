# Issues, pull requests and discussions

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

What other people write in your repositories, from its first message to your reply.

**On this page:** [A discussion](#a-discussion) · [A comment on an issue or a pull request](#a-comment-on-an-issue-or-a-pull-request) · [New commits, a reopen and ready for review](#new-commits-a-reopen-and-ready-for-review)

## A discussion

A new discussion, or a comment on one, by someone other than the maintainer or a bot is a contribution as well, with a topic of its own, such as *💬 demo#31 How do I start?*.

The pager asks the control repository for its draft as it comes, since its buttons send, edit or ignore that draft, as [decision 0006](decisions/0006-a-discussion-gets-its-draft-at-once-and-the-reply-of-the-app.md) explains: the message shows the discussion, or the comment with its author, and *✍️ The control repository drafts a reply…*, and the draft follows with ✅ **Send**, ✏️ **Edit** and ✖ **Ignore**.

✅ Send posts exactly that draft with `addDiscussionComment` of GitHub's GraphQL API, with a token of the app for `discussions: write` of that one repository, so the reply shows as that of the app: on the discussion itself, or in the thread of the comment that it answers, which for a reply to a reply is the thread of its parent, since GitHub nests one level only.

A draft that couldn't be asked for, as when the app isn't installed on the control repository, leaves the message with ✍️ **Draft a reply** and a note that says why.

A discussion is one thing, keyed by its number, which GitHub counts together with those of issues and pull requests. A new comment of someone else makes itself the message that the reply answers, with a new draft: while the thing is open, a new message replaces the old one, quietly within ten minutes of the last, and once its reply went, the thing opens again in its topic, where the old message stays as history.

A discussion that the maintainer ignored stays ignored, until ↩️ Bring back opens it again or its record expires 30 days later. No thing comes from a discussion of the maintainer, comments included, since GitHub tells its author of each comment itself, or from the app's own replies, which come back as comments of a bot.

A discussion that GitHub dealt with needs no reply of the pager, as pictures need none once their pull request closed: when the maintainer replies on GitHub itself, to the discussion or in any of its threads, when an answer is marked, or when the discussion is closed, deleted or moved to another repository, its open thing is done.

Its buttons go, its topic gets ✅, and its message says why, such as *💬 You replied on GitHub, so the pager sends nothing.*, edited in place, which notifies nobody. A job that still drafts for it finds the thing done, and its draft isn't shown. A new comment of someone else opens it again afterwards, as it does once a reply went.

**A comment waits, whatever becomes of the question** ([decision 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)):

- **Someone else marks an answer while a comment waits,** often with the thanks for it a second before: the thing stays open, with *✅ An answer was marked on GitHub.* and ❤️ React. It is done when the maintainer marks the answer himself, or when that comment is the answer.
- **A comment below a question that has its answer** comes like any other, since it may ask something further. It may as well only say thank you, so no draft is asked for before a press of ✍️ Draft a reply.

A draft that the maintainer wrote with ✏️ Edit stays his ([decision 0009](decisions/0009-a-discussion-that-github-dealt-with-is-done-and-an-own-draft-stays.md)). A job that was still drafting when his text came, such as one for a newer comment, no longer replaces it: its draft goes into the topic of the thing as a message to read, without buttons, and ✅ Send still posts his text. A new comment of someone else keeps it too: the new message shows the comment with his text as its draft, a note says so, and no job drafts another one, so ✏️ Edit is how it changes for the new comment.

The control repository runs the jobs of one thing one at a time. A comment that comes while the draft of an older one is still being written waits for it: the pager shows the new comment at once, drops the older draft when it comes, so that no reply to the older comment can go into the thread of the newer one, and asks for the draft of the newest comment then. ✅ Send posts on the discussion itself when the comment that it answers is gone, as GitHub's `NOT_FOUND` for it says, so that the approved reply isn't lost.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-reply-to-a-discussion.dark.svg">
  <img src="images/diagrams/the-reply-to-a-discussion.svg" alt="The reply to a discussion: Someone other than the maintainer or a bot opens a discussion or comments on one. A discussion of the maintainer ends there. Otherwise the pager shows it in its topic and asks the control repository for a draft at once, which Claude writes in the maintainer's voice. The draft comes with Send, Edit and Ignore, and for a comment with a heart. Send posts exactly that draft as the pager's app, in the thread of the comment that it answers, or on the discussion itself. A new comment of someone else makes itself the message to answer, with a new draft, in the same topic, while a text that the maintainer wrote themselves stays the draft. When the maintainer replies on GitHub itself or marks an answer, or the discussion is closed, the thing is done: its buttons go, and its topic gets a check mark. An answer that someone else marks leaves a comment that waits open.">
</picture>

## A comment on an issue or a pull request

A comment of someone other than the maintainer or a bot on an issue or a pull request of someone else, a review of such a pull request and a comment in its code, such as a reply in the thread of a review, the usual place of an answer to one, is the newest message of its contribution, which the reply answers, so that an answer to the maintainer's question reaches the chat, as a new comment on a discussion does ([decision 0011](decisions/0011-a-comment-on-an-issue-or-a-pull-request-edits-its-thing-and-notifies-once.md)).

An issue or a pull request of the maintainer or of a bot makes no thing, comments and all, since GitHub tells its author of each comment itself, and a comment of a bot, such as one of the issue assistant, means nothing.

- **An open thing** keeps its message: it names the comment and its author, such as *💬 New comment on an issue in demo by hubot*, with the link to the comment, edited in place, which notifies nobody.
    - So one message below it in its topic does, *💬 hubot commented: #12 It breaks*, which answers its message, in the topic as in a chat without topics, and has ⬇️ **Show**, which brings the thing's message with ✍️ Draft a reply back to the end of the topic.
    - A message that went anew, as when the maintainer deleted its topic, names the comment and notifies itself, without a second one below it. The comments that follow within ten minutes edit the message alone, so a few quick comments notify once.
    - A draft that the maintainer asked for is written again for the comment: a job that still drafts drops its draft when it comes and asks for the next one, and a draft that is shown goes, and a new one is asked for at once.
    - A text that he wrote with ✏️ Edit stays his draft, as in a discussion, with a note that a new comment came.
- **A thing whose reply went**, or that GitHub dealt with, opens again in its topic with ✍️ **Draft a reply**, where the old message stays as history, as a new message, which notifies.
- **An ignored thing** stays ignored, until ↩️ Bring back opens it again or its record expires 30 days later.
- **An unknown thing**, from before the pager or whose record expired, comes as a new one.

The same comment twice, as GitHub delivers an event again when its answer was lost, changes nothing. Neither does an end from before the newest comment or activity that the thing shows, such as a reply of the maintainer whose event failed and came again only after someone had answered it: the pager compares the times that GitHub names, and the answer still waits.

A comment of the maintainer on GitHub itself, and the issue closed, deleted, such as spam, or moved to another repository, or the pull request closed or merged, make the open thing done, as for a discussion: its buttons go, its topic gets ✅, and its message says why, such as *💬 You replied on GitHub, so the pager sends nothing.*, *Closed on GitHub.* or *🔀 Merged.*, edited in place. A comment of someone else that he didn't answer, such as the thanks with which an author closes their issue, keeps ❤️ React.

✍️ Draft a reply then sends `issueComment` with the thing, the comment that the reply answers. All this needs the event *Issue comment* of the app, which its permissions *Issues* and *Pull requests* cover; without it, a thing still closes with its issue or pull request.

A review comes the same way ([decision 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Its message says *💬 New review of a pull request in demo by hubot*, and its notice *💬 hubot reviewed: #14 Fix it*, with the text of the review as its quote; a comment in the code is a *New comment on a pull request*.

A review that says nothing itself, as GitHub makes one for each reply in the thread of a review comment, comes as that comment, while an approval or a request for changes without words is news as it is.

A review or a comment in the code of the maintainer is his reply on GitHub, which makes the thing done, so the usual way of a review, his request for changes, ends it until the contributor answers. A review and a comment in the code have ids of their own, so the pager compares each with the newest of its kind, and the draft names it as `review` or `reviewComment` in place of `issueComment`. ✅ Send posts the reply to a comment in the code into its thread.

All this needs the events *Pull request review* and *Pull request review comment* of the app, which its permission *Pull requests* covers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-comments-of-a-contribution.dark.svg">
  <img src="images/diagrams/the-comments-of-a-contribution.svg" alt="The comments of a contribution: Someone other than the maintainer or a bot comments on, reviews, pushes new commits to, reopens or makes ready for review an issue or a pull request of someone else. One of the maintainer or of a bot, the same event again and an ignored thing end there. A thing that is open names the comment, the review or the news in its message, edited in place, and one message below it in its topic notifies, once for a few quick ones; a draft that the maintainer asked for is written again for a comment or a review, while a text that they wrote themselves stays the draft. A thing whose reply went, or that GitHub dealt with, such as with a request for changes, opens again in its topic with Draft a reply, and an issue that the pager never showed comes as a new thing. When the maintainer comments or reviews on GitHub itself, or the issue or the pull request closes, the thing is done: its buttons go, and its topic gets a check mark.">
</picture>

## New commits, a reopen and ready for review

What a contributor does without a word after the first message, the fix pushed after a review, a pull request or an issue reopened, or a draft made ready for review, is news of its contribution as well ([decision 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Such an activity of someone other than the maintainer or a bot, on a pull request or an issue of neither, works as a comment does, but without a word to quote or to answer, and without a draft: a draft that is shown stays, for the maintainer to send, edit or draft again.

- **An open thing** keeps its message, edited in place with a note such as *🔁 New commits by octocat.*, *🔓 Reopened by octocat.* or *👀 Ready for review, says octocat.*, and one message below it in its topic notifies, such as *🔁 octocat pushed new commits: #14 Fix it*, which answers the thing's message and has ⬇️ **Show**. The comments and activities of ten minutes notify once together, so a push right after a reply in a review is one notice.
- **A thing whose reply went**, or that GitHub dealt with, such as with the maintainer's request for changes, opens again in its topic as a new message, which notifies, with the note and what its reply answers.
- **An ignored thing** stays ignored, and **an unknown thing** comes as a new one.

A push of the maintainer or of a bot, such as a branch that a bot brings up to date, and a reopen of either mean nothing. The pager keeps the time at which GitHub changed the pull request or the issue with each kind of activity, so GitHub's second delivery of the same event, or a late one of an older event, changes nothing. These are actions of the events *Pull request* and *Issues*, which the app has already.
