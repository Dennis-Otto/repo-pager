# What waits for long is told of once a week

- Status: accepted
- Date: 2026-12-23

## Context

The pager notifies once for a thing and is silent about it from then on, as [decision 0362](0362-only-what-waits-for-the-maintainer-notifies.md) wants it. A thing that the maintainer read on the way and didn't put aside with ⏰ Later then sinks: a busy week opens dozens of topics above it, and an issue that nobody answered stays unanswered. `/open` lists it, for whoever thinks of asking.

## Options

1. **Remind of each thing after some days,** as ⏰ Later does. Ten things that wait bring ten notifications, at ten different times.
2. **One list a week,** of all that waits for longer than some days, with the links of `/open`.
3. **Nothing,** and leave it to `/open`.

## Decision

Option 2, and only where the instance sets `WAITING_DAYS`: a pager that is content with silence stays as it is.

The message comes on Monday morning, at the end of the quiet hours or at eight o'clock, a time at which a week is planned. It leaves out what ⏰ Later holds, since that comes by itself, and it doesn't come when nothing waits so long. Each thing keeps when it opened in its record, `openedAt`, from its next change on: one from before has no such time and counts as waiting for long, which is true of most of them and costs one line at most.

## Consequences

An instance with the setting hears of a forgotten contribution within a week, with one notification for all of them. The list costs one list of Workers KV a week and a read of each open thing. The time of the next message is a note in the storage of the Durable Object, so a change of the time zone or of the quiet hours counts from the message after the next.
