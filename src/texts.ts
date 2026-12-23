/**
 * Every text that the pager sends to the maintainer, in each language that it
 * speaks: the messages and their states, the names of their topics, the buttons,
 * /help, the answers of the buttons, the errors that it shows and the reminders of
 * the tokens. LANGUAGE in wrangler.jsonc chooses one, and English is the default. A
 * text names its parts in braces, such as {repo}, and what fills them, such as the
 * title of an issue, goes in as it is: only the words around it change with the
 * language. The logs stay in English.
 *
 * Both catalogs have the same keys, the compiler says so, and the same placeholders
 * and tags of Telegram's HTML, as test/texts.test.ts checks.
 */

/** The languages of the pager; the first is the default. */
export const LANGUAGES = ["en", "de"] as const;

export type Language = (typeof LANGUAGES)[number];

const en = {
  "button.merge": "🔀 Merge",
  "button.release": "🚀 Release",
  "button.hold": "✋ Hold back",
  "button.assistant": "🤖 Assistant again",
  "button.fix": "🛠 Start fix",
  "button.rerun": "🔁 Rerun",
  "button.draft": "✍️ Draft a reply",
  "button.send": "✅ Send",
  "button.edit": "✏️ Edit",
  "button.heart": "❤️ React",
  "button.ignore": "✖ Ignore",
  "button.restore": "↩️ Bring back",
  "button.later": "⏰ Later",
  "button.morning": "⏰ In the morning",
  "button.week": "⏰ In a week",
  "button.done": "✅ Renewed",
  "button.doneApp": "✅ Done",
  "button.delete": "🗑 Delete topic",
  "button.confirm": "✅ Confirm",
  "button.show": "⬇️ Show",
  "button.clear": "🗑 Delete them",

  "command.open": "What still waits for you",
  "command.clear": "Delete the topics of what is done",
  "command.status": "How the pager is",
  "command.help": "What the pager does",

  "state.drafting": "✍️ The control repository drafts a reply…",
  "state.sent": "✅ Sent.",
  "state.ignored": "✖ Ignored.",
  "state.fixing": "🛠 A fix is under way in the control repository…",
  "state.recovered": "✅ Green again.",
  "state.resolved": "✅ Resolved.",
  "state.updating": "⏳ Updated: waiting for its checks again.",
  "state.wanted":
    "🚀 On its way: it goes out by itself once its checks are green, with all that merges until then.",
  "state.merging": "🔀 Merging…",
  "state.merged": "🔀 Merged: the release is being published…",
  "state.done": "✅ Done.",
  "state.rerunning": "🔁 The failed jobs run again…",

  "message.issue": "🙋 <b>New issue</b> in {repo} by <b>{author}</b>\n{link}",
  "message.pull":
    "🙋 <b>New pull request</b> in {repo} by <b>{author}</b>\n{link}",
  "message.discussion":
    "💬 <b>New discussion</b> in {repo} by <b>{author}</b>\n{link}",
  "message.comment":
    "💬 <b>New comment</b> on a discussion in {repo} by <b>{author}</b>\n{link}",
  "message.issueComment":
    "💬 <b>New comment</b> on an issue in {repo} by <b>{author}</b>\n{link}",
  "message.pullComment":
    "💬 <b>New comment</b> on a pull request in {repo} by <b>{author}</b>\n{link}",
  "message.pullReview":
    "💬 <b>New review</b> of a pull request in {repo} by <b>{author}</b>\n{link}",
  "message.newComment": "💬 <b>{author}</b> commented: {link}",
  "message.newReview": "💬 <b>{author}</b> reviewed: {link}",
  "message.newCommits": "🔁 <b>{author}</b> pushed new commits: {link}",
  "message.reopened": "🔓 <b>{author}</b> reopened: {link}",
  "message.readyForReview":
    "👀 <b>{author}</b> made it ready for review: {link}",
  "message.newAlarmEntry": "🚨 New in this alarm: {link}",
  "message.newAlertEntry": "🛡 New in this security message: {link}",
  "message.draft":
    '<b>Draft of a reply</b>, which "Send" posts in your name as it stands here:\n<blockquote>{draft}</blockquote>',
  "message.reply":
    '<b>Draft of a reply</b>, which "Send" posts in the discussion as the app of the pager, as it stands here:\n<blockquote>{draft}</blockquote>',
  "message.otherDraft":
    "🤖 <b>Another draft came</b> for {thing}, but your own text stays the reply. Only for you to read:\n<blockquote>{draft}</blockquote>",
  "message.alarm": "🚨 <b>{repo} needs you</b>\n{entries}",
  "message.limit":
    "🪫 <b>The pager used up a daily limit of the free plan of Cloudflare</b>: {limit}. Until it resets at midnight UTC, the pager may miss events; those that GitHub couldn't deliver come again with the schedule after it. docs/costs.md says what each event costs.",
  "settings.wrong":
    "🛑 <b>The pager stands still: a setting is missing or wrong</b>\n{settings}\nUntil that is fixed, it handles no event and no button. Set a secret with “npx wrangler secret put NAME”, change any other setting in wrangler.jsonc, and deploy; docs/setup.md lists them all. The events of GitHub of the last three hours come again after that.",
  "settings.unset": "• <b>{name}</b> isn't set",
  "settings.takes": "• <b>{name}</b> takes {takes}",
  "settings.right": "✅ The settings are right again, and the pager works.",
  "settings.press":
    "🛑 The pager stands still: a setting is missing or wrong. Write any text to the bot, and it answers what is wrong; press again once that is fixed.",
  "setting.chat": "a number",
  "setting.later": "hours, from 1 to 336",
  "setting.expires": "a date such as 2027-10-07",
  "setting.language": "one of {languages}, or nothing for English",
  "setting.maintainer": "your account on GitHub, such as octocat",
  "setting.owners": "accounts of GitHub, separated by commas",
  "setting.timeZone": "a time zone such as Europe/Berlin",
  "setting.pictures": "the pictures of an album, from 0 to {max}",
  "setting.doneTopics": "hours from 0 to {max}, or nothing to keep the topics",
  "setting.waitingDays":
    "the days after which what waits is told of again, from 1 to {max}, or nothing",
  "setting.quietHours":
    "two times such as 22:00-07:00, or nothing to notify at any hour",
  "limit.kvReads": "the reads of Workers KV",
  "limit.kvWrites": "the writes of Workers KV",
  "limit.kvDeletes": "the deletes of Workers KV",
  "limit.kvLists": "the lists of Workers KV",
  "limit.objects": "the requests of the Durable Object",
  "message.alert": "🛡 <b>Security in {repo}</b>\n{entries}",
  "message.advisory":
    "🔐 <b>Vulnerability report in {repo}</b>\n{link} · severity: {severity}",
  "message.advisoryDue":
    "📅 Acknowledge it by {acknowledge} and assess it by {assess}, as SECURITY.md promises. What it says stays on GitHub until it is published.",
  "message.more": "… and {count} more",
  "notes.breaking": "Breaking changes",
  "notes.features": "Features",
  "notes.added": "Added",
  "notes.changes": "Changes",
  "notes.changed": "Changed",
  "notes.deprecated": "Deprecated",
  "notes.removed": "Removed",
  "notes.fixes": "Bug fixes",
  "notes.fixed": "Fixed",
  "notes.performance": "Performance",
  "notes.security": "Security",
  "notes.reverts": "Reverts",
  "notes.documentation": "Documentation",
  "notes.refactoring": "Code refactoring",
  "notes.tests": "Tests",
  "notes.build": "Build system",
  "notes.ci": "Continuous integration",
  "notes.miscellaneous": "Miscellaneous",
  "notes.style": "Style",
  "notes.dependencies": "Dependencies",
  "message.rerunning": "🔁 running again…",
  "message.workflow": "🔴 <b>{name} fails on {branch} in {repo}</b>",
  "message.jobs": "Failed: {jobs}",
  "message.run": "The run that failed",
  "message.since": "Since: {change}",
  "message.failedOnce": "Failed on {time}.",
  "message.samePush":
    "🔗 The same push broke {name} too, so this one came quietly.",
  "message.sameWorkflow":
    "🔗 {name} fails in {repo} too, so this one came quietly.",
  "message.failedTimes":
    "Failed {count} times since {since}, the last time on {time}.",
  "message.release": "📦 <b>Release {version}</b> of {repo}: {link}",
  "message.breaking":
    "⚠️ <b>Breaking changes</b>: read the notes before you merge.",
  "message.ready": 'Every check is green, and "Merge" publishes it.',
  "message.waiting":
    '🕐 Its checks wait until you want it out: "Release" turns auto-merge on, and it goes out by itself once they are green.',
  "message.stopped": "⛔ <b>Release {version}</b> of {repo} is stopped: {link}",
  "message.stoppedCheck": "A check that it needs failed.",
  "message.stoppedOpen":
    "It is wanted, and still open {hours} hours later: look at it on GitHub.",
  "message.out": "🎉 <b>Release {version}</b> is out: {link}",
  "message.closedWanted":
    "⛔ Its pull request was closed without a merge, so it doesn't go out.",
  "message.published": "✅ Published.",
  "message.back": "⏰ Back on {time}.",
  "message.waits": "⏳ GitHub has no free runner for it yet, since {time}.",
  "message.pictures.one":
    "🖼 <b>1 picture looks different</b> in {repo} at {sha}: {link}",
  "message.pictures.many":
    "🖼 <b>{count} pictures look different</b> in {repo} at {sha}: {link}",
  "message.picturesSame":
    "🖼 <b>Every picture looks as committed again</b> in {repo} at {sha}: {link}",
  "message.unseen.one":
    "🖼 <b>1 picture differs{by}, which nobody sees</b> in {repo} at {sha}: {link}",
  "message.unseen.many":
    "🖼 <b>{count} pictures differ{by}, which nobody sees</b> in {repo} at {sha}: {link}",
  "message.by": " by {share} at most",
  "message.largest":
    "📏 The largest change: {share} of the pixels of a picture.",
  "message.seen": "👁 The eye sees it in {seen} of them:",
  "message.album": "📸 The album below: {shown} of {count}.",
  "message.albumEarlier":
    "📸 The album below shows an earlier head, {sha}: one album per pull request, and the link has the newest pictures.",
  "message.noAlbum":
    "📸 No album: none of them is a PNG or WebP that Telegram shows as a photo.",
  "message.check": "All of them before and after",
  "message.checkRed": "All of them before and after, the changes in red",
  "message.decision": "🤔 <b>A decision for you</b>\n{question}",
  "message.chosen": "✅ Your answer: <b>{option}</b>",
  "message.ownAnswer": "✅ Your answer, in your own words:\n{answer}",
  "message.withdrawn":
    "↩️ Your agent took this question back: it no longer waits for an answer.",
  "message.report": "🧾 <b>The report of a run</b>\n{text}",

  "picture.changed": "changed, {share} of its pixels",
  "picture.resized": "another size or frames",
  "picture.new": "new",
  "picture.deleted": "deleted",
  "caption.diff": "🔴 Changed pixels: {path}",
  "caption.diffFrame": "🔴 Changed pixels, frame {frame} of {frames}: {path}",
  "caption.diffAnimation":
    "🔴 Changed pixels of one frame of the animation: {path}",
  "caption.comparison": "🔍 Before and after: {path}, {how}",
  "caption.comparisonFrame":
    "🔍 Before and after, frame {frame} of {frames}: {path}, {how}",
  "caption.before": "◀️ Before: {path}",
  "caption.after": "▶️ After: {path}",
  "caption.new": "🆕 New: {path}",
  "caption.deleted": "🗑 Deleted: {path}",

  "entry.bot": "A bot fails: {title}",
  "entry.preview": "🖼 Upload the new social preview",
  "entry.release": "The release fails: {name}",
  "entry.check": "{name} fails on {branch}",
  "entry.stopped": "Release {version} is stopped: {name} fails",
  "entry.delivery": "An event of GitHub fails: {event}",
  "entry.alert": "{severity}: {what}",
  "entry.alertAt": "{severity}: {what} in {path}",
  "entry.secret": "🔑 {what}",
  "entry.secretAt": "🔑 {what} in {path}",
  "entry.secretPublic": "🔑 {what}, leaked in public too",
  "entry.secretPublicAt": "🔑 {what} in {path}, leaked in public too",

  "blocker.closed": "it isn't open",
  "blocker.branch": "it isn't a release pull request",
  "blocker.fork": "it comes from a fork",
  "blocker.base": "it doesn't go into {branch}",
  "blocker.title": "its title names no release",
  "blocker.draft": "it is a draft",
  "blocker.behind": "it isn't up to date with {branch}",
  "blocker.conflict": "it conflicts with {branch}",
  "blocker.unknown":
    "GitHub still works out whether it can merge, so try again in a minute",
  "blocker.checks": "its checks aren't all green ({state})",

  "answer.notInstalled":
    "The GitHub App isn't installed on {repo}, which does this: install it there, as docs/setup.md says.",
  "answer.releaseMoved":
    "This release changed since this message: use its newest message.",
  "answer.releaseChanged":
    "The release changed since this message: it comes back once its checks are green.",
  "answer.notMerged": "Not merged: {why}.",
  "answer.merging": "Merging.",
  "answer.wanted":
    "On its way: it goes out by itself once its checks are green.",
  "answer.wantedAlready":
    "Auto-merge is on already: it goes out by itself once its checks are green.",
  "answer.cantRelease":
    "Not started: GitHub lets neither the app nor GITHUB_USER_TOKEN do it. Turn auto-merge on in the pull request.",
  "answer.held": "Held back: it goes out once you want it.",
  "answer.cantHold":
    "GitHub doesn't let the app turn auto-merge off: do it in the pull request.",
  "answer.fixing":
    "Sent to the control repository: Claude looks for a fix, from your weekly limit.",
  "answer.nothingToFix":
    "Nothing here for Claude to fix: no entry links to a page of its repository.",
  "answer.rerun":
    "The failed jobs run again: a pass takes the entry out, a failure says so.",
  "answer.rerunWorkflow":
    "The failed jobs run again: a pass turns it ✅, a failure says so.",
  "answer.rerunRelease":
    "The failed checks run again: once they are green, the release goes on.",
  "answer.rerunNone":
    "Nothing was started: they run already, or passed on a retry.",
  "answer.rerunRunning":
    "It still runs, or a newer attempt of it runs: nothing was started.",
  "answer.rerunPassed": "It passed already on a retry: nothing was started.",
  "answer.drafting":
    "The control repository drafts a reply with Claude, from your weekly limit.",
  "answer.noOverride":
    "The issue assistant of {repo} doesn't take the override yet: it comes with a newer release of the blueprint. Nothing was started.",
  "answer.noAssistant":
    "{repo} has no issue assistant, or GITHUB_USER_TOKEN can't reach it: GitHub knows no workflow issue-assistant.yml there. Nothing was started.",
  "answer.assistant": "The issue assistant runs.",
  "answer.draftOutdated":
    "This draft is out of date: send the one that the message shows now.",
  "answer.sent": "Sent.",
  "answer.hearted": "❤️ is on the comment.",
  "answer.edit": "Write the new text in reply.",
  "answer.outdated": "Nothing done: this moved on, as its message shows now.",
  "answer.movedOn": "Nothing done, since this moved on: {state}",
  "answer.doneAlready": "Nothing done: this is done already.",
  "answer.later": "Back in {hours} h.",
  "answer.ignored": "Ignored.",
  "answer.restored": "Brought back.",
  "answer.done": "Done.",
  "answer.deleted": "Topic deleted.",
  "answer.shown": "⬇️ Sent anew.",
  "answer.notDeleted": "😢 Telegram didn't delete the topic. Try again later.",
  "answer.topicOpen":
    "This is open again, so its topic stays: 🗑 comes back once it is done.",
  "answer.topicUnknown":
    "Nothing deleted: Telegram names no topic for this button. Delete it by hand if it is still there: hold its name in the list of topics.",
  "answer.chosen": "Saved for your agent: {option}",
  "answer.refused": "GitHub refused: {detail}",
  "answer.noAnswer":
    "⏳ GitHub gave no answer in time, and whether it acted is uncertain: look at the thing on GitHub, then press again.",
  "answer.noUserToken":
    "GITHUB_USER_TOKEN isn't set, so nothing can act in your name: set it, as docs/setup.md says.",
  "answer.userTokenRefused":
    'GitHub refuses GITHUB_USER_TOKEN: it expired or was revoked. Make a new one and set it with "npx wrangler secret put GITHUB_USER_TOKEN", as docs/setup.md says.',
  "answer.unknown": "This button is unknown.",
  "answer.gone":
    "Nothing done: the pager forgets a thing 30 days after it is done, and this one is older.",
  "answer.failed":
    "😢 The pager failed on this press, and whether it acted is uncertain: look at the thing on GitHub, then press again.",

  "note.assistant": "🤖 The issue assistant answers again.",
  "note.sent": "Posted in your name.",
  "note.hearted": "❤️ on the comment, in your name.",
  "note.heartedAsApp": "❤️ on the comment, as the app of the pager.",
  "note.replied": "Posted in the discussion as the app of the pager.",
  "note.repliedOnGitHub":
    "💬 You replied on GitHub, so the pager sends nothing.",
  "note.answerChosen": "✅ An answer was marked on GitHub.",
  "note.closedOnGitHub": "Closed on GitHub.",
  "note.advisoryDue":
    "⏰ Still in triage on GitHub: acknowledge it by {date}, as SECURITY.md promises.",
  "note.deletedOnGitHub": "Deleted on GitHub.",
  "note.transferred": "Moved to another repository on GitHub.",
  "note.ownDraft":
    "✏️ A new comment came, and your own text stays the draft: send it, or edit it for the new comment.",
  "note.merged": "🔀 Merged.",
  "note.closed": "Closed without a merge.",
  "note.newCommits": "🔁 New commits by {author}.",
  "note.reopened": "🔓 Reopened by {author}.",
  "note.readyForReview": "👀 Ready for review, says {author}.",
  "note.rerunCancelled": "⏹ The rerun was cancelled.",
  "note.autoMerge":
    "⏳ Auto-merge is on, but GitHub hasn't merged it for half an hour.",
  "note.itself":
    "⏳ The release bot was to release it by itself, and hasn't for two days.",
  "note.notMerged": "GitHub didn't merge it: {detail}",
  "note.notStarted":
    "⚠️ Its checks didn't start: GitHub refused a run of Release ({detail}).",
  "note.albumFailed": "Telegram refused the pictures: {detail}",
  "note.tokenRenewed":
    "🔑 The token was renewed or removed, so this reminder is over.",
  "note.appComplete": "✅ The GitHub App has all that it needs now.",
  "note.noAnswer":
    "⌛ No answer from the control repository within the hour: its run in its Actions tab says why.",

  "edit.prompt":
    '✏️ Reply to this message with the new text of the reply to {thing}. The message of the draft then shows your text, and "Send" posts it as it stands.',
  "edit.placeholder": "Reply",
  "edit.gone": "That draft is gone; nothing changed.",
  "edit.tooLong":
    "That text has {length} characters; a reply here takes {max} at most. Send a shorter one with ✏️ Edit.",

  "decision.tooLong":
    "That answer has {length} characters; your agent takes {max} at most. Write a shorter one, or press an option.",
  "decision.notSaved":
    "😢 Not saved for your agent: GitHub refused: {detail}. The question stays open: write your answer again, or press an option.",
  "decision.noAnswer":
    "⏳ GitHub gave no answer in time, and whether your answer was saved is uncertain. The question stays open here: write your answer again, or press an option.",

  "chat.help":
    "👋 This is your pager. It writes only when something needs you, one message per thing, each in a topic of its own, and edits that message as the thing changes; a thing that is done gets ✅ in front of its topic and the button 🗑 Delete topic, which deletes the topic with every message of it.\n\nThe buttons act on GitHub from a fixed list. Any other text goes to the control repository, which answers here, and so do the words below a photo or a file; the pager reads text only, not the picture, the file or a voice message itself; an answer that proposes an action comes with a ✅ Confirm button, and only a press acts. Write in the topic of a thing, or reply to its message, to ask about it; a topic that you open, and General, start a conversation of their own. A text in the topic of an open question of your agent is your answer to it, in your own words.\n\nEach answer, draft and fix of the control repository is a run of Claude with your subscription: it counts against your weekly limit, and its message says how much it took.\n\n/status says how the pager is: its schedule, Telegram, GitHub, the control repository and your tokens, each with the step of docs/setup.md that fixes what fails. /open lists what still waits for you: each thing that offers a button, by repository, with when ⏰ Later brings it back. /clear deletes the topics of everything that is done, after a question.\n\n⏰ Later puts a thing aside for some hours; once pressed, it offers the next morning and a week as well.\n\n✖ Ignore closes a thing at once; ↩️ Bring back opens it again as it was.",
  "chat.helpKeep": "A done topic stays until you delete it.",
  "chat.helpClear":
    "A done topic goes by itself, with its messages, {hours} hours after the thing was done.",
  "chat.helpClearHour":
    "A done topic goes by itself, with its messages, an hour after the thing was done.",
  "chat.helpClearNow":
    "A done topic goes by itself, with its messages, within 15 minutes after the thing was done.",
  "chat.noControl":
    "Free text goes to the workflow of {repo}, where the GitHub App isn't installed yet: install it there, as docs/setup.md says.",
  "chat.notSent":
    "😢 Not sent to the control repository: GitHub refused: {detail}. Write your text again once that is fixed.",
  "chat.noAnswer":
    "⏳ GitHub gave no answer in time, and whether your text reached the control repository is uncertain. If it did, its answer still comes; if the 👀 turns into 😢 within about an hour, write your text again.",
  "chat.waits":
    "⏳ GitHub has no free runner for your question yet: it has waited for {minutes} minutes. The answer comes by itself once one is free.",
  "chat.failed":
    "😢 The pager failed on this text, and whether it acted on it is uncertain: look whether it did, then write it again.",
  "chat.textOnly":
    "The pager reads text only: write it as a message, or put your words below the photo or the file.",
  "chat.tooLong":
    "That text has {length} characters; the control repository takes {max} at most. Send a shorter one.",

  "open.title": "📋 <b>What waits for you: {count}</b>",
  "open.none": "✅ Nothing waits for you: no thing offers a button.",
  "open.night":
    "🌅 <b>Came in your quiet hours, and still waits for you: {count}</b>",
  "open.week": "📅 <b>Waiting for you for more than {days} days: {count}</b>",
  "open.later": "{thing} · ⏰ back on {time}",
  "open.more": "… and {count} more, for which this message has no room.",

  "clear.none": "✅ Nothing to clear: no topic of a done thing is left.",
  "clear.ask":
    "🧹 <b>Done things that still have a topic: {count}</b>\nDelete their topics, with every message in them? Those of ignored things go too. What still waits for you stays.",
  "clear.done": "🧹 Topics deleted: {count}.",
  "clear.left": "Done things that still have one: {left}.",
  "clear.refused": "😢 Telegram refused the next one. Try again later.",

  "status.title": "🩺 <b>The status of your pager</b>",
  "status.version": "✅ The pager runs version {version}.",
  "status.deploying":
    "ℹ️ The pager runs version {version}; the release {release} of {time} is on its way through Workers Builds.",
  "status.behind":
    "⚠️ The pager runs version {version}, though the release {release} came out on {time}: Workers Builds didn't deploy it. Its log in Cloudflare says why, and docs/releases.md under “When a build fails” what to do.",
  "deploy.behind":
    "⚠️ The release {release} of the pager came out on {time}, but the Worker still runs version {version}: Workers Builds didn't deploy it. Its log in Cloudflare says why, and docs/releases.md under “When a build fails” what to do.",
  "status.schedule": "✅ The schedule last ran to its end on {time}.",
  "status.scheduleLate":
    "⚠️ The schedule last ran to its end on {time}, more than an hour ago, though it runs every 15 minutes: does the Worker still have its cron trigger, which step 2 of docs/setup.md deploys? Its log in Cloudflare says why a run failed.",
  "status.scheduleNever":
    "⚠️ The schedule never ran to its end: it runs every 15 minutes once the Worker is deployed, as step 2 of docs/setup.md says. Its log in Cloudflare says why a run failed.",
  "status.failure":
    "⚠️ A run of the schedule failed on {time}, at {what}: {error}. The next run tries again, and the log of the Worker in Cloudflare has the whole error.",
  "status.telegram": "✅ Telegram takes the bot, and its webhook is set.",
  "status.telegramRefused":
    "⚠️ Telegram refuses the bot: {error}. Set TELEGRAM_BOT_TOKEN of the Worker again, as step 3 of docs/setup.md says.",
  "status.noWebhook":
    "⚠️ Telegram takes the bot, but no webhook is set, so the bot gets no update: set it, as step 5 of docs/setup.md says.",
  "status.webhookFailed":
    "⚠️ The webhook of Telegram failed on {time}: {error}. Updates waiting: {pending}. Step 5 of docs/setup.md sets it again, and the log of the Worker in Cloudflare says why it failed.",
  "status.limit":
    "⚠️ The pager last used up a daily limit of the free plan of Cloudflare on {time}: {limit}. It may have missed events until midnight UTC of that day; docs/costs.md says what each event costs.",
  "status.github":
    "✅ GitHub takes the key of the app, which has each permission and event that the pager reads.",
  "app.permissions":
    "The GitHub App lacks permissions that this version of the pager uses: {names}. Add them at {url} and then accept them for each installation.",
  "app.events":
    "The GitHub App isn't subscribed to events that this version of the pager reads: {names}. Tick them under “Subscribe to events” at {url} and save.",
  "app.unaccepted":
    "{account} hasn't accepted permissions that the GitHub App asks for: {names}. Accept them at {url}.",
  "app.suspended":
    "The GitHub App is suspended on {account}, so no event of its repositories comes. End that at {url}.",
  "status.githubRefused":
    "⚠️ GitHub refuses the app: {error}. Are GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY of the Worker right? Step 4 of docs/setup.md sets them.",
  "status.control":
    "✅ The app is installed on {repo}, the control repository.",
  "status.noControl":
    "⚠️ The app isn't installed on {repo}, the control repository, so free text and the buttons that start a job reach nothing: install it there, as step 4 of docs/setup.md says.",
  "status.controlFailed":
    "⚠️ Whether the app is installed on {repo}, the control repository, is unknown: {error}.",
  "status.token.claude": "The token of Claude in {repo}",
  "status.token.user": "GITHUB_USER_TOKEN of the Worker",
  "status.token.fix": "PAGER_FIX_TOKEN in {repo}",
  "status.tokenExpires": "✅ {token}: expires in {days}, on {date}.",
  "status.tokenSoon":
    "⚠️ {token}: expires in {days}, on {date}. Renew it, as Later on in docs/setup.md says.",
  "status.tokenExpired":
    "⚠️ {token}: expired on {date}. Renew it, as Later on in docs/setup.md says.",
  "status.tokenRefused":
    "⚠️ {token}: GitHub refuses it since {date}, as it expired or was revoked. Make a new one, as step 3 of docs/setup.md says.",
  "status.tokenForever": "✅ {token}: GitHub names no day on which it expires.",
  "status.noUserToken":
    "ℹ️ GITHUB_USER_TOKEN of the Worker isn't set, so ✅ Send and 🤖 Assistant again say what is missing, and the rest works. Step 3 of docs/setup.md sets it.",
  "status.userUnchecked":
    "✅ GITHUB_USER_TOKEN of the Worker is set; the next run of the schedule reads its day from GitHub.",
  "status.fixUnknown":
    "ℹ️ PAGER_FIX_TOKEN in {repo}: its day comes with the next run of Health of the control repository, which step 7 of docs/setup.md sets up.",

  "usage.one": "1 turn",
  "usage.many": "{turns} turns",
  "usage.line": "🧮 Claude: {turns}, {seconds} s, from your weekly limit",
  "usage.tokens": "{tokens} tokens",
  "usage.share": "{model} {share}%",
  "effort.low": "low",
  "effort.medium": "medium",
  "effort.high": "high",
  "effort.xhigh": "extra high",
  "effort.max": "max",

  "severity.critical": "critical",
  "severity.high": "high",
  "severity.medium": "medium",
  "severity.low": "low",
  "severity.none": "not rated yet",

  "proposal.security": "the security of {repo}",
  "proposal.workflow": "the workflow {name} of {repo}",
  "proposal.notShown":
    "No button: the pager shows no {kind} of {repo} for {label}.",
  "proposal.notOffered": "No button: {thing} doesn't offer {label} now.",
  "kind.contribution": "contribution",
  "kind.alarm": "alarm",
  "kind.alert": "security message",
  "kind.release": "release",
  "kind.workflow": "failing workflow",

  "topic.contribution": "🙋 {repo}#{number} {title}",
  "topic.discussion": "💬 {repo}#{number} {title}",
  "topic.alarm": "🚨 {repo} needs you",
  "topic.workflow": "🔴 {name} in {repo}",
  "topic.alert": "🛡 Security in {repo}",
  "topic.advisory": "🔐 Vulnerability report in {repo}",
  "topic.release": "📦 {repo} {version}",
  "topic.reminder": "🔔 Token of Claude",
  "topic.reminderUser": "🔔 GitHub token of the pager",
  "topic.reminderFix": "🔔 Token of 🛠 Start fix",
  "topic.reminderApp": "🔔 GitHub App of the pager",
  "topic.pictures": "🖼 {repo}#{number} {title}",
  "topic.decision": "🤔 Decision: {question}",
  "topic.report": "🧾 Run",
  "topic.reportTitled": "🧾 Run: {title}",
  "topic.done": "✅ {name}",
  "topic.moved": "↪️ Moved: {name}",

  "reminder.app":
    "GitHub keeps something from the pager, so what depends on it never comes:",
  "reminder.days.one": "1 day",
  "reminder.days.many": "{days} days",
  "reminder.soon":
    'The token of Claude in {repo} expires in {days}, on {date}. Renew it: run "claude setup-token", then "gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}", and change CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.',
  "reminder.expired":
    'The token of Claude in {repo} expires on {date}: it has expired. Renew it: run "claude setup-token", then "gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}", and change CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.',
  "reminder.userSoon":
    'The GitHub token of the pager, GITHUB_USER_TOKEN, expires in {days}, on {date}; then ✅ Send and 🤖 Assistant again stop working. Renew it: regenerate it on https://github.com/settings/personal-access-tokens, then run "npx wrangler secret put GITHUB_USER_TOKEN" and paste the new token.',
  "reminder.userExpired":
    'The GitHub token of the pager, GITHUB_USER_TOKEN, expires on {date}: it has expired, so ✅ Send and 🤖 Assistant again fail. Renew it: regenerate it on https://github.com/settings/personal-access-tokens, then run "npx wrangler secret put GITHUB_USER_TOKEN" and paste the new token.',
  "reminder.userRefused":
    'GitHub refuses the token of the pager, GITHUB_USER_TOKEN: it expired or was revoked, so ✅ Send and 🤖 Assistant again fail. Make a new one on https://github.com/settings/personal-access-tokens with the permissions of docs/setup.md, then run "npx wrangler secret put GITHUB_USER_TOKEN".',
  "reminder.fixSoon":
    'The token PAGER_FIX_TOKEN in {repo} expires in {days}, on {date}; then 🛠 Start fix opens no pull request. Renew it: regenerate it on https://github.com/settings/personal-access-tokens, then run "gh secret set PAGER_FIX_TOKEN -R {repo}" and paste the new token.',
  "reminder.fixExpired":
    'The token PAGER_FIX_TOKEN in {repo} expires on {date}: it has expired, so 🛠 Start fix opens no pull request. Renew it: regenerate it on https://github.com/settings/personal-access-tokens, then run "gh secret set PAGER_FIX_TOKEN -R {repo}" and paste the new token.',
} as const;

export type Key = keyof typeof en;

/** The names in the braces of a text, such as "repo" of "in {repo}". */
type Names<Text extends string> =
  Text extends `${string}{${infer Name}}${infer Rest}`
    ? Name | Names<Rest>
    : never;

/** A key, with the values of its placeholders when it has any. */
type Fields<K extends Key> = [Names<(typeof en)[K]>] extends [never]
  ? { key: K }
  : { key: K; values: Record<Names<(typeof en)[K]>, string | number> };

/**
 * A text of the catalog with its values, but without a language: what the rules
 * hand on, such as why a release may not merge yet, for the pager to word.
 */
export type Phrase = { [K in Key]: Fields<K> }[Key];

/** The texts of one language. */
export interface Texts {
  /** The text of a key, its placeholders filled with the values. */
  <K extends Key>(
    key: K,
    ...values: Fields<K> extends { values: infer V } ? [V] : []
  ): string;
  /** The text of a phrase. */
  phrase(phrase: Phrase): string;
  /** A day, such as 2027-10-07, as the language writes it. */
  date(day: string): string;
  /**
   * A moment, in milliseconds since 1970, to the minute in the time zone of
   * TIME_ZONE, with the zone's short name: 2026-11-08 at 11:20 UTC, or in
   * Europe/Berlin 08.11.2026 um 12:20 GMT+1.
   */
  time(at: number): string;
  /**
   * A number, such as 48213 or 0.5, as the language writes it: 48,213 or 48.213,
   * 0.5 or 0,5.
   */
  number(value: number): string;
  /** A share between 0 and 1, such as 0.0231, as a percentage: 2.31 % or 2,31 %. */
  percent(share: number): string;
  readonly language: Language;
}

type Catalog = { readonly [K in Key]: string };

const de: Catalog = {
  "button.merge": "🔀 Mergen",
  "button.release": "🚀 Veröffentlichen",
  "button.hold": "✋ Zurückhalten",
  "button.assistant": "🤖 Assistent nochmal",
  "button.fix": "🛠 Fix starten",
  "button.rerun": "🔁 Neu starten",
  "button.draft": "✍️ Antwort entwerfen",
  "button.send": "✅ Senden",
  "button.edit": "✏️ Bearbeiten",
  "button.heart": "❤️ Reagieren",
  "button.ignore": "✖ Ignorieren",
  "button.restore": "↩️ Zurückholen",
  "button.later": "⏰ Später",
  "button.morning": "⏰ Morgen früh",
  "button.week": "⏰ In einer Woche",
  "button.done": "✅ Erneuert",
  "button.doneApp": "✅ Erledigt",
  "button.delete": "🗑 Thema löschen",
  "button.confirm": "✅ Bestätigen",
  "button.show": "⬇️ Zeigen",
  "button.clear": "🗑 Löschen",

  "command.open": "Was noch auf dich wartet",
  "command.clear": "Die Themen von Erledigtem löschen",
  "command.status": "Wie es dem Pager geht",
  "command.help": "Was der Pager tut",

  "state.drafting": "✍️ Das Steuer-Repository entwirft eine Antwort …",
  "state.sent": "✅ Gesendet.",
  "state.ignored": "✖ Ignoriert.",
  "state.fixing": "🛠 Das Steuer-Repository arbeitet an einem Fix …",
  "state.recovered": "✅ Wieder grün.",
  "state.resolved": "✅ Behoben.",
  "state.updating": "⏳ Aktualisiert: wartet wieder auf seine Checks.",
  "state.wanted":
    "🚀 Unterwegs: Es erscheint von selbst, sobald seine Checks grün sind, mit allem, was bis dahin gemergt wird.",
  "state.merging": "🔀 Wird gemergt …",
  "state.merged": "🔀 Gemergt: Das Release wird veröffentlicht …",
  "state.done": "✅ Erledigt.",
  "state.rerunning": "🔁 Die gescheiterten Jobs laufen erneut …",

  "message.issue":
    "🙋 <b>Neues Issue</b> in {repo} von <b>{author}</b>\n{link}",
  "message.pull":
    "🙋 <b>Neuer Pull Request</b> in {repo} von <b>{author}</b>\n{link}",
  "message.discussion":
    "💬 <b>Neue Diskussion</b> in {repo} von <b>{author}</b>\n{link}",
  "message.comment":
    "💬 <b>Neuer Kommentar</b> zu einer Diskussion in {repo} von <b>{author}</b>\n{link}",
  "message.issueComment":
    "💬 <b>Neuer Kommentar</b> zu einem Issue in {repo} von <b>{author}</b>\n{link}",
  "message.pullComment":
    "💬 <b>Neuer Kommentar</b> zu einem Pull Request in {repo} von <b>{author}</b>\n{link}",
  "message.pullReview":
    "💬 <b>Neues Review</b> zu einem Pull Request in {repo} von <b>{author}</b>\n{link}",
  "message.newComment": "💬 <b>{author}</b> hat kommentiert: {link}",
  "message.newReview": "💬 <b>{author}</b> hat ein Review geschrieben: {link}",
  "message.newCommits": "🔁 <b>{author}</b> hat neue Commits gepusht: {link}",
  "message.reopened": "🔓 <b>{author}</b> hat wieder geöffnet: {link}",
  "message.readyForReview":
    "👀 <b>{author}</b> hat ihn zum Review freigegeben: {link}",
  "message.newAlarmEntry": "🚨 Neu in diesem Alarm: {link}",
  "message.newAlertEntry": "🛡 Neu in dieser Sicherheitsmeldung: {link}",
  "message.draft":
    "<b>Entwurf einer Antwort</b>, den „Senden“ genau so in deinem Namen postet:\n<blockquote>{draft}</blockquote>",
  "message.reply":
    "<b>Entwurf einer Antwort</b>, den „Senden“ genau so als App des Pagers in der Diskussion postet:\n<blockquote>{draft}</blockquote>",
  "message.otherDraft":
    "🤖 <b>Ein weiterer Entwurf kam</b> für {thing}, aber dein eigener Text bleibt die Antwort. Nur zum Lesen:\n<blockquote>{draft}</blockquote>",
  "message.alarm": "🚨 <b>{repo} braucht dich</b>\n{entries}",
  "message.limit":
    "🪫 <b>Der Pager hat ein Tageslimit des kostenlosen Plans von Cloudflare aufgebraucht</b>: {limit}. Bis es um Mitternacht UTC zurückgesetzt wird, kann der Pager Ereignisse verpassen; die GitHub nicht zustellen konnte, kommen danach mit dem Zeitplan erneut. docs/costs.md sagt, was jedes Ereignis kostet.",
  "settings.wrong":
    "🛑 <b>Der Pager steht still: Eine Einstellung fehlt oder ist falsch</b>\n{settings}\nBis das behoben ist, bearbeitet er kein Ereignis und keinen Knopf. Setz ein Secret mit „npx wrangler secret put NAME“, ändere jede andere Einstellung in wrangler.jsonc und stell die Änderung bereit; docs/setup.md nennt sie alle. Die Ereignisse von GitHub aus den letzten drei Stunden kommen danach erneut.",
  "settings.unset": "• <b>{name}</b> ist nicht gesetzt",
  "settings.takes": "• <b>{name}</b> nimmt {takes}",
  "settings.right":
    "✅ Die Einstellungen stimmen wieder, und der Pager arbeitet.",
  "settings.press":
    "🛑 Der Pager steht still: Eine Einstellung fehlt oder ist falsch. Schreib dem Bot irgendeinen Text, und er antwortet, was falsch ist; drück noch einmal, sobald das behoben ist.",
  "setting.chat": "eine Zahl",
  "setting.later": "Stunden, von 1 bis 336",
  "setting.expires": "ein Datum wie 2027-10-07",
  "setting.language": "eins von {languages}, oder nichts für Englisch",
  "setting.maintainer": "dein Konto auf GitHub, wie octocat",
  "setting.owners": "Konten von GitHub, durch Kommas getrennt",
  "setting.timeZone": "eine Zeitzone wie Europe/Berlin",
  "setting.pictures": "die Bilder eines Albums, von 0 bis {max}",
  "setting.doneTopics":
    "Stunden von 0 bis {max}, oder nichts, um die Themen zu behalten",
  "setting.waitingDays":
    "die Tage, nach denen Wartendes noch einmal kommt, von 1 bis {max}, oder nichts",
  "setting.quietHours":
    "zwei Uhrzeiten wie 22:00-07:00, oder nichts, um zu jeder Stunde zu benachrichtigen",
  "limit.kvReads": "die Lesezugriffe auf Workers KV",
  "limit.kvWrites": "die Schreibzugriffe auf Workers KV",
  "limit.kvDeletes": "die Löschungen in Workers KV",
  "limit.kvLists": "die Auflistungen von Workers KV",
  "limit.objects": "die Anfragen an das Durable Object",
  "message.alert": "🛡 <b>Sicherheit in {repo}</b>\n{entries}",
  "message.advisory":
    "🔐 <b>Sicherheitslücke gemeldet in {repo}</b>\n{link} · Schweregrad: {severity}",
  "message.advisoryDue":
    "📅 Bestätige sie bis {acknowledge} und bewerte sie bis {assess}, wie SECURITY.md verspricht. Was sie sagt, bleibt auf GitHub, bis sie veröffentlicht ist.",
  "message.more": "… und {count} weitere",
  "notes.breaking": "Inkompatible Änderungen",
  "notes.features": "Neue Funktionen",
  "notes.added": "Hinzugefügt",
  "notes.changes": "Änderungen",
  "notes.changed": "Geändert",
  "notes.deprecated": "Veraltet",
  "notes.removed": "Entfernt",
  "notes.fixes": "Fehlerbehebungen",
  "notes.fixed": "Behoben",
  "notes.performance": "Leistung",
  "notes.security": "Sicherheit",
  "notes.reverts": "Zurückgenommen",
  "notes.documentation": "Dokumentation",
  "notes.refactoring": "Umbau des Codes",
  "notes.tests": "Tests",
  "notes.build": "Build-System",
  "notes.ci": "Continuous Integration",
  "notes.miscellaneous": "Sonstiges",
  "notes.style": "Stil",
  "notes.dependencies": "Abhängigkeiten",
  "message.rerunning": "🔁 läuft erneut …",
  "message.workflow": "🔴 <b>{name} scheitert auf {branch} in {repo}</b>",
  "message.jobs": "Gescheitert: {jobs}",
  "message.run": "Der gescheiterte Lauf",
  "message.since": "Seit: {change}",
  "message.failedOnce": "Gescheitert am {time}.",
  "message.samePush":
    "🔗 Derselbe Push hat auch {name} scheitern lassen, darum kam das hier leise.",
  "message.sameWorkflow":
    "🔗 {name} scheitert auch in {repo}, darum kam das hier leise.",
  "message.failedTimes":
    "{count}-mal gescheitert seit dem {since}, zuletzt am {time}.",
  "message.release": "📦 <b>Release {version}</b> von {repo}: {link}",
  "message.breaking":
    "⚠️ <b>Inkompatible Änderungen</b>: lies die Versionshinweise, bevor du mergst.",
  "message.ready": "Alle Checks sind grün, und „Mergen“ veröffentlicht es.",
  "message.waiting":
    "🕐 Seine Checks laufen erst, wenn es erscheinen soll. „Veröffentlichen“ schaltet Auto-Merge ein, und es erscheint von selbst, sobald sie grün sind.",
  "message.stopped":
    "⛔ <b>Release {version}</b> von {repo} hängt fest: {link}",
  "message.stoppedCheck": "Ein Check, den es braucht, ist gescheitert.",
  "message.stoppedOpen":
    "Es soll erscheinen und ist {hours} Stunden später noch offen: Sieh es dir auf GitHub an.",
  "message.out": "🎉 <b>Release {version}</b> ist erschienen: {link}",
  "message.closedWanted":
    "⛔ Sein Pull Request wurde ohne Merge geschlossen, also erscheint es nicht.",
  "message.published": "✅ Veröffentlicht.",
  "message.back": "⏰ Zurück am {time}.",
  "message.waits":
    "⏳ GitHub hat noch keinen freien Runner dafür, seit {time}.",
  "message.pictures.one":
    "🖼 <b>1 Bild sieht anders aus</b> in {repo} bei {sha}: {link}",
  "message.pictures.many":
    "🖼 <b>{count} Bilder sehen anders aus</b> in {repo} bei {sha}: {link}",
  "message.picturesSame":
    "🖼 <b>Jedes Bild sieht wieder so aus wie committet</b> in {repo} bei {sha}: {link}",
  "message.unseen.one":
    "🖼 <b>1 Bild weicht{by} ab, was niemand sieht</b>, in {repo} bei {sha}: {link}",
  "message.unseen.many":
    "🖼 <b>{count} Bilder weichen{by} ab, was niemand sieht</b>, in {repo} bei {sha}: {link}",
  "message.by": " um höchstens {share}",
  "message.largest": "📏 Die größte Änderung: {share} der Pixel eines Bildes.",
  "message.seen": "👁 Sichtbar ist es bei {seen} davon:",
  "message.album": "📸 Das Album unten: {shown} von {count}.",
  "message.albumEarlier":
    "📸 Das Album unten zeigt einen früheren Head, {sha}: ein Album pro Pull Request, und der Link hat die neuesten Bilder.",
  "message.noAlbum":
    "📸 Kein Album: Keines davon ist ein PNG oder WebP, das Telegram als Foto zeigt.",
  "message.check": "Alle vorher und nachher",
  "message.checkRed": "Alle vorher und nachher, die Änderungen rot",
  "message.decision": "🤔 <b>Eine Entscheidung für dich</b>\n{question}",
  "message.chosen": "✅ Deine Antwort: <b>{option}</b>",
  "message.ownAnswer": "✅ Deine Antwort, in deinen eigenen Worten:\n{answer}",
  "message.withdrawn":
    "↩️ Dein Agent hat die Frage zurückgenommen: Er wartet nicht mehr auf eine Antwort.",
  "message.report": "🧾 <b>Der Bericht eines Laufs</b>\n{text}",

  "picture.changed": "geändert, {share} seiner Pixel",
  "picture.resized": "andere Größe oder Frames",
  "picture.new": "neu",
  "picture.deleted": "gelöscht",
  "caption.diff": "🔴 Geänderte Pixel: {path}",
  "caption.diffFrame":
    "🔴 Geänderte Pixel, Einzelbild {frame} von {frames}: {path}",
  "caption.diffAnimation":
    "🔴 Geänderte Pixel eines Einzelbilds der Animation: {path}",
  "caption.comparison": "🔍 Vorher und nachher: {path}, {how}",
  "caption.comparisonFrame":
    "🔍 Vorher und nachher, Einzelbild {frame} von {frames}: {path}, {how}",
  "caption.before": "◀️ Vorher: {path}",
  "caption.after": "▶️ Nachher: {path}",
  "caption.new": "🆕 Neu: {path}",
  "caption.deleted": "🗑 Gelöscht: {path}",

  "entry.bot": "Ein Bot scheitert: {title}",
  "entry.preview": "🖼 Lade die neue Social Preview hoch",
  "entry.release": "Das Release scheitert: {name}",
  "entry.check": "{name} scheitert auf {branch}",
  "entry.stopped": "Release {version} hängt fest: {name} scheitert",
  "entry.delivery": "Ein Ereignis von GitHub scheitert: {event}",
  "entry.alert": "{severity}: {what}",
  "entry.alertAt": "{severity}: {what} in {path}",
  "entry.secret": "🔑 {what}",
  "entry.secretAt": "🔑 {what} in {path}",
  "entry.secretPublic": "🔑 {what}, auch öffentlich geleakt",
  "entry.secretPublicAt": "🔑 {what} in {path}, auch öffentlich geleakt",

  "blocker.closed": "er ist nicht offen",
  "blocker.branch": "er ist kein Release-Pull-Request",
  "blocker.fork": "er kommt aus einem Fork",
  "blocker.base": "er geht nicht in {branch}",
  "blocker.title": "sein Titel nennt kein Release",
  "blocker.draft": "er ist ein Entwurf",
  "blocker.behind": "er ist nicht auf dem Stand von {branch}",
  "blocker.conflict": "er hat einen Konflikt mit {branch}",
  "blocker.unknown":
    "GitHub prüft noch, ob er sich mergen lässt, also versuch es in einer Minute noch einmal",
  "blocker.checks": "seine Checks sind nicht alle grün ({state})",

  "answer.notInstalled":
    "Die GitHub-App ist auf {repo} nicht installiert, und dieses Repository erledigt das: Installier sie dort, wie docs/setup.md es beschreibt.",
  "chat.notSent":
    "😢 Nicht ans Steuer-Repository gesendet: GitHub lehnt ab: {detail}. Schreib deinen Text noch einmal, sobald das behoben ist.",
  "chat.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob dein Text das Steuer-Repository erreicht hat, ist unklar. Hat er es, kommt seine Antwort noch; wird aus dem 👀 binnen etwa einer Stunde ein 😢, schreib deinen Text noch einmal.",
  "chat.waits":
    "⏳ GitHub hat für deine Frage noch keinen freien Runner: Sie wartet seit {minutes} Minuten. Die Antwort kommt von selbst, sobald einer frei ist.",
  "chat.failed":
    "😢 Der Pager ist an diesem Text gescheitert, und ob er danach gehandelt hat, ist unklar: Sieh nach, ob er es tat, dann schreib ihn noch einmal.",
  "chat.textOnly":
    "Der Pager liest nur Text: Schreib es als Nachricht, oder setz deine Worte unter das Foto oder die Datei.",
  "chat.tooLong":
    "Der Text hat {length} Zeichen; das Steuer-Repository nimmt höchstens {max}. Schick einen kürzeren.",
  "answer.releaseMoved":
    "Das Release hat sich seit dieser Nachricht geändert: Nimm seine neueste Nachricht.",
  "answer.releaseChanged":
    "Das Release hat sich seit dieser Nachricht geändert: Es kommt wieder, sobald seine Checks grün sind.",
  "answer.notMerged": "Nicht gemergt: {why}.",
  "answer.merging": "Wird gemergt.",
  "answer.wanted":
    "Unterwegs: Es erscheint von selbst, sobald seine Checks grün sind.",
  "answer.wantedAlready":
    "Auto-Merge ist schon an: Es erscheint von selbst, sobald seine Checks grün sind.",
  "answer.cantRelease":
    "Nicht gestartet: GitHub lässt weder die App noch GITHUB_USER_TOKEN das tun. Schalte Auto-Merge im Pull Request ein.",
  "answer.held": "Zurückgehalten: Es erscheint erst, wenn du es willst.",
  "answer.cantHold":
    "GitHub lässt die App Auto-Merge nicht ausschalten: Tu es im Pull Request.",
  "answer.fixing":
    "Ans Steuer-Repository geschickt: Claude sucht einen Fix, von deinem Wochenlimit.",
  "answer.nothingToFix":
    "Hier gibt es für Claude nichts zu beheben: Kein Eintrag verlinkt eine Seite seines Repositorys.",
  "answer.rerun":
    "Die gescheiterten Jobs laufen erneut: Ein Erfolg nimmt den Eintrag heraus, ein Fehlschlag sagt es.",
  "answer.rerunWorkflow":
    "Die gescheiterten Jobs laufen erneut: Ein Erfolg macht es ✅, ein Fehlschlag sagt es.",
  "answer.rerunRelease":
    "Die gescheiterten Checks laufen erneut: Sobald sie grün sind, geht es mit dem Release weiter.",
  "answer.rerunNone":
    "Nichts wurde gestartet: Sie laufen schon oder sind bei einem neuen Versuch grün geworden.",
  "answer.rerunRunning":
    "Der Lauf läuft noch, oder ein neuerer Versuch von ihm läuft: Nichts wurde gestartet.",
  "answer.rerunPassed":
    "Der Lauf ist bei einem neuen Versuch schon grün geworden: Nichts wurde gestartet.",
  "answer.drafting":
    "Das Steuer-Repository entwirft mit Claude eine Antwort, von deinem Wochenlimit.",
  "answer.noOverride":
    "Der Issue-Assistent von {repo} kennt den Override noch nicht: Er kommt mit einem neueren Release des Blueprints. Nichts gestartet.",
  "answer.noAssistant":
    "{repo} hat keinen Issue-Assistenten, oder GITHUB_USER_TOKEN erreicht ihn nicht: GitHub kennt dort keinen Workflow issue-assistant.yml. Nichts gestartet.",
  "answer.assistant": "Der Issue-Assistent läuft.",
  "answer.draftOutdated":
    "Der Entwurf ist veraltet: Schick den, den die Nachricht jetzt zeigt.",
  "answer.sent": "Gesendet.",
  "answer.hearted": "❤️ steht am Kommentar.",
  "answer.edit": "Schreib den neuen Text als Antwort.",
  "answer.outdated":
    "Nichts getan: Die Sache ist inzwischen weiter, wie ihre Nachricht jetzt zeigt.",
  "answer.movedOn":
    "Nichts getan, denn die Sache ist inzwischen weiter: {state}",
  "answer.doneAlready": "Nichts getan: Die Sache ist schon erledigt.",
  "answer.later": "Zurück in {hours} Std.",
  "answer.ignored": "Ignoriert.",
  "answer.restored": "Zurückgeholt.",
  "answer.done": "Erledigt.",
  "answer.deleted": "Thema gelöscht.",
  "answer.shown": "⬇️ Neu gesendet.",
  "answer.notDeleted":
    "😢 Telegram hat das Thema nicht gelöscht. Versuch es später noch einmal.",
  "answer.topicOpen":
    "Die Sache ist wieder offen, also bleibt ihr Thema: 🗑 kommt zurück, sobald sie erledigt ist.",
  "answer.topicUnknown":
    "Nichts gelöscht: Telegram nennt zu diesem Knopf kein Thema. Lösch es von Hand, falls es noch da ist: Halt seinen Namen in der Liste der Themen gedrückt.",
  "answer.chosen": "Für deinen Agenten gespeichert: {option}",
  "answer.refused": "GitHub lehnt ab: {detail}",
  "answer.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob es gehandelt hat, ist unklar: Sieh dir die Sache auf GitHub an, dann drück noch einmal.",
  "answer.noUserToken":
    "GITHUB_USER_TOKEN ist nicht gesetzt, also kann nichts in deinem Namen handeln: Setz ihn, wie docs/setup.md es beschreibt.",
  "answer.userTokenRefused":
    "GitHub lehnt GITHUB_USER_TOKEN ab: Das Token ist abgelaufen oder wurde widerrufen. Erstell ein neues und setz es mit „npx wrangler secret put GITHUB_USER_TOKEN“, wie docs/setup.md es beschreibt.",
  "answer.unknown": "Diesen Knopf kenne ich nicht.",
  "answer.gone":
    "Nichts getan: 30 Tage, nachdem eine Sache erledigt ist, vergisst der Pager sie, und diese ist älter.",
  "answer.failed":
    "😢 Der Pager ist an diesem Druck gescheitert, und ob er gehandelt hat, ist unklar: Sieh dir die Sache auf GitHub an, dann drück noch einmal.",

  "note.assistant": "🤖 Der Issue-Assistent antwortet noch einmal.",
  "note.sent": "In deinem Namen gepostet.",
  "note.hearted": "❤️ am Kommentar, in deinem Namen.",
  "note.heartedAsApp": "❤️ am Kommentar, als App des Pagers.",
  "note.replied": "In der Diskussion als App des Pagers gepostet.",
  "note.repliedOnGitHub":
    "💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.",
  "note.answerChosen": "✅ Auf GitHub wurde eine Antwort markiert.",
  "note.closedOnGitHub": "Auf GitHub geschlossen.",
  "note.advisoryDue":
    "⏰ Auf GitHub noch in der Triage: Bestätige sie bis {date}, wie SECURITY.md verspricht.",
  "note.deletedOnGitHub": "Auf GitHub gelöscht.",
  "note.transferred": "Auf GitHub in ein anderes Repository verschoben.",
  "note.ownDraft":
    "✏️ Ein neuer Kommentar kam, und dein eigener Text bleibt der Entwurf: Sende ihn, oder bearbeite ihn für den neuen Kommentar.",
  "note.merged": "🔀 Gemergt.",
  "note.closed": "Ohne Merge geschlossen.",
  "note.newCommits": "🔁 Neue Commits von {author}.",
  "note.reopened": "🔓 Wieder geöffnet von {author}.",
  "note.readyForReview": "👀 Bereit zum Review, sagt {author}.",
  "note.rerunCancelled": "⏹ Der erneute Lauf wurde abgebrochen.",
  "note.autoMerge":
    "⏳ Auto-Merge ist an, aber GitHub hat seit einer halben Stunde nicht gemergt.",
  "note.itself":
    "⏳ Der Release-Bot sollte es von selbst veröffentlichen und hat es seit zwei Tagen nicht getan.",
  "note.notMerged": "GitHub hat es nicht gemergt: {detail}",
  "note.notStarted":
    "⚠️ Seine Checks sind nicht gestartet: GitHub lehnt einen Lauf von Release ab ({detail}).",
  "note.albumFailed": "Telegram hat die Bilder abgelehnt: {detail}",
  "note.tokenRenewed":
    "🔑 Das Token wurde erneuert oder entfernt, also ist diese Erinnerung erledigt.",
  "note.appComplete": "✅ Die GitHub-App hat jetzt alles, was sie braucht.",
  "note.noAnswer":
    "⌛ Keine Antwort vom Steuer-Repository binnen einer Stunde: Sein Lauf im Actions-Tab sagt, warum.",

  "edit.prompt":
    "✏️ Antworte auf diese Nachricht mit dem neuen Text der Antwort an {thing}. Die Nachricht des Entwurfs zeigt dann deinen Text, und „Senden“ postet ihn genau so.",
  "edit.placeholder": "Antwort",
  "edit.gone": "Den Entwurf gibt es nicht mehr; nichts geändert.",
  "edit.tooLong":
    "Der Text hat {length} Zeichen; eine Antwort hier nimmt höchstens {max}. Schick einen kürzeren mit ✏️ Bearbeiten.",

  "decision.tooLong":
    "Die Antwort hat {length} Zeichen; dein Agent nimmt höchstens {max}. Schreib eine kürzere, oder drück eine Option.",
  "decision.notSaved":
    "😢 Nicht für deinen Agenten gespeichert: GitHub lehnt ab: {detail}. Die Frage bleibt offen: Schreib deine Antwort noch einmal, oder drück eine Option.",
  "decision.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob deine Antwort gespeichert ist, ist unklar. Die Frage bleibt hier offen: Schreib deine Antwort noch einmal, oder drück eine Option.",

  "chat.help":
    "👋 Das ist dein Pager. Er schreibt nur, wenn etwas dich braucht, eine Nachricht pro Sache, jede in einem eigenen Thema, und ändert diese Nachricht, wenn sich die Sache ändert; eine erledigte Sache bekommt ✅ vor ihr Thema und den Knopf 🗑 Thema löschen, der das Thema mit jeder seiner Nachrichten löscht.\n\nDie Knöpfe handeln auf GitHub, aus einer festen Liste. Jeder andere Text geht ans Steuer-Repository, das hier antwortet, und so auch die Worte unter einem Foto oder einer Datei; der Pager liest nur Text, nicht das Bild, die Datei oder eine Sprachnachricht selbst; eine Antwort, die eine Aktion vorschlägt, kommt mit einem Knopf ✅ Bestätigen, und erst dein Druck darauf handelt. Schreib im Thema einer Sache, oder antworte auf ihre Nachricht, um nach ihr zu fragen; ein Thema, das du selbst öffnest, und General beginnen ein eigenes Gespräch. Ein Text im Thema einer offenen Frage deines Agenten ist deine Antwort darauf, in deinen eigenen Worten.\n\nJede Antwort, jeder Entwurf und jeder Fix des Steuer-Repositorys ist ein Lauf von Claude mit deinem Abo: Er zählt auf dein Wochenlimit, und seine Nachricht sagt, wie viel er genommen hat.\n\n/status sagt, wie es dem Pager geht: sein Zeitplan, Telegram, GitHub, das Steuer-Repository und deine Tokens, jeweils mit dem Schritt von docs/setup.md, der behebt, was scheitert. /open listet, was noch auf dich wartet: jede Sache, die einen Knopf bietet, nach Repository, mit dem Zeitpunkt, zu dem ⏰ Später sie zurückbringt. /clear löscht die Themen von allem, was erledigt ist, nach einer Rückfrage.\n\n⏰ Später legt eine Sache für einige Stunden beiseite; danach bietet es auch den nächsten Morgen und eine Woche an.\n\n✖ Ignorieren schließt eine Sache sofort; ↩️ Zurückholen öffnet sie wieder, wie sie war.",
  "chat.helpKeep": "Ein erledigtes Thema bleibt, bis du es löschst.",
  "chat.helpClear":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, {hours} Stunden nachdem die Sache erledigt war.",
  "chat.helpClearHour":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, eine Stunde nachdem die Sache erledigt war.",
  "chat.helpClearNow":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, binnen 15 Minuten, nachdem die Sache erledigt war.",
  "chat.noControl":
    "Freier Text geht an den Workflow von {repo}, wo die GitHub-App noch nicht installiert ist: Installier sie dort, wie docs/setup.md es beschreibt.",

  "open.title": "📋 <b>Was auf dich wartet: {count}</b>",
  "open.none": "✅ Nichts wartet auf dich: Keine Sache bietet einen Knopf.",
  "open.night":
    "🌅 <b>Kam in deinen Ruhezeiten und wartet noch auf dich: {count}</b>",
  "open.week": "📅 <b>Wartet seit mehr als {days} Tagen auf dich: {count}</b>",
  "open.later": "{thing} · ⏰ zurück am {time}",
  "open.more":
    "… und {count} weitere, für die diese Nachricht keinen Platz hat.",

  "clear.none":
    "✅ Nichts aufzuräumen: Kein Thema einer erledigten Sache ist übrig.",
  "clear.ask":
    "🧹 <b>Erledigte Sachen, die noch ein Thema haben: {count}</b>\nIhre Themen löschen, mit jeder Nachricht darin? Die ignorierter Sachen gehen mit. Was noch auf dich wartet, bleibt.",
  "clear.done": "🧹 Gelöschte Themen: {count}.",
  "clear.left": "Erledigte Sachen, die noch eines haben: {left}.",
  "clear.refused":
    "😢 Telegram hat das nächste abgelehnt. Versuch es später noch einmal.",

  "status.title": "🩺 <b>Der Stand deines Pagers</b>",
  "status.version": "✅ Der Pager läuft in Version {version}.",
  "status.deploying":
    "ℹ️ Der Pager läuft in Version {version}; das Release {release} vom {time} ist auf dem Weg durch Workers Builds.",
  "status.behind":
    "⚠️ Der Pager läuft in Version {version}, obwohl das Release {release} am {time} erschien: Workers Builds hat es nicht bereitgestellt. Sein Protokoll in Cloudflare sagt, warum, und docs/releases.md unter „Wenn ein Build scheitert“, was zu tun ist.",
  "deploy.behind":
    "⚠️ Das Release {release} des Pagers erschien am {time}, aber der Worker läuft noch in Version {version}: Workers Builds hat es nicht bereitgestellt. Sein Protokoll in Cloudflare sagt, warum, und docs/releases.md unter „Wenn ein Build scheitert“, was zu tun ist.",
  "status.schedule":
    "✅ Der Zeitplan lief zuletzt am {time} bis zu seinem Ende.",
  "status.scheduleLate":
    "⚠️ Der Zeitplan lief zuletzt am {time} bis zu seinem Ende, vor mehr als einer Stunde, obwohl er alle 15 Minuten läuft: Hat der Worker noch seinen Cron-Trigger, den Schritt 2 von docs/setup.md ausrollt? Sein Log in Cloudflare sagt, warum ein Lauf scheiterte.",
  "status.scheduleNever":
    "⚠️ Der Zeitplan lief noch nie bis zu seinem Ende: Er läuft alle 15 Minuten, sobald der Worker ausgerollt ist, wie Schritt 2 von docs/setup.md sagt. Sein Log in Cloudflare sagt, warum ein Lauf scheiterte.",
  "status.failure":
    "⚠️ Ein Lauf des Zeitplans scheiterte am {time}, bei {what}: {error}. Der nächste Lauf versucht es wieder, und das Log des Workers in Cloudflare hat den ganzen Fehler.",
  "status.telegram":
    "✅ Telegram nimmt den Bot an, und sein Webhook ist gesetzt.",
  "status.telegramRefused":
    "⚠️ Telegram lehnt den Bot ab: {error}. Setz TELEGRAM_BOT_TOKEN des Workers neu, wie Schritt 3 von docs/setup.md sagt.",
  "status.noWebhook":
    "⚠️ Telegram nimmt den Bot an, aber kein Webhook ist gesetzt, also bekommt der Bot keine Updates: Setz ihn, wie Schritt 5 von docs/setup.md sagt.",
  "status.webhookFailed":
    "⚠️ Der Webhook von Telegram scheiterte am {time}: {error}. Wartende Updates: {pending}. Schritt 5 von docs/setup.md setzt ihn neu, und das Log des Workers in Cloudflare sagt, warum er scheiterte.",
  "status.limit":
    "⚠️ Der Pager hat zuletzt am {time} ein Tageslimit des kostenlosen Plans von Cloudflare aufgebraucht: {limit}. Bis Mitternacht UTC jenes Tages kann er Ereignisse verpasst haben; docs/costs.md sagt, was jedes Ereignis kostet.",
  "status.github":
    "✅ GitHub nimmt den Schlüssel der App an, und sie hat jede Berechtigung und jedes Ereignis, das der Pager liest.",
  "app.permissions":
    "Der GitHub-App fehlen Berechtigungen, die diese Version des Pagers nutzt: {names}. Gib sie ihr auf {url} und nimm sie dann für jede Installation an.",
  "app.events":
    "Die GitHub-App hat Ereignisse nicht abonniert, die diese Version des Pagers liest: {names}. Hak sie unter „Subscribe to events“ auf {url} an und speichere.",
  "app.unaccepted":
    "{account} hat Berechtigungen noch nicht angenommen, um die die GitHub-App bittet: {names}. Nimm sie auf {url} an.",
  "app.suspended":
    "Die GitHub-App ist auf {account} ausgesetzt, also kommt kein Ereignis der Repositorys dort. Beende das auf {url}.",
  "status.githubRefused":
    "⚠️ GitHub lehnt die App ab: {error}. Stimmen GITHUB_APP_ID und GITHUB_APP_PRIVATE_KEY des Workers? Schritt 4 von docs/setup.md setzt sie.",
  "status.control":
    "✅ Die App ist auf {repo} installiert, dem Steuer-Repository.",
  "status.noControl":
    "⚠️ Die App ist auf {repo} nicht installiert, dem Steuer-Repository, also erreichen freier Text und die Knöpfe, die einen Job starten, nichts: Installier sie dort, wie Schritt 4 von docs/setup.md sagt.",
  "status.controlFailed":
    "⚠️ Ob die App auf {repo} installiert ist, dem Steuer-Repository, ist unklar: {error}.",
  "status.token.claude": "Claude-Token in {repo}",
  "status.token.user": "GITHUB_USER_TOKEN des Workers",
  "status.token.fix": "PAGER_FIX_TOKEN in {repo}",
  "status.tokenExpires": "✅ {token}: läuft in {days} ab, am {date}.",
  "status.tokenSoon":
    "⚠️ {token}: läuft in {days} ab, am {date}. Erneuere es, wie „Später“ in docs/setup.md sagt.",
  "status.tokenExpired":
    "⚠️ {token}: ist am {date} abgelaufen. Erneuere es, wie „Später“ in docs/setup.md sagt.",
  "status.tokenRefused":
    "⚠️ {token}: GitHub lehnt es seit dem {date} ab, weil es abgelaufen ist oder widerrufen wurde. Erstell ein neues, wie Schritt 3 von docs/setup.md sagt.",
  "status.tokenForever":
    "✅ {token}: GitHub nennt keinen Tag, an dem es abläuft.",
  "status.noUserToken":
    "ℹ️ GITHUB_USER_TOKEN des Workers ist nicht gesetzt, also sagen ✅ Senden und 🤖 Assistent nochmal, was fehlt, und der Rest geht. Schritt 3 von docs/setup.md setzt es.",
  "status.userUnchecked":
    "✅ GITHUB_USER_TOKEN des Workers ist gesetzt; der nächste Lauf des Zeitplans liest seinen Tag bei GitHub.",
  "status.fixUnknown":
    "ℹ️ PAGER_FIX_TOKEN in {repo}: Sein Tag kommt mit dem nächsten Lauf von Health des Steuer-Repositorys, den Schritt 7 von docs/setup.md einrichtet.",

  "usage.one": "1 Runde",
  "usage.many": "{turns} Runden",
  "usage.line": "🧮 Claude: {turns}, {seconds} s, von deinem Wochenlimit",
  "usage.tokens": "{tokens} Tokens",
  "usage.share": "{model} {share} %",
  "effort.low": "Niedrig",
  "effort.medium": "Mittel",
  "effort.high": "Hoch",
  "effort.xhigh": "Extra Hoch",
  "effort.max": "Max",

  "severity.critical": "kritisch",
  "severity.high": "hoch",
  "severity.medium": "mittel",
  "severity.low": "niedrig",
  "severity.none": "noch nicht eingestuft",

  "proposal.security": "die Sicherheit von {repo}",
  "proposal.workflow": "der Workflow {name} von {repo}",
  "proposal.notShown":
    "Kein Knopf: Für {label} zeigt der Pager in {repo} nichts ({kind}).",
  "proposal.notOffered": "Kein Knopf: {thing} bietet {label} gerade nicht an.",
  "kind.contribution": "Beitrag",
  "kind.alarm": "Alarm",
  "kind.alert": "Sicherheitsmeldung",
  "kind.release": "Release",
  "kind.workflow": "scheiternder Workflow",

  "topic.contribution": "🙋 {repo}#{number} {title}",
  "topic.discussion": "💬 {repo}#{number} {title}",
  "topic.alarm": "🚨 {repo} braucht dich",
  "topic.workflow": "🔴 {name} in {repo}",
  "topic.alert": "🛡 Sicherheit in {repo}",
  "topic.advisory": "🔐 Sicherheitslücke gemeldet in {repo}",
  "topic.release": "📦 {repo} {version}",
  "topic.reminder": "🔔 Claude-Token",
  "topic.reminderUser": "🔔 GitHub-Token des Pagers",
  "topic.reminderApp": "🔔 GitHub-App des Pagers",
  "topic.reminderFix": "🔔 Token für 🛠 Fix starten",
  "topic.pictures": "🖼 {repo}#{number} {title}",
  "topic.decision": "🤔 Entscheidung: {question}",
  "topic.report": "🧾 Lauf",
  "topic.reportTitled": "🧾 Lauf: {title}",
  "topic.done": "✅ {name}",
  "topic.moved": "↪️ Umgezogen: {name}",

  "reminder.app":
    "GitHub hält etwas vom Pager fern, also kommt nie, was davon abhängt:",
  "reminder.days.one": "1 Tag",
  "reminder.days.many": "{days} Tagen",
  "reminder.soon":
    "Das Claude-Token in {repo} läuft in {days} ab, am {date}. Erneuere es: Führ „claude setup-token“ aus, dann „gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}“, und ändere CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.",
  "reminder.expired":
    "Das Claude-Token in {repo} ist am {date} abgelaufen. Erneuere es: Führ „claude setup-token“ aus, dann „gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}“, und ändere CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.",
  "reminder.userSoon":
    "Das GitHub-Token des Pagers, GITHUB_USER_TOKEN, läuft in {days} ab, am {date}; dann gehen ✅ Senden und 🤖 Assistent nochmal nicht mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „npx wrangler secret put GITHUB_USER_TOKEN“ aus und füg das neue Token ein.",
  "reminder.userExpired":
    "Das GitHub-Token des Pagers, GITHUB_USER_TOKEN, ist am {date} abgelaufen, also schlagen ✅ Senden und 🤖 Assistent nochmal fehl. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „npx wrangler secret put GITHUB_USER_TOKEN“ aus und füg das neue Token ein.",
  "reminder.userRefused":
    "GitHub lehnt das Token des Pagers ab, GITHUB_USER_TOKEN: Es ist abgelaufen oder wurde widerrufen, also schlagen ✅ Senden und 🤖 Assistent nochmal fehl. Erstell ein neues auf https://github.com/settings/personal-access-tokens mit den Berechtigungen aus docs/setup.md, dann führ „npx wrangler secret put GITHUB_USER_TOKEN“ aus.",
  "reminder.fixSoon":
    "Das Token PAGER_FIX_TOKEN in {repo} läuft in {days} ab, am {date}; dann öffnet 🛠 Fix starten keinen Pull Request mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „gh secret set PAGER_FIX_TOKEN -R {repo}“ aus und füg das neue Token ein.",
  "reminder.fixExpired":
    "Das Token PAGER_FIX_TOKEN in {repo} ist am {date} abgelaufen, also öffnet 🛠 Fix starten keinen Pull Request mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „gh secret set PAGER_FIX_TOKEN -R {repo}“ aus und füg das neue Token ein.",
};

export const CATALOGS: Readonly<Record<Language, Catalog>> = { en, de };

/** How each language writes a day of the form 2027-10-07. */
const DATES: Readonly<Record<Language, (day: string) => string>> = {
  en: (day) => day,
  de: (day) => day.split("-").reverse().join("."),
};

/** The word between the day and the hour of a moment in each language. */
const AT: Readonly<Record<Language, string>> = { en: "at", de: "um" };

/**
 * The parts of a moment in a time zone: its day, its hour and minute, and the
 * zone's short name, such as UTC, GMT+1 or EST. The names come in English for
 * every language, as the pager has always written UTC.
 */
function clock(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  });
}

/** A moment to the minute in the time zone of a clock, in the words of a language. */
function time(
  at: number,
  language: Language,
  zone: Intl.DateTimeFormat,
): string {
  const part: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of zone.formatToParts(at)) {
    part[type] = value;
  }
  const day = `${part.year}-${part.month}-${part.day}`;
  return `${DATES[language](day)} ${AT[language]} ${part.hour}:${part.minute} ${part.timeZoneName}`;
}

/** The sign between the thousands of a number in each language. */
const THOUSANDS: Readonly<Record<Language, string>> = { en: ",", de: "." };

/** The sign before the decimals of a number in each language. */
const DECIMALS: Readonly<Record<Language, string>> = { en: ".", de: "," };

/**
 * A share as a percentage with two decimals, as the visual check writes it: a
 * change too small for them is "< 0.01 %", and a share of 1 or more is "100 %".
 */
function percent(share: number, decimal: string): string {
  if (share >= 1) {
    return "100 %";
  }
  const text = share < 0.0001 ? "< 0.01" : (share * 100).toFixed(2);
  return `${text.replace(".", decimal)} %`;
}

/**
 * A text with its placeholders filled. One pass over the text of the catalog, so a
 * value that holds braces itself, such as a title, stays as it is.
 */
function fill(
  text: string,
  values: Readonly<Record<string, string | number>> = {},
): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name]));
}

/** The language of LANGUAGE: English when it is empty, null when it is unknown. */
export function languageOf(value: string | undefined): Language | null {
  const name = value?.trim() ?? "";
  if (name === "") {
    return LANGUAGES[0];
  }
  return LANGUAGES.find((each) => each === name) ?? null;
}

/**
 * The texts of a language, with its moments in a time zone of the IANA, such as
 * Europe/Berlin, which readSettings() of src/settings.ts checked.
 */
export function texts(language: Language, timeZone = "UTC"): Texts {
  const catalog = CATALOGS[language];
  const zone = clock(timeZone);
  const say = (key: Key, values?: Record<string, string | number>) =>
    fill(catalog[key], values);
  return Object.assign(say, {
    phrase: (phrase: Phrase) =>
      fill(catalog[phrase.key], "values" in phrase ? phrase.values : {}),
    date: DATES[language],
    time: (at: number) => time(at, language, zone),
    number: (value: number) =>
      String(value)
        .replace(".", DECIMALS[language])
        .replace(/\B(?<![.,]\d*)(?=(\d{3})+(?!\d))/g, THOUSANDS[language]),
    percent: (share: number) => percent(share, DECIMALS[language]),
    language,
  }) as Texts;
}
