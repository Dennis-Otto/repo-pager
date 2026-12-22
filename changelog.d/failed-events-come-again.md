### Bug fixes

- **An event that failed comes again:** when the pager can't handle an event of GitHub, such as in an outage of Telegram, it has GitHub deliver the event again, three attempts in all, and then tells you with the alarm of your control repository. This did nothing for a while: GitHub numbers its deliveries with more digits than the pager kept, so each attempt asked for a delivery that doesn't exist, and the event was lost without a word. The first run after the update also asks again for the events that failed in its last three hours.
- **An ignored thing stays ignored:** ✖ Ignore on an issue, a pull request or a discussion whose draft was still being written, after a newer comment came, no longer brings the thing back with a second run of Claude.
- **An answer comes once:** an answer to your text no longer comes three times when only its 👍 fails, such as when the daily writes of Workers KV are used up.
- **🔀 Merge waits for GitHub:** while GitHub still works out whether a release can merge, the press waits a few seconds instead of refusing at once, and a refusal says what is wrong: a check that isn't green, a branch that isn't up to date, or a conflict.
- **An alarm gets its buttons back when its fix didn't help:** what fails anew after 🛠 Start fix answered brings 🛠 Start fix and 🔁 Rerun back.
- `/open` lists #2 before #12, the notes of a release show names in code as they are, such as `__init__.py` or `**/*.ts`, and `scripts/register-app.mjs` prints no warning of Node on Windows.
