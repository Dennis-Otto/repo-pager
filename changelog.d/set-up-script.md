### Features

- **One script sets a pager up:** `node scripts/set-up.mjs` in your copy asks for the few things that only you know, and does the rest of the set-up with them: your values in `wrangler.jsonc`, the private control repository, the Worker on Cloudflare, your chat id, every secret, the webhook and the commands of the bot, and the GitHub App. At the end it asks the new pager how it is. Run it again whenever it stopped: it goes on with what is missing. The steps by hand stay as they were.
