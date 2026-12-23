# Knöpfe und Befehle

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Was jeder Knopf tut und wann eine Sache ihn bietet, und die Befehle des Chats. `/status`, das sagt, wie es dem Pager geht, steht unter [Wenn etwas kaputtgeht](when-something-breaks.de.md#status-im-chat).

**Auf dieser Seite:** [Die Knöpfe](#die-knöpfe) · [/open im Chat](#open-im-chat) · [/releases im Chat](#releases-im-chat) · [/clear im Chat](#clear-im-chat)

## Die Knöpfe

`src/buttons.ts` ist die Positivliste: Jede Art von Sache bietet diese Knöpfe in diesen Zuständen an, und ein Druck wirkt nur, wenn die Sache, so wie sie zur Zeit des Drucks ist, ihn noch anbietet; nur 🗑 Thema löschen fragt das Thema, in dem es steht.

- **Beitrag**, *new*: ✍️ Antwort entwerfen, 🤖 Assistent nochmal (nur Issues), ⏰ Später, ✖ Ignorieren
- **Beitrag, Diskussion**, mit einem Kommentar von jemand anderem, solange er wartet oder die Sache ohne eine Antwort von dir *done* ist: auch ❤️ Reagieren
- **Beitrag**, *drafting*: ⏰ Später, ✖ Ignorieren
- **Beitrag**, *draft*: ✅ Senden, ✏️ Bearbeiten, ⏰ Später, ✖ Ignorieren
- **Diskussion**, *new*: ✍️ Antwort entwerfen, ✖ Ignorieren, nur wenn ihr Entwurf nicht angefragt werden konnte oder sein Job fehlschlug oder nicht innerhalb der Stunde antwortete
- **Diskussion**, *drafting*: ✖ Ignorieren
- **Diskussion**, *draft*: ✅ Senden, ✏️ Bearbeiten, ✖ Ignorieren
- **Beitrag, Diskussion**, *sent, done*: 🗑 Thema löschen
- **Alarm**, *open*: 🔁 Neu starten (wo ein Eintrag einen Lauf nennt), 🛠 Fix starten (außer wenn Claude keinen Eintrag beheben kann), ⏰ Später, ✖ Ignorieren
- **Sicherheit**, *open*: 🛠 Fix starten (außer wenn jeder Eintrag ein Secret ist), ⏰ Später, ✖ Ignorieren
- **Alarm, Sicherheit**, *fixing*: ⏰ Später, ✖ Ignorieren; was neu scheitert, nachdem der Fix geantwortet hat, bringt die Knöpfe von *open* zurück
- **Gemeldete Sicherheitslücke**, *open*: ⏰ Später, ✖ Ignorieren
- **Workflow**, *failing*: 🔁 Neu starten, 🛠 Fix starten, ✖ Ignorieren
- **Workflow**, *rerunning, fixing*: ✖ Ignorieren
- **Release**, *ready*: 🔀 Mergen, ⏰ Später, ✖ Ignorieren
- **Release**, *waits*: 🚀 Veröffentlichen, ⏰ Später, ✖ Ignorieren
- **Release**, *wanted*: ✋ Zurückhalten
- **Release**, *stopped*: 🔁 Neu starten, 🛠 Fix starten, ⏰ Später, ✖ Ignorieren; ohne einen gescheiterten Check: ✋ Zurückhalten, ⏰ Später, ✖ Ignorieren
- **Release**, *fixing*: ⏰ Später, ✖ Ignorieren
- **Bilder**, *open*: ✖ Ignorieren
- **Erinnerung**, *open*: ✅ Erneuert, ⏰ Später
- **Frage eines Agenten**, *open*: Ein Knopf pro Option (kein ⏰ Später, kein ✖ Ignorieren)
- **Jede Sache, die ✖ Ignorieren bietet**, *ignored*: ↩️ Zurückholen, 🗑 Thema löschen
- **Jede Sache, die erledigt ist: geschlossen, ein gemergtes Release, eine erneuerte Erinnerung, eine beantwortete Frage**, *done*: 🗑 Thema löschen
- **[Bericht eines Laufs](control-repository.de.md#fragen-und-berichte-deiner-agenten) in seinem Thema**, *von Anfang an done*: 🗑 Thema löschen

Eine Sache, die ⏰ Später beiseitegelegt hat, bietet bis zu ihrer Rückkehr zwei weitere Knöpfe an, ⏰ Morgen früh und ⏰ In einer Woche.

Ein neuer Kommentar von jemand anderem öffnet einen Beitrag, der *sent* oder *done* ist, wieder: ein Issue oder einen Pull Request mit den Knöpfen von *new*, eine Diskussion gleich mit ihrem Entwurf (*drafting*). Zwei Arten von Einträgen eines Alarms kann Claude nicht beheben: ein scheiterndes Ereignis von GitHub und das Hochladen der Social Preview.

- **🔀 Mergen** fragt GitHub erneut nach dem Pull Request und merged ihn per Squash nur an dem Stand, den die Nachricht zeigte, solange er noch clean ist; ein geändertes Release wartet wieder auf seine Checks. Solange GitHub prüft, ob er sich mergen lässt, wartet der Druck ein paar Sekunden und fragt erneut, und einer, der sich nicht mergen lässt, sagt, warum: ein Check, der nicht grün ist, ein Branch, der zurückliegt, oder ein Konflikt.
- **🚀 Veröffentlichen** und **✋ Zurückhalten** lassen ein Release gehen, dessen Checks warten, und nehmen es zurück ([Wie ein Release erscheint](releases-and-failures.de.md#wie-ein-release-erscheint)). Der Knopf nennt die Version, die seine Nachricht zeigte, sodass ein alter nie eine andere veröffentlicht. Ein zweiter Druck und einer, nachdem jemand anders es gemergt hat, ändern nichts und sagen, was aus dem Release wurde.
- **✅ Senden** postet den Entwurf, dessen Version sein Knopf trägt, genau so, wie die Nachricht ihn zeigte, im Namen des Maintainers, und in einer Diskussion als App; ein älterer Knopf derselben Sache lehnt ab. Die Antwort auf einen Kommentar im Code eines Pull Requests geht in den Thread dieses Kommentars, wo sein Autor sie sucht, oder an den Pull Request, wenn dieser Thread keine nimmt. **✏️ Bearbeiten** bittet um den neuen Text als Antwort auf seine Rückfrage und zeigt ihn als nächsten Entwurf, der von da an der eigene des Maintainers ist: Kein Entwurf des Steuer-Repositorys ersetzt ihn, auch nicht der eines Jobs, der noch läuft. Jede Rückfrage wartet einen Tag auf ihre Antwort, unabhängig von den anderen, also können Rückfragen mehrerer Entwürfe, oder zwei eines Entwurfs, zugleich warten, und eine Antwort auf jede von ihnen wird der Entwurf ihrer eigenen Sache, nie eine Frage an das Steuer-Repository.
- **❤️ Reagieren** setzt ein ❤️ an den Kommentar, den die Nachricht zeigt, in deinem Namen, oder in einer Diskussion als App, wie ✅ Senden postet. Mehr Antwort braucht ein Dank nicht, also ist die Sache damit erledigt ([Entscheidung 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)). Sein Knopf nennt den Kommentar, sodass ein ❤️ nie an einem neueren landet, den die Nachricht nicht zeigte.
- **🤖 Assistent nochmal** startet den Workflow `issue-assistant.yml` des Repositorys auf dem Issue mit `override`, im Namen des Maintainers. Ein Repository, dessen Issue-Assistent den Override noch nicht kennt, antwortet mit 422, und der Knopf sagt das; ein Repository ohne den Workflow des Issue-Assistenten, oder eines, das `GITHUB_USER_TOKEN` nicht sieht, antwortet mit 404, und der Knopf sagt, dass es keinen Issue-Assistenten hat und nichts gestartet wurde. Nur ein Repository mit dem Issue-Assistenten von [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint) hat den Workflow, wie [Was ein beobachtetes Repository braucht](setup.de.md#was-ein-beobachtetes-repository-braucht) zeigt.
- **🔁 Neu starten** liest jeden Lauf, den die Einträge nennen, mit einem Token der App für `actions: read`, und startet seine gescheiterten Jobs erneut, wie *Re-run failed jobs* auf GitHub, mit einem Token für `actions: write`.
    - Ein Lauf, der noch läuft oder dessen neuerer Versuch läuft, und einer, der bei einem neuen Versuch schon grün wurde, bleiben, wie sie sind, und der Knopf sagt das; die Nachricht eines Workflows, dessen Lauf grün wurde, wird damit ✅.
    - Die Einträge eines Laufs, der erneut läuft, zeigen *🔁 läuft erneut …* in der Nachricht, die sich an Ort und Stelle ändert, bis der Lauf wieder scheitert oder grün wird: Ein Erfolg schließt das Issue des Bot-Health-Bots oder beendet den Fehlschlag des Releases, was den Eintrag herausnimmt, und der letzte macht den Alarm ✅.
    - Der Knopf kostet keinen Lauf von Claude, daher steht er vorn, für einen kurzen Ausfall von GitHub, etwa einen Download, der mit 504 antwortete.
    - In der Nachricht eines [Workflows](releases-and-failures.de.md#ein-workflow-der-auf-main-scheitert) startet er die gescheiterten Jobs des neuesten gescheiterten Laufs erneut, nach demselben Blick, und die Nachricht sagt *🔁 Die gescheiterten Jobs laufen erneut …*, bis der Lauf wieder scheitert, was sie ändert, grün wird, was sie ✅ macht, oder abgebrochen wird, von Hand oder von der Concurrency-Gruppe seines Workflows, was 🔁 Neu starten mit dem Hinweis *⏹ Der erneute Lauf wurde abgebrochen.* zurückbringt.
- **✍️ Antwort entwerfen** und **🛠 Fix starten** schicken die Sache an das Steuer-Repository, dessen Antwort wie unten beschrieben zurückkommt.
    - Jeder ist ein Lauf von Claude mit dem Abo des Maintainers, der auf dessen Wochenlimit zählt, und die Antwort nennt sein Modell, seinen Aufwand und seine Tokens; ein Fix, der in den Logs einen Ausfall von GitHub oder eines Downloads findet, etwa eine 504, eine Zeitüberschreitung oder `error connecting to api.github.com`, ändert nichts und schlägt 🔁 **Neu starten** mit einem Knopf ✅ **Bestätigen** vor; ein Job, der fehlschlägt, bringt seinen Knopf zurück, und ebenso ein Job, der binnen einer Stunde keine Antwort schickte: Der Zeitplan gibt seiner Sache die Knöpfe einmal zurück, als neue Nachricht mit der Notiz *⌛ Innerhalb der Stunde kam keine Antwort*.
- **Ein Knopf pro Option** beantwortet die [Frage eines Agenten](control-repository.de.md#fragen-und-berichte-deiner-agenten) und speichert die Antwort; ein Text in ihrem Thema beantwortet sie in den eigenen Worten des Maintainers.
- **⏰ Später** bringt die Sache nach `LATER_HOURS` als neue Nachricht zurück, außer sie endet vorher: Eine Sache, die GitHub inzwischen beendet, etwa ein dort geschlossenes Issue, ein Alarm, dessen letzter Eintrag grün wurde, oder ein auf GitHub gemergtes Release, vergisst ihr Später, sodass ihre Nachricht keine Rückkehr verspricht und nichts zurückkommt; ein Release, das ein Update wieder bereit macht, behält es. Bis dahin sagt die Nachricht, wann sie zurückkommt, in der Zeitzone von `TIME_ZONE`: *⏰ Zurück am 04.11.2026 um 12:00 UTC.*
    - Nach dem Druck bietet es unter den Knöpfen andere Zeitpunkte an ([Entscheidung 0356](decisions/0356-later-offers-other-moments-once-pressed-and-clear-asks-first.md)): ⏰ **Morgen früh**, der nächste Morgen, also das Ende deiner [Ruhezeiten](messages.de.md#ruhezeiten), falls sie zwischen 4:00 und 12:00 enden, sonst 8:00, und ⏰ **In einer Woche**, dieser Morgen eine Woche später. In der Nacht ist es der Morgen, der bevorsteht, und in den drei Stunden vor einem der nächste. ⏰ Später selbst bringt seine Stunden zurück.
- **✖ Ignorieren** schließt sie, und ein ignorierter Workflow bleibt still, bis ein Lauf von ihm grün wird.
- **↩️ Zurückholen** ist der Knopf einer ignorierten Sache, neben 🗑 Thema löschen, für einen Druck auf ✖ Ignorieren, der danebenging, oder ein Issue, das sich doch als wichtig erweist ([Entscheidung 0028](decisions/0028-an-ignored-thing-comes-back-with-a-button.md)).
    - Er öffnet die Sache wieder, an Ort und Stelle, in dem Zustand, in dem ✖ Ignorieren sie geschlossen hat, mit ihren Knöpfen, einem Thema ohne ✅ und einem Eintrag, der nicht mehr verfällt.
    - Eine Sache, die auf einen Job des Steuer-Repositorys oder einen Neustart wartete, kommt mit dem Knopf zurück, der einen startet, ✍️ Antwort entwerfen, 🛠 Fix starten oder 🔁 Neu starten, denn eine ignorierte Sache nimmt keine Antwort eines Jobs an; ein Entwurf, den ein Job doch noch schickt, wird gezeigt.
    - Was GitHub tat, während sie ignoriert war, etwa ein Kommentar, hat der Pager nicht verfolgt: Das nächste Ereignis der Sache zeigt es, und die Nachricht verlinkt auf GitHub.
    - Nur das Ende eines Issues, eines Pull Requests oder einer Diskussion, etwa ihr Schließen, ihr Merge oder eine Antwort des Maintainers dort, merkt sich die ignorierte Sache, ohne ein Wort im Chat, sodass ↩️ Zurückholen sie erledigt zurückbringt, mit dem Grund, und nicht als offene Sache, die kein Ereignis je beenden würde.
    - Eine Sache, die ignoriert wurde, bevor es diesen Knopf gab, zeigt ihn nur, wenn ihre Nachricht neu geschrieben wird; sie kommt dann in ihrem offenen Zustand zurück, etwa *new* bei einem Beitrag.
- **🗑 Thema löschen** ist der Knopf einer Sache, die in einem eigenen Thema erledigt ist, und einer ignorierten: Er löscht das Thema mit jeder seiner Nachrichten auf einen Druck, mit `deleteForumTopic`, was Telegram in jedem Alter tut, und der Druck bekommt seine Antwort, *Thema gelöscht.*
    - Er löscht das Thema, in dem du ihn drückst, was immer seitdem aus seiner Sache wurde ([Entscheidung 0355](decisions/0355-the-button-of-a-topic-deletes-that-topic.md)): das eines Release, dessen nächste Version schon ein eigenes Thema hat, oder das einer Sache, die der Pager nach 30 Tagen vergessen hat. Nur das Thema einer Sache, die wieder offen ist, bleibt, und der Druck sagt es.
    - Die Sache vergisst ihr Thema: Sie zeigt nichts mehr, solange sie erledigt bleibt, und öffnet sie sich wieder, wie ein Issue mit einem neuen Kommentar von jemand anderem, öffnet ihre nächste Nachricht ein neues Thema.
    - Ein Thema, das schon weg ist, etwa eines, das von Hand gelöscht wurde, ist kein Fehler; lehnt Telegram ab, etwa mit einem 429, das lange warten lässt, bleibt das Thema, und der Druck sagt es. Ohne Themen hat eine erledigte Sache keinen Knopf.
    - Das Thema eines Berichts eines Laufs hat ihn auch, und sein Druck löscht mit dem Thema den kleinen Eintrag des Berichts. Wo die Instanz `DONE_TOPIC_HOURS` setzt, löscht der Zeitplan die Themen erledigter Sachen und der Berichte von selbst, wie [Ein Thema pro Sache](topics.de.md#ein-thema-pro-sache) sagt.
- **⬇️ Zeigen** ist der Knopf eines Hinweises unter der Nachricht einer Sache, etwa *🚨 Neu in diesem Alarm* oder *💬 hubot hat kommentiert*, nie der Nachricht der Sache selbst ([Entscheidung 0034](decisions/0034-a-notice-answers-its-thing-and-brings-its-message-back-with-a-button.md)).
    - Jeder Hinweis antwortet auf diese Nachricht, im Thema wie in der Hauptansicht, sodass ein Tipp auf das Zitat zu ihr führt; liegt sie weit oben, hast du sie nur bei dir gelöscht, was der Bot nicht sieht, oder steht sie in einem Thema, das die Sache verlassen hat, sendet ⬇️ Zeigen sie neu ans Ende des Themas der Sache, leise, mit allen ihren Knöpfen, und antwortet *⬇️ Neu gesendet.*
    - Die Sache behält ihren Zustand, auch ein ⏰ Später, ihre alte Nachricht geht, und der Hinweis verliert seinen Knopf. Bei einer Sache, die erledigt, ignoriert oder deren Thema mit 🗑 Thema löschen gegangen ist, wird der Druck abgelehnt, sagt das und sendet nichts.
- **Eine neue Nachricht einer Sache ersetzt ihre alte.** Sendet ⏰ Später, ⬇️ Zeigen, eine Erinnerung oder ein beendeter Job die Nachricht einer Sache neu, wird die alte gelöscht, und weil Telegram keine Nachricht löscht, die älter als 48 Stunden ist, wird eine ältere auf die Sache, wie sie ist, ohne Knöpfe geändert: Nie bieten zwei Nachrichten einer Sache Knöpfe an.
- **Hat GitHub gehandelt,** behält der Pager das, was immer Telegram antwortet. Ein Knopf, der gemergt, gepostet, einen Lauf von Claude, einen Neustart oder den Issue-Assistenten gestartet oder die Antwort auf eine Frage gespeichert hat, behält den neuen Zustand seiner Sache auch dann, wenn Telegram die Änderung der Nachricht ablehnt, etwa bei einem Ausfall oder mit einem 429, das lange warten lässt: Der Druck bekommt trotzdem seine Antwort, ein zweiter Druck auf einen Knopf, den die alte Nachricht noch zeigt, wird abgelehnt, statt auf GitHub zweimal zu handeln, und bringt die Nachricht auf den neuesten Stand, wie auch die nächste Änderung der Sache.
- **Ein abgelehnter Druck sagt, wie es um die Sache steht,** etwa *Nichts getan, denn die Sache ist inzwischen weiter: ✅ Wieder grün.*, und ihre Nachricht hat danach die Knöpfe, die etwas tun. Eine ältere Nachricht verliert ihre Knöpfe, bis auf 🗑 Thema löschen. Ein Druck bei einer Sache, die seit mehr als 30 Tagen erledigt ist, sagt, dass der Pager sie vergessen hat.
- **Jeder Druck bekommt eine Antwort.** Ein Druck, dessen Behandlung unerwartet scheitert, etwa wenn Telegram die Änderung der Nachricht ablehnt, bevor GitHub gefragt wurde, Workers KV versagt oder GitHub nicht erreichbar ist, bekommt den Hinweis *😢 Der Pager ist an diesem Druck gescheitert, und ob er gehandelt hat, ist unklar*, statt eines Knopfs, der lädt, bis Telegram aufgibt; sieh dir die Sache auf GitHub an, dann drück noch einmal.
    - Der Fehler geht wie bisher ins Log des Workers.
    - Ein Druck, auf den GitHub vor der Frist seines Aufrufs keine Antwort gibt, bekommt ebenso *⏳ GitHub hat nicht rechtzeitig geantwortet, und ob es gehandelt hat, ist unklar*, und ebenso eine geschriebene Antwort auf die Frage eines Agenten oder die Bitte um einen Entwurf, auf die GitHub keine Antwort gibt: Keine von ihnen sagt, dass GitHub sie abgelehnt hat, denn sie kann angekommen sein.
    - Ein Druck, der so lange wartete, etwa hinter einem Lauf des Zeitplans, dass Telegram keine Antwort mehr darauf annimmt, zeigt in der Nachricht seiner Sache, was er tat, und sagt in einer eigenen Nachricht, warum er nichts tat.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-later-de.dark.png">
  <img src="images/screenshots/chat-later-de.png" alt="Die Nachricht eines neuen Issues in seinem Thema, und dieselbe Nachricht nach einem Druck auf Später: Sie sagt Zurück am 04.11.2026 um 12:32 UTC, und unter den Knöpfen Antwort entwerfen, Assistent nochmal, Später und Ignorieren hat sie zwei weitere, Morgen früh und In einer Woche">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-alarm-de.dark.png">
  <img src="images/screenshots/chat-alarm-de.png" alt="Eine Nachricht von Repo Pager in Telegram, im Thema 🚨 repo-blueprint braucht dich: Dennis-Otto/repo-blueprint braucht dich, weil das Release scheitert, im Job build beim Schritt Scan the package, mit seinem ersten Fehler als Zitat und der Änderung, seit der es scheitert, und weil Socket Security auf main scheitert, mit den Knöpfen Neu starten und Fix starten, Später und Ignorieren">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-fix-de.dark.png">
  <img src="images/screenshots/chat-fix-de.png" alt="Das Thema 🚨 repo-blueprint braucht dich in Telegram: die Nachricht des Alarms mit den Knöpfen Neu starten und Fix starten, Später und Ignorieren, und zwölf Minuten nach Fix starten eine neue Nachricht des Alarms, die sagt, dass das Steuer-Repository an einem Fix arbeitet, mit der Notiz des Fixes: Die Lock-Datei pinnte tar 6.2.0, das Socket Security meldet, der Fix hebt es auf 7.4.3, und dem Link zu seinem Pull Request Dennis-Otto/repo-blueprint/pull/482, darunter Modell, Aufwand und Tokens des Laufs, mit den Knöpfen Später und Ignorieren">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-rerun-of-a-run.de.dark.svg">
  <img src="images/diagrams/the-rerun-of-a-run.de.svg" alt="Der Neustart eines gescheiterten Laufs: Eine Nachricht nennt einen Lauf von GitHub Actions, der auf main scheiterte: den eines Workflows oder einen Eintrag im Alarm, etwa ein Release. Der Maintainer drückt Neu starten, und der Pager liest den Lauf. Solange er noch läuft oder wenn er bei einem neuen Versuch schon grün wurde, sagt der Knopf das, und nichts startet. Sonst laufen seine gescheiterten Jobs erneut, und die Nachricht sagt das. Scheitern sie wieder, zeigt die Nachricht den Fehlschlag, und Neu starten kann sie noch einmal starten. Werden sie grün, wird der Workflow grün, oder der Eintrag verschwindet, und der letzte macht den Alarm grün.">
</picture>

## /open im Chat

Die Themen des Chats sind seine Übersicht, und eine erledigte oder ignorierte Sache behält ihr Thema ([Entscheidung 0005](decisions/0005-one-topic-per-thing-kept-when-done.md)), also hieße die Frage *Was braucht mich noch?* nach ein paar Tagen weg, sie durchzuscrollen und ✅ von offen mit dem Auge zu unterscheiden. `/open` beantwortet sie in einer Nachricht, aus `src/open.ts`: eine Zeile pro Sache, die offen ist und noch einen Knopf bietet, nach Repository gruppiert, jede mit dem Namen ihres Themas und auf ihre Seite auf GitHub verlinkt, und *⏰ zurück am …* bei einer, die ⏰ Später beiseitegelegt hat.

Eine Sache, die keinen Knopf bietet, etwa ein Workflow, dessen Neustart durch *After the checks* noch grün werden kann, oder ein Release, das gerade gemergt wird, wartet auf GitHub, nicht auf den Maintainer, und bleibt draußen, wie erledigte und ignorierte Sachen. Ist nichts offen, sagt sie das in einer Zeile, und eine Liste, die für eine Nachricht zu lang ist, zählt den Rest in ihrer letzten Zeile.

Sie kostet eine Liste von Workers KV, die jeden geschlossenen Eintrag an seiner Zeit des Verfalls auslässt, und einen Lesevorgang pro offener Sache, was ein Befehl des Maintainers selten genug für den kostenlosen Tarif verlangt. Sie handelt auf nichts und schickt dem Steuer-Repository nichts, und ihre Antwort geht in den Thread, aus dem die Frage kam: Wie `/status` ist sie die Antwort auf eine Frage, keine Nachricht, dass alles gut ist.

## /releases im Chat

Von einem Release, das von selbst erscheint, etwa mit dem täglichen Lauf des Release-Bots des Blueprints, sagt der Pager nichts, und eines, das auf dich wartet, zeigt er erst eine halbe Stunde, nachdem er es zuerst sah. `/releases` ist für das eine, das du jetzt willst: Es listet jeden offenen Release-Pull-Request der Repositorys, die der Pager bedient, mit einem Knopf für jeden (`src/release-list.ts`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-releases-de.dark.png">
  <img src="images/screenshots/chat-releases-de.png" alt="Die Antwort von Repo Pager auf /releases: Offene Releases: 3. issue-assistant 2.3.0 ist unterwegs, paperless-sync 1.7.0 wartet auf dich, und repo-blueprint 1.30.0 ist grün, mit inkompatiblen Änderungen. Darunter, dass der Knopf ein Release veröffentlicht, sobald seine Checks grün sind, und sie startet, wenn sie warten, und je ein Knopf für paperless-sync 1.7.0 und repo-blueprint 1.30.0">
</picture>

- **Was eine Zeile sagt:** 🕐 seine Checks warten auf dein Wort, ✅ es ist grün, ⏳ seine Checks sind noch nicht grün, 🚀 es ist unterwegs, oder ⛔ ein Check hält es auf. *⚠️ inkompatible Änderungen* steht neben einem Release, das welche hat, und der Name jedes Releases führt zu seinem Pull Request.
- **🚀 mit dem Namen eines Releases** lässt es gehen, wie 🚀 **Veröffentlichen** seiner eigenen Nachricht ([Wie ein Release erscheint](releases-and-failures.de.md#wie-ein-release-erscheint)): Seine Checks laufen, wenn sie warten, und es erscheint, sobald sie grün sind; eines, das schon grün ist, wird sofort gemergt. Die Liste sagt dann, dass es unterwegs ist, und das Release bekommt seine Nachricht und sein Thema, still, mit ✋ **Zurückhalten** für einen Druck, der danebenging.
- **Ohne Knopf** sind ein Release, das unterwegs ist, und eines, das ein Check aufhält: Dessen eigene Nachricht hat 🔁 **Neu starten** und 🛠 **Fix starten**.
- **Ein Knopf nennt die Version, die die Liste zeigte.** Hat ein Merge seither eine andere daraus gemacht, veröffentlicht der Druck nichts und sagt das.

Es kostet eine Suche von GitHub für jedes Konto, das der Pager bedient, und einen Lesezugriff auf Workers KV für jedes Release. Es listet bis zu 20 und verweist auf den Rest.

## /clear im Chat

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-clear-de.dark.png">
  <img src="images/screenshots/chat-clear-de.png" alt="Die Antwort von Repo Pager auf /clear: Erledigte Sachen, die noch ein Thema haben: 9, die Frage, ob ihre Themen mit jeder Nachricht darin gelöscht werden sollen, dass die ignorierter Sachen mitgehen und bleibt, was noch wartet, und ein Knopf, Löschen">
</picture>

🗑 Thema löschen nimmt ein Thema, also heißt die Liste der Themen nach einem Tag voller Releases oder ein paar Tagen weg ebenso viele Drücke. `/clear` antwortet, wie viele erledigte Sachen noch ein Thema haben, mit einem Knopf, 🗑 **Löschen**, dessen Druck diese Themen mit jeder Nachricht löscht, wie 🗑 es tut (`src/clear.ts`, [Entscheidung 0356](decisions/0356-later-offers-other-moments-once-pressed-and-clear-asks-first.md)).

- **Es fragt zuerst,** denn das Menü von Telegram schickt einen Befehl schon beim Antippen, und ein Thema, das weg ist, kommt nicht wieder.
- **Es nimmt** die Themen erledigter und ignorierter Sachen und die der früheren Versionen eines Release, das am längsten Erledigte zuerst. Eine Sache, die noch auf dich wartet, behält ihr Thema, auch eine, die ⏰ Später beiseitegelegt hat, und ebenso eine, die seit der Frage wieder offen ist.
- **Höchstens 20 Themen pro Druck:** Die Nachricht sagt dann, wie viele gingen, und hat den Knopf wieder, solange welche übrig sind. Lehnt Telegram ab, etwa nach vielen Aufrufen auf einmal, endet der Durchgang dort und behält den Rest.

Es kostet je eine Auflistung von Workers KV für die Frage und für den Druck, und ein Lesen und ein Schreiben pro Sache. Wo `DONE_TOPIC_HOURS` gesetzt ist, nimmt der Zeitplan die Themen von selbst, und `/clear` nur früher.

Das Menü von Telegram hat `/open`, `/releases`, `/clear`, `/status` und `/help`, in der Sprache des Pagers: Der Zeitplan registriert sie einmal für jede Liste, nur für deinen Chat (`src/commands.ts`).
