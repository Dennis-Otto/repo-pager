### Features

- **Ask about a contribution from anywhere in the chat:** *what can I answer in paperless-sync#724?* in General, or the address of its page, is about that thing now, as in its own topic, and brings the reply as a draft with ✅ **Send**. A reply to a message that names one works as well. Your control repository needs nothing new.
- **What waits for long comes back once a week,** if you want it: set `WAITING_DAYS` in `wrangler.jsonc`, such as `7`, and one message each Monday morning lists what has waited for you for longer than that. Empty, as it comes, nothing changes.
- **🗑 Delete topic** is there in a topic that a thing left as well, *↪️ Moved*, which only went by hand before.

### Bug fixes

- **The daily health check notices that you blocked the bot:** Telegram still takes its token then, so the check passed while no message could reach you.
- **The notes of a release can no longer be translated twice:** a second write of a record within a second, which Cloudflare refuses, waits for its second. The event failed before and came again, and with it a second run of Claude for the same notes.
- **A press that waited too long for its answer** tells you why it did nothing, in a message, and takes its button away all the same.
- **A German line of the notes with a link before a comma** stays German.
