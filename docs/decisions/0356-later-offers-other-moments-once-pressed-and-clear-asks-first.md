# Later offers other moments once it is pressed, and /clear asks first

- Status: accepted, amends [0031](0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md)
- Date: 2026-12-22

## Context

⏰ Later puts a thing aside for `LATER_HOURS`, one value for everything. In the evening a maintainer means *tomorrow*, and for an issue that waits for someone else *next week*: with four hours for both, the thing comes back at night, or again and again until it is time.

🗑 Delete topic takes one topic at one press. Whoever clears the chat by hand, on an instance without `DONE_TOPIC_HOURS` or before its hours are over, presses it once in each topic, which is ten or twenty times after a day of releases.

## Options for ⏰ Later

1. **Ask each time:** ⏰ Later shows the moments, and a second press takes one. Every use then costs two presses, also the one that fits today.
2. **Show every moment from the start.** One press for each, but two more buttons below every message, which is read more often than put aside.
3. **Act at once, and then offer the others:** the press puts the thing aside for its hours, as before, and the message then has ⏰ In the morning and ⏰ In a week as well.

## Options for the topics of what is done

1. **A shorter time of `DONE_TOPIC_HOURS`.** It is there already, but it takes what the maintainer hasn't read yet along with what he has.
2. **A command that deletes at once.** The menu of Telegram sends a command at a tap, so a slip would delete the history of every done thing.
3. **A command that asks,** with one button that deletes.

## Decision

Option 3 of each.

**⏰ Later** acts as it did, so nobody has to learn anything. Its press adds two actions to the allowlist, `morning` and `week`, which a thing offers only while it is put aside. They have no setting: the morning is the end of the quiet hours, where they end like a morning, and else eight o'clock, in `TIME_ZONE`. A morning less than three hours away is skipped, since at six o'clock *in the morning* means tomorrow, while at one o'clock at night it means the day that begins. A week is the first morning after six and a half days. The answer and the message name the moment, so that no word has to be guessed. A proposal of the control repository still carries ⏰ Later alone.

**`/clear`** counts the done things that still have a topic and offers one button. Its press deletes the topics that a press of 🗑 in each would: of done and of ignored things, and of the earlier versions of a release, which its record now keeps on every instance, the newest 50. It stops at 20 topics, or at the first refusal of Telegram, and offers the rest again, since one request on the free plan of Workers has 50 calls.

**The pager registers its commands itself,** with the schedule, once for each list and for the maintainer's chat alone. As a step of the set-up, the menu would have stayed without `/clear` in every instance that is there already.

## Consequences

A thing that is put aside has one row of buttons more, until it comes back. A list of commands that someone set by hand for the bot no longer shows in the maintainer's chat, since the list for one chat goes before it. An instance that keeps its done topics keeps up to 50 topics per release in the record, about four kilobytes.
