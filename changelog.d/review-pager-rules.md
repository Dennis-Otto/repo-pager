### Features

- **Edited issues:** when someone changes the title or the text of an issue, a pull request or a discussion, its message and the name of its topic follow, without a notification.
- **Later:** a thing that ⏰ Later put aside says when it comes back, such as *Back on 2026-11-04 at 12:00 UTC*, in place of the hours counted from the press.

### Bug fixes

- **Deleted and moved issues:** an issue that is deleted, such as spam, or moved to another repository no longer stays open in the chat; the same goes for a discussion that moves.
- **Releases:** a release whose pull request was closed without a merge is done, and no longer offers 🔀 Merge.
- **Pictures of a release:** the pictures of a release pull request whose visual check passed before the release was ready no longer stay open for good, and a newer head no longer sends them a second time below the release.
- **Late events:** your reply on GitHub whose event comes late no longer closes a thing that someone answered since, and an older comment on a discussion no longer takes the place of the newest one.
- **Later and the schedule:** a thing that ended or that you put aside again in the minute before its time no longer comes back as a new message.
- **Pictures:** a push that takes a branch back to an earlier head no longer sends its album twice.
- **Set-up:** spaces around `MAINTAINER_LOGIN` and `CONTROL_REPOSITORY` no longer matter, and a `MAINTAINER_LOGIN` that can't be an account of GitHub, such as `@octocat`, is named in the log in place of a pager that stays silent.
