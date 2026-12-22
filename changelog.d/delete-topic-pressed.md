### Bug fixes

- **🗑 Delete topic deletes the topic in which you press it, every time.** Once the next version of a repository was ready, the topic of the version before answered *This button is out of date* and stayed, and once that version was published too, the press deleted its topic instead. The same button now also works in the topic of a thing that the pager has forgotten after 30 days, and in that of a workflow that is green again and has just failed anew. Only the topic of a thing that is open again stays, and the press says so. The buttons that are in your chat already work too.
- **A button that no longer does anything says why:** in place of *This button is out of date*, the answer names how the thing is now, such as *✅ Green again*, and its message then has the buttons that act. An older message keeps 🗑 Delete topic.
- The ✅ topic of a workflow that failed once more and then passed on its own goes after `DONE_TOPIC_HOURS` again; it stayed for good.
- 🔁 Rerun on a workflow that passed in the meantime turns its message ✅, instead of only saying so.
- A done thing that Telegram keeps out of its topic no longer shows a 🗑 that has nothing to delete, and one that gets a new topic now has it.
