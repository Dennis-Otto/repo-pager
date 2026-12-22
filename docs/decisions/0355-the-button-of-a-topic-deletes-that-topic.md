# The button of a topic deletes that topic

- Status: accepted, amends [0031](0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md) and [0035](0035-the-topic-of-a-report-goes-like-the-topic-of-a-done-thing.md)
- Date: 2026-12-22

## Context

🗑 Delete topic carries the id of a thing, as every button does, and a press asked that thing whether it offers the button now ([decision 0031](0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md)). But a thing can outlive its topic. A repository has one release, which gets a new topic with each version, so the topic of a version that was published kept its 🗑 only until the next release pull request was ready. From then on a press was refused as out of date, and the topic stayed; once the next version was published as well, the press deleted the topic of that one instead. A thing that the pager forgot 30 days after its end, and a report whose record was never written, left a topic whose 🗑 answered that the thing is gone.

The same held for a workflow that failed again and waits unseen for its rerun ([decision 0014](0014-a-workflow-that-fails-on-main-pages-once-after-its-rerun.md)): its topic shows it green, with 🗑, while the record already waits.

Telegram names the topic of the message whose button was pressed, `message_thread_id`, except for a message that it no longer hands to the bot, of which it gives only the id.

## Options

1. **Take the 🗑 off the old message when a thing moves on.** No press is refused, but the topic then has no button at all, and the maintainer deletes it by hand.
2. **A button that names its topic,** such as `delete:<thread>`. Each new message would be right, but the topics that are in the chat already keep the old button, and the thread is known only after the message that opens it went.
3. **The press names the topic,** by the message that it comes from.

## Decision

Option 3: 🗑 deletes the topic in which it is pressed. Only when that is the topic that its thing has now does the thing decide, and it says no while it is open again. Any other topic goes without a question: only the pager sends messages with this button, each into a topic that it opened for a thing, so none of the maintainer's own topics can have it, and a proposal of the control repository can't carry the action. A release that kept the topic for the schedule (`formers`) forgets it with the same press.

Where Telegram names no topic, a press on the thing's own message means the thing's own topic, and any other press deletes nothing and says how to do it by hand: a guess could take the wrong topic with everything in it.

A topic that is gone already counts as deleted, so a second press, or one just after the schedule, answers the same. A refusal of Telegram changes nothing, and the button stays for the next press.

**A press that is refused says how the thing is now,** in place of *out of date*, and leaves the message with the buttons that act: the thing's own message is shown as the thing is, and any other loses its buttons, except 🗑.

## Consequences

No part of the pager that gives a thing a new topic, or that forgets a thing, has to care for the button in the old one. Every 🗑 that is in the chat already works with this version, without a change of its message. A press in the topic of an open thing is the only one that is refused for the state of a thing.
