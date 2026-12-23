# Only what waits for the maintainer notifies

- Status: accepted, amends [0014](0014-a-workflow-that-fails-on-main-pages-once-after-its-rerun.md) and [0029](0029-a-visual-change-sends-one-message-per-pull-request-with-the-few-changes-that-the-eye-sees.md)
- Date: 2026-12-23

## Context

The maintainer of ten repositories, whose agents push, merge and release all day, saw room for improvement in the chat. A replay of the public events of these repositories from 9 to 23 December 2026 through the code of the pager showed why: up to 231 messages in two weeks notified, without the pictures of visual changes, and 36 of them came from another person.

- **109 were a release that is ready to merge.** 84 of those pull requests had auto-merge on, and GitHub merged them three to eight seconds after their last check: 🔀 Merge was over before anyone could read it.
- **70 were a workflow that fails on `main`,** and more than half of them were green again within the hour, by the next push or by a rerun. A scanner failed in five repositories in one evening, for the same reason, and rang five times. One push that broke three workflows rang three times in the same minute. A workflow that came and went rang nine times in one day.
- **16 were the alarm of a repository,** half of them a release whose first attempt had failed and whose rerun passed: the bot of the checks starts one within half a minute.
- **Pictures of visual changes** came for some 38 pull requests of the maintainer's own, 26 of which merged by themselves.

Of a workflow, the message named the job alone, and its buttons were 🔁 Rerun, which the bot of the checks had pressed already, and ✖ Ignore. Whether a failure needed anything took a visit to the log.

## Options

1. **Wait longer before every failure,** such as an hour. It halves the messages of workflows, and a release that is broken for good stays unheard for an hour. It does nothing for the releases that merge by themselves.
2. **Settings for each kind of message.** The maintainer would have to find out which of them to turn off, and what is turned off is lost where it matters.
3. **Ask of each message whether something is left to do when it is read,** and give what mostly ends by itself the moment that it needs.

## Decision

Option 3.

- **What ends by itself waits.** A release with auto-merge on shows only when GitHub left it open for half an hour. The first attempt of a release that failed waits for its rerun, as that of every other workflow does. A failure waits while a newer run of its workflow is on its way, for an hour at most. A workflow that was green in the last twelve hours gets an hour.
- **One cause notifies once.** A workflow that fails after another did, with the same commit or as the same workflow in another repository, comes quietly and names the first. It counts only a failure that notified itself, that still stands and that is less than a day old. Once that one is green, the next failure of the other notifies.
- **What needs no decision comes quietly:** the pictures of the maintainer's own pull request with auto-merge, and the second of two comments on a discussion within ten minutes.
- **A failure says what broke:** the step, the first error of the job that says more than an exit code, as the page of the run shows it, and the title of the push after which it failed. The app has `checks: read` already. The error goes to nobody but the maintainer, as the start of an issue does.
- **🛠 Start fix on a failing workflow.** Decision 0014 left it out, since the control repository knows alarms and alerts alone. A failing workflow is an alarm with one entry, so it goes as one, and every control repository can fix it.

What waits and which workflows fail are notes in the storage of the Durable Object, without a write of Workers KV.

## Consequences

The same two weeks bring some 116 messages that notify in place of 231, all but one of those from people among them, and the pictures of a dozen pull requests in place of 38. A release that fails for good, and a workflow that fails again on the same day, are heard of up to 25 and up to 75 minutes later than before. A maintainer who wants to see each release go out has the notifications of GitHub for that; the pager stays silent when all is well. What comes quietly keeps its topic, its buttons and its line in `/open`.
