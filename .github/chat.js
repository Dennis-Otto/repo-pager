// Written by test/chat.test.ts from the texts of the pager; .github/chat.html draws it.
window.CHAT = {
  "en": {
    "alarm": {
      "title": "🚨 repo-blueprint needs you",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint needs you</b>\n• <a>The release fails: Release</a>\nFailed: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSince: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security fails on main</a>",
          "buttons": [
            [
              "🔁 Rerun",
              "🛠 Start fix"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "10:42"
        }
      ]
    },
    "contribution": {
      "title": "🙋 paperless-sync#316 Sync stops when a tag has a slash",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🙋 <b>New issue</b> in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#316 Sync stops when a tag has a slash</a>\n<blockquote>Since 1.6.2 the sync stops at the first document with a tag like Tax/2026. The log says: invalid path.</blockquote>",
          "buttons": [
            [
              "✍️ Draft a reply",
              "🤖 Assistant again"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "08:31"
        },
        {
          "service": "The same message, a minute after ✍️ Draft a reply"
        },
        {
          "text": "🙋 <b>New issue</b> in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#316 Sync stops when a tag has a slash</a>\n<blockquote>Since 1.6.2 the sync stops at the first document with a tag like Tax/2026. The log says: invalid path.</blockquote>\n\n<b>Draft of a reply</b>, which \"Send\" posts in your name as it stands here:\n<blockquote>Thanks for the clear report, @sam-lee! A slash in a tag became a folder in the path; the fix is in #318 and comes with 1.7.1.</blockquote>",
          "buttons": [
            [
              "✅ Send",
              "✏️ Edit"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "edited 08:31"
        }
      ]
    },
    "fix": {
      "title": "🚨 repo-blueprint needs you",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint needs you</b>\n• <a>The release fails: Release</a>\nFailed: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSince: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security fails on main</a>",
          "buttons": [
            [
              "🔁 Rerun",
              "🛠 Start fix"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "10:42"
        },
        {
          "service": "Twelve minutes after 🛠 Start fix"
        },
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint needs you</b>\n• <a>The release fails: Release</a>\nFailed: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSince: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security fails on main</a>\n🛠 A fix is under way in the control repository…\n<i>🛠 The lock file pinned tar 6.2.0, which Socket Security flags; the fix moves it to 7.4.3 and runs the release again. The pull request: https://github.com/Dennis-Otto/repo-blueprint/pull/482\n🧮 Opus 5.5 · extra high · 412,000 tokens</i>",
          "buttons": [
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "10:54"
        }
      ]
    },
    "release": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> of <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Features</b>\n• Tags renamed in Paperless follow in Nextcloud (<a>#305</a>)\n• A share link for every synced document (<a>#309</a>)\n\nEvery check is green, and \"Merge\" publishes it.",
          "buttons": [
            [
              "🔀 Merge",
              "⏰ Later"
            ],
            [
              "✖ Ignore"
            ]
          ],
          "time": "09:15"
        }
      ]
    },
    "wanted": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> of <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Features</b>\n• Tags renamed in Paperless follow in Nextcloud (<a>#305</a>)\n• A share link for every synced document (<a>#309</a>)\n\n🕐 Its checks wait until you want it out: \"Release\" turns auto-merge on, and it goes out by itself once they are green.",
          "buttons": [
            [
              "🚀 Release",
              "⏰ Later"
            ],
            [
              "✖ Ignore"
            ]
          ],
          "time": "09:15"
        },
        {
          "service": "The same message after 🚀 Release"
        },
        {
          "text": "📦 <b>Release 1.7.0</b> of <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Features</b>\n• Tags renamed in Paperless follow in Nextcloud (<a>#305</a>)\n• A share link for every synced document (<a>#309</a>)\n\n🚀 On its way: it goes out by itself once its checks are green, with all that merges until then.",
          "buttons": [
            [
              "✋ Hold back"
            ]
          ],
          "time": "edited 09:15"
        },
        {
          "service": "Twelve minutes after 🚀 Release"
        },
        {
          "text": "🎉 <b>Release 1.7.0</b> is out: <a>v1.7.0</a>",
          "buttons": [],
          "time": "09:28"
        }
      ]
    },
    "answer": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> of <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Features</b>\n• Tags renamed in Paperless follow in Nextcloud (<a>#305</a>)\n• A share link for every synced document (<a>#309</a>)\n\nEvery check is green, and \"Merge\" publishes it.",
          "buttons": [
            [
              "🔀 Merge",
              "⏰ Later"
            ],
            [
              "✖ Ignore"
            ]
          ],
          "time": "09:15"
        },
        {
          "own": "Does 1.7.0 need anything from those who update from 1.6?",
          "time": "09:20",
          "reaction": "👍"
        },
        {
          "text": "🤖 No: renamed tags follow by themselves, and the share links come for every document that syncs after the update. Every check is green, so 1.7.0 can go out.\n\n👉 🔀 Merge 1.7.0: <a>Dennis-Otto/paperless-sync#312</a>\n\n<i>🧮 Sonnet 5.5 · high · 58,000 tokens</i>",
          "buttons": [
            [
              "✅ Confirm"
            ]
          ],
          "time": "09:21"
        }
      ]
    },
    "reply": {
      "title": "💬 paperless-sync#298 How do I keep the folders of my scanner?",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "💬 <b>New comment</b> on a discussion in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#298 How do I keep the folders of my scanner?</a>\n<blockquote>Hello Dennis, many thanks for that! I had read the page on folders, but not that the scanner may keep its own. Now it runs, and the archive looks great.</blockquote>\n<i>✅ An answer was marked on GitHub.</i>",
          "buttons": [
            [
              "✍️ Draft a reply",
              "❤️ React"
            ],
            [
              "✖ Ignore"
            ]
          ],
          "time": "22:27"
        },
        {
          "own": "What can I answer him?",
          "time": "22:31",
          "reaction": "👍"
        },
        {
          "text": "🤖 He only says thank you and has no question left. A short line is enough.",
          "buttons": [],
          "time": "22:33"
        },
        {
          "text": "💬 <b>New comment</b> on a discussion in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#298 How do I keep the folders of my scanner?</a>\n<blockquote>Hello Dennis, many thanks for that! I had read the page on folders, but not that the scanner may keep its own. Now it runs, and the archive looks great.</blockquote>\n\n<b>Draft of a reply</b>, which \"Send\" posts in the discussion as the app of the pager, as it stands here:\n<blockquote>Glad it runs, @sam-lee! If anything else comes up, just write here.</blockquote>",
          "buttons": [
            [
              "✅ Send",
              "✏️ Edit"
            ],
            [
              "❤️ React",
              "✖ Ignore"
            ]
          ],
          "time": "22:33"
        }
      ]
    },
    "workflow": {
      "title": "🔴 Docker E2E in paperless-sync",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔴 <b>Docker E2E fails on main in <a>Dennis-Otto/paperless-sync</a></b>\nFailed: <a>nextcloud</a> › Run the end-to-end tests\n<blockquote>First error: Nextcloud 35 (35.0.4): The link of a synced document opens no page.</blockquote>\nSince: <a>feat: a share link for every synced document (#309)</a>\nFailed on 2026-11-04 at 08:00 UTC.",
          "buttons": [
            [
              "🔁 Rerun",
              "🛠 Start fix"
            ],
            [
              "✖ Ignore"
            ]
          ],
          "time": "08:15"
        }
      ]
    },
    "done": {
      "title": "✅ 🔴 Links in issue-assistant",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔴 <b>Links fails on main in <a>Dennis-Otto/issue-assistant</a></b>\n<a>The run that failed</a>\nFailed 2 times since 2026-11-04 at 05:00 UTC, the last time on 2026-11-04 at 07:00 UTC.\n✅ Green again.",
          "buttons": [
            [
              "🗑 Delete topic"
            ]
          ],
          "time": "07:58"
        }
      ]
    },
    "later": {
      "title": "🙋 paperless-sync#316 Sync stops when a tag has a slash",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🙋 <b>New issue</b> in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#316 Sync stops when a tag has a slash</a>\n<blockquote>Since 1.6.2 the sync stops at the first document with a tag like Tax/2026. The log says: invalid path.</blockquote>",
          "buttons": [
            [
              "✍️ Draft a reply",
              "🤖 Assistant again"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ]
          ],
          "time": "08:31"
        },
        {
          "service": "The same message after ⏰ Later"
        },
        {
          "text": "🙋 <b>New issue</b> in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#316 Sync stops when a tag has a slash</a>\n<blockquote>Since 1.6.2 the sync stops at the first document with a tag like Tax/2026. The log says: invalid path.</blockquote>\n⏰ Back on 2026-11-04 at 12:32 UTC.",
          "buttons": [
            [
              "✍️ Draft a reply",
              "🤖 Assistant again"
            ],
            [
              "⏰ Later",
              "✖ Ignore"
            ],
            [
              "⏰ In the morning",
              "⏰ In a week"
            ]
          ],
          "time": "edited 08:31"
        }
      ]
    },
    "clear": {
      "title": "Repo Pager",
      "subtitle": "bot",
      "messages": [
        {
          "text": "🧹 <b>Done things that still have a topic: 9</b>\nDelete their topics, with every message in them? Those of ignored things go too. What still waits for you stays.",
          "buttons": [
            [
              "🗑 Delete them"
            ]
          ],
          "time": "18:04"
        }
      ]
    },
    "releases": {
      "title": "Repo Pager",
      "subtitle": "bot",
      "messages": [
        {
          "text": "📦 <b>Open releases: 3</b>\n🚀 <a>issue-assistant 2.3.0</a> is on its way\n🕐 <a>paperless-sync 1.7.0</a> waits for you\n✅ <a>repo-blueprint 1.30.0</a> is green · ⚠️ breaking changes\n\n🚀 publishes a release once its checks are green, and runs them if they wait.",
          "buttons": [
            [
              "🚀 paperless-sync 1.7.0"
            ],
            [
              "🚀 repo-blueprint 1.30.0"
            ]
          ],
          "time": "11:20"
        }
      ]
    },
    "night": {
      "title": "Repo Pager",
      "subtitle": "bot",
      "messages": [
        {
          "text": "🌅 <b>Came in your quiet hours, and still waits for you: 3</b>\n\n<b><a>Dennis-Otto/paperless-sync</a></b>\n<a>🙋 paperless-sync#316 Sync stops when a tag has a slash</a>\n<a>📦 paperless-sync 1.7.0</a>\n\n<b><a>Dennis-Otto/repo-blueprint</a></b>\n<a>🚨 repo-blueprint needs you</a>",
          "buttons": [],
          "time": "07:00"
        }
      ]
    },
    "app": {
      "title": "🔔 GitHub App of the pager",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔔 GitHub keeps something from the pager, so what depends on it never comes:\n• The GitHub App isn't subscribed to events that this version of the pager reads: Repository advisory.\n1. Open https://github.com/settings/apps/repo-pager-of-octocat/permissions\n2. Under “Repository permissions”, this has to be set:\n– Repository security advisories: at least Read-only, for Repository advisory\n3. Tick each missing event further down, under “Subscribe to events”. The list only has it once its permission is set.\n4. It isn't there although the permission is set? Set that to “No access” and back, and the list looks again.\n5. Save the changes.\n6. If it still isn't there, leave it. Then at most a mail from GitHub tells you of: private vulnerability reports.\nYou can't fix it? ✅ Done keeps this quiet until something else is missing, and /status still shows it.",
          "buttons": [
            [
              "✅ Done",
              "⏰ Later"
            ]
          ],
          "time": "09:00"
        }
      ]
    },
    "topics": {
      "title": "Repo Pager",
      "subtitle": "bot",
      "topics": [
        {
          "name": "🚨 repo-blueprint needs you",
          "color": "#fb6f5f",
          "text": "🚨 <b>Dennis-Otto/repo-blueprint needs you</b>\n• <a>The release fails: Release</a>\nFailed: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSince: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security fails on main</a>",
          "time": "10:42"
        },
        {
          "name": "📦 paperless-sync 1.7.0",
          "color": "#8eee98",
          "text": "📦 <b>Release 1.7.0</b> of <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Features</b>\n• Tags renamed in Paperless follow in Nextcloud (<a>#305</a>)\n• A share link for every synced document (<a>#309</a>)\n\nEvery check is green, and \"Merge\" publishes it.",
          "time": "09:15"
        },
        {
          "name": "🙋 paperless-sync#316 Sync stops when a tag has a slash",
          "color": "#6fb9f0",
          "text": "🙋 <b>New issue</b> in <a>Dennis-Otto/paperless-sync</a> by <b>sam-lee</b>\n<a>#316 Sync stops when a tag has a slash</a>\n<blockquote>Since 1.6.2 the sync stops at the first document with a tag like Tax/2026. The log says: invalid path.</blockquote>",
          "time": "08:31"
        },
        {
          "name": "🤔 Decision: Which release goes first?",
          "color": "#cb86db",
          "text": "🤔 <b>A decision for you</b>\nWhich release goes first?",
          "time": "08:05"
        },
        {
          "name": "✅ 🔴 Links in issue-assistant",
          "color": "#fb6f5f",
          "text": "🔴 <b>Links fails on main in <a>Dennis-Otto/issue-assistant</a></b>\n<a>The run that failed</a>\nFailed 2 times since 2026-11-04 at 05:00 UTC, the last time on 2026-11-04 at 07:00 UTC.\n✅ Green again.",
          "time": "07:58"
        }
      ]
    }
  },
  "de": {
    "alarm": {
      "title": "🚨 repo-blueprint braucht dich",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint braucht dich</b>\n• <a>Das Release scheitert: Release</a>\nGescheitert: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSeit: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security scheitert auf main</a>",
          "buttons": [
            [
              "🔁 Neu starten",
              "🛠 Fix starten"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "10:42"
        }
      ]
    },
    "contribution": {
      "title": "🙋 paperless-sync#316 Sync bricht bei einem Tag mit Schrägstrich ab",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🙋 <b>Neues Issue</b> in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<blockquote>Seit 1.6.2 bricht der Sync beim ersten Dokument mit einem Tag wie Steuer/2026 ab. Im Log steht: invalid path.</blockquote>",
          "buttons": [
            [
              "✍️ Antwort entwerfen",
              "🤖 Assistent nochmal"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "08:31"
        },
        {
          "service": "Dieselbe Nachricht, eine Minute nach ✍️ Antwort entwerfen"
        },
        {
          "text": "🙋 <b>Neues Issue</b> in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<blockquote>Seit 1.6.2 bricht der Sync beim ersten Dokument mit einem Tag wie Steuer/2026 ab. Im Log steht: invalid path.</blockquote>\n\n<b>Entwurf einer Antwort</b>, den „Senden“ genau so in deinem Namen postet:\n<blockquote>Danke für den genauen Bericht, @sam-lee! Ein Schrägstrich im Tag wurde zum Ordner im Pfad; der Fix ist in #318 und kommt mit 1.7.1.</blockquote>",
          "buttons": [
            [
              "✅ Senden",
              "✏️ Bearbeiten"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "bearbeitet 08:31"
        }
      ]
    },
    "fix": {
      "title": "🚨 repo-blueprint braucht dich",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint braucht dich</b>\n• <a>Das Release scheitert: Release</a>\nGescheitert: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSeit: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security scheitert auf main</a>",
          "buttons": [
            [
              "🔁 Neu starten",
              "🛠 Fix starten"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "10:42"
        },
        {
          "service": "Zwölf Minuten nach 🛠 Fix starten"
        },
        {
          "text": "🚨 <b>Dennis-Otto/repo-blueprint braucht dich</b>\n• <a>Das Release scheitert: Release</a>\nGescheitert: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSeit: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security scheitert auf main</a>\n🛠 Das Steuer-Repository arbeitet an einem Fix …\n<i>🛠 Die Lock-Datei pinnte tar 6.2.0, das Socket Security meldet; der Fix hebt es auf 7.4.3 und startet das Release neu. Der Pull Request: https://github.com/Dennis-Otto/repo-blueprint/pull/482\n🧮 Opus 5.5 · Extra Hoch · 412.000 Tokens</i>",
          "buttons": [
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "10:54"
        }
      ]
    },
    "release": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> von <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Neue Funktionen</b>\n• In Paperless umbenannte Tags folgen in Nextcloud (<a>#305</a>)\n• Ein Freigabelink für jedes synchronisierte Dokument (<a>#309</a>)\n\nAlle Checks sind grün, und „Mergen“ veröffentlicht es.",
          "buttons": [
            [
              "🔀 Mergen",
              "⏰ Später"
            ],
            [
              "✖ Ignorieren"
            ]
          ],
          "time": "09:15"
        }
      ]
    },
    "wanted": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> von <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Neue Funktionen</b>\n• In Paperless umbenannte Tags folgen in Nextcloud (<a>#305</a>)\n• Ein Freigabelink für jedes synchronisierte Dokument (<a>#309</a>)\n\n🕐 Seine Checks laufen erst, wenn es erscheinen soll. „Veröffentlichen“ schaltet Auto-Merge ein, und es erscheint von selbst, sobald sie grün sind.",
          "buttons": [
            [
              "🚀 Veröffentlichen",
              "⏰ Später"
            ],
            [
              "✖ Ignorieren"
            ]
          ],
          "time": "09:15"
        },
        {
          "service": "Dieselbe Nachricht nach 🚀 Veröffentlichen"
        },
        {
          "text": "📦 <b>Release 1.7.0</b> von <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Neue Funktionen</b>\n• In Paperless umbenannte Tags folgen in Nextcloud (<a>#305</a>)\n• Ein Freigabelink für jedes synchronisierte Dokument (<a>#309</a>)\n\n🚀 Unterwegs: Es erscheint von selbst, sobald seine Checks grün sind, mit allem, was bis dahin gemergt wird.",
          "buttons": [
            [
              "✋ Zurückhalten"
            ]
          ],
          "time": "bearbeitet 09:15"
        },
        {
          "service": "Zwölf Minuten nach 🚀 Veröffentlichen"
        },
        {
          "text": "🎉 <b>Release 1.7.0</b> ist erschienen: <a>v1.7.0</a>",
          "buttons": [],
          "time": "09:28"
        }
      ]
    },
    "answer": {
      "title": "📦 paperless-sync 1.7.0",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "📦 <b>Release 1.7.0</b> von <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Neue Funktionen</b>\n• In Paperless umbenannte Tags folgen in Nextcloud (<a>#305</a>)\n• Ein Freigabelink für jedes synchronisierte Dokument (<a>#309</a>)\n\nAlle Checks sind grün, und „Mergen“ veröffentlicht es.",
          "buttons": [
            [
              "🔀 Mergen",
              "⏰ Später"
            ],
            [
              "✖ Ignorieren"
            ]
          ],
          "time": "09:15"
        },
        {
          "own": "Braucht 1.7.0 etwas von denen, die von 1.6 aktualisieren?",
          "time": "09:20",
          "reaction": "👍"
        },
        {
          "text": "🤖 Nein: umbenannte Tags folgen von selbst, und die Freigabelinks kommen für jedes Dokument, das nach dem Update synchronisiert. Alle Checks sind grün, 1.7.0 kann raus.\n\n👉 🔀 Mergen 1.7.0: <a>Dennis-Otto/paperless-sync#312</a>\n\n<i>🧮 Sonnet 5.5 · Hoch · 58.000 Tokens</i>",
          "buttons": [
            [
              "✅ Bestätigen"
            ]
          ],
          "time": "09:21"
        }
      ]
    },
    "reply": {
      "title": "💬 paperless-sync#298 Wie behalte ich die Ordner meines Scanners?",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "💬 <b>Neuer Kommentar</b> zu einer Diskussion in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#298 Wie behalte ich die Ordner meines Scanners?</a>\n<blockquote>Hallo Dennis, vielen Dank dafür! Die Seite zu den Ordnern hatte ich gelesen, aber nicht, dass der Scanner seine eigenen behalten darf. Jetzt läuft es, und das Archiv sieht super aus.</blockquote>\n<i>✅ Auf GitHub wurde eine Antwort markiert.</i>",
          "buttons": [
            [
              "✍️ Antwort entwerfen",
              "❤️ Reagieren"
            ],
            [
              "✖ Ignorieren"
            ]
          ],
          "time": "22:27"
        },
        {
          "own": "Was kann ich ihm antworten?",
          "time": "22:31",
          "reaction": "👍"
        },
        {
          "text": "🤖 Er bedankt sich nur und hat keine Frage mehr. Eine kurze Zeile reicht.",
          "buttons": [],
          "time": "22:33"
        },
        {
          "text": "💬 <b>Neuer Kommentar</b> zu einer Diskussion in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#298 Wie behalte ich die Ordner meines Scanners?</a>\n<blockquote>Hallo Dennis, vielen Dank dafür! Die Seite zu den Ordnern hatte ich gelesen, aber nicht, dass der Scanner seine eigenen behalten darf. Jetzt läuft es, und das Archiv sieht super aus.</blockquote>\n\n<b>Entwurf einer Antwort</b>, den „Senden“ genau so als App des Pagers in der Diskussion postet:\n<blockquote>Freut mich, dass es läuft, @sam-lee! Wenn noch etwas ist, schreib einfach hier.</blockquote>",
          "buttons": [
            [
              "✅ Senden",
              "✏️ Bearbeiten"
            ],
            [
              "❤️ Reagieren",
              "✖ Ignorieren"
            ]
          ],
          "time": "22:33"
        }
      ]
    },
    "workflow": {
      "title": "🔴 Docker E2E in paperless-sync",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔴 <b>Docker E2E scheitert auf main in <a>Dennis-Otto/paperless-sync</a></b>\nGescheitert: <a>nextcloud</a> › Run the end-to-end tests\n<blockquote>First error: Nextcloud 35 (35.0.4): The link of a synced document opens no page.</blockquote>\nSeit: <a>feat: a share link for every synced document (#309)</a>\nGescheitert am 04.11.2026 um 08:00 UTC.",
          "buttons": [
            [
              "🔁 Neu starten",
              "🛠 Fix starten"
            ],
            [
              "✖ Ignorieren"
            ]
          ],
          "time": "08:15"
        }
      ]
    },
    "done": {
      "title": "✅ 🔴 Links in issue-assistant",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔴 <b>Links scheitert auf main in <a>Dennis-Otto/issue-assistant</a></b>\n<a>Der gescheiterte Lauf</a>\n2-mal gescheitert seit dem 04.11.2026 um 05:00 UTC, zuletzt am 04.11.2026 um 07:00 UTC.\n✅ Wieder grün.",
          "buttons": [
            [
              "🗑 Thema löschen"
            ]
          ],
          "time": "07:58"
        }
      ]
    },
    "later": {
      "title": "🙋 paperless-sync#316 Sync bricht bei einem Tag mit Schrägstrich ab",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🙋 <b>Neues Issue</b> in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<blockquote>Seit 1.6.2 bricht der Sync beim ersten Dokument mit einem Tag wie Steuer/2026 ab. Im Log steht: invalid path.</blockquote>",
          "buttons": [
            [
              "✍️ Antwort entwerfen",
              "🤖 Assistent nochmal"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ]
          ],
          "time": "08:31"
        },
        {
          "service": "Dieselbe Nachricht nach ⏰ Später"
        },
        {
          "text": "🙋 <b>Neues Issue</b> in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<blockquote>Seit 1.6.2 bricht der Sync beim ersten Dokument mit einem Tag wie Steuer/2026 ab. Im Log steht: invalid path.</blockquote>\n⏰ Zurück am 04.11.2026 um 12:32 UTC.",
          "buttons": [
            [
              "✍️ Antwort entwerfen",
              "🤖 Assistent nochmal"
            ],
            [
              "⏰ Später",
              "✖ Ignorieren"
            ],
            [
              "⏰ Morgen früh",
              "⏰ In einer Woche"
            ]
          ],
          "time": "bearbeitet 08:31"
        }
      ]
    },
    "clear": {
      "title": "Repo Pager",
      "subtitle": "Bot",
      "messages": [
        {
          "text": "🧹 <b>Erledigte Sachen, die noch ein Thema haben: 9</b>\nIhre Themen löschen, mit jeder Nachricht darin? Die ignorierter Sachen gehen mit. Was noch auf dich wartet, bleibt.",
          "buttons": [
            [
              "🗑 Löschen"
            ]
          ],
          "time": "18:04"
        }
      ]
    },
    "releases": {
      "title": "Repo Pager",
      "subtitle": "Bot",
      "messages": [
        {
          "text": "📦 <b>Offene Releases: 3</b>\n🚀 <a>issue-assistant 2.3.0</a> ist unterwegs\n🕐 <a>paperless-sync 1.7.0</a> wartet auf dich\n✅ <a>repo-blueprint 1.30.0</a> ist grün · ⚠️ inkompatible Änderungen\n\n🚀 veröffentlicht ein Release, sobald seine Checks grün sind, und startet sie, wenn sie warten.",
          "buttons": [
            [
              "🚀 paperless-sync 1.7.0"
            ],
            [
              "🚀 repo-blueprint 1.30.0"
            ]
          ],
          "time": "11:20"
        }
      ]
    },
    "night": {
      "title": "Repo Pager",
      "subtitle": "Bot",
      "messages": [
        {
          "text": "🌅 <b>Kam in deinen Ruhezeiten und wartet noch auf dich: 3</b>\n\n<b><a>Dennis-Otto/paperless-sync</a></b>\n<a>🙋 paperless-sync#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<a>📦 paperless-sync 1.7.0</a>\n\n<b><a>Dennis-Otto/repo-blueprint</a></b>\n<a>🚨 repo-blueprint braucht dich</a>",
          "buttons": [],
          "time": "07:00"
        }
      ]
    },
    "app": {
      "title": "🔔 GitHub-App des Pagers",
      "subtitle": "Repo Pager",
      "messages": [
        {
          "text": "🔔 GitHub hält etwas vom Pager fern, also kommt nie, was davon abhängt:\n• Die GitHub-App hat Ereignisse nicht abonniert, die diese Version des Pagers liest: Repository advisory.\n1. Öffne https://github.com/settings/apps/repo-pager-of-octocat/permissions\n2. Unter „Repository permissions“ muss gesetzt sein:\n– Repository security advisories: mindestens Read-only, für Repository advisory\n3. Hak jedes fehlende Ereignis weiter unten an, unter „Subscribe to events“. Es steht erst in der Liste, wenn seine Berechtigung gesetzt ist.\n4. Es fehlt dort, obwohl die Berechtigung gesetzt ist? Stell sie auf „No access“ und wieder zurück, dann sieht die Liste neu nach.\n5. Speichere die Änderungen.\n6. Fehlt es immer noch, lass es. Dann meldet dir höchstens eine Mail von GitHub: private Meldungen von Sicherheitslücken.\nEs geht nicht? ✅ Erledigt hält das still, bis etwas anderes fehlt, und /status zeigt es weiter.",
          "buttons": [
            [
              "✅ Erledigt",
              "⏰ Später"
            ]
          ],
          "time": "09:00"
        }
      ]
    },
    "topics": {
      "title": "Repo Pager",
      "subtitle": "Bot",
      "topics": [
        {
          "name": "🚨 repo-blueprint braucht dich",
          "color": "#fb6f5f",
          "text": "🚨 <b>Dennis-Otto/repo-blueprint braucht dich</b>\n• <a>Das Release scheitert: Release</a>\nGescheitert: <a>build</a> › Scan the package\n<blockquote>tar 6.2.0: GHSA-f5x3-32g6-xq36, fixed in 6.2.1</blockquote>\nSeit: <a>chore: release 1.29.0 (#1301)</a>\n• <a>Socket Security scheitert auf main</a>",
          "time": "10:42"
        },
        {
          "name": "📦 paperless-sync 1.7.0",
          "color": "#8eee98",
          "text": "📦 <b>Release 1.7.0</b> von <a>Dennis-Otto/paperless-sync</a>: <a>#312</a>\n\n<b>Neue Funktionen</b>\n• In Paperless umbenannte Tags folgen in Nextcloud (<a>#305</a>)\n• Ein Freigabelink für jedes synchronisierte Dokument (<a>#309</a>)\n\nAlle Checks sind grün, und „Mergen“ veröffentlicht es.",
          "time": "09:15"
        },
        {
          "name": "🙋 paperless-sync#316 Sync bricht bei einem Tag mit Schrägstrich ab",
          "color": "#6fb9f0",
          "text": "🙋 <b>Neues Issue</b> in <a>Dennis-Otto/paperless-sync</a> von <b>sam-lee</b>\n<a>#316 Sync bricht bei einem Tag mit Schrägstrich ab</a>\n<blockquote>Seit 1.6.2 bricht der Sync beim ersten Dokument mit einem Tag wie Steuer/2026 ab. Im Log steht: invalid path.</blockquote>",
          "time": "08:31"
        },
        {
          "name": "🤔 Entscheidung: Welches Release geht zuerst?",
          "color": "#cb86db",
          "text": "🤔 <b>Eine Entscheidung für dich</b>\nWelches Release geht zuerst?",
          "time": "08:05"
        },
        {
          "name": "✅ 🔴 Links in issue-assistant",
          "color": "#fb6f5f",
          "text": "🔴 <b>Links scheitert auf main in <a>Dennis-Otto/issue-assistant</a></b>\n<a>Der gescheiterte Lauf</a>\n2-mal gescheitert seit dem 04.11.2026 um 05:00 UTC, zuletzt am 04.11.2026 um 07:00 UTC.\n✅ Wieder grün.",
          "time": "07:58"
        }
      ]
    }
  }
};
