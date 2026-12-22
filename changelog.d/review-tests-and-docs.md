### Bug fixes

- The script that registers your GitHub App names the right command when the Worker isn't deployed yet: `npx wrangler deploy`. Before, it told you to run `npm run deploy`, which refuses on your machine.

### Changes

- The READMEs and the home page say in half a minute what the pager is, whom it is for and what you need, instead of a table of fourteen rows and seven long paragraphs; the details are on the page *How it works*.
- The set-up lists what you need, and that Claude is optional. The step that makes your control repository stands under a heading of its own, no longer below that of the organizations, and step 7 says what to do when your account has no egress-firewall runner of GitHub, without which every draft and answer ended in 😢 after an hour.
- The pages say how a failure of the daily health check reaches you today: by an issue in your control repository that mentions you, also when the mails of GitHub Actions are off.
- *How it works*, *Set up* and *Costs* read well on a phone: lists in place of tables with paragraphs in their cells, shorter paragraphs, and links to each part at the top. The German pages link German pages on GitHub too.
