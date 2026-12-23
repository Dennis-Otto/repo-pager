### Features

- **Your phone rings for what waits for you, and for nothing that ends by itself.** A replay of two busy weeks of ten repositories brings half as many notifications as before, and none of those from people is missing:
  - A release with auto-merge on says nothing any more: GitHub merges it in the moment in which its checks pass. If it is still open half an hour later, its message comes, and says so.
  - A release that fails waits for its rerun, as every other workflow does, and any failure waits while a newer run of its workflow is on its way.
  - A workflow that was green a few hours ago gets an hour before it rings again.
  - The same workflow in several repositories, or several workflows of one push, ring once. The others come quietly, with their own buttons, and name the first.
  - The pictures of your own pull request that merges by itself come quietly, and so does a second comment on a discussion within ten minutes.
- **A failing workflow says what broke:** the step, the first error that says more than an exit code, and the change after which it failed. More often than not, that is all that you would have opened the log for.
- **🛠 Start fix** is there for every failing workflow now, beside 🔁 Rerun. It needs no change in your control repository.
