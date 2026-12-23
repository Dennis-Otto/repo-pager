# So arbeitet er

Der Pager ist ein Cloudflare Worker mit drei Türen und einem Zeitplan: `/github` für die Ereignisse der GitHub-App, `/telegram` für die Updates des Bots, `/control` für die Antworten des privaten Steuer-Repositorys, und ein Lauf alle 15 Minuten. Jede Anfrage beweist, woher sie kommt, bevor irgendetwas anderes läuft.

In einem Lauf des Zeitplans gehen jeder Schritt und jede Sache eines Schritts für sich: Eine Sache, die Telegram oder GitHub ablehnt oder die ein abbrechendes Netz aufhält, kostet nur sich selbst, steht im Log des Workers und kommt im nächsten Lauf wieder, während die anderen Sachen und die späteren Schritte weiterlaufen, vor allem die gescheiterten Ereignisse.

Es kommen so viele Sachen wieder, wie die Aufrufe eines Laufs erlauben, zehn für jede, und der Rest wartet auf den nächsten Lauf ([Entscheidung 0023](decisions/0023-a-thing-that-fails-in-a-run-of-the-schedule-costs-only-itself.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/how-the-pager-works.de.dark.svg">
  <img src="images/diagrams/how-the-pager-works.de.svg" alt="So arbeitet der Pager: GitHub schickt die Ereignisse der GitHub-App an den Worker auf Cloudflare, signiert mit dem Geheimnis ihres Webhooks. Die Regeln entscheiden, was der Maintainer braucht; alles andere endet dort. Was zählt, wird eine Nachricht in Telegram, die sich an Ort und Stelle ändert, mit Knöpfen. Ein Knopf führt eine Aktion der Positivliste auf GitHub aus, etwa das Mergen eines grünen Releases. Entwürfe, Fixes und freier Text gehen an den Workflow des privaten Steuer-Repositorys, der Claude Code mit dem Abo des Maintainers ausführt und seine Antwort signiert zurückschickt, als Entwurf, Notiz oder Vorschlag, die ein Knopf freigeben muss.">
</picture>

Jeder Teil hat eine eigene Seite. Das hier ist die Kurzfassung, mit dem Weg zum Rest.

## Welche Nachrichten kommen und wann

### Jede Nachricht

Jede Nachricht, die der Pager schickt, wann sie kommt, ob sie benachrichtigt und was zu tun ist. **[Jede Nachricht](messages.de.md#jede-nachricht)**

### Was zählt

Die Regeln nehmen ein Ereignis von GitHub nur, wenn es dich braucht: was andere schreiben, was auf dem Standard-Branch scheitert, ein Release, das bereit ist, und die Sicherheit eines Repositorys. Was du und deine Bots selbst tun, bedeutet nichts. **[Jedes Ereignis und was daraus wird](messages.de.md#was-zählt)**

### Was benachrichtigt und was wartet

Eine Nachricht benachrichtigt, wenn noch etwas zu tun ist, sobald du sie liest. Was meist von selbst endet, etwa ein Fehlschlag, dessen Neustart durchläuft, bekommt erst einen Moment, und eine Ursache benachrichtigt einmal. **[Was wartet und wie lange](messages.de.md#was-benachrichtigt-und-was-wartet)**

### Ruhezeiten

Zwischen zwei Uhrzeiten, die du wählst, kommt jede Nachricht still, und eine Nachricht danach listet, was noch wartet. **[Ruhezeiten](messages.de.md#ruhezeiten)**

### Was lange wartet

Mit `WAITING_DAYS` listet eine Nachricht jeden Montagmorgen, was länger als so viele Tage wartet. **[Was lange wartet](messages.de.md#was-lange-wartet)**

### Texte und Sprachen

Jeder Text kommt aus einem Katalog pro Sprache, Englisch oder Deutsch, und `LANGUAGE` wählt ihn. **[Texte und Sprachen](messages.de.md#texte-und-sprachen)**

## Issues, Pull Requests und Diskussionen

### Eine Diskussion

Eine Diskussion oder ein Kommentar dazu kommt sofort mit dem Entwurf einer Antwort, und ✅ **Senden** postet ihn als App, in dem Thread, auf den er antwortet. **[Eine Diskussion](contributions.de.md#eine-diskussion)**

### Ein Kommentar zu einem Issue oder Pull Request

Ein Kommentar oder ein Review von jemand anderem ändert die Nachricht seiner Sache und benachrichtigt einmal für ein paar schnelle; deine eigene Antwort auf GitHub beendet die Sache. **[Ein Kommentar oder ein Review](contributions.de.md#ein-kommentar-zu-einem-issue-oder-pull-request)**

### Neue Commits, wieder offen und bereit zum Review

Was ein Beitragender ohne ein Wort tut, etwa der Fix nach deinem Review, ist eine Neuigkeit derselben Sache. **[Neue Commits, wieder offen und bereit zum Review](contributions.de.md#neue-commits-wieder-offen-und-bereit-zum-review)**

## Releases, Fehlschläge und Sicherheit

### Wie ein Release erscheint

Ein Release, das auf dich wartet, kommt als eine Nachricht mit seinen Versionshinweisen. 🚀 **Veröffentlichen** startet seine Checks und lässt es gehen, sobald sie grün sind, 🔀 **Mergen** veröffentlicht eines, das schon grün ist, und ✋ **Zurückhalten** nimmt den Druck zurück. **[Wie ein Release erscheint](releases-and-failures.de.md#wie-ein-release-erscheint)**

### Die Versionshinweise in deiner Sprache

Ein Pager auf Deutsch zeigt die Versionshinweise auf Deutsch; GitHub behält sie auf Englisch. **[Die Versionshinweise in deiner Sprache](releases-and-failures.de.md#die-versionshinweise-in-deiner-sprache)**

### Ein Workflow, der auf main scheitert

Eine Nachricht pro Workflow, sobald ein Neustart nicht half, mit dem Job, dem Schritt, dem ersten Fehler und der Änderung, die ihn brachte. Sie wird von selbst ✅. **[Ein Workflow, der scheitert](releases-and-failures.de.md#ein-workflow-der-auf-main-scheitert)**

### Die Bilder einer sichtbaren Änderung

Ändert ein Pull Request von dir, wie etwas aussieht, kommen ein paar der Bilder in den Chat, vorher und nachher. **[Die Bilder](releases-and-failures.de.md#die-bilder-einer-sichtbaren-änderung)**

### Eine vertrauliche Meldung und ein geleaktes Secret

Beides kommt sofort, die Meldung ohne ein Wort von dem, was sie sagt, das Secret nur mit seiner Art und seiner Datei. **[Meldungen und Secrets](releases-and-failures.de.md#eine-vertrauliche-meldung-und-ein-geleaktes-secret)**

## Knöpfe und Befehle

### Die Knöpfe

Jede Sache bietet die Knöpfe, die zu ihrem Zustand passen, aus einer festen Liste, und ein Druck handelt nur, solange die Sache ihn noch bietet. **[Was jeder Knopf tut](buttons.de.md#die-knöpfe)**

### /open im Chat

`/open` listet, was noch auf dich wartet, nach Repository. **[/open](buttons.de.md#open-im-chat)**

### /releases im Chat

`/releases` listet jedes Release, das jetzt erscheinen könnte, jedes mit einem Knopf, der es gehen lässt. **[/releases](buttons.de.md#releases-im-chat)**

### /clear im Chat

`/clear` löscht die Themen von allem, was erledigt ist, nach einer Rückfrage. **[/clear](buttons.de.md#clear-im-chat)**

## Themen und Antworten

### Ein Thema pro Sache

Alles zu einer Sache steht in einem eigenen Thema, dessen Name ✅ bekommt, sobald sie erledigt ist. **[Ein Thema pro Sache](topics.de.md#ein-thema-pro-sache)**

### Der Thread einer Antwort

Die Antwort auf einen Text geht in den Thread, aus dem der Text kam. **[Der Thread einer Antwort](topics.de.md#der-thread-einer-antwort)**

### Die Reaktion auf einen Text

Ein Text an den Bot zeigt, wo er steht: 👀, solange daran gearbeitet wird, 👍, sobald seine Antwort kam, 😢, wenn keine kam. **[Die Reaktion auf einen Text](topics.de.md#die-reaktion-auf-einen-text)**

## Das Steuer-Repository und deine Agenten

### Das Steuer-Repository

Entwürfe, Fixes und Antworten auf freien Text schreibt Claude Code in einem privaten Repository von dir, mit deinem eigenen Abo. Was es zurückschickt, ist signiert und wird nur gezeigt: Eine Aktion braucht immer deinen Druck. **[Der Vertrag zwischen beiden](control-repository.de.md#das-steuer-repository)**

### Fragen und Berichte deiner Agenten

Ein Agent von dir kann dir eine Frage stellen, deren Optionen zu Knöpfen werden, und den Bericht seines Laufs schicken. **[Fragen und Berichte](control-repository.de.md#fragen-und-berichte-deiner-agenten)**

## Wenn etwas kaputtgeht

### Wenn ein Ereignis scheitert

Ein Ereignis, das der Pager nicht bearbeiten konnte, kommt von selbst wieder, drei Versuche insgesamt. **[Wenn ein Ereignis scheitert](when-something-breaks.de.md#wenn-ein-ereignis-scheitert)**

### Wenn der Pager kaputtgeht

Ein toter Pager sagt nichts, also fragt ihn das Steuer-Repository einmal am Tag, wie es ihm geht, und öffnet ein Issue, wenn etwas nicht stimmt. **[Wenn der Pager kaputtgeht](when-something-breaks.de.md#wenn-der-pager-kaputtgeht)**

### Die Tokens, die ablaufen

Drei Wochen bevor ein Token abläuft, kommt eine Erinnerung, und sie schließt sich von selbst, sobald es erneuert ist. **[Die Tokens](when-something-breaks.de.md#die-tokens-die-ablaufen)**

### Was der GitHub-App fehlt

Der Pager vergleicht seine GitHub-App mit dem, was diese Version braucht, und sagt einmal, was fehlt und wie es dazukommt. **[Was der App fehlt](when-something-breaks.de.md#was-der-github-app-fehlt)**

### Eine Einstellung, die fehlt oder falsch ist

Mit einer falschen Einstellung steht der Pager still und sagt im Chat, welche es ist. **[Eine falsche Einstellung](when-something-breaks.de.md#eine-einstellung-die-fehlt-oder-falsch-ist)**

### Der Zustand des Pagers

Was die tägliche Prüfung fragt und was der Pager antwortet. **[Der Zustand](when-something-breaks.de.md#der-zustand-des-pagers)**

### /status im Chat

`/status` sagt sofort, wie es dem Pager geht, eine Zeile für alles, was er braucht. **[/status](when-something-breaks.de.md#status-im-chat)**

## Zustand

Workers KV hält einen Eintrag pro Sache, und nichts Geheimes:

- **Jede Sache:** ihre Art, ihren Zustand, ihr Repository, die ID ihrer Nachricht, wann sie öffnete, und den Thread und den Namen ihres Themas.
- **Ein Beitrag:** den Anfang seines Textes, den Entwurf und ob er der eigene des Maintainers ist; bei einer Diskussion ihre ID und die des Kommentars, auf den ihre Antwort antwortet, und bei einem Issue oder Pull Request die ID des neuesten Kommentars von jemand anderem und die Zeit, zu der zuletzt einer benachrichtigt hat.
- **Ein Release:** die Zeilen seiner Versionshinweise, die die Nachricht zeigt, und ihre Übersetzung.
- **Eine gemeldete Sicherheitslücke:** ihre Kennung, ihren Schweregrad, ihren Tag und den Tag ihrer Erinnerung, nie, was sie sagt.
- **Die Erinnerung an ein Token:** den Tag, an dem es abläuft, und ob sie das gesagt hat. **Die an die GitHub-App:** was der App fehlte, in Worten.
- **Eine ignorierte Sache** behält den Zustand, in dem ✖ Ignorieren sie geschlossen hat, für ↩️ Zurückholen, und **eine geschlossene Sache** verfällt nach 30 Tagen.

Ein Verweis vom Thread eines Themas auf seine Sache, `topic:<thread>`, lässt einen Text im Thema sie finden: ein Schreibvorgang, wenn sich das Thema öffnet, und einer, wenn es umbenannt wird, und er verfällt 30 Tage, nachdem seine Sache erledigt ist. Ein Bericht eines Laufs in seinem Thema ist ein Eintrag der Art `report`, mit seinem Thema und dem Moment, in dem er kam, nie seinem Text und ohne Verknüpfung `topic:`, bis sein Thema geht.

Die Zeit eines „Später“, die eines Jobs des Steuer-Repositorys, solange seine Sache auf die Antwort wartet, der Tag der Erinnerung an eine gemeldete Sicherheitslücke und die Zeit, zu der Telegram die Umbenennung ihres Themas zuerst abgelehnt hat, stehen in den Metadaten ihres Eintrags, sodass der Zeitplan mit einer Liste findet, was fällig ist, was zu lange wartet, woran er erinnert und was er umbenennt, die Zeit, zu der eine Warnung von Secret Scanning behoben wurde, mit ihrer Nummer und sonst nichts, lebt vier Stunden, die Rückfrage einer Bearbeitung lebt einen Tag, und ein Eintrag hält die Texte, die auf ihre Antwort warten, mit der Zeit, zu der jeder ging, und dem Thread, aus dem er kam, sodass der Zeitplan ihn einmal pro Lauf liest und nur schreibt, wenn ein Text kommt oder geht.

Jede Änderung einer Sache ist ein Schreibvorgang, wie es der kostenlose Tarif von Workers KV verlangt. Ein zweites Schreiben desselben Eintrags binnen einer Sekunde, das Workers KV ablehnt, wartet auf seine Sekunde und geht noch einmal. Nichts Geheimes wird gespeichert, und die Logs nennen nur die Antworten der APIs, nie ein Token oder den Text eines Issues.

Workers KV kennt kein Compare-and-Swap, und ein Schreibvorgang zeigt sich an anderen Orten des Netzes erst nach einer Weile. Darum gibt der Worker jede Anfrage, die seine Prüfung von Route und Methode bestanden hat, an ein einziges Durable Object, `Serial` in `src/serial.ts`, das die Änderungen nacheinander ausführt, an einem Ort: Zwei Pflicht-Checks, die im selben Moment scheitern, enden in einer Nachricht mit beiden, und ein zweimal gedrücktes ✅ Senden postet einmal. Das Objekt ist eines mit SQLite, das der kostenlose Tarif von Workers bietet, und sein eigener Speicher hält nur die Notizen des Pagers über sich selbst:

- die Zeit des letzten Laufs des Zeitplans, einmal pro Lauf geschrieben, der bis zu seinem Ende lief, und die letzte Sache, die in einem Lauf scheiterte;
- was der Pager von den Tokens von GitHub weiß, ihre Tage und den kurzen Hash, der sagt, welches `GITHUB_USER_TOKEN` er geprüft hat;
- was die letzten Läufe von den Zustellungen von GitHub gelesen haben, und wann das Nächste fällig ist;
- das letzte Tageslimit, das aufgebraucht war, das Release des Pagers, das noch nicht live ist, das letzte Album von Fotos, das er beantwortet hat, und wie weit der Durchgang durch die alten Themen kam;
- was einen Moment wartet, bevor es benachrichtigt, und welche Workflows scheitern, mit ihrem Repository, ihrer Datei und ihrem Commit;
- wann er das nächste Mal von dem erzählt, was lange wartet;
- welche Releases `/releases` zuletzt gelistet hat;
- wann er die GitHub-App zuletzt mit ihrem Manifest verglichen hat, welche Nachrichten in den Ruhezeiten kamen, und die Nachricht, die von einer falschen Einstellung sprach.

In Workers KV nähme ein Schreibvorgang alle 15 Minuten ein Zehntel seiner 1000 Schreibvorgänge am Tag.
