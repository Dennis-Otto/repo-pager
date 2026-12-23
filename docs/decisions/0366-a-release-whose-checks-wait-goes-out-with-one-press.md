# A release whose checks wait goes out with one press

- Status: accepted, amends [0002](0002-buttons-of-an-allowlist-act-and-claude-only-proposes.md) and [0362](0362-only-what-waits-for-the-maintainer-notifies.md)
- Date: 2026-12-23

## Context

The release bot of the blueprint ran every check of its pull request after each merge, for a head that the next merge replaced. With its decision 1472 it runs them once, when the release is about to merge: with auto-merge on, in a run of *Release* that a person starts, and in the daily run. Until then its last commit ends with `[skip ci]`, the required checks are missing, and GitHub refuses every merge.

The pager showed a release once GitHub called it clean. With the new bot it would say nothing until the daily run, and a maintainer who wants the release would have to go to GitHub for it. Nor may it take missing checks for green, or for a failure.

A replay of the same two weeks as in decision 0362, this time with each push of the 112 release pull requests and the moment in which somebody wanted each, also showed what still rang for nothing: 74 of 165 messages that notified were releases, and 50 of them in repositories whose release bot says in its pull request that it releases once a day by itself.

## Options

1. **Ask for the permission *Pull requests: Read and write*,** with which the app may turn auto-merge on. Each instance would have to accept it, and the app could then close pull requests and write on them as well, for one button.
2. **Start the checks and merge as the pager alone,** in every case. It works with what the pager has, but the release stands still when the pager does, and GitHub shows nobody that it is wanted.
3. **Turn auto-merge on where GitHub takes it from the app, and carry the release otherwise.**

## Decision

Option 3.

- **The commit says whether the checks wait.** The pager reads the message of the last commit with the permission for contents that it has, once per commit. The commit status *checks of the release*, which says the same to people, would need another permission.
- **A release that waits is one message, half an hour after it was first seen.** In that time, half of those that got auto-merge had it already. It notifies once and then changes in place, whatever joins the release. 🔀 Merge and 🚀 Release are one action, *let this release go*, so a button that is already in a chat, and the control repository, which may propose `merge`, need no change.
- **🚀 Release turns auto-merge on as the app,** with `contents: write`. GitHub documents no permission for it; reports from 2021 name that one, one from 2024 also `pull_requests: write`, which the app doesn't have. So a refusal is expected and no error: the pager then starts *Release* and merges the green head as 🔀 Merge does. It asks as the app first, with the input `wanted`, which needs no more than `actions: write`; a release bot that doesn't know that input refuses it, and the pager starts the run with `GITHUB_USER_TOKEN`, as one that a person starts. It starts it again for each head whose checks wait, and lets go when that fails.
- **✋ Hold back** undoes a press that slipped, as long as the checks run.
- **What stops a release notifies,** since it is wanted: a required check that failed in its rerun too, and a release that is still open after six hours. That holds for every release with auto-merge on, also one that the chat never showed. The same failure on the next head doesn't notify again.
- **A release that the release bot releases by itself says nothing,** for two days: where a comment of a bot in the pull request says so, or where its notes hold nothing but updates of dependencies, which the bot of the blueprint merges daily.

## Consequences

The replay brings 122 messages that notify in place of 165 while the checks run with every push, and 113 with the new release bot: 22 releases, each of which waited for half an hour for somebody to want it. A maintainer who wants a release within minutes of a merge asks for it with `/releases`, which lists every open release with a 🚀 of its own, also those that the release bot releases by itself: it is the answer to a question, from one search of GitHub for each account, so the chat says no more by itself than before.

A release that the pager carries needs the pager to be up when its checks end; the schedule looks after it once an hour. `GITHUB_USER_TOKEN` acts in the maintainer's name for one thing more, with the permission that it had.
