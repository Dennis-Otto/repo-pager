### Features

- **🚀 Release lets a release go out with one press.** The release bot of the blueprint runs the checks of its pull request only once somebody wants the release. The pager now says that one waits and what is in it. A press turns auto-merge on, and the release goes out by itself once its checks are green; a quiet line says when it is out, and ✋ **Hold back** takes the press back. The GitHub App needs no new permission: where GitHub refuses auto-merge to it, the pager starts the checks with `GITHUB_USER_TOKEN` and merges itself.
- **A release that gets stuck says why.** When a check that it needs fails, also in its rerun, the message says which, with its first error, 🔁 **Rerun** and 🛠 **Start fix**. That holds for every release with auto-merge on, also one that the chat never showed, and one that is still open six hours later says so.

### Bug fixes

- **A release that goes out by itself no longer notifies:** one that the release bot of the blueprint merges in its daily run, and one of nothing but updates of dependencies. It shows only when it is still open two days later.
- **🔀 Merge on a release that somebody else merged in the meantime** says so, and its message follows.
- **The notes of a release stay translated when a change joins them:** the lines that it had keep their translation, and only new ones show in English until theirs comes.
