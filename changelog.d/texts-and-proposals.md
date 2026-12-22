### Bug fixes

- A text to the bot that GitHub didn't answer in time is no longer called *Not sent*, with the advice to write it again, though Claude may have started on it already: it keeps its 👀, waits for its answer in its thread as any other text, and a message says that whether it arrived is uncertain.
- A new text for a draft that Telegram failed to show keeps its prompt, so that you can write it again in reply to it. Before, the prompt was gone, and the text written again went to Claude as a question.
- The ✅ **Confirm** button of a proposal stays after a press that was refused, such as by GitHub for a moment or because a check isn't green yet, as long as its thing still offers the same action. Before, the answer said *press again*, but the button was gone.
- When you reply to a message and pick words in it with *Quote*, Claude gets these words first. Before, it got only the first 1000 characters of the message, so a question about the end of a long report was about words that it never saw.
- An album of photos with words below it gets no *The pager reads text only* for each further photo any more, and one without words gets that answer once.
- The event of an older release of the pager that arrives after a newer one no longer makes the pager wait for the older one and tell you a second time that Workers Builds didn't deploy.
- A topic that you deleted opens anew also when Telegram answers a new message with *TOPIC_DELETED*, and a long answer to a button ends with … instead of in the middle of a sentence or an emoji.
