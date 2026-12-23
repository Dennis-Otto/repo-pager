# The control repository and your agents

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← How it works](how-it-works.md)

What the pager and the private control repository send each other, and how an agent of yours asks you a question. [Set up](setup.md#7-the-control-repository) has the steps to one of your own.

**On this page:** [The control repository](#the-control-repository) · [Questions and reports of your agents](#questions-and-reports-of-your-agents)

## The control repository

The workflow of the maintainer's private control repository, which `CONTROL_REPOSITORY` of `wrangler.jsonc` names, such as `OWNER/repo-pager-control`, runs Claude Code with the maintainer's own subscription. Every control repository is a private copy of [the public template of the control repository](https://github.com/Dennis-Otto/repo-pager-control-template), whose README describes its jobs, its safety and its set-up, and takes the template's changes by a pull request of its workflow *Template* ([decision 0019](decisions/0019-the-control-repository-comes-from-a-public-template-which-every-copy-follows.md)). The pager sends it a [repository dispatch](https://docs.github.com/rest/repos/repos#create-a-repository-dispatch-event), with a token of the app for that repository alone:

- **`pager-draft`**
    - *Sent by:* ✍️ Draft a reply, and a discussion or a comment on one as it comes
    - *Client payload:* `item`, `repo`, `number`, `pull`, `language`; for a discussion also `discussion`: `true` and `comment`, the GraphQL id of the comment that the reply answers, if any; for an issue or a pull request that a comment opened or changed, `issueComment`, the id of that comment in the REST API, or `review` or `reviewComment`, the id of a review or of a comment in the code of a pull request in the REST API, which a control repository from before them ignores; with `reviewComment` also `inThread`: `true`, since ✅ Send posts the reply into the thread of that comment
- **`pager-fix`**
    - *Sent by:* 🛠 Start fix
    - *Client payload:* `item`, `repo`, `kind` (`alarm` or `alert`), `entries` with `label` and `url`, without a secret, without the upload of the social preview and without an entry whose `url` is not in `repo`, such as an event of GitHub on the app's *Advanced* page, each `label` cut to 300 characters, `language`; with no such entry, the button answers so and sends nothing. A failing workflow goes as `alarm` with one entry, the attempt that failed. The `url` of a release run that failed names its attempt, such as `…/actions/runs/3/attempts/2`, so that the fix reads the jobs of that attempt and not those of a rerun that still runs
- **`pager-translate`**
    - *Sent by:* The message of a release in a pager that doesn't speak English, once per notes ([The notes of a release in your language](releases-and-failures.md#the-notes-of-a-release-in-your-language))
    - *Client payload:* `item`, `repo`, `number`, `version`, `of` (the key of the notes, which the answer names), `lines` (the words of each item, without its scope, at most 15), `language`
- **`pager-text`**
    - *Sent by:* A text that answers no prompt and no [open question of an agent](#questions-and-reports-of-your-agents)
    - *Client payload:* `text`, the words below a photo or a file as well, 4000 characters at most: a longer text, such as a pasted log, gets an answer in its thread that says so, and goes nowhere; `message` (its id in the chat), `reply`: the first 1000 characters of the message that the text answers, or of the caption of a picture, if any, after the words of it that the maintainer picked with *Quote*, each line marked with `>`, `thing`: the thing whose topic the text came from, if any; `releases`: `true`, which says that this pager takes a proposal to hold a release back, to run its checks again or to fix what stops it, so that the control repository brings none to one from before that; `language`

`language` is `LANGUAGE` of the Worker, `en` or `de`: the control repository answers the maintainer in it, the note of a fix and the reason of a job that failed included, while a draft of a reply keeps the language of its issue or pull request.

A text in reply to a message of the pager is about its thing: *merge it*, in reply to the message of a release, names that release.

So is a text in the topic of a thing, which carries the thing as `thing`: its `id`, `kind`, `repo` and `state`, the `number` of a contribution or a release, the `version` of a release and the `path` of a failing workflow, its file such as `.github/workflows/docs.yml`, `links` to where GitHub shows it (its issue or pull request, or the page of a bundle and its entries, 21 at most) and `text`, its message as the maintainer sees it, in the HTML of Telegram, with what comes from GitHub escaped, 1500 characters at most. A contribution also has `drafts`: `true`, which says that this pager takes a reply with the answer, and a failing workflow `fixes`: `true`, which says that it takes a proposal of 🛠 Start fix.

A text from elsewhere, such as General, carries the contribution that it names in the same way: *What can I answer in paperless-sync#724?*, with the owner in front or without, or the address of its page on GitHub, and so does a reply to a message that names one, when the text itself names none. The pager looks the name up itself (`src/named.ts`), so the control repository needs nothing new. A text that names several contributions, or one that the pager doesn't know, is a conversation of its own.

The key is `thing`, not `item`: the control workflow runs the jobs of one `item` one at a time, and a text keeps a run of its own. A workflow that doesn't know `thing` passes it over, so either side may deploy first. The pager sends no text of an issue, not even the start that its message quotes: the workflow reads the thing from GitHub itself, as data: the thread of a contribution, the notes of a release or the logs of what fails, by its `links`, and never a vulnerability report. It answers with a `POST` to `/control`:

- the header `X-Pager-Timestamp`, the time in seconds since 1970, which may be five minutes off at most;
- the header `X-Pager-Signature`, `sha256=` and the HMAC with SHA-256, under `CONTROL_SECRET`, of the timestamp, a dot and the body;
- a body of JSON, one of those below, of at most 1 MiB, which comes whole within ten seconds.

The pager checks the headers before it reads the body, and the signature before the request takes its turn. It answers `401` without a fresh time and a signature that fits, `413` for a larger body, and `503` for one that takes longer or `500` when handling it fails, after which the control repository sends it again.

The body is one of:

- `{"type": "draft", "item": "<id>", "text": "<reply>"}`: the draft of a reply for a contribution, at most 3000 characters, shown as a new message with ✅ Send. Once the maintainer wrote the draft himself, the draft of a job goes into the topic of the thing as a message to read, and his stays;
- `{"type": "note", "item": "<id>", "text": "<note>"}`: a note below a thing, such as the pull request of a fix. The note that ends a job, while the thing is still *fixing* (or a contribution *drafting*), comes in a new message, which notifies, as a failure does; another note edits the message of the thing in place;
- `{"type": "note", "text": "<answer>"}`: a message of its own, such as the answer to free text;
- `{"type": "note", "text": "<answer>", "reply": {"item": "<id>", "text": "<reply>"}}`: an answer to a text that asked for a reply to the person of a contribution. The pager shows the answer, and below it the reply as the draft of the thing, with ✅ Send and ✏️ Edit, quietly, also when the thing was done; after a text from elsewhere, the draft comes in the topic of the thing and notifies; a draft that the maintainer wrote himself stays, and the reply is only to read then. A `reply` that doesn't check out is passed over, and the answer comes all the same. An older pager ignores it, and names no `drafts`, so it never gets one;
- `{"type": "proposal", "text": "<answer>", "action": "<action>", "target": {"kind": "<kind>", "repo": "<owner/name>", "number": <number>}}`: an answer to free text that proposes one action, as a message of its own with a single ✅ Confirm button; a failing workflow is named by its file instead of a number, `"target": {"kind": "workflow", "repo": "<owner/name>", "path": "<file>"}`;
- `{"type": "failed", "item": "<id>", "text": "<why>"}`: a draft or a fix that didn't come to be, such as when the weekly limit is reached. The thing goes back to the state before its button, with the reason as its note, in a new message, so that the button can run again;
- `{"type": "failed", "item": "<id>", "text": "<why>", "action": "rerun"}`: a fix that made no change and proposes one action of its alarm, alert or workflow, such as 🔁 Rerun when the logs show an outage of GitHub or of a download. The thing goes back as above, with the reason as its note, but its message keeps its place, and the answer comes in the thing's topic as a proposal, with a single ✅ Confirm button, which notifies. A thing that doesn't offer the action then, such as an alarm whose entries name no run, comes back as for any failed job. An older pager ignores `action`, so either side may deploy first;
- `{"type": "failed", "text": "<why>"}`: free text whose answer didn't come to be, shown as a message of its own;
- `{"type": "translation", "item": "<id>", "of": "<key>", "lines": ["<line>", …]}`: the notes of a release in the language of the pager, one line for each line of its `pager-translate`, in their order and without their scope, which edit its message in place. Notes that changed since, or a pager that speaks another language since it asked, answer 409, an answer that doesn't fit them 422, and the same answer again changes nothing. A translation that didn't come to be sends nothing, never a `failed` with the `item`, which would put a note on the release: its message keeps the English;
- `{"type": "health"}`: the check of the workflow *Health*, once a day, which the pager answers with its [health](when-something-breaks.md#the-health-of-the-pager), as JSON, and which changes nothing.

An answer to free text, a note or a failure without `item` or a proposal, carries `"message": <id>`, the `message` of its `pager-text`. The pager then turns the 👀 on that text into 👍, or into 😢 for a failure; a job started by hand in the Actions tab has no text, and leaves it out. The answer goes into the thread of that text, as [the thread of an answer](topics.md#the-thread-of-an-answer) says.

Each body may carry what the run of Claude took from the weekly limit of the subscription:

```json
"usage": {
  "turns": 4,
  "seconds": 52,
  "effort": "high",
  "models": [{"model": "claude-opus-5-5", "tokens": 48213}]
}
```

Each body may also name the day on which `PAGER_FIX_TOKEN` of the control repository expires, which its check *Health* reads from GitHub once a day, for its [reminder](when-something-breaks.md#the-tokens-that-expire): `"tokens": {"fix": "2026-12-03"}`, or `{"fix": null}` for a token without a day. A value that the pager can't read is passed over, so that no draft fails over it, and an older pager ignores `tokens`, so either side may deploy first.

`effort` is the `--effort` that the workflow set: `low`, `medium`, `high`, `xhigh` or `max`. `models` names each model that worked, as many as five, with every token that it read and wrote, the cache included, from the `modelUsage` of the result in the transcript of the Claude Code action. The message shows it below the answer, on one line, in the language of the pager:

| Usage | English | German |
| --- | --- | --- |
| One model | *🧮 Opus 5.5 · high · 48,213 tokens* | *🧮 Opus 5.5 · Hoch · 48.213 Tokens* |
| Two models | *🧮 Opus 5.5 93%, Haiku 5.5 7% · extra high · 48,213 tokens* | *🧮 Opus 5.5 93 %, Haiku 5.5 7 % · Extra Hoch · 48.213 Tokens* |
| Without `models` | *🧮 Claude: 4 turns, 52 s, from your weekly limit* | *🧮 Claude: 4 Runden, 52 s, von deinem Wochenlimit* |

A model goes by its short name, such as *Opus 5.5* for `claude-opus-5-5`, *Haiku 3.5* for `claude-3-5-haiku-20241022` and *Fable 5.1* for `claude-fable-5-1`; an id of another form stays as it is. The effort in German is *Niedrig*, *Mittel*, *Hoch*, *Extra Hoch* or *Max*, and an effort that the pager doesn't know yet stays as Claude Code names it.

A proposal names its thing as the control repository knows it, and the pager looks it up:

| Action | Kind of thing | `number` or `path` |
| --- | --- | --- |
| `merge` | `release` | none |
| `assistant`, `draft` | `contribution` | the `number` of the issue, pull request or discussion |
| `hold` | `release` | none |
| `fix` | `alarm`, `alert`, `workflow`, `release` | the `path` of a workflow |
| `rerun` | `alarm`, `workflow`, `release` | the `path` of a workflow, as its `thing` names it |
| `later` | `contribution`, `alarm`, `alert`, `release` | the `number` of a contribution |
| `ignore` | any of the five | the `number` of a contribution, the `path` of a workflow |

A failing workflow has no ⏰ Later, so a proposal of it names no workflow. Its 🔁 Rerun and 🛠 Start fix show their button only while it fails, not while a rerun or a fix runs, as its own message does. A release takes `merge` as 🔀 Merge or, while its checks wait, as 🚀 Release, `hold` while it is on its way, and `rerun` and `fix` once a check stopped it.

✅ Confirm carries the data of the thing's own button, so a press runs the action only while the thing still offers it, as any press does, and then the button goes.

A press that was refused, such as by GitHub or since a check isn't green yet, leaves the button while the thing still offers the same, so that the maintainer can press it again. A thing that the pager doesn't show, or that doesn't offer the action now, gets the answer without a button. The `action` of a failed fix names no `target`: it is the thing of the job. ✅ Send and ✏️ Edit can't be proposed: they stay with the message of the draft, which shows the text that they post.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-answer-en.dark.png">
  <img src="images/screenshots/chat-answer-en.png" alt="The topic 📦 paperless-sync 1.7.0 in Telegram: the message of the release with the buttons Merge, Later and Ignore, below it the maintainer's question whether 1.7.0 needs anything from those who update from 1.6, with the reaction 👍, and the answer of the control repository: no, renamed tags follow by themselves and every check is green, then Merge 1.7.0 with the link to Dennis-Otto/paperless-sync#312, the model, the effort and the tokens of the run, and the one button Confirm">
</picture>

```sh
body='{"type":"note","text":"The fix is in #12."}'
stamp=$(date +%s)
signature=$(printf '%s.%s' "$stamp" "$body" | openssl dgst -sha256 -hmac "$PAGER_CONTROL_SECRET" -r | cut -d' ' -f1)
curl -s "$PAGER_URL/control" -H "X-Pager-Timestamp: $stamp" -H "X-Pager-Signature: sha256=$signature" -d "$body"
```

No body makes the pager act: whatever the control repository sends is shown, escaped, and never run, and every action needs the press of a button of the allowlist. The answer goes to the Worker rather than straight to Telegram, as [decision 0003](decisions/0003-the-control-repository-answers-the-worker.md) explains: the token of the bot stays in Cloudflare, and the Worker keeps the state that a draft, a failed job and a proposal need.

## Questions and reports of your agents

The maintainer's own agents, such as an orchestrator that runs on their PC through the night with `gh` signed in as them, ask through the pager instead of leaving a line in a report: a question comes as a thing of its own, in a topic of its own, with its options as buttons, and the agent reads the answer from the private control repository. No secret goes to the PC: `gh` sends the event and reads the answer with the maintainer's own sign-in.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-question-of-an-agent.dark.svg">
  <img src="images/diagrams/a-question-of-an-agent.svg" alt="A question of an agent: An agent of the maintainer, such as an orchestrator on their PC, sends the event pager-ask with gh to the private control repository, with an id, a question and two to four options. Its workflow takes only an event of the maintainer, checks it and sends it to the Worker, signed. The pager opens a topic for the question, with one button per option. The maintainer presses one, or writes their own answer in the topic, and the GitHub App saves it as answers/id.json on the branch pager-answers of the control repository. The agent reads it there with gh, without a secret of its own, and wait takes only an answer newer than the question. An agent that no longer needs the answer sends pager-withdraw: the buttons go, and the topic says that it took the question back.">
</picture>

An agent sends one of three [repository dispatches](https://docs.github.com/rest/repos/repos#create-a-repository-dispatch-event) to the control repository:

| Event type | Client payload | What the pager shows |
| --- | --- | --- |
| `pager-ask` | `id`, `question`, `options` | A topic *🤔 Decision: …*, with one button per option |
| `pager-withdraw` | `id`, and `reason` if any | The question loses its buttons, and its message says that the agent took it back |
| `pager-report` | `text`, and `title` if any | A topic *🧾 Run: …*, or *🧾 Run* without a title, with the report and 🗑 Delete topic; in the main view, without a button |

```sh
gh api repos/OWNER/repo-pager-control/dispatches --input - <<'JSON'
{"event_type": "pager-ask", "client_payload": {"id": "2026-11-08-merge-order", "question": "Which release goes first?", "options": ["The blueprint", "The pager"]}}
JSON
```

The workflow of the control repository takes only an event that the owner of the repository sent, never one of the GitHub App or of anyone else, checks it as the pager does and sends it on to `/control`, signed as every answer:

- `{"type": "ask", "id": "<id>", "question": "<question>", "options": ["<option>", …]}`: the `id` names the answer, with letters, digits, dots, dashes and underscores, 64 characters at most, starting with a letter or a digit; the `question` has 1000 characters at most; two to four `options`, each different and 64 characters at most, become the buttons, one a row.
    - The same `id` again asks nothing new: an open question stays as it is, and the pager answers 409 for one that is answered already.
    - The pager keeps a question for 30 days after its end and answers 409 for its `id` only so long, while an answered `id` keeps its file on `pager-answers` for good: the same `id` after those 30 days asks anew, and the agent would read the old answer as the choice for its new question.
    - So never use an `id` twice: each question takes a new one, with the date or the run in it, such as `2026-11-08-merge-order`. Without the GitHub App on the control repository, the pager answers 503, since it couldn't save the answer;
- `{"type": "withdraw", "id": "<id>", "reason": "<reason>"}`: the agent no longer needs the answer, such as after its wait gave up and it went on without one. An open question loses its buttons, its message says that the agent took it back, with the `reason`, 500 characters at most, below it, and its topic gets ✅; nothing is saved on `pager-answers`. The same `id` again changes nothing, the pager answers 409 for a question that is answered already, whose answer stands for the agent to read, and 404 for one that it doesn't know, never asked or forgotten 30 days after its end. A question taken back keeps its `id` used: asked again, it gets 409;
- `{"type": "report", "text": "<report>", "title": "<title>"}`: the report of a run, its first 3000 characters, with a `title` of 100 characters at most. The text never reaches the store:
    - A report in a topic keeps a small record until its topic goes: the thread, the id of its message and the name of its topic, which holds the title, never the text. A report in the main view keeps nothing.
    - When that record can't be written, the report is in the chat all the same and the pager answers `reported`, so that nothing sends it twice; its 🗑 deletes the topic all the same, and only `DONE_TOPIC_HOURS` doesn't.

A press saves the answer in the control repository, as the GitHub App, with a token for that repository alone and its permission to write the contents, which it has for the dispatches already: the file `answers/<id>.json` on the branch `pager-answers`, which its first answer makes with a commit of its own, without a parent and without the code of the repository, so no workflow runs on it.

```json
{
  "id": "2026-11-08-merge-order",
  "question": "Which release goes first?",
  "options": ["The blueprint", "The pager"],
  "choice": 1,
  "answer": "The pager",
  "answered": "2026-11-08T07:12:03.000Z"
}
```

A text that the maintainer writes in the topic of an open question is its answer in his own words, for when none of the options fits ([decision 0010](decisions/0010-a-text-in-the-topic-of-a-question-answers-it-and-an-agent-may-take-it-back.md)): the pager saves it in the same file, with `choice` `null` and the text as `answer`, so that the agent reads it as it reads a button, and gives the text a 👍. It takes 1000 characters at most; a longer one, and one that GitHub refuses, gets an answer in the topic that says why, and the question stays open. Once a question is answered or taken back, a text in its topic goes to the control repository, as in the topic of any other thing.

```json
{
  "id": "2026-11-08-merge-order",
  "question": "Which release goes first?",
  "options": ["The blueprint", "The pager"],
  "choice": null,
  "answer": "Neither: wait for the release of Paperless.",
  "answered": "2026-11-08T07:14:40.000Z"
}
```

The message then shows the answer, its buttons go, and its topic gets ✅. When GitHub refuses the answer, the button says why and the question stays open, so that a press saves it again. A question takes no ⏰ Later and no ✖ Ignore: an agent waits for it. The agent reads the answer with its own `gh`, which answers 404 until there is one, for an `id` that was never asked before:

```sh
gh api -H "Accept: application/vnd.github.raw+json" "repos/OWNER/repo-pager-control/contents/answers/2026-11-08-merge-order.json?ref=pager-answers"
```

The script `scripts/ask.mjs` of the control repository does all of it, as its README describes: it asks, takes a question back, reports and waits for an answer. `ask` prints the time of its question, and `wait` and `answer` with `--since` and that time ignore an older answer, such as that of an earlier question with the same `id`.
