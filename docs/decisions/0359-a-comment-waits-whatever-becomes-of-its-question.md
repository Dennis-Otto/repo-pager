# A comment waits, whatever becomes of its question

- Status: accepted, amends [0006](0006-a-discussion-gets-its-draft-at-once-and-the-reply-of-the-app.md) and [0009](0009-a-discussion-that-github-dealt-with-is-done-and-an-own-draft-stays.md)
- Date: 2026-12-23

## Context

A marked answer ended the thing of a discussion, and a comment after it made none ([decision 0009](0009-a-discussion-that-github-dealt-with-is-done-and-an-own-draft-stays.md)). Both took the question of the discussion for the whole of it. On 2026-12-22 someone thanked the maintainer below his reply and marked it as the answer two seconds later: the comment came to the chat as *✅ Done*, with 🗑 Delete topic as its only button, while the draft for it was still in the queue. Whoever asks one thing more after the mark got nothing at all, since the pager dropped the comment without a word.

The maintainer then wrote into the topic *What can I answer him?*. The pager sends the control repository no text of GitHub, and its workflow read the thing for a draft, but not for a text. So Claude, 24 minutes later, since GitHub had no runner free, answered that he should send the comment.

## Options

1. **Tell thanks from a question,** by a list of words or by Claude, and end the thing for thanks. A list of words is wrong in the first language that it doesn't know, and a run of Claude for each comment costs more than the press that it saves.
2. **Leave it done, with a button that opens it again.** Nothing changes for thanks, and a question still looks done.
3. **A comment of someone else waits until the maintainer deals with it,** and dealing with thanks costs one tap.

## Decision

Option 3.

- **A mark of someone else ends no comment that waits.** The thing stays open and says that an answer was marked. The maintainer's own mark ends it, since he has seen the discussion then, and so does a mark on that very comment, which is the answer.
- **A comment below an answered question comes** like any other, but without a draft: it is the one kind of comment that mostly says thank you, and a draft is a run of Claude. ✍️ Draft a reply asks for one.
- **❤️ React** answers a comment at one tap, on GitHub, where the person sees it: in the maintainer's name, or in a discussion as the app, whose token has the discussions. The thing is done with it. A thing that GitHub ended while the comment had no answer keeps the button beside 🗑, such as an issue that its author closes with thanks. It needs no permission that the app and the token of the maintainer don't have for a reply.
- **A text that asks for a reply gets it as a draft.** The control repository reads the thing itself, by the links that it has always got, and may bring a reply with its answer. The pager shows it as the draft of the thing, also when that is done, so that it goes with ✅ Send as any draft: what the control repository says still acts on nothing. The pager says with `drafts` that it takes one, so either side may be the older.
- **A job without a runner says so,** two minutes after it went. The pager asks GitHub for the state of the run, by an alarm of its Durable Object, since the schedule comes every 15 minutes and the workflow can't speak before it has a runner.

## Consequences

Thanks after a marked answer leave one tap for the maintainer, where there was none, and a question after it no longer disappears. A ❤️ in a discussion shows as that of the app, like its replies. Each job that the maintainer waits for costs a few requests of the Durable Object more. A text in a topic takes a larger run than before, since it reads the thread and the repository, within the limits that `PAGER_LIMITS` of the control repository sets.
