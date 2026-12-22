### Features

- **Quiet hours:** set `QUIET_HOURS` in `wrangler.jsonc`, such as `22:00-07:00` in your time zone, and no message notifies between these two times. Each still comes at once, silently and with its buttons, and after them one message lists what came and still waits for you; when nothing does, none comes. Empty, as it is, everything stays as it was.
- **The pager says what your GitHub App lacks:** a release that reads a new event or uses a new permission stayed silent about it until you followed its notes. Now the pager compares your app and its installations with its manifest once a day and after each update, and reminds you once, with what is missing and the page of GitHub that adds it. The reminder closes by itself once nothing is missing, and `/status` names the same.
- **A wrong setting says so in the chat:** with a secret that isn't set, or a value in `wrangler.jsonc` that the pager can't take, it used to stand still with a line in the log alone. Now it sends one message that names each such setting and what it takes, answers any text with the same, and marks the message ✅ once the settings are right.
- `/status` names the last daily limit of the free plan of Cloudflare that was used up, for a week.

### Bug fixes

- **A new issue in an outage is no longer lost:** when the pager failed on the event of a new issue or pull request, such as in an outage of Telegram, any newer event of an issue in that repository kept it from coming again, also the label that a bot put on it a minute later. Now it always comes again, with the title and the text that it has by then, unless it was closed in the meantime.
