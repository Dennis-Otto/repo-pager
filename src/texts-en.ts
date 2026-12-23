/** The texts of the pager in English, whose keys every language has (src/texts.ts). */

export const en = {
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
  "command.releases": "Every release that could go out",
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
  "note.sentInThread": "Posted in your name, in the thread of the comment.",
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
  "note.claudeRenewed":
    "🔑 Put its new day into CLAUDE_TOKEN_EXPIRES of wrangler.jsonc, or the next reminder can't come.",
  "note.appComplete": "✅ The GitHub App has all that it needs now.",
  "note.appAside":
    "🔕 Put aside until something else is missing; /status still shows it.",
  "note.appLost":
    "Until then, at most a mail from GitHub tells you of: {lost}.",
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

  "releases.title": "📦 <b>Open releases: {count}</b>",
  "releases.none": "📦 No release is open: nothing waits to be published.",
  "releases.waits": "🕐 {release} waits for you",
  "releases.green": "✅ {release} is green",
  "releases.running": "⏳ {release} isn't green yet",
  "releases.wanted": "🚀 {release} is on its way",
  "releases.stopped": "⛔ {release}: a check stops it, as its message says",
  "releases.breaking": "· ⚠️ breaking changes",
  "releases.how":
    "🚀 publishes a release once its checks are green, and runs them if they wait.",
  "releases.button": "🚀 {repo} {version}",
  "answer.releasesOld": "This list is out of date: send /releases again.",
  "answer.releaseStopped":
    "Nothing started: a check stops this release. Its message has 🔁 Rerun and 🛠 Start fix.",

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
    "The GitHub App isn't subscribed to events that this version of the pager reads: {names}.\n1. Open {url}\n2. Under “Repository permissions”, this has to be set:\n{permissions}\n3. Tick each missing event further down, under “Subscribe to events”. The list only has it once its permission is set.\n4. It isn't there although the permission is set? Set that to “No access” and back, and the list looks again.\n5. Save the changes.\n6. If it still isn't there, leave it. Then at most a mail from GitHub tells you of: {lost}.",
  "status.appAside":
    "🔕 Put aside with {done}: the pager reminds of it only when something else is missing.",
  "app.eventPermission": "– {permission}: at least {level}, for {names}",
  "app.lost.check_suite": "failed runs of workflows",
  "app.lost.code_scanning_alert": "alerts of code scanning",
  "app.lost.discussion": "new discussions",
  "app.lost.discussion_comment": "comments on discussions",
  "app.lost.issue_comment": "comments on issues and pull requests",
  "app.lost.issues": "new issues",
  "app.lost.pull_request": "new pull requests",
  "app.lost.pull_request_review": "reviews of pull requests",
  "app.lost.pull_request_review_comment": "comments in reviews",
  "app.lost.release": "published releases",
  "app.lost.repository_advisory": "private vulnerability reports",
  "app.lost.secret_scanning_alert": "leaked secrets",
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
  "status.noSuchDay":
    "⚠️ CLAUDE_TOKEN_EXPIRES says {value}, which is no day, so the pager takes it for {date}. Write the day on which the token expires, such as 2027-10-07.",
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
  "reminder.appQuiet":
    "You can't fix it? {done} keeps this quiet until something else is missing, and /status still shows it.",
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
