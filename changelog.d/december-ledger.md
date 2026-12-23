### Features

- **`/releases` lists every release that could go out,** of every repository that the pager watches, each with a 🚀 of its own: also one that the chat doesn't show yet, and one that its release bot would publish by itself only once a day. One tap runs its checks and publishes it once they are green.
- **✅ Send answers a comment in the code in its own thread,** where whoever wrote it looks for the answer, in place of a new comment on the pull request. Where the thread takes no reply, such as after the comment was deleted, it goes onto the pull request as before.
- **A text in the topic of a release can do more:** *hold it back*, *run its checks again* or *fix it* brings the button for it, and *why?* is answered from the log of the check that stops it. It needs the newest template in your control repository, which its workflow *Template* brings.
- **A step that a message asks for is a tap away:** `/status`, `/help`, the message of a wrong setting and that of a release that isn't live link to the place in the guide, in your language, where they named a file such as `docs/setup.md`. The commands of a reminder are copied with a tap.
- **`/help` fits on a screen,** and the messages of a limit, a token and a setting say first what happened and then what to do.
- **Every message on one page:** [Which messages come, and when](https://dennis-otto.github.io/repo-pager/messages.html) lists each with when it comes, whether it notifies and what there is to do. The page *How it works* is an overview with a page for each question.
- **🚀 Release needs no `GITHUB_USER_TOKEN`** where the release bot takes the word of the app, as that of a coming release of the blueprint does.
- **A message follows the comment that it quotes** when its author edits it, such as to add the log that he forgot.

### Bug fixes

- **A new discussion whose event failed comes again,** also when another discussion was busy in the meantime, as a new issue and a new pull request do.
- **An answered reminder stays answered:** ✅ Renewed on the reminder of Claude's token is the last word for that day. The same reminder came once more on the day itself, although the token was new, when `CLAUDE_TOKEN_EXPIRES` still had the old day. The message now says to write the new one.
- **A failure no longer hides behind a rerun that waits,** such as for an approval that nobody knows of: it shows after six hours.
- **The pictures of a visual change leave out what nobody sees** also where the report comes from the blueprint's own check, which says so in another word than the pager read.
- **One draft per comment:** when Telegram refused the notice of a comment, the comment came again and asked Claude for a second draft, from your weekly limit.
- **A topic that Telegram refuses to delete or to rename** no longer holds up the others for a day.
- **A day in `CLAUDE_TOKEN_EXPIRES` that the calendar doesn't have,** such as `2027-02-30`, moved the reminder into the next month, too late. It now counts as the last day of its month, and `/status` says so.
