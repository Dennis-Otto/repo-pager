/** The texts of the pager in German (src/texts.ts). */
import type { Catalog } from "./texts.ts";

export const de: Catalog = {
  "button.merge": "🔀 Mergen",
  "button.release": "🚀 Veröffentlichen",
  "button.hold": "✋ Zurückhalten",
  "button.assistant": "🤖 Assistent nochmal",
  "button.fix": "🛠 Fix starten",
  "button.rerun": "🔁 Neu starten",
  "button.draft": "✍️ Antwort entwerfen",
  "button.send": "✅ Senden",
  "button.edit": "✏️ Bearbeiten",
  "button.heart": "❤️ Reagieren",
  "button.ignore": "✖ Ignorieren",
  "button.restore": "↩️ Zurückholen",
  "button.later": "⏰ Später",
  "button.morning": "⏰ Morgen früh",
  "button.week": "⏰ In einer Woche",
  "button.done": "✅ Erneuert",
  "button.doneApp": "✅ Erledigt",
  "button.delete": "🗑 Thema löschen",
  "button.confirm": "✅ Bestätigen",
  "button.show": "⬇️ Zeigen",
  "button.clear": "🗑 Löschen",

  "command.open": "Was noch auf dich wartet",
  "command.releases": "Jedes Release, das erscheinen könnte",
  "command.clear": "Die Themen von Erledigtem löschen",
  "command.status": "Wie es dem Pager geht",
  "command.help": "Was der Pager tut",

  "state.drafting": "✍️ Das Steuer-Repository entwirft eine Antwort …",
  "state.sent": "✅ Gesendet.",
  "state.ignored": "✖ Ignoriert.",
  "state.fixing": "🛠 Das Steuer-Repository arbeitet an einem Fix …",
  "state.recovered": "✅ Wieder grün.",
  "state.resolved": "✅ Behoben.",
  "state.updating": "⏳ Aktualisiert: wartet wieder auf seine Checks.",
  "state.wanted":
    "🚀 Unterwegs: Es erscheint von selbst, sobald seine Checks grün sind, mit allem, was bis dahin gemergt wird.",
  "state.merging": "🔀 Wird gemergt …",
  "state.merged": "🔀 Gemergt: Das Release wird veröffentlicht …",
  "state.done": "✅ Erledigt.",
  "state.rerunning": "🔁 Die gescheiterten Jobs laufen erneut …",

  "message.issue":
    "🙋 <b>Neues Issue</b> in {repo} von <b>{author}</b>\n{link}",
  "message.pull":
    "🙋 <b>Neuer Pull Request</b> in {repo} von <b>{author}</b>\n{link}",
  "message.discussion":
    "💬 <b>Neue Diskussion</b> in {repo} von <b>{author}</b>\n{link}",
  "message.comment":
    "💬 <b>Neuer Kommentar</b> zu einer Diskussion in {repo} von <b>{author}</b>\n{link}",
  "message.issueComment":
    "💬 <b>Neuer Kommentar</b> zu einem Issue in {repo} von <b>{author}</b>\n{link}",
  "message.pullComment":
    "💬 <b>Neuer Kommentar</b> zu einem Pull Request in {repo} von <b>{author}</b>\n{link}",
  "message.pullReview":
    "💬 <b>Neues Review</b> zu einem Pull Request in {repo} von <b>{author}</b>\n{link}",
  "message.newComment": "💬 <b>{author}</b> hat kommentiert: {link}",
  "message.newReview": "💬 <b>{author}</b> hat ein Review geschrieben: {link}",
  "message.newCommits": "🔁 <b>{author}</b> hat neue Commits gepusht: {link}",
  "message.reopened": "🔓 <b>{author}</b> hat wieder geöffnet: {link}",
  "message.readyForReview":
    "👀 <b>{author}</b> hat ihn zum Review freigegeben: {link}",
  "message.newAlarmEntry": "🚨 Neu in diesem Alarm: {link}",
  "message.newAlertEntry": "🛡 Neu in dieser Sicherheitsmeldung: {link}",
  "message.draft":
    "<b>Entwurf einer Antwort</b>, den „Senden“ genau so in deinem Namen postet:\n<blockquote>{draft}</blockquote>",
  "message.reply":
    "<b>Entwurf einer Antwort</b>, den „Senden“ genau so als App des Pagers in der Diskussion postet:\n<blockquote>{draft}</blockquote>",
  "message.otherDraft":
    "🤖 <b>Ein weiterer Entwurf kam</b> für {thing}, aber dein eigener Text bleibt die Antwort. Nur zum Lesen:\n<blockquote>{draft}</blockquote>",
  "message.alarm": "🚨 <b>{repo} braucht dich</b>\n{entries}",
  "message.limit":
    "🪫 <b>Der Pager hat ein Tageslimit des kostenlosen Plans von Cloudflare aufgebraucht</b>: {limit}. Bis es um Mitternacht UTC zurückgesetzt wird, kann der Pager Ereignisse verpassen; die GitHub nicht zustellen konnte, kommen danach mit dem Zeitplan erneut. docs/costs.md sagt, was jedes Ereignis kostet.",
  "settings.wrong":
    "🛑 <b>Der Pager steht still: Eine Einstellung fehlt oder ist falsch</b>\n{settings}\nBis das behoben ist, bearbeitet er kein Ereignis und keinen Knopf. Setz ein Secret mit „npx wrangler secret put NAME“, ändere jede andere Einstellung in wrangler.jsonc und stell die Änderung bereit; docs/setup.md nennt sie alle. Die Ereignisse von GitHub aus den letzten drei Stunden kommen danach erneut.",
  "settings.unset": "• <b>{name}</b> ist nicht gesetzt",
  "settings.takes": "• <b>{name}</b> nimmt {takes}",
  "settings.right":
    "✅ Die Einstellungen stimmen wieder, und der Pager arbeitet.",
  "settings.press":
    "🛑 Der Pager steht still: Eine Einstellung fehlt oder ist falsch. Schreib dem Bot irgendeinen Text, und er antwortet, was falsch ist; drück noch einmal, sobald das behoben ist.",
  "setting.chat": "eine Zahl",
  "setting.later": "Stunden, von 1 bis 336",
  "setting.expires": "ein Datum wie 2027-10-07",
  "setting.language": "eins von {languages}, oder nichts für Englisch",
  "setting.maintainer": "dein Konto auf GitHub, wie octocat",
  "setting.owners": "Konten von GitHub, durch Kommas getrennt",
  "setting.timeZone": "eine Zeitzone wie Europe/Berlin",
  "setting.pictures": "die Bilder eines Albums, von 0 bis {max}",
  "setting.doneTopics":
    "Stunden von 0 bis {max}, oder nichts, um die Themen zu behalten",
  "setting.waitingDays":
    "die Tage, nach denen Wartendes noch einmal kommt, von 1 bis {max}, oder nichts",
  "setting.quietHours":
    "zwei Uhrzeiten wie 22:00-07:00, oder nichts, um zu jeder Stunde zu benachrichtigen",
  "limit.kvReads": "die Lesezugriffe auf Workers KV",
  "limit.kvWrites": "die Schreibzugriffe auf Workers KV",
  "limit.kvDeletes": "die Löschungen in Workers KV",
  "limit.kvLists": "die Auflistungen von Workers KV",
  "limit.objects": "die Anfragen an das Durable Object",
  "message.alert": "🛡 <b>Sicherheit in {repo}</b>\n{entries}",
  "message.advisory":
    "🔐 <b>Sicherheitslücke gemeldet in {repo}</b>\n{link} · Schweregrad: {severity}",
  "message.advisoryDue":
    "📅 Bestätige sie bis {acknowledge} und bewerte sie bis {assess}, wie SECURITY.md verspricht. Was sie sagt, bleibt auf GitHub, bis sie veröffentlicht ist.",
  "message.more": "… und {count} weitere",
  "notes.breaking": "Inkompatible Änderungen",
  "notes.features": "Neue Funktionen",
  "notes.added": "Hinzugefügt",
  "notes.changes": "Änderungen",
  "notes.changed": "Geändert",
  "notes.deprecated": "Veraltet",
  "notes.removed": "Entfernt",
  "notes.fixes": "Fehlerbehebungen",
  "notes.fixed": "Behoben",
  "notes.performance": "Leistung",
  "notes.security": "Sicherheit",
  "notes.reverts": "Zurückgenommen",
  "notes.documentation": "Dokumentation",
  "notes.refactoring": "Umbau des Codes",
  "notes.tests": "Tests",
  "notes.build": "Build-System",
  "notes.ci": "Continuous Integration",
  "notes.miscellaneous": "Sonstiges",
  "notes.style": "Stil",
  "notes.dependencies": "Abhängigkeiten",
  "message.rerunning": "🔁 läuft erneut …",
  "message.workflow": "🔴 <b>{name} scheitert auf {branch} in {repo}</b>",
  "message.jobs": "Gescheitert: {jobs}",
  "message.run": "Der gescheiterte Lauf",
  "message.since": "Seit: {change}",
  "message.failedOnce": "Gescheitert am {time}.",
  "message.samePush":
    "🔗 Derselbe Push hat auch {name} scheitern lassen, darum kam das hier leise.",
  "message.sameWorkflow":
    "🔗 {name} scheitert auch in {repo}, darum kam das hier leise.",
  "message.failedTimes":
    "{count}-mal gescheitert seit dem {since}, zuletzt am {time}.",
  "message.release": "📦 <b>Release {version}</b> von {repo}: {link}",
  "message.breaking":
    "⚠️ <b>Inkompatible Änderungen</b>: lies die Versionshinweise, bevor du mergst.",
  "message.ready": "Alle Checks sind grün, und „Mergen“ veröffentlicht es.",
  "message.waiting":
    "🕐 Seine Checks laufen erst, wenn es erscheinen soll. „Veröffentlichen“ schaltet Auto-Merge ein, und es erscheint von selbst, sobald sie grün sind.",
  "message.stopped":
    "⛔ <b>Release {version}</b> von {repo} hängt fest: {link}",
  "message.stoppedCheck": "Ein Check, den es braucht, ist gescheitert.",
  "message.stoppedOpen":
    "Es soll erscheinen und ist {hours} Stunden später noch offen: Sieh es dir auf GitHub an.",
  "message.out": "🎉 <b>Release {version}</b> ist erschienen: {link}",
  "message.closedWanted":
    "⛔ Sein Pull Request wurde ohne Merge geschlossen, also erscheint es nicht.",
  "message.published": "✅ Veröffentlicht.",
  "message.back": "⏰ Zurück am {time}.",
  "message.waits":
    "⏳ GitHub hat noch keinen freien Runner dafür, seit {time}.",
  "message.pictures.one":
    "🖼 <b>1 Bild sieht anders aus</b> in {repo} bei {sha}: {link}",
  "message.pictures.many":
    "🖼 <b>{count} Bilder sehen anders aus</b> in {repo} bei {sha}: {link}",
  "message.picturesSame":
    "🖼 <b>Jedes Bild sieht wieder so aus wie committet</b> in {repo} bei {sha}: {link}",
  "message.unseen.one":
    "🖼 <b>1 Bild weicht{by} ab, was niemand sieht</b>, in {repo} bei {sha}: {link}",
  "message.unseen.many":
    "🖼 <b>{count} Bilder weichen{by} ab, was niemand sieht</b>, in {repo} bei {sha}: {link}",
  "message.by": " um höchstens {share}",
  "message.largest": "📏 Die größte Änderung: {share} der Pixel eines Bildes.",
  "message.seen": "👁 Sichtbar ist es bei {seen} davon:",
  "message.album": "📸 Das Album unten: {shown} von {count}.",
  "message.albumEarlier":
    "📸 Das Album unten zeigt einen früheren Head, {sha}: ein Album pro Pull Request, und der Link hat die neuesten Bilder.",
  "message.noAlbum":
    "📸 Kein Album: Keines davon ist ein PNG oder WebP, das Telegram als Foto zeigt.",
  "message.check": "Alle vorher und nachher",
  "message.checkRed": "Alle vorher und nachher, die Änderungen rot",
  "message.decision": "🤔 <b>Eine Entscheidung für dich</b>\n{question}",
  "message.chosen": "✅ Deine Antwort: <b>{option}</b>",
  "message.ownAnswer": "✅ Deine Antwort, in deinen eigenen Worten:\n{answer}",
  "message.withdrawn":
    "↩️ Dein Agent hat die Frage zurückgenommen: Er wartet nicht mehr auf eine Antwort.",
  "message.report": "🧾 <b>Der Bericht eines Laufs</b>\n{text}",

  "picture.changed": "geändert, {share} seiner Pixel",
  "picture.resized": "andere Größe oder Frames",
  "picture.new": "neu",
  "picture.deleted": "gelöscht",
  "caption.diff": "🔴 Geänderte Pixel: {path}",
  "caption.diffFrame":
    "🔴 Geänderte Pixel, Einzelbild {frame} von {frames}: {path}",
  "caption.diffAnimation":
    "🔴 Geänderte Pixel eines Einzelbilds der Animation: {path}",
  "caption.comparison": "🔍 Vorher und nachher: {path}, {how}",
  "caption.comparisonFrame":
    "🔍 Vorher und nachher, Einzelbild {frame} von {frames}: {path}, {how}",
  "caption.before": "◀️ Vorher: {path}",
  "caption.after": "▶️ Nachher: {path}",
  "caption.new": "🆕 Neu: {path}",
  "caption.deleted": "🗑 Gelöscht: {path}",

  "entry.bot": "Ein Bot scheitert: {title}",
  "entry.preview": "🖼 Lade die neue Social Preview hoch",
  "entry.release": "Das Release scheitert: {name}",
  "entry.check": "{name} scheitert auf {branch}",
  "entry.stopped": "Release {version} hängt fest: {name} scheitert",
  "entry.delivery": "Ein Ereignis von GitHub scheitert: {event}",
  "entry.alert": "{severity}: {what}",
  "entry.alertAt": "{severity}: {what} in {path}",
  "entry.secret": "🔑 {what}",
  "entry.secretAt": "🔑 {what} in {path}",
  "entry.secretPublic": "🔑 {what}, auch öffentlich geleakt",
  "entry.secretPublicAt": "🔑 {what} in {path}, auch öffentlich geleakt",

  "blocker.closed": "er ist nicht offen",
  "blocker.branch": "er ist kein Release-Pull-Request",
  "blocker.fork": "er kommt aus einem Fork",
  "blocker.base": "er geht nicht in {branch}",
  "blocker.title": "sein Titel nennt kein Release",
  "blocker.draft": "er ist ein Entwurf",
  "blocker.behind": "er ist nicht auf dem Stand von {branch}",
  "blocker.conflict": "er hat einen Konflikt mit {branch}",
  "blocker.unknown":
    "GitHub prüft noch, ob er sich mergen lässt, also versuch es in einer Minute noch einmal",
  "blocker.checks": "seine Checks sind nicht alle grün ({state})",

  "answer.notInstalled":
    "Die GitHub-App ist auf {repo} nicht installiert, und dieses Repository erledigt das: Installier sie dort, wie docs/setup.md es beschreibt.",
  "chat.notSent":
    "😢 Nicht ans Steuer-Repository gesendet: GitHub lehnt ab: {detail}. Schreib deinen Text noch einmal, sobald das behoben ist.",
  "chat.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob dein Text das Steuer-Repository erreicht hat, ist unklar. Hat er es, kommt seine Antwort noch; wird aus dem 👀 binnen etwa einer Stunde ein 😢, schreib deinen Text noch einmal.",
  "chat.waits":
    "⏳ GitHub hat für deine Frage noch keinen freien Runner: Sie wartet seit {minutes} Minuten. Die Antwort kommt von selbst, sobald einer frei ist.",
  "chat.failed":
    "😢 Der Pager ist an diesem Text gescheitert, und ob er danach gehandelt hat, ist unklar: Sieh nach, ob er es tat, dann schreib ihn noch einmal.",
  "chat.textOnly":
    "Der Pager liest nur Text: Schreib es als Nachricht, oder setz deine Worte unter das Foto oder die Datei.",
  "chat.tooLong":
    "Der Text hat {length} Zeichen; das Steuer-Repository nimmt höchstens {max}. Schick einen kürzeren.",
  "answer.releaseMoved":
    "Das Release hat sich seit dieser Nachricht geändert: Nimm seine neueste Nachricht.",
  "answer.releaseChanged":
    "Das Release hat sich seit dieser Nachricht geändert: Es kommt wieder, sobald seine Checks grün sind.",
  "answer.notMerged": "Nicht gemergt: {why}.",
  "answer.merging": "Wird gemergt.",
  "answer.wanted":
    "Unterwegs: Es erscheint von selbst, sobald seine Checks grün sind.",
  "answer.wantedAlready":
    "Auto-Merge ist schon an: Es erscheint von selbst, sobald seine Checks grün sind.",
  "answer.cantRelease":
    "Nicht gestartet: GitHub lässt weder die App noch GITHUB_USER_TOKEN das tun. Schalte Auto-Merge im Pull Request ein.",
  "answer.held": "Zurückgehalten: Es erscheint erst, wenn du es willst.",
  "answer.cantHold":
    "GitHub lässt die App Auto-Merge nicht ausschalten: Tu es im Pull Request.",
  "answer.fixing":
    "Ans Steuer-Repository geschickt: Claude sucht einen Fix, von deinem Wochenlimit.",
  "answer.nothingToFix":
    "Hier gibt es für Claude nichts zu beheben: Kein Eintrag verlinkt eine Seite seines Repositorys.",
  "answer.rerun":
    "Die gescheiterten Jobs laufen erneut: Ein Erfolg nimmt den Eintrag heraus, ein Fehlschlag sagt es.",
  "answer.rerunWorkflow":
    "Die gescheiterten Jobs laufen erneut: Ein Erfolg macht es ✅, ein Fehlschlag sagt es.",
  "answer.rerunRelease":
    "Die gescheiterten Checks laufen erneut: Sobald sie grün sind, geht es mit dem Release weiter.",
  "answer.rerunNone":
    "Nichts wurde gestartet: Sie laufen schon oder sind bei einem neuen Versuch grün geworden.",
  "answer.rerunRunning":
    "Der Lauf läuft noch, oder ein neuerer Versuch von ihm läuft: Nichts wurde gestartet.",
  "answer.rerunPassed":
    "Der Lauf ist bei einem neuen Versuch schon grün geworden: Nichts wurde gestartet.",
  "answer.drafting":
    "Das Steuer-Repository entwirft mit Claude eine Antwort, von deinem Wochenlimit.",
  "answer.noOverride":
    "Der Issue-Assistent von {repo} kennt den Override noch nicht: Er kommt mit einem neueren Release des Blueprints. Nichts gestartet.",
  "answer.noAssistant":
    "{repo} hat keinen Issue-Assistenten, oder GITHUB_USER_TOKEN erreicht ihn nicht: GitHub kennt dort keinen Workflow issue-assistant.yml. Nichts gestartet.",
  "answer.assistant": "Der Issue-Assistent läuft.",
  "answer.draftOutdated":
    "Der Entwurf ist veraltet: Schick den, den die Nachricht jetzt zeigt.",
  "answer.sent": "Gesendet.",
  "answer.hearted": "❤️ steht am Kommentar.",
  "answer.edit": "Schreib den neuen Text als Antwort.",
  "answer.outdated":
    "Nichts getan: Die Sache ist inzwischen weiter, wie ihre Nachricht jetzt zeigt.",
  "answer.movedOn":
    "Nichts getan, denn die Sache ist inzwischen weiter: {state}",
  "answer.doneAlready": "Nichts getan: Die Sache ist schon erledigt.",
  "answer.later": "Zurück in {hours} Std.",
  "answer.ignored": "Ignoriert.",
  "answer.restored": "Zurückgeholt.",
  "answer.done": "Erledigt.",
  "answer.deleted": "Thema gelöscht.",
  "answer.shown": "⬇️ Neu gesendet.",
  "answer.notDeleted":
    "😢 Telegram hat das Thema nicht gelöscht. Versuch es später noch einmal.",
  "answer.topicOpen":
    "Die Sache ist wieder offen, also bleibt ihr Thema: 🗑 kommt zurück, sobald sie erledigt ist.",
  "answer.topicUnknown":
    "Nichts gelöscht: Telegram nennt zu diesem Knopf kein Thema. Lösch es von Hand, falls es noch da ist: Halt seinen Namen in der Liste der Themen gedrückt.",
  "answer.chosen": "Für deinen Agenten gespeichert: {option}",
  "answer.refused": "GitHub lehnt ab: {detail}",
  "answer.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob es gehandelt hat, ist unklar: Sieh dir die Sache auf GitHub an, dann drück noch einmal.",
  "answer.noUserToken":
    "GITHUB_USER_TOKEN ist nicht gesetzt, also kann nichts in deinem Namen handeln: Setz ihn, wie docs/setup.md es beschreibt.",
  "answer.userTokenRefused":
    "GitHub lehnt GITHUB_USER_TOKEN ab: Das Token ist abgelaufen oder wurde widerrufen. Erstell ein neues und setz es mit „npx wrangler secret put GITHUB_USER_TOKEN“, wie docs/setup.md es beschreibt.",
  "answer.unknown": "Diesen Knopf kenne ich nicht.",
  "answer.gone":
    "Nichts getan: 30 Tage, nachdem eine Sache erledigt ist, vergisst der Pager sie, und diese ist älter.",
  "answer.failed":
    "😢 Der Pager ist an diesem Druck gescheitert, und ob er gehandelt hat, ist unklar: Sieh dir die Sache auf GitHub an, dann drück noch einmal.",

  "note.assistant": "🤖 Der Issue-Assistent antwortet noch einmal.",
  "note.sent": "In deinem Namen gepostet.",
  "note.sentInThread": "In deinem Namen gepostet, im Thread des Kommentars.",
  "note.hearted": "❤️ am Kommentar, in deinem Namen.",
  "note.heartedAsApp": "❤️ am Kommentar, als App des Pagers.",
  "note.replied": "In der Diskussion als App des Pagers gepostet.",
  "note.repliedOnGitHub":
    "💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.",
  "note.answerChosen": "✅ Auf GitHub wurde eine Antwort markiert.",
  "note.closedOnGitHub": "Auf GitHub geschlossen.",
  "note.advisoryDue":
    "⏰ Auf GitHub noch in der Triage: Bestätige sie bis {date}, wie SECURITY.md verspricht.",
  "note.deletedOnGitHub": "Auf GitHub gelöscht.",
  "note.transferred": "Auf GitHub in ein anderes Repository verschoben.",
  "note.ownDraft":
    "✏️ Ein neuer Kommentar kam, und dein eigener Text bleibt der Entwurf: Sende ihn, oder bearbeite ihn für den neuen Kommentar.",
  "note.merged": "🔀 Gemergt.",
  "note.closed": "Ohne Merge geschlossen.",
  "note.newCommits": "🔁 Neue Commits von {author}.",
  "note.reopened": "🔓 Wieder geöffnet von {author}.",
  "note.readyForReview": "👀 Bereit zum Review, sagt {author}.",
  "note.rerunCancelled": "⏹ Der erneute Lauf wurde abgebrochen.",
  "note.autoMerge":
    "⏳ Auto-Merge ist an, aber GitHub hat seit einer halben Stunde nicht gemergt.",
  "note.itself":
    "⏳ Der Release-Bot sollte es von selbst veröffentlichen und hat es seit zwei Tagen nicht getan.",
  "note.notMerged": "GitHub hat es nicht gemergt: {detail}",
  "note.notStarted":
    "⚠️ Seine Checks sind nicht gestartet: GitHub lehnt einen Lauf von Release ab ({detail}).",
  "note.albumFailed": "Telegram hat die Bilder abgelehnt: {detail}",
  "note.tokenRenewed":
    "🔑 Das Token wurde erneuert oder entfernt, also ist diese Erinnerung erledigt.",
  "note.claudeRenewed":
    "🔑 Trag seinen neuen Tag in CLAUDE_TOKEN_EXPIRES von wrangler.jsonc ein, sonst kann die nächste Erinnerung nicht kommen.",
  "note.appComplete": "✅ Die GitHub-App hat jetzt alles, was sie braucht.",
  "note.appAside":
    "🔕 Beiseitegelegt, bis etwas anderes fehlt; /status zeigt es weiter.",
  "note.appLost":
    "Bis dahin meldet dir höchstens eine Mail von GitHub: {lost}.",
  "note.noAnswer":
    "⌛ Keine Antwort vom Steuer-Repository binnen einer Stunde: Sein Lauf im Actions-Tab sagt, warum.",

  "edit.prompt":
    "✏️ Antworte auf diese Nachricht mit dem neuen Text der Antwort an {thing}. Die Nachricht des Entwurfs zeigt dann deinen Text, und „Senden“ postet ihn genau so.",
  "edit.placeholder": "Antwort",
  "edit.gone": "Den Entwurf gibt es nicht mehr; nichts geändert.",
  "edit.tooLong":
    "Der Text hat {length} Zeichen; eine Antwort hier nimmt höchstens {max}. Schick einen kürzeren mit ✏️ Bearbeiten.",

  "decision.tooLong":
    "Die Antwort hat {length} Zeichen; dein Agent nimmt höchstens {max}. Schreib eine kürzere, oder drück eine Option.",
  "decision.notSaved":
    "😢 Nicht für deinen Agenten gespeichert: GitHub lehnt ab: {detail}. Die Frage bleibt offen: Schreib deine Antwort noch einmal, oder drück eine Option.",
  "decision.noAnswer":
    "⏳ GitHub hat nicht rechtzeitig geantwortet, und ob deine Antwort gespeichert ist, ist unklar. Die Frage bleibt hier offen: Schreib deine Antwort noch einmal, oder drück eine Option.",

  "chat.help":
    "👋 Das ist dein Pager. Er schreibt nur, wenn etwas dich braucht, eine Nachricht pro Sache, jede in einem eigenen Thema, und ändert diese Nachricht, wenn sich die Sache ändert; eine erledigte Sache bekommt ✅ vor ihr Thema und den Knopf 🗑 Thema löschen, der das Thema mit jeder seiner Nachrichten löscht.\n\nDie Knöpfe handeln auf GitHub, aus einer festen Liste. Jeder andere Text geht ans Steuer-Repository, das hier antwortet, und so auch die Worte unter einem Foto oder einer Datei; der Pager liest nur Text, nicht das Bild, die Datei oder eine Sprachnachricht selbst; eine Antwort, die eine Aktion vorschlägt, kommt mit einem Knopf ✅ Bestätigen, und erst dein Druck darauf handelt. Schreib im Thema einer Sache, oder antworte auf ihre Nachricht, um nach ihr zu fragen; ein Thema, das du selbst öffnest, und General beginnen ein eigenes Gespräch. Ein Text im Thema einer offenen Frage deines Agenten ist deine Antwort darauf, in deinen eigenen Worten.\n\nJede Antwort, jeder Entwurf und jeder Fix des Steuer-Repositorys ist ein Lauf von Claude mit deinem Abo: Er zählt auf dein Wochenlimit, und seine Nachricht sagt, wie viel er genommen hat.\n\n/status sagt, wie es dem Pager geht: sein Zeitplan, Telegram, GitHub, das Steuer-Repository und deine Tokens, jeweils mit dem Schritt von docs/setup.md, der behebt, was scheitert. /open listet, was noch auf dich wartet: jede Sache, die einen Knopf bietet, nach Repository, mit dem Zeitpunkt, zu dem ⏰ Später sie zurückbringt. /clear löscht die Themen von allem, was erledigt ist, nach einer Rückfrage.\n\n⏰ Später legt eine Sache für einige Stunden beiseite; danach bietet es auch den nächsten Morgen und eine Woche an.\n\n✖ Ignorieren schließt eine Sache sofort; ↩️ Zurückholen öffnet sie wieder, wie sie war.",
  "chat.helpKeep": "Ein erledigtes Thema bleibt, bis du es löschst.",
  "chat.helpClear":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, {hours} Stunden nachdem die Sache erledigt war.",
  "chat.helpClearHour":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, eine Stunde nachdem die Sache erledigt war.",
  "chat.helpClearNow":
    "Ein erledigtes Thema geht von selbst, mit seinen Nachrichten, binnen 15 Minuten, nachdem die Sache erledigt war.",
  "chat.noControl":
    "Freier Text geht an den Workflow von {repo}, wo die GitHub-App noch nicht installiert ist: Installier sie dort, wie docs/setup.md es beschreibt.",

  "open.title": "📋 <b>Was auf dich wartet: {count}</b>",
  "open.none": "✅ Nichts wartet auf dich: Keine Sache bietet einen Knopf.",
  "open.night":
    "🌅 <b>Kam in deinen Ruhezeiten und wartet noch auf dich: {count}</b>",
  "open.week": "📅 <b>Wartet seit mehr als {days} Tagen auf dich: {count}</b>",
  "open.later": "{thing} · ⏰ zurück am {time}",
  "open.more":
    "… und {count} weitere, für die diese Nachricht keinen Platz hat.",

  "releases.title": "📦 <b>Offene Releases: {count}</b>",
  "releases.none":
    "📦 Kein Release ist offen: Nichts wartet darauf, zu erscheinen.",
  "releases.waits": "🕐 {release} wartet auf dich",
  "releases.green": "✅ {release} ist grün",
  "releases.running": "⏳ {release} ist noch nicht grün",
  "releases.wanted": "🚀 {release} ist unterwegs",
  "releases.stopped":
    "⛔ {release}: Ein Check hält es auf, wie seine Nachricht sagt",
  "releases.breaking": "· ⚠️ inkompatible Änderungen",
  "releases.how":
    "🚀 veröffentlicht ein Release, sobald seine Checks grün sind, und startet sie, wenn sie warten.",
  "releases.button": "🚀 {repo} {version}",
  "answer.releasesOld":
    "Diese Liste ist veraltet: Schick /releases noch einmal.",
  "answer.releaseStopped":
    "Nichts gestartet: Ein Check hält dieses Release auf. Seine Nachricht hat 🔁 Neu starten und 🛠 Fix starten.",

  "clear.none":
    "✅ Nichts aufzuräumen: Kein Thema einer erledigten Sache ist übrig.",
  "clear.ask":
    "🧹 <b>Erledigte Sachen, die noch ein Thema haben: {count}</b>\nIhre Themen löschen, mit jeder Nachricht darin? Die ignorierter Sachen gehen mit. Was noch auf dich wartet, bleibt.",
  "clear.done": "🧹 Gelöschte Themen: {count}.",
  "clear.left": "Erledigte Sachen, die noch eines haben: {left}.",
  "clear.refused":
    "😢 Telegram hat das nächste abgelehnt. Versuch es später noch einmal.",

  "status.title": "🩺 <b>Der Stand deines Pagers</b>",
  "status.version": "✅ Der Pager läuft in Version {version}.",
  "status.deploying":
    "ℹ️ Der Pager läuft in Version {version}; das Release {release} vom {time} ist auf dem Weg durch Workers Builds.",
  "status.behind":
    "⚠️ Der Pager läuft in Version {version}, obwohl das Release {release} am {time} erschien: Workers Builds hat es nicht bereitgestellt. Sein Protokoll in Cloudflare sagt, warum, und docs/releases.md unter „Wenn ein Build scheitert“, was zu tun ist.",
  "deploy.behind":
    "⚠️ Das Release {release} des Pagers erschien am {time}, aber der Worker läuft noch in Version {version}: Workers Builds hat es nicht bereitgestellt. Sein Protokoll in Cloudflare sagt, warum, und docs/releases.md unter „Wenn ein Build scheitert“, was zu tun ist.",
  "status.schedule":
    "✅ Der Zeitplan lief zuletzt am {time} bis zu seinem Ende.",
  "status.scheduleLate":
    "⚠️ Der Zeitplan lief zuletzt am {time} bis zu seinem Ende, vor mehr als einer Stunde, obwohl er alle 15 Minuten läuft: Hat der Worker noch seinen Cron-Trigger, den Schritt 2 von docs/setup.md ausrollt? Sein Log in Cloudflare sagt, warum ein Lauf scheiterte.",
  "status.scheduleNever":
    "⚠️ Der Zeitplan lief noch nie bis zu seinem Ende: Er läuft alle 15 Minuten, sobald der Worker ausgerollt ist, wie Schritt 2 von docs/setup.md sagt. Sein Log in Cloudflare sagt, warum ein Lauf scheiterte.",
  "status.failure":
    "⚠️ Ein Lauf des Zeitplans scheiterte am {time}, bei {what}: {error}. Der nächste Lauf versucht es wieder, und das Log des Workers in Cloudflare hat den ganzen Fehler.",
  "status.telegram":
    "✅ Telegram nimmt den Bot an, und sein Webhook ist gesetzt.",
  "status.telegramRefused":
    "⚠️ Telegram lehnt den Bot ab: {error}. Setz TELEGRAM_BOT_TOKEN des Workers neu, wie Schritt 3 von docs/setup.md sagt.",
  "status.noWebhook":
    "⚠️ Telegram nimmt den Bot an, aber kein Webhook ist gesetzt, also bekommt der Bot keine Updates: Setz ihn, wie Schritt 5 von docs/setup.md sagt.",
  "status.webhookFailed":
    "⚠️ Der Webhook von Telegram scheiterte am {time}: {error}. Wartende Updates: {pending}. Schritt 5 von docs/setup.md setzt ihn neu, und das Log des Workers in Cloudflare sagt, warum er scheiterte.",
  "status.limit":
    "⚠️ Der Pager hat zuletzt am {time} ein Tageslimit des kostenlosen Plans von Cloudflare aufgebraucht: {limit}. Bis Mitternacht UTC jenes Tages kann er Ereignisse verpasst haben; docs/costs.md sagt, was jedes Ereignis kostet.",
  "status.github":
    "✅ GitHub nimmt den Schlüssel der App an, und sie hat jede Berechtigung und jedes Ereignis, das der Pager liest.",
  "app.permissions":
    "Der GitHub-App fehlen Berechtigungen, die diese Version des Pagers nutzt: {names}. Gib sie ihr auf {url} und nimm sie dann für jede Installation an.",
  "app.events":
    "Die GitHub-App hat Ereignisse nicht abonniert, die diese Version des Pagers liest: {names}.\n1. Öffne {url}\n2. Unter „Repository permissions“ muss gesetzt sein:\n{permissions}\n3. Hak jedes fehlende Ereignis weiter unten an, unter „Subscribe to events“. Es steht erst in der Liste, wenn seine Berechtigung gesetzt ist.\n4. Es fehlt dort, obwohl die Berechtigung gesetzt ist? Stell sie auf „No access“ und wieder zurück, dann sieht die Liste neu nach.\n5. Speichere die Änderungen.\n6. Fehlt es immer noch, lass es. Dann meldet dir höchstens eine Mail von GitHub: {lost}.",
  "status.appAside":
    "🔕 Mit {done} beiseitegelegt: Der Pager erinnert erst wieder, wenn etwas anderes fehlt.",
  "app.eventPermission": "– {permission}: mindestens {level}, für {names}",
  "app.lost.check_suite": "gescheiterte Läufe von Workflows",
  "app.lost.code_scanning_alert": "Warnungen von Code Scanning",
  "app.lost.discussion": "neue Diskussionen",
  "app.lost.discussion_comment": "Kommentare zu Diskussionen",
  "app.lost.issue_comment": "Kommentare zu Issues und Pull Requests",
  "app.lost.issues": "neue Issues",
  "app.lost.pull_request": "neue Pull Requests",
  "app.lost.pull_request_review": "Reviews von Pull Requests",
  "app.lost.pull_request_review_comment": "Kommentare in Reviews",
  "app.lost.release": "veröffentlichte Releases",
  "app.lost.repository_advisory": "private Meldungen von Sicherheitslücken",
  "app.lost.secret_scanning_alert": "geleakte Secrets",
  "app.unaccepted":
    "{account} hat Berechtigungen noch nicht angenommen, um die die GitHub-App bittet: {names}. Nimm sie auf {url} an.",
  "app.suspended":
    "Die GitHub-App ist auf {account} ausgesetzt, also kommt kein Ereignis der Repositorys dort. Beende das auf {url}.",
  "status.githubRefused":
    "⚠️ GitHub lehnt die App ab: {error}. Stimmen GITHUB_APP_ID und GITHUB_APP_PRIVATE_KEY des Workers? Schritt 4 von docs/setup.md setzt sie.",
  "status.control":
    "✅ Die App ist auf {repo} installiert, dem Steuer-Repository.",
  "status.noControl":
    "⚠️ Die App ist auf {repo} nicht installiert, dem Steuer-Repository, also erreichen freier Text und die Knöpfe, die einen Job starten, nichts: Installier sie dort, wie Schritt 4 von docs/setup.md sagt.",
  "status.controlFailed":
    "⚠️ Ob die App auf {repo} installiert ist, dem Steuer-Repository, ist unklar: {error}.",
  "status.token.claude": "Claude-Token in {repo}",
  "status.token.user": "GITHUB_USER_TOKEN des Workers",
  "status.token.fix": "PAGER_FIX_TOKEN in {repo}",
  "status.tokenExpires": "✅ {token}: läuft in {days} ab, am {date}.",
  "status.tokenSoon":
    "⚠️ {token}: läuft in {days} ab, am {date}. Erneuere es, wie „Später“ in docs/setup.md sagt.",
  "status.tokenExpired":
    "⚠️ {token}: ist am {date} abgelaufen. Erneuere es, wie „Später“ in docs/setup.md sagt.",
  "status.tokenRefused":
    "⚠️ {token}: GitHub lehnt es seit dem {date} ab, weil es abgelaufen ist oder widerrufen wurde. Erstell ein neues, wie Schritt 3 von docs/setup.md sagt.",
  "status.noSuchDay":
    "⚠️ In CLAUDE_TOKEN_EXPIRES steht {value}, und das ist kein Tag, also liest der Pager es als {date}. Schreib den Tag hinein, an dem das Token abläuft, etwa 2027-10-07.",
  "status.tokenForever":
    "✅ {token}: GitHub nennt keinen Tag, an dem es abläuft.",
  "status.noUserToken":
    "ℹ️ GITHUB_USER_TOKEN des Workers ist nicht gesetzt, also sagen ✅ Senden und 🤖 Assistent nochmal, was fehlt, und der Rest geht. Schritt 3 von docs/setup.md setzt es.",
  "status.userUnchecked":
    "✅ GITHUB_USER_TOKEN des Workers ist gesetzt; der nächste Lauf des Zeitplans liest seinen Tag bei GitHub.",
  "status.fixUnknown":
    "ℹ️ PAGER_FIX_TOKEN in {repo}: Sein Tag kommt mit dem nächsten Lauf von Health des Steuer-Repositorys, den Schritt 7 von docs/setup.md einrichtet.",

  "usage.one": "1 Runde",
  "usage.many": "{turns} Runden",
  "usage.line": "🧮 Claude: {turns}, {seconds} s, von deinem Wochenlimit",
  "usage.tokens": "{tokens} Tokens",
  "usage.share": "{model} {share} %",
  "effort.low": "Niedrig",
  "effort.medium": "Mittel",
  "effort.high": "Hoch",
  "effort.xhigh": "Extra Hoch",
  "effort.max": "Max",

  "severity.critical": "kritisch",
  "severity.high": "hoch",
  "severity.medium": "mittel",
  "severity.low": "niedrig",
  "severity.none": "noch nicht eingestuft",

  "proposal.security": "die Sicherheit von {repo}",
  "proposal.workflow": "der Workflow {name} von {repo}",
  "proposal.notShown":
    "Kein Knopf: Für {label} zeigt der Pager in {repo} nichts ({kind}).",
  "proposal.notOffered": "Kein Knopf: {thing} bietet {label} gerade nicht an.",
  "kind.contribution": "Beitrag",
  "kind.alarm": "Alarm",
  "kind.alert": "Sicherheitsmeldung",
  "kind.release": "Release",
  "kind.workflow": "scheiternder Workflow",

  "topic.contribution": "🙋 {repo}#{number} {title}",
  "topic.discussion": "💬 {repo}#{number} {title}",
  "topic.alarm": "🚨 {repo} braucht dich",
  "topic.workflow": "🔴 {name} in {repo}",
  "topic.alert": "🛡 Sicherheit in {repo}",
  "topic.advisory": "🔐 Sicherheitslücke gemeldet in {repo}",
  "topic.release": "📦 {repo} {version}",
  "topic.reminder": "🔔 Claude-Token",
  "topic.reminderUser": "🔔 GitHub-Token des Pagers",
  "topic.reminderApp": "🔔 GitHub-App des Pagers",
  "topic.reminderFix": "🔔 Token für 🛠 Fix starten",
  "topic.pictures": "🖼 {repo}#{number} {title}",
  "topic.decision": "🤔 Entscheidung: {question}",
  "topic.report": "🧾 Lauf",
  "topic.reportTitled": "🧾 Lauf: {title}",
  "topic.done": "✅ {name}",
  "topic.moved": "↪️ Umgezogen: {name}",

  "reminder.app":
    "GitHub hält etwas vom Pager fern, also kommt nie, was davon abhängt:",
  "reminder.appQuiet":
    "Es geht nicht? {done} hält das still, bis etwas anderes fehlt, und /status zeigt es weiter.",
  "reminder.days.one": "1 Tag",
  "reminder.days.many": "{days} Tagen",
  "reminder.soon":
    "Das Claude-Token in {repo} läuft in {days} ab, am {date}. Erneuere es: Führ „claude setup-token“ aus, dann „gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}“, und ändere CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.",
  "reminder.expired":
    "Das Claude-Token in {repo} ist am {date} abgelaufen. Erneuere es: Führ „claude setup-token“ aus, dann „gh secret set CLAUDE_CODE_OAUTH_TOKEN -R {repo}“, und ändere CLAUDE_TOKEN_EXPIRES in wrangler.jsonc.",
  "reminder.userSoon":
    "Das GitHub-Token des Pagers, GITHUB_USER_TOKEN, läuft in {days} ab, am {date}; dann gehen ✅ Senden und 🤖 Assistent nochmal nicht mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „npx wrangler secret put GITHUB_USER_TOKEN“ aus und füg das neue Token ein.",
  "reminder.userExpired":
    "Das GitHub-Token des Pagers, GITHUB_USER_TOKEN, ist am {date} abgelaufen, also schlagen ✅ Senden und 🤖 Assistent nochmal fehl. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „npx wrangler secret put GITHUB_USER_TOKEN“ aus und füg das neue Token ein.",
  "reminder.userRefused":
    "GitHub lehnt das Token des Pagers ab, GITHUB_USER_TOKEN: Es ist abgelaufen oder wurde widerrufen, also schlagen ✅ Senden und 🤖 Assistent nochmal fehl. Erstell ein neues auf https://github.com/settings/personal-access-tokens mit den Berechtigungen aus docs/setup.md, dann führ „npx wrangler secret put GITHUB_USER_TOKEN“ aus.",
  "reminder.fixSoon":
    "Das Token PAGER_FIX_TOKEN in {repo} läuft in {days} ab, am {date}; dann öffnet 🛠 Fix starten keinen Pull Request mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „gh secret set PAGER_FIX_TOKEN -R {repo}“ aus und füg das neue Token ein.",
  "reminder.fixExpired":
    "Das Token PAGER_FIX_TOKEN in {repo} ist am {date} abgelaufen, also öffnet 🛠 Fix starten keinen Pull Request mehr. Erneuere es: Erzeug es auf https://github.com/settings/personal-access-tokens neu, führ dann „gh secret set PAGER_FIX_TOKEN -R {repo}“ aus und füg das neue Token ein.",
};
