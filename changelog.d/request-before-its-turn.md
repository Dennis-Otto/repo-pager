### Bug fixes

- **A request is checked before it takes its turn:** the Worker now checks by itself where each request comes from, its headers before it reads the body and its signature before the request joins the changes of the pager. A body may have 25 MiB from GitHub and 1 MiB from Telegram or the control repository, far more than any of them sends, and has ten seconds to arrive. Nothing changes for your GitHub App, your bot or your control repository.
- When an answer of the control repository hits a daily limit of the free plan of Cloudflare, the pager tells you once that day, as it does for an event of GitHub.
