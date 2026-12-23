# Costs

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

The pager runs on the free plan of Cloudflare, whose limits count per day and reset at 00:00 UTC. This page says what each limit is, what each kind of event costs, and how far a busy day of a real fleet of repositories stays below them. `test/costs.test.ts` measures each number here through the Worker as Cloudflare runs it, and fails when a change makes a kind of event dearer or the day no longer fits.

## The limits of the free plan

| Limit | A day | Source |
| --- | --- | --- |
| Requests of the Worker | 100,000 | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Requests of the Durable Object | 100,000 | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Duration of the Durable Object | 13,000 GB-s | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Rows written by the storage of the Durable Object | 100,000 | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Reads of Workers KV | 100,000 | [Workers KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| Writes of Workers KV | 1,000 | [Workers KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| Deletes of Workers KV | 1,000 | [Workers KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| Lists of Workers KV | 1,000 | [Workers KV pricing](https://developers.cloudflare.com/kv/platform/pricing/) |
| Ingestion of Observability, the events of Workers Logs and the traces together | 0.5 GB | [Observability pricing](https://developers.cloudflare.com/observability/pricing/) |

Each event that GitHub delivers, each update of Telegram and each run of the schedule is one request of the Worker. Over that limit, Cloudflare answers every request with its error 1027 before the Worker runs, which the daily *Health* check of the control repository sees as a 429. Over any other limit, the operation fails inside the Worker: the pager then tells you once that day in Telegram, as far as it still can, and its answer to the health check carries the limit in its field `limit` (`src/limits.ts`). An event that failed comes again with the schedule once the limit reset, as [When an event fails](when-something-breaks.md#when-an-event-fails) describes.

## What each kind of event costs

The Worker checks the signature of a delivery and reads the rules itself, so an event that means nothing costs its request alone. Only an event that means something goes on to the one Durable Object, which reads and writes Workers KV.

| Delivery | Worker | Durable Object | KV reads | KV writes |
| --- | --- | --- | --- | --- |
| A run on `main` passed, while its workflow fails nowhere | 1 | 1 | 1 | 0 |
| A run on `main` was cancelled | 1 | 1 | 1 | 0 |
| A run on `main` skipped its jobs | 1 | 0 | 0 | 0 |
| A run on `main` failed, which waits for its rerun | 1 | 1 | 1 | 1 |
| A run passed on a pull request, at its head, which may be its visual check | 1 | 1 | 0 | 0 |
| A run of a pull request that failed | 1 | 0 | 0 | 0 |
| A run of a tag or of a branch without a pull request that failed or passed, such as the verification of a release | 1 | 1 | 2 | 0 |
| A run of a release that isn't ready to merge | 1 | 1 | 1 | 0 |
| A pull request of the maintainer or of a bot, but for its end | 1 | 0 | 0 | 0 |
| The end of a pull request of the maintainer or of a bot, which ends its pictures | 1 | 1 | 1 | 0 |
| A comment of the maintainer or of a bot on one of their own | 1 | 0 | 0 | 0 |
| A delivery of *Workflow run*, from an app that still has it | 1 | 0 | 0 | 0 |
| A job of GitHub Actions as *Check run*, from an app that still has it | 1 | 0 | 0 | 0 |

A run comes as the end of its check suite: GitHub sends that event once per run, where *Workflow run* comes three times per run and *Check run* twice for each job, about 14 deliveries per run of five jobs. The pager reads the run of a suite that can mean something, one call of GitHub, which costs nothing of Cloudflare's limits.

A failure that shows after its rerun didn't help writes its thing and the link of its topic, two writes, and a row of the storage of the Durable Object, which knows the workflows that fail. The first failure of a release, a release that goes out by itself and one whose checks wait are kept there as well, two rows each, without a write of Workers KV. A run of a tag or of a branch without a pull request is read as well, since a release workflow such as the verification of a release published by hand runs there; a fleet whose checks run on pull requests has few of them.

Without *Check run*, the pager no longer sees a failing check of another app than GitHub Actions on `main`, such as an outside CI: the runs of GitHub Actions page through their check suites, the checks of other apps don't. Tick *Check run* if such a check should page you; it costs two requests of the Worker per job of every run.

A run of the schedule, every 15 minutes, is a request of the Worker and of the Durable Object and writes two rows of its storage, its time and what it read of the deliveries. It reads nothing of Workers KV while nothing is due: a note in the storage of the Durable Object keeps when the next thing is due, a thing put aside with ⏰ Later or a text that waits for its answer, and the run lists the records only then, and every six hours all the same. The first run of a day, and each hour while something is missing, also compares the GitHub App with its manifest, which takes two calls of GitHub and a row of that storage. A message in the [quiet hours](messages.md#quiet-hours) writes a row more, and the first run after a night in which one came takes a list and a read of each open thing.

The topic of a thing that is done goes in such a run, once the hours of `DONE_TOPIC_HOURS` are over, and costs no request of its own: the write that makes the thing done notes when, in the metadata of its record, so the note of what is due wakes the list only when a topic is due, and each deleted topic costs one read and one write of Workers KV and one call of Telegram, ten things per run at most; a topic of a version before a release costs one more call and shares the write of the release.

A press of 🗑 Delete topic is a request of the Worker and of the Durable Object, like any press, with the same read and write; in a topic that is no longer that of its thing, it writes only for a release that kept the topic for the schedule.

`/clear` costs one list of Workers KV for its question, and its button another, with a read and a write of each thing and one call of Telegram per topic, 20 topics at most.

A text to the control repository, a draft and a fix set the alarm of the Durable Object, which looks after two minutes whether the job waits for a runner: two rows of its storage, and for each look a request of the object, two rows and at most four calls of GitHub, without a read or a write of Workers KV. Most jobs are answered within one or two looks, and no job gets more than eleven.

A report of a run in its topic comes with 🗑 Delete topic and a small record ([decision 0035](decisions/0035-the-topic-of-a-report-goes-like-the-topic-of-a-done-thing.md)):

- **Its post** is a request of the Worker and of the Durable Object, with the read of the pause of new topics, one write of its record and the calls of Telegram `getMe`, `createForumTopic` and `sendMessage`. Where `DONE_TOPIC_HOURS` is set, it writes one row of the storage of the Durable Object, for the note of what is due.
- **In the main view** it costs what it cost before: nothing of Workers KV in a chat without topics.
- **Its topic goes** in a run that it alone wakes, at worst, with one list, the read of the texts that wait and of its record, one delete of Workers KV in place of a write, since a report never opens again, and one `deleteForumTopic`. The run after it lists once more and reads the texts that wait, as after the topic of any done thing, and each of the two writes a row of the note.
- **A press of 🗑** costs one read, one delete and the calls `deleteForumTopic` and `answerCallbackQuery`.

A notice below a thing's message, such as *🚨 New in this alarm* or a new comment, answers that message and carries ⬇️ Show ([decision 0034](decisions/0034-a-notice-answers-its-thing-and-brings-its-message-back-with-a-button.md)), and costs nothing more for it: the same one `sendMessage`, with no read, write or list of Workers KV and no request of its own.

A press of ⬇️ Show is a request of the Worker and of the Durable Object, like any press, with one read and one write of Workers KV, and the calls of Telegram `answerCallbackQuery`, `sendMessage`, `deleteMessage` and `editMessageReplyMarkup` for the notice; a press that is refused, on a thing that is done, costs one read and no write, and one call of Telegram that takes the button off or shows the thing as it is now.

When Telegram deletes the old message no more, as for one older than 48 hours, one `editMessageText` takes its buttons off, for every new message of a thing, and a thing that leaves a topic that Telegram doesn't find renames it with one `editForumTopic`, without a read or a write. Nothing of the busy day below presses a button or leaves a topic, so it costs what it cost.

## A busy day

On 2026-11-16, the ten repositories of the maintainer ran 11,746 runs of GitHub Actions, and the pager of 0.10.1 used up the free plan, as on three more days of that week. The kinds of the runs come from a sample of 3,957 of them; the other events are estimates from the 99 pull requests and 6 issues opened that day.

| | Before | Now |
| --- | --- | --- |
| Deliveries, requests of the Worker | about 160,000 | about 13,200 |
| Requests of the Durable Object | about 160,000 | about 8,000 |
| Reads of Workers KV | thousands, one per pass of a job on `main` | about 6,900 |
| Lists of Workers KV | 96 | at most 24: 4 while nothing is due, and two for each of ten reports of runs whose topic goes |
| Events of Workers Logs | about 320,000 | none while nothing fails, about 23,900 should every delivery that means something fail |

The day takes ten reports of runs, each in its topic, which goes in a run of the schedule of its own: with them, it writes 28 times to Workers KV, deletes 10 records and writes 222 rows of the storage of the Durable Object. The writes are the tightest limit: each report is one write, so a day of the sweep of the old topics below leaves room for about 27 reports, and a day without it for about 300. That is below a third of each limit. The busiest day of that week, 2026-11-13, ran 36,380 runs: about 41,000 requests of the Worker, still below half of each limit.

Workers Logs keeps an event for each line that the Worker or the Durable Object logs, and by default one more for each request of either, its invocation log. The pager logs a line only when something fails, and `wrangler.jsonc` turns the invocation logs off, so a day on which nothing fails writes no event at all; with them, the busy day wrote about 21,100.

Should every delivery that means something fail all day, in each of its three attempts, such as while GitHub is down, the day writes about 23,900 events, at 4 KB an event about 98 MB, below a third of the 0.5 GB of a day. Until 2026-11-30, Cloudflare counted 200,000 events a day instead, of which that is below a third as well.

On the busiest day of the week, every line would still be kept. `test/costs.test.ts` holds both.

The 4 KB are about what an event took while the invocation logs were on: for 2026-11-16, the day that used up the 200,000 events, the usage page of Cloudflare Observability shows about 0.74 GB, 3.7 to 4 KB an event. What a line of the pager takes isn't measured: the two days after the change show 0.00 GB. An event would have to take 7 KB to pass that third, and 21 KB to pass the allowance.

Most of those runs are runs of the blueprint's workflows that a `workflow_run` starts and that skip their jobs: they cost a request each and nothing more. A fleet with more runs than that can still use up the requests of the Worker, since each run is one delivery; a Workers Paid plan has no daily limit of requests.

## The sweep of the old topics

The topics that were done before 0.11.0 go once, by a sweep of the schedule through the links of the topics ([A topic per thing](topics.md#a-topic-per-thing)). It costs only what is left of the day, as the last step of each run, within bounds that `test/costs.test.ts` holds below a third of each limit together with the busy day above:

| Each run, at most | A day, at most | With the busy day |
| --- | --- | --- |
| 1 list of 20 links | 96 lists | 120 of 1,000 lists |
| 40 reads, the thing of each link and its record | 3,840 reads | 11,184 of 100,000 reads |
| 3 writes, one for each thing whose topic went | 288 writes | 316 of 1,000 writes |
| 10 calls of Telegram's `deleteForumTopic` | 960 deletions | no limit of Cloudflare |
| 1 row of the storage of the Durable Object, where it stands | 96 rows | 318 of 100,000 rows |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-sweep-of-the-old-topics.dark.svg">
  <img src="images/diagrams/the-sweep-of-the-old-topics.svg" alt="The sweep of the old topics: On an instance that sets DONE_TOPIC_HOURS, the first run of the schedule of the new version notes when it ran, and the sweep starts the hours of the instance later. Each run of the schedule takes, as its last step, one page of 20 links of topics, at most ten deletions and three writes. A link that was done before the first run counts; any other stays. The record of its thing decides. A done thing that names the topic and has no done mark loses its topic as after a press of Delete topic, with one write. A thing that is gone, or names another topic, such as a release that moved on, loses nothing, and its old topic goes without a write. An open thing and a thing with its done mark stay. A refusal of Telegram ends the run, and after a day the sweep goes past that topic. Once the list is through, or 30 days after the first run, the sweep ends and costs nothing more.">
</picture>

It costs no request and no delete of its own. A topic of a thing that is gone, or of a release that moved on, costs no write, so the writes decide how fast it goes: 288 things a day, about 2,900 in ten days, and the links of the topics, 1,920 a day.

The links that it looks for expire 30 days after their topic was done, from 2026-12-04 on for the oldest of the maintainer's instance, so the sweep had to come before; once the list is through, or 30 days after the first run of the version, it ends, and a run costs again what it did without it, no operation of Workers KV while nothing is due.

## Workers Logs

Cloudflare counts each event of Workers Logs against a daily allowance, and once it is used up, it takes no more events until the allowance resets at 00:00 UTC: the very lines that tell why something failed would be lost. So the pager keeps only those, and all of them. The `observability` block of `wrangler.jsonc` says so, and `test/costs.test.ts` fails when it no longer does:

| Setting | Value | What it does |
| --- | --- | --- |
| `enabled` | `true` | Workers Logs keeps the logs of the Worker. |
| `head_sampling_rate` | `1` | Every request keeps its lines, none is left out by chance: a failure is never the one that a sample dropped. |
| `logs.invocation_logs` | `false` | No event for each request of the Worker and each call of the Durable Object, only the lines that the pager logs. |
| `traces.enabled` | `false` | No traces, whose spans count against the same allowance of Observability. |

The settings are those of [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) and of the [configuration of Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/#observability). A lower `head_sampling_rate` would save events too, but it drops whole requests at random, failures with them, so the pager doesn't use it.

### What you still see

- **Each failure, with why,** in the Logs of the Worker on the dashboard of Cloudflare, for seven days: the line names the event of GitHub, the update of Telegram or the run of the schedule that failed, and the answer that made it fail, such as `A GitHub check_suite failed: GitHub answered 503: unavailable`.
    - A delivery that failed for good becomes an entry of the alarm of the control repository, as [When an event fails](when-something-breaks.md#when-an-event-fails) describes.
    - Without the log of each invocation, an exception that no handler caught would leave no trace, so the Worker catches every one that a request or the schedule can raise and logs it as such a line, such as `A request to /telegram failed: the daily limit of the free plan of Cloudflare: objects`.
- **Each delivery of GitHub and the pager's answer to it,** with its status, in the recent deliveries on the *Advanced* page of your GitHub App, where you can also deliver one again.
- **The requests, the errors and the time of the Worker and of the Durable Object,** in the metrics of the Worker on the dashboard, which count nothing against the allowance of Observability.
- **Every request live,** with its invocation log, in `npx wrangler tail` or the live view of the Logs while you watch; Cloudflare keeps none of them.

What you no longer see is a stored entry for each request that went well: for a request of the past that didn't fail, the recent deliveries of the app are the record.
