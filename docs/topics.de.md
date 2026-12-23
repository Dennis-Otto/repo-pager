# Themen und Antworten

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Wo im Chat jede Sache steht, wohin die Antwort auf einen Text geht und was die Reaktionen darauf bedeuten.

**Auf dieser Seite:** [Ein Thema pro Sache](#ein-thema-pro-sache) · [Der Thread einer Antwort](#der-thread-einer-antwort) · [Die Reaktion auf einen Text](#die-reaktion-auf-einen-text)

## Ein Thema pro Sache

Mit der Bot API 9.4 kann ein Bot in seinem privaten Chat Themen öffnen, mit `createForumTopic`, sobald der Threaded Mode für den Bot in der Mini App von @BotFather an ist ([Einrichten](setup.de.md#1-der-bot-von-telegram)). Dann öffnet die erste Nachricht jeder Sache ein eigenes Thema, benannt nach ihrem Repository, ohne seinen Besitzer, und dem, was die Sache ist, mit einer Farbe pro Art:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-topics-de.dark.png">
  <img src="images/screenshots/chat-topics-de.png" alt="Die Liste der Themen von Repo Pager, das neueste oben, jedes in seiner Farbe mit der letzten Zeile seiner Nachricht: 🚨 repo-blueprint braucht dich, 📦 paperless-sync 1.7.0, das Issue von paperless-sync, die Frage eines Agenten 🤔 Entscheidung: Welches Release geht zuerst?, und ✅ 🔴 Links in issue-assistant, das wieder grün ist">
</picture>

| Sache | Name ihres Themas | Farbe |
| --- | --- | --- |
| Beitrag | 🙋 demo#12 It breaks | Blau |
| Diskussion | 💬 demo#31 How do I start? | Blau |
| Alarm | 🚨 demo braucht dich | Rot |
| Workflow | 🔴 Docs in demo | Rot |
| Sicherheit | 🛡 Sicherheit in demo | Gelb |
| Gemeldete Sicherheitslücke | 🔐 Sicherheitslücke gemeldet in demo | Rot |
| Release | 📦 demo 1.2.3 | Grün |
| Erinnerung | 🔔 Claude-Token | Violett |
| Frage eines Agenten | 🤔 Entscheidung: Welches Release zuerst? | Violett |
| Bericht eines Laufs | 🧾 Lauf: Nachtlauf | Grün |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-topic-per-thing.de.dark.svg">
  <img src="images/diagrams/a-topic-per-thing.de.svg" alt="Ein Thema pro Sache: Eine neue Sache, etwa ein Alarm, ein Beitrag oder ein Release, öffnet ein eigenes Thema im Chat, benannt nach ihrem Repository und dem, was sie ist. Ihre Nachricht mit den Knöpfen kommt zuerst, und ihre Änderungen bearbeiten sie dort. Ihre Entwürfe, die Antwort von Fix, die Rückfrage von Bearbeiten, was Später zurückbringt, und die Antworten auf das, was der Maintainer im Thema fragt, folgen darin; seine Frage geht zusammen mit der Sache an das Steuer-Repository. Ist die Sache erledigt, bekommt ihr Thema ein Häkchen vor seinen Namen und den Knopf Thema löschen. Ein Druck löscht das Thema mit jeder Nachricht, und so auch der Zeitplan, sobald die Stunden um sind, die die Instanz setzt; ein Thema, das der Maintainer von Hand löscht, ist ebenso weg. Öffnet sich die Sache wieder, öffnet ihre nächste Nachricht ein neues Thema, mit der Nachricht der Sache zuerst. Ohne Threaded Mode, oder wenn Telegram das Thema oder eine Nachricht darin ablehnt, geht es mit der Sache in der Hauptansicht weiter, wie bisher. Ein abgelehntes Thema pausiert neue Themen für eine Stunde, doppelt so lange bis zu vier Stunden, und nach der Pause zieht die nächste Änderung einer offenen Sache sie leise in ein eigenes neues Thema.">
</picture>

- **Alles über die Sache steht in ihrem Thema.** Ihre Nachricht mit den Knöpfen kommt zuerst, und ihre Änderungen bearbeiten sie an Ort und Stelle, wie bisher. Ein Entwurf, die Antwort von 🛠 Fix starten, ein gescheiterter Job, die Nachricht, die ⏰ Später zurückbringt, die Rückfrage von ✏️ Bearbeiten und die Antworten auf Texte im Thema folgen dort.
- **Ein Text im Thema einer Sache handelt von dieser Sache.** Er geht mit der Sache als `thing` an das Steuer-Repository, wie [Das Steuer-Repository](control-repository.de.md#das-steuer-repository) sagt, so braucht eine Frage wie *warum?* keine weiteren Worte. Ein Thema, das der Maintainer öffnet, das Thema eines Berichts eines Laufs und General haben keine Sache: Ein Text dort handelt von dem Beitrag, den er nennt, etwa *paperless-sync#724*, oder beginnt sonst ein eigenes Gespräch. Ein Text im Thema einer offenen [Frage eines Agenten](control-repository.de.md#fragen-und-berichte-deiner-agenten) ist stattdessen ihre Antwort.
- **Ein Thema pro Sache, nie eines pro Änderung.** Das Bündel dessen, was in einem Repository fehlschlägt, behält sein Thema, auch wenn es sich wieder öffnet, nachdem es grün wurde, und ebenso seine Sicherheitsnachricht. Eine neue Version eines Releases, das noch gezeigt wird, behält das Thema der Version, die sie ersetzt, umbenannt; das nächste Release, nachdem eines veröffentlicht oder ignoriert wurde, bekommt ein eigenes.
- **✅, sobald sie erledigt ist.** Eine Sache, die geschlossen ist, oder ein Release, das gemergt ist, bekommt mit `editForumTopic` ein ✅ vor den Namen ihres Themas, und ein Bündel, das sich wieder öffnet, verliert es. Eine Umbenennung, die Telegram ablehnt, etwa nach vielen Aufrufen auf einmal, markiert die Sache, und der Zeitplan versucht sie alle 15 Minuten wieder, höchstens fünf Themen pro Lauf, einen Tag lang, auch wenn die Sache schon erledigt ist: So folgt das Thema eines Release seiner Version und bekommt sein ✅ doch noch ([Entscheidung 0020](decisions/0020-the-notes-of-a-release-come-in-the-language-of-the-pager.md)). Ihr einziger Knopf ist dann 🗑 **Thema löschen**, der das Thema mit jeder seiner Nachrichten löscht ([Entscheidung 0031](decisions/0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md)).
- **Ein erledigtes Thema geht nach den Stunden der Instanz.** `DONE_TOPIC_HOURS` in `wrangler.jsonc` sagt, wann der Zeitplan das Thema einer Sache löscht, die erledigt oder ignoriert ist:
    - `24` behält es einen Tag, nachdem die Sache erledigt war, `0` löscht es mit dem nächsten Lauf des Zeitplans, binnen 15 Minuten, und ein leerer Wert behält jedes erledigte Thema, bis du es löschst.
    - Eine Sache, die sich rechtzeitig wieder öffnet, behält ihr Thema, das sein ✅ verliert, und kein Thema einer Sache, die noch auf etwas wartet, geht: keines, das ⏰ Später beiseitegelegt hat, kein Entwurf, kein Fix und keine Frage.
    - Die Löschungen gehen mit den Läufen des Zeitplans, höchstens zehn Sachen pro Lauf, ein Release mit den Themen seiner Versionen davor, ohne eigene Anfrage: Jede kostet ein Lesen und ein Schreiben von Workers KV und einen Aufruf von Telegram, und ein Thema einer Version davor einen Aufruf mehr, wie [Kosten](costs.de.md) sagt.
    - Ein Thema, das Telegram nicht löschen will, versucht jeder Lauf einen Tag lang wieder, dann bleibt es.
    - Das Thema eines [Berichts eines Laufs](control-repository.de.md#fragen-und-berichte-deiner-agenten) geht genauso, ab dem Moment, in dem der Bericht kam: Er ist von Anfang an erledigt, also bekommt sein Name nie ein ✅, und `0` nimmt es mit dem nächsten Lauf, binnen 15 Minuten. Seine Löschung löscht auch seinen Eintrag, was ein Löschen statt eines Schreibens kostet. Die Themen der Berichte von vor dieser Version haben keinen Eintrag, und nichts kann sie finden: Lösche sie einmal von Hand ([Entscheidung 0035](decisions/0035-the-topic-of-a-report-goes-like-the-topic-of-a-done-thing.md)).
    - Eine neue Version eines Releases, die kommt, nachdem eines veröffentlicht wurde, binnen der Stunden des vorigen, übernimmt das Thema des vorigen, bis es geht, sodass es keinen Knopf und keine Markierung eines Eintrags braucht ([Entscheidung 0033](decisions/0033-the-topics-done-before-a-version-go-once-by-their-links.md)).
- **Die Themen, die erledigt waren, bevor der Pager diese Einstellung hatte, gehen einmal von selbst.** Ein solches Thema hat keine Markierung und keinen Knopf, und das Thema einer älteren Version eines Releases kennt der Pager nur aus der Verknüpfung des Themas mit seiner Sache. Telegram listet die Themen eines Chats nicht auf, und diese Verknüpfungen verfallen 30 Tage, nachdem das Thema sein ✅ bekam, also geht der Pager sie selbst durch, einmal ([Entscheidung 0033](decisions/0033-the-topics-done-before-a-version-go-once-by-their-links.md)):
    - Er beginnt die Stunden von `DONE_TOPIC_HOURS` nach dem ersten Lauf des Zeitplans der Version, die ihn brachte, und nimmt nur die Themen, die vor diesem Lauf erledigt waren. Eine Instanz ohne die Einstellung behält jedes erledigte Thema, und der Durchgang tut nichts; setzt du die Stunden später, läuft er dann einmal.
    - Ein Thema, dessen Sache erledigt ist und es nennt, geht wie nach einem Druck auf 🗑 Thema löschen. Ein Thema, dessen Sache weg ist oder jetzt ein anderes Thema hat, etwa ein Release, das zu seiner nächsten Version weiterging, geht ohne ein Schreiben. Ein Thema einer Sache, die offen ist oder ihre Markierung schon hat, bleibt, und ebenso die Hauptansicht: Der Durchgang sendet nie eine Nachricht.
    - Jeder Lauf des Zeitplans nimmt eine Seite von 20 Verknüpfungen, höchstens zehn Löschungen und drei Schreibvorgänge, als seinen letzten Schritt: Ein Stapel von einigen tausend Themen ist binnen Tagen durch, unter einem Drittel jeder Tagesgrenze des kostenlosen Plans, wie [Kosten](costs.de.md#der-durchgang-durch-die-alten-themen) sagt. Ein Thema, das Telegram nicht löschen will, hält den Durchgang für diesen Lauf an, wird einen Tag lang wieder versucht und bleibt dann. Sobald die Liste durch ist, oder 30 Tage nach dem ersten Lauf, endet der Durchgang, das Protokoll sagt, wie viele Themen er gelöscht hat, und er kostet nichts mehr.
- **Ein gelöschtes Thema öffnet sich neu.** Ein Thema, das der Maintainer gelöscht hat, ist für ihn erledigt, und seine Nachrichten gingen mit ihm. Darum öffnet die nächste Nachricht seiner Sache, welche auch immer, ein neues Thema, benannt wie das erste, das die Sache behält ([Entscheidung 0017](decisions/0017-a-topic-that-the-maintainer-deleted-opens-anew-with-the-next-message-of-its-thing.md)): ihre eigene Nachricht, wenn sie sich ändert oder ⏰ Später sie zurückbringt, oder eine Nachricht darunter, etwa die Bilder eines Releases, der Hinweis auf einen neuen Kommentar, ein Entwurf zum Lesen oder ein Vorschlag mit ✅ Bestätigen, die die Nachricht der Sache mit ihren Knöpfen zuerst in das neue Thema bringt. Eine Sache, die nichts mehr sendet, etwa eine erledigte, bleibt ohne Thema.
- **Ein Thema, das eine Sache verlassen hat, heißt ↪️ Umgezogen.** Telegram antwortet *message thread not found* für ein Thema, das du gelöscht hast, und der Pager nimmt es so. Gibt es diese Antwort für ein Thema, das noch da ist, geht die Sache in ihrem neuen Thema weiter, und das alte bekommt den Namen *↪️ Umgezogen: 🚨 repo-blueprint braucht dich*, mit einem `editForumTopic`, und ihre alte Nachricht dort behält einen Knopf, 🗑 **Thema löschen** ([Entscheidung 0034](decisions/0034-a-notice-answers-its-thing-and-brings-its-message-back-with-a-button.md)). Von selbst löscht der Pager ein solches Thema nie, denn das nähme seinen Verlauf für immer mit. Jeder Hinweis darin führt mit ⬇️ Zeigen weiter zur Sache.
- **Eine Nachricht, die du nur bei dir löschst,** ist für den Pager noch da, der sie wie zuvor ändert und es nicht merkt: Der nächste Hinweis landet unter nichts, was du siehst, und sein ⬇️ Zeigen bringt die Nachricht zurück.
- **Themen des Maintainers.** Die Dienstnachricht `forum_topic_created` eines Themas, das der Maintainer öffnet, übergeht der Pager, und jeden Text darin beantwortet er darin. Telegram schickt den ersten Text eines Themas, das auf dem Handy geöffnet wurde, womöglich ohne seinen Thread: Seine Antwort geht dann in die Hauptansicht.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-done-de.dark.png">
  <img src="images/screenshots/chat-done-de.png" alt="Das Thema ✅ 🔴 Links in issue-assistant von Repo Pager: die Nachricht eines Workflows, der zweimal auf main gescheitert und wieder grün ist, mit seinem einzigen Knopf, 🗑 Thema löschen">
</picture>

Ohne Themen schreibt der Pager in die Hauptansicht, wie bisher, und die Sache funktioniert, wie sie es tat:

- `getMe` meldet kein `has_topics_enabled`, weil der Threaded Mode aus ist;
- Telegram lehnt `createForumTopic` ab, wie es das am 9. und 10. November 2026 für jedes neue Thema eines privaten Chats mit `BOT_TOPIC_WRONG_HOME` tat ([tdlib/telegram-bot-api#944](https://github.com/tdlib/telegram-bot-api/issues/944)), während es seine Notiz *„…“ wurde erstellt* trotzdem in der Hauptansicht ließ, ohne ein Thema dahinter, und die Themen von vorher weiter funktionierten;
- Telegram öffnet das Thema, lehnt aber die Nachricht darin mit `message thread not found` ab, wie es ein Rollout von Telegram in [tdlib/telegram-bot-api#847](https://github.com/tdlib/telegram-bot-api/issues/847) tat: Der Pager löscht das leere Thema wieder.

Kein Bot kann eine Nachricht in ein Thema schreiben, das Telegram nicht öffnet, also tut der Pager zweierlei, wenn es eines ablehnt ([Entscheidung 0021](decisions/0021-a-thing-that-telegram-kept-out-of-a-topic-moves-into-it-with-its-next-change.md)):

- **Er pausiert neue Themen.** Eine Stunde lang fragt der Pager Telegram nach keinem neuen Thema, sodass viele neue Sachen nicht viele Notizen von Themen hinterlassen, die es nicht gibt: Eine neue Sache, ein Bericht eines Laufs und eine Nachricht unter einer Sache in der Hauptansicht gehen sofort dorthin. Jede weitere Ablehnung in Folge verdoppelt die Pause, bis zu vier Stunden, und das erste Thema, das sich öffnet, beendet sie.
- **Er verschiebt die Sache in ihr Thema, sobald Telegram wieder Themen öffnet.** Eine offene Sache, die in der Hauptansicht wartet, etwa *🔴 Docker E2E scheitert auf main* im Ausfall oben, bekommt mit ihrer nächsten Änderung ein eigenes Thema: Ihre Nachricht geht leise in das neue Thema, wie eine Bearbeitung, und die in der Hauptansicht wird gelöscht; eine Nachricht darunter, etwa die Bilder eines Release, bringt sie zuerst dorthin. Eine erledigte Sache bleibt in der Hauptansicht und wird an Ort und Stelle bearbeitet.

Das gilt auch für das neue Thema einer Sache, deren Thema der Maintainer gelöscht hat: Lehnt Telegram es ab, geht es mit der Sache in der Hauptansicht weiter, und ihre nächste Nachricht nach der Pause fragt wieder nach einem Thema. Ebenso eine Sache, die der Pager bis 0.7.0 in der Hauptansicht ließ, als ihr Thema fehlte, etwa ein Release, dessen Versionen das übernahmen: Ihre nächste Nachricht öffnet ein eigenes Thema, mit der Nachricht der Sache zuerst. Nur eine Sache von vor den Themen bleibt in der Hauptansicht.

Die Rückfrage von ✏️ Bearbeiten antwortet dann auf die Nachricht ihrer Sache, sodass klar ist, worum es geht, und eine Sache von vor den Themen bleibt in der Hauptansicht, bis sie sich schließt. Jeder dieser Fälle schreibt eine Warnung mit der Antwort von Telegram ins Log, nie den Namen des Themas oder einen Text.

## Der Thread einer Antwort

Mit der Bot API 9.3 hat Telegram dem privaten Chat eines Bots Threads gegeben, und ist der Threaded Mode für den Bot an, in der Mini App von @BotFather, kann jeder neue Text des Maintainers einen eigenen Thread beginnen. Eine Antwort auf einen Text geht in den Thread, aus dem der Text kam, gelesen aus seiner `message_thread_id`: die Antwort auf `/help`, ein Fehler, etwa ein fehlendes Steuer-Repository oder ein Entwurf, den es nicht mehr gibt, und die Antwort des Steuer-Repositorys, ob Notiz, Fehlschlag oder Vorschlag mit seinem Knopf ✅ Bestätigen. Die Reaktionen brauchen keinen Thread, denn sie sitzen auf dem Text selbst.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-thread-of-an-answer.de.dark.svg">
  <img src="images/diagrams/the-thread-of-an-answer.de.svg" alt="Der Thread einer Antwort: Der Maintainer schreibt einen Text in einem Thread des Chats. Die Antwort auf /help oder ein Fehler geht sofort in diesen Thread. Freier Text geht an das Steuer-Repository, und der Pager behält seinen Thread, solange er wartet. Die Antwort des Steuer-Repositorys, eine Notiz, ein Fehlschlag oder ein Vorschlag mit seinem Knopf Bestätigen, geht in denselben Thread. General, ein Text von vor den Threads, eine Antwort, die mehr als einen Tag zu spät kommt, und ein Thread, den Telegram nicht findet, bekommen ihre in der Hauptansicht.">
</picture>

Das Steuer-Repository sieht den Thread nie: Der Pager behält ihn beim Text, der auf seine Antwort wartet, und die `message` der Antwort findet ihn wieder, so bleibt der Vertrag, wie er war. Manche Antworten gehen stattdessen in die Hauptansicht:

- ein Text aus General, dem ersten Thread, dessen Nachrichten die Bot API ohne die ID eines Threads nimmt;
- eine Antwort auf keinen Text, etwa die eines Jobs, der von Hand startete;
- eine Antwort auf einen Text, der ging, bevor der Pager Threads kannte, und eine, die mehr als einen Tag nach ihrem Text kommt: Den Thread eines Textes, den er aufgegeben hat, behält der Pager einen Tag, so findet ihn auch eine späte Antwort;
- eine Antwort, deren Thread Telegram nicht findet, mit `message thread not found`, etwa einen, den der Maintainer gelöscht hat: Der Pager schickt sie ohne den Thread noch einmal und schreibt das ins Log, ohne ihren Text.

Die Nachrichten der Sachen, etwa eines Releases oder eines fehlschlagenden Checks, gehen in ihre Themen, wie [ein Thema pro Sache](#ein-thema-pro-sache) sagt.

## Die Reaktion auf einen Text

Ein Text an den Bot zeigt mit einer Reaktion, wo er steht, und der Pager ändert sie, während der Job läuft: Ein Bot darf eine Reaktion pro Nachricht setzen, aus der festen Liste von `ReactionTypeEmoji` in der Bot API von Telegram. Diese Liste hat kein ✅, deshalb steht 👍 für eine Antwort, das ihm am nächsten kommt, und 😢 für keine.

Ein Text, der nie einen Job erreicht hat, bekommt sein 😢 sofort, mit einer Nachricht in seinem Thread, die sagt, warum: Einer, den GitHub ablehnt, etwa wenn die App nicht mehr an das Steuer-Repository senden darf, nennt den Grund von GitHub, und einer, dessen Behandlung anders scheitert, etwa an einem gestörten Netz, sagt, dass der Pager an ihm gescheitert ist. Keiner von beiden wartet auf eine Antwort.

Ein Text, zu dem GitHub nicht rechtzeitig geantwortet hat, kann seinen Job trotzdem erreicht haben: Er behält sein 👀 und wartet auf eine Antwort wie jeder andere, und eine Nachricht in seinem Thread sagt das. Ein Text, der seinen Job erreicht hat, bekommt für einen Fehler danach, etwa an seinem 👀, keine solche Nachricht: Seine Antwort kann noch kommen, und ihn noch einmal zu schreiben, startete einen zweiten Lauf von Claude.

**Hat GitHub keinen freien Runner,** wartet der Job, an einem vollen Abend eine halbe Stunde. Der Pager sieht zwei Minuten nach dem Absenden nach, und in den zwanzig Minuten danach alle zwei, und sagt es einmal (`src/waiting.ts`):

- **Bei einem Text** mit einer Nachricht in seinem Thread, *⏳ GitHub hat für deine Frage noch keinen freien Runner*, leise, die mit der Antwort wieder geht.
- **Bei einem Entwurf oder einem Fix** mit einer Zeile in der Nachricht der Sache, an Ort und Stelle, bis die Antwort kommt.

Er fragt GitHub nach den Läufen des Steuer-Repositorys, braucht also nichts von dessen Workflow.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-reaction-on-a-text.de.dark.svg">
  <img src="images/diagrams/the-reaction-on-a-text.de.svg" alt="Die Reaktion auf einen Text: Der Maintainer schreibt dem Bot einen Text, und der Pager schickt ihn an das Steuer-Repository und reagiert mit 👀. Lehnt GitHub den Text ab, bekommt er stattdessen sofort ein 😢, und sein Thread sagt, warum. Kommt die Antwort oder ein Vorschlag, wird aus dem 👀 ein 👍. Schlägt der Job fehl, wird es ein 😢, und ebenso, wenn binnen einer Stunde keine Antwort kam, was der Zeitplan alle 15 Minuten findet. Eine Antwort, die danach kommt, macht es trotzdem zum 👍.">
</picture>

Die Jobs des Steuer-Repositorys dauern höchstens 40 Minuten, deshalb wartet der Pager eine Stunde auf die Antwort: Der Zeitplan gibt alle 15 Minuten einem Text, der danach noch wartet, sein 😢, 60 bis 75 Minuten nachdem er ging. Eine Antwort, die später kommt, macht es trotzdem zum 👍, im Thread ihres Textes.

Der Pager liest nur Text. Die Worte unter einem Foto, einer Datei oder einer Sprachnachricht, die Telegram als ihre Bildunterschrift schickt, sind ihr Text, mit derselben Reaktion, während das Bild, die Datei oder die Stimme selbst in Telegram bleibt: Ein Screenshot mit *ist das der Fehler, den sie meinen?* erreicht das Steuer-Repository als diese Worte. Eine ohne Worte bekommt keine Reaktion, aber sofort eine Antwort in ihrem Thread, *Der Pager liest nur Text: Schreib es als Nachricht, oder setz deine Worte unter das Foto oder die Datei.*, und `/help` sagt dasselbe, damit nichts, was der Maintainer schickt, ohne Zeichen bleibt.

Telegram schickt jedes Foto eines Albums als eigene Nachricht, mit den Worten unter nur einem davon, also bekommt ein Album eine Antwort, oder keine, wenn seine Worte weitergegangen sind.

Die Dienstnachricht eines Themas, etwa eines, das der Maintainer geöffnet oder umbenannt hat, bleibt ohne Antwort.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-reply-de.dark.png">
  <img src="images/screenshots/chat-reply-de.png" alt="Das Thema einer Diskussion von paperless-sync in Telegram: ein neuer Kommentar von sam-lee, der sich bedankt und die Antwort markiert hat, mit den Knöpfen Antwort entwerfen, Reagieren und Ignorieren. Der Maintainer schreibt: Was kann ich ihm antworten? Die Antwort des Steuer-Repositorys sagt, dass er sich nur bedankt, und darunter hat die Nachricht der Diskussion den Entwurf einer Antwort, mit den Knöpfen Senden, Bearbeiten, Reagieren und Ignorieren">
</picture>
