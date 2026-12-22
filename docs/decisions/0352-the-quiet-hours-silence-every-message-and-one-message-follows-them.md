# The quiet hours silence every message, and one message follows them

- Status: accepted
- Date: 2026-12-22

## Context

Each message that something needs the maintainer notifies, at whatever hour GitHub sends the event, and contributors live in every time zone. Telegram mutes a chat for a while or for good, but knows no hours that come back each day, so the choice was a phone that rings at three for an issue that can wait, or a chat that is muted for good and says nothing by day either. The pager knows the time zone of its maintainer already (`TIME_ZONE`), and the Bot API sends a message without a notification with `disable_notification`.

## Options

1. **Hold the messages back until the morning.** The chat stays empty at night. But every change of a thing in the meantime needs a state of its own for a message that doesn't exist yet, a maintainer who is awake sees nothing, and an outage in the morning takes the night along.
2. **Send every message at once, silently, and nothing more.** Nothing to keep. But what came at night looks like what was read in the evening, and a silent message in a topic far down is easily missed.
3. **Send every message at once, silently, and one message after the quiet hours** that notifies and lists what came in them and still waits.

And within them: every message silent, or some that notify all the same, such as a leaked secret.

## Decision

Option 3, and every message silent. A thing is what it is at any hour: its message, its topic and its buttons come at once, so no other part of the pager knows of the quiet hours; `src/telegram.ts` alone adds `disable_notification` and notes the message and its thread in the storage of the Durable Object. The first run of the schedule after them reads the open things, keeps those whose message or topic is in the note, and sends them as a list, like `/open`. A thing that is done by then, or that ⏰ Later put aside, is left out, and an empty list sends nothing, so the pager still never says that all is well.

An exception for a leaked secret or a vulnerability report would make the setting mean *mostly quiet*, and whoever wants to be woken for one would have to trust a list of this project. The hours are the maintainer's to choose. Only a pager that stands still, since a setting is wrong, says so at any hour: it can't know its quiet hours then.

`QUIET_HOURS` is empty as it comes, so nothing changes for an instance until its maintainer sets it.

## Consequences

A message in the quiet hours costs one row of the storage of the Durable Object, of which the free plan takes 100,000 a day, and a morning after one came a list of Workers KV and a read of each open thing. A message of the pager that goes past `src/telegram.ts` would notify at night, so there is none. The hours are the same every day; different ones for the weekend would be a second pair in the same setting.
