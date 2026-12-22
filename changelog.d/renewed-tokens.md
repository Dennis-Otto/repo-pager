### Features

- The reminder of a token that expires closes by itself once you renewed the token: the next run of the schedule that sees the new day marks it ✅ in place, without a message, also while ⏰ **Later** has it put aside. Before, it stayed open, with a countdown to a day that no longer applied, until you pressed ✅ **Renewed**. When GitHub refuses the token in the meantime, the reminder of that takes the place of the one of its day, so there is one open reminder per token.
