# Welche Nachrichten kommen und wann

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Was der Pager dir sagt und was er für sich behält: die Ereignisse von GitHub, die zählen, welche Nachrichten benachrichtigen und wann sie kommen.

**Auf dieser Seite:** [Jede Nachricht](#jede-nachricht) · [Was zählt](#was-zählt) · [Was benachrichtigt und was wartet](#was-benachrichtigt-und-was-wartet) · [Ruhezeiten](#ruhezeiten) · [Was lange wartet](#was-lange-wartet) · [Texte und Sprachen](#texte-und-sprachen)

## Jede Nachricht

🔔 benachrichtigt dich, 🔕 kommt still. In deinen [Ruhezeiten](#ruhezeiten) kommt alles still. Jede Sache hat eine Nachricht, die sich mit ihr an Ort und Stelle ändert; das benachrichtigt nie, außer wo es hier steht.

**Was andere schreiben:**

- 🔔 **🙋 Neues Issue, Neuer Pull Request, 💬 Neue Diskussion**
    - *Wann:* Jemand, der weder du noch ein Bot ist, öffnet etwas davon
    - *Zu tun:* ✍️ Antwort entwerfen oder ✖ Ignorieren; der Entwurf für eine Diskussion kommt von selbst
- 🔔 **💬 Neuer Kommentar, Neues Review**
    - *Wann:* Jemand anderes kommentiert etwas davon oder reviewt es, und es wartet noch auf nichts
    - *Zu tun:* ✍️ Antwort entwerfen, oder ❤️ Reagieren, wenn es nur ein Dank ist
- 🔔 **💬 … hat kommentiert, … hat ein Review geschrieben, 🔁 … hat neue Commits gepusht, 🔓 … hat wieder geöffnet, 👀 … hat ihn zum Review freigegeben**
    - *Wann:* dasselbe bei einer Sache, die im Chat schon offen ist; ein paar binnen zehn Minuten benachrichtigen einmal
    - *Zu tun:* ⬇️ Zeigen bringt die Nachricht mit ihren Knöpfen ans Ende des Themas
- 🔔 **Der Entwurf einer Antwort,** in der Nachricht der Sache
    - *Wann:* Das Steuer-Repository hat ihn geschrieben
    - *Zu tun:* ✅ Senden oder ✏️ Bearbeiten
    - Neben einem Text, den du selbst geschrieben hast, kommt er als **🤖 Ein weiterer Entwurf kam**, nur zum Lesen

**Deine Repositorys:**

- 🔔 **🔴 … scheitert auf main**
    - *Wann:* Ein Workflow scheitert auf dem Standard-Branch, und ein Neustart half nicht
    - *Zu tun:* 🔁 Neu starten bei einem Ausfall, 🛠 Fix starten beim Rest; sie wird von selbst ✅
    - 🔕, wenn ein anderer Fehlschlag desselben Pushs oder derselbe Workflow anderswo schon benachrichtigt hat
- 🔔 **🚨 … braucht dich**
    - *Wann:* Ein Release scheitert, ein Bot des Repositorys, ein Check, den die Regeln verlangen, oder ein Ereignis, das der Pager nicht bearbeiten konnte
    - *Zu tun:* 🔁 Neu starten oder 🛠 Fix starten; die Zeile eines Eintrags führt hin
    - Ein weiterer benachrichtigt als **🚨 Neu in diesem Alarm**, einmal in zehn Minuten
- 🔔 **📦 Release …**
    - *Wann:* Ein Release wartet auf dich: grün, oder mit Checks, die laufen, sobald du es willst
    - *Zu tun:* 🔀 Mergen oder 🚀 Veröffentlichen; **⚠️ Inkompatible Änderungen** steht über seinen Versionshinweisen, wenn es welche hat
- 🔔 **⛔ Release … hängt fest**
    - *Wann:* Ein Release, das erscheinen soll, kann es nicht: Ein Check scheiterte, oder es ist nach sechs Stunden noch offen
    - *Zu tun:* 🔁 Neu starten oder 🛠 Fix starten
- 🔕 **🎉 Release … ist erschienen**
    - *Wann:* Ein Release, das du gehen ließest, wurde veröffentlicht
- 🔔 **🖼 … Bilder sehen anders aus**
    - *Wann:* Die visuelle Prüfung eines Pull Requests von dir oder von einem Bot zeigt eine Änderung, die das Auge sieht
    - *Zu tun:* hinsehen; ✖ Ignorieren stoppt seine Bilder
    - 🔕, wenn er sich von selbst mergt, und als **Bilder weichen ab, was niemand sieht** oder **Jedes Bild sieht wieder so aus wie committet**

**Sicherheit:**

- 🔔 **🛡 Sicherheit in …**
    - *Wann:* Code Scanning findet etwas Hohes oder Kritisches, oder Secret Scanning ein Secret
    - *Zu tun:* ein Secret zuallererst dort widerrufen, wo es ausgestellt wurde; 🛠 Fix starten für den Code
    - Eine weitere benachrichtigt als **🛡 Neu in dieser Sicherheitsmeldung**, einmal in zehn Minuten
- 🔔 **🔐 Sicherheitslücke gemeldet in …**
    - *Wann:* Jemand meldet vertraulich eine Sicherheitslücke, und noch einmal am Tag, bevor du den Eingang bestätigen wolltest
    - *Zu tun:* auf GitHub antworten, wo bleibt, was sie sagt

**Deine Agenten und deine Texte:**

- 🔔 **🤔 Eine Entscheidung für dich**
    - *Wann:* Ein Agent von dir fragt
    - *Zu tun:* eine Option drücken, oder deine Antwort ins Thema schreiben
- 🔔 **🧾 Der Bericht eines Laufs**
    - *Wann:* Ein Agent von dir hat seinen Lauf beendet
- 🔔 **🤖 Die Antwort auf deinen Text,** mit ✅ Bestätigen, wenn sie eine Aktion vorschlägt
- 🔕 **⏳ GitHub hat noch keinen freien Runner**
    - *Wann:* Deine Frage wartet länger als zwei Minuten; sie geht, sobald die Antwort kommt
- 🔔 **Was dein Knopf startete, sobald es endete:** die Sache noch einmal, mit ihrer Notiz, etwa dem Pull Request eines Fixes, warum es keinen gibt, oder *⌛ Innerhalb der Stunde kam keine Antwort*

**Der Pager selbst:**

- 🔔 **🔔 Das Token … läuft ab**
    - *Wann:* drei Wochen vor seinem Tag, und am Tag selbst, wenn es nicht erneuert wurde
    - *Zu tun:* Die Schritte stehen in der Nachricht; sie schließt sich von selbst oder mit ✅ Erneuert
- 🔔 **🔔 GitHub hält etwas vom Pager fern**
    - *Wann:* Der GitHub-App fehlt eine Berechtigung oder ein Ereignis, das diese Version nutzt
    - *Zu tun:* Die Schritte stehen in der Nachricht; ✅ Erledigt hält sie still, bis etwas anderes fehlt
- 🔔 **🌅 Kam in deinen Ruhezeiten und wartet noch auf dich**
    - *Wann:* Die Ruhezeiten sind vorbei
- 🔔 **📅 Wartet seit mehr als … Tagen auf dich**
    - *Wann:* am Montagmorgen, mit [`WAITING_DAYS`](#was-lange-wartet)
- 🔔 **⚠️ Version … des Pagers ist nicht live**
    - *Wann:* Ihr Release wurde binnen einer halben Stunde nicht bereitgestellt, einmal gesagt
- 🔔 **🪫 Ein Tageslimit von Cloudflare ist aufgebraucht**
    - *Wann:* einmal an diesem Tag; zu tun ist nichts
- 🔔 **🛑 Der Pager steht still: Eine Einstellung fehlt oder ist falsch**
    - *Wann:* nach einem Deploy mit einer Einstellung, die er nicht nehmen kann
    - *Zu tun:* Die Nachricht nennt die Einstellung und was sie nimmt

**Nur wenn du fragst:** 📋 Was auf dich wartet (`/open`), 📦 Offene Releases (`/releases`), 🧹 Erledigte Sachen, die noch ein Thema haben (`/clear`), 🩺 Der Stand deines Pagers (`/status`) und 👋 Das ist dein Pager (`/help`).

**Nie:** dass alles gut ist, zum zweiten Mal, was du beantwortet hast, und was ein Bot oder du selbst getan habt.

## Was zählt

`src/rules.ts` ist die eine Stelle, die entscheidet; ihre Tests gehen jede Regel durch. Der Pager bedient die Repositorys des Maintainers, `MAINTAINER_LOGIN`, und der weiteren Besitzer, die `OWNERS` nennt, etwa einer Organisation; ein Ereignis aus einem Repository eines anderen Besitzers oder einer Art, die hier nicht steht, endet ohne Nachricht. Wer als der Maintainer gilt, bleibt `MAINTAINER_LOGIN`, auch in den Repositorys von `OWNERS`.

Das Ende eines Laufs von GitHub Actions kommt als Ende seiner Check-Suite, `check_suite` completed, die GitHub einmal pro Lauf sendet, wo die Ereignisse des Laufs selbst und seiner Jobs mehrmals kommen. Der Worker beantwortet eine Suite, die nichts bedeuten kann, sofort, etwa einen Lauf, der seine Jobs übersprungen hat; für die anderen liest der Pager den Lauf der Suite, und die Ereignisse unten, die *Ein Lauf endete* sagen, richten sich nach diesem Lauf ([Kosten](costs.de.md)).

- **`issues` opened, `pull_request` opened**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer (`MAINTAINER_LOGIN`) noch ein Bot; ein Pull Request aus einem Fork zählt auch, wenn sein Branch wie einer von release-please heißt, denn nur ein Branch des Repositorys selbst macht ein Release
    - *Wird zu:* Ein Beitrag, je eine Nachricht
- **`discussion` created, `discussion_comment` created**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer noch ein Bot, die Diskussion ist keine des Maintainers, und keine Antwort von Q&A wurde gewählt
    - *Wird zu:* Ein Beitrag mit sofortigem Entwurf, einer pro Diskussion; ein neuer Kommentar wird zur Nachricht, auf die die Antwort antwortet ([Eine Diskussion](contributions.de.md#eine-diskussion))
- **`discussion` answered, closed, deleted oder transferred; `discussion_comment` created vom Maintainer**
    - *Zählt, wenn:* Die Diskussion ist keine des Maintainers
    - *Wird zu:* Ihre offene Sache ist erledigt, und ihre Nachricht sagt, warum ([Eine Diskussion](contributions.de.md#eine-diskussion))
- **`issue_comment` created, `pull_request_review` submitted, `pull_request_review_comment` created**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer noch ein Bot, zu einem Issue oder Pull Request von keinem von beiden; ein Review, das nichts sagt außer seinen Kommentaren im Code, kommt als diese Kommentare
    - *Wird zu:* Die neueste Nachricht ihres Beitrags: Eine offene Sache nennt ihn an Ort und Stelle und benachrichtigt einmal, eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, öffnet wieder, und eine unbekannte kommt neu ([Ein Kommentar zu einem Issue oder Pull Request](contributions.de.md#ein-kommentar-zu-einem-issue-oder-pull-request))
- **`pull_request` synchronize, reopened oder ready_for_review; `issues` reopened**
    - *Zählt, wenn:* Jemand anderes als der Maintainer oder ein Bot hat es getan, bei einem Pull Request oder Issue von keinem von beiden
    - *Wird zu:* Eine Neuigkeit ihres Beitrags, ohne Entwurf: Eine offene Sache nennt sie in ihrer Notiz und benachrichtigt einmal, eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, öffnet wieder, und eine unbekannte kommt neu ([Neue Commits, wieder offen und bereit zum Review](contributions.de.md#neue-commits-wieder-offen-und-bereit-zum-review))
- **`issue_comment` created, `pull_request_review` submitted oder `pull_request_review_comment` created vom Maintainer; `issues` closed, deleted oder transferred; `pull_request` closed, gemergt oder nicht**
    - *Zählt, wenn:* Das Issue oder der Pull Request ist weder des Maintainers noch eines Bots
    - *Wird zu:* Ihre offene Sache ist erledigt, und ihre Nachricht sagt, warum ([Ein Kommentar zu einem Issue oder Pull Request](contributions.de.md#ein-kommentar-zu-einem-issue-oder-pull-request))
- **`issues`, `pull_request` oder `discussion` edited, von wem auch immer**
    - *Zählt, wenn:* Es ist weder des Maintainers noch eines Bots
    - *Wird zu:* Ihre offene Sache zeigt den neuen Titel und Text, an Ort und Stelle bearbeitet, was niemanden benachrichtigt; das Zitat eines Kommentars und ein Entwurf bleiben
- **`issue_comment`, `pull_request_review`, `pull_request_review_comment` oder `discussion_comment` edited**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer noch ein Bot, bei einem Issue, einem Pull Request oder einer Diskussion von keinem von beiden
    - *Wird zu:* Die Nachricht, die ihn zitiert, folgt an Ort und Stelle, etwa wenn sein Autor das vergessene Log ergänzt; eine Änderung eines älteren Kommentars ändert nichts
- **`check_run` completed auf dem Standard-Branch, für eine App, die das Ereignis *Check run* behält, das `github-app.json` nicht mehr verlangt**
    - *Zählt, wenn:* Die Rulesets des Branches verlangen den Check, er ist fehlgeschlagen, abgelaufen oder nicht gestartet, und er ist kein Job von GitHub Actions, dessen Lauf sich als sein Workflow meldet
    - *Wird zu:* Ein Eintrag im Alarm des Repositorys; ein Erfolg desselben Checks nimmt ihn heraus
- **Ein Lauf endete**
    - *Zählt, wenn:* `release.yml` oder `verify-release.yml` ist gescheitert, außerhalb eines Pull Requests; der Build eines Releases, `build-release.yml`, ist ein wiederverwendbarer Workflow, der als Lauf von `release.yml` scheitert
    - *Wird zu:* Ein Eintrag im Alarm, der eines ersten Versuchs erst, wenn sein Neustart nicht half ([unten](#was-benachrichtigt-und-was-wartet)); ein Erfolg, der zu dem Fehlschlag gehört, nimmt ihn heraus: ein späterer Versuch des gescheiterten Laufs, ein Lauf, der von Hand gestartet wurde, oder jeder Erfolg, nach dem kein Release mehr ein Entwurf ist
- **Ein Lauf endete auf dem Standard-Branch**
    - *Zählt, wenn:* Jeder andere Workflow ist gescheitert, abgelaufen oder nicht gestartet, in einem Lauf des Repositorys selbst außerhalb eines Pull Requests, etwa nach einem Push, nach einem Zeitplan, von einem Bot oder von Hand gestartet
    - *Wird zu:* Eine Nachricht pro Workflow, sobald ein Neustart nicht half; jeder Lauf, der wieder scheitert, ändert sie, und ein Lauf, der die gescheiterten Jobs besteht, macht sie ✅ ([Ein Workflow, der auf main scheitert](releases-and-failures.de.md#ein-workflow-der-auf-main-scheitert))
- **`issues` opened von einem Bot**
    - *Zählt, wenn:* Es trägt das Label `bot-failure` des Bot-Health-Bots
    - *Wird zu:* Der Pager liest den Lauf, den das Issue nennt, und nimmt ihn als das Ende dieses Laufs seines Workflows, auch bei jeder Änderung, wie der Bot sie bei jedem neuen Fehlschlag macht: Ein Fehlschlag, den der Pager hatte, ändert nichts, und einer, den er verpasste, meldet sich jetzt. Ohne einen Lauf, den er lesen kann, ein Eintrag im Alarm, den eine Änderung ändert und das Schließen des Issues herausnimmt.
- **`code_scanning_alert` created, appeared_in_branch oder reopened auf dem Standard-Branch**
    - *Zählt, wenn:* Der Schweregrad ist high oder critical, und niemand hat die Warnung verworfen
    - *Wird zu:* Ein Eintrag in der Sicherheitsnachricht des Repositorys; behoben oder verworfen nimmt ihn heraus. Eine Warnung, die Code Scanning zuerst in einem Pull Request fand, kommt als appeared_in_branch, sobald der Merge sie auf den Standard-Branch bringt
- **`secret_scanning_alert` created, reopened oder publicly_leaked**
    - *Zählt, wenn:* Die Warnung ist nicht behoben
    - *Wird zu:* Ein Eintrag in der Sicherheitsnachricht des Repositorys, mit der Art seines Secrets und seiner Datei, nie dem Secret; resolved nimmt ihn heraus ([Eine vertrauliche Meldung und ein geleaktes Secret](releases-and-failures.de.md#eine-vertrauliche-meldung-und-ein-geleaktes-secret))
- **`repository_advisory` reported**
    - *Zählt, wenn:* Eine vertrauliche Meldung einer Sicherheitslücke
    - *Wird zu:* Eine eigene Sache, *🔐 Sicherheitslücke gemeldet*, mit ihrem Schweregrad, ihrem Link und den Tagen von `SECURITY.md`, nie dem, was sie sagt ([Eine vertrauliche Meldung und ein geleaktes Secret](releases-and-failures.de.md#eine-vertrauliche-meldung-und-ein-geleaktes-secret))
- **`repository_advisory` published**
    - *Zählt, wenn:* Es ist eine Meldung, die der Pager zeigt
    - *Wird zu:* Dieselbe Nachricht: *✅ Veröffentlicht*
- **`check_suite` completed auf einem Branch von release-please, oder sein `pull_request` edited, auto_merge_enabled oder auto_merge_disabled**
    - *Zählt, wenn:* Der Pull Request ist ein Release: offen, aus dem Repository selbst, kein Entwurf, in den Standard-Branch; und GitHub nennt ihn clean, mit jedem Pflicht-Check grün und aktuell, oder seine Checks laufen erst, wenn es erscheinen soll ([Wie ein Release erscheint](releases-and-failures.de.md#wie-ein-release-erscheint))
    - *Wird zu:* Die Release-Nachricht mit ihren Versionshinweisen und 🔀 **Mergen**, oder 🚀 **Veröffentlichen**, solange seine Checks warten; neue Versionshinweise ändern sie an Ort und Stelle. Eines mit Auto-Merge sagt nichts, denn GitHub mergt es von selbst ([unten](#was-benachrichtigt-und-was-wartet)), außer ein Check, den es braucht, scheitert: *⛔ Release 1.2.3 hängt fest*
- **`pull_request` synchronize, closed, gemergt oder nicht; `release` published**
    - *Zählt, wenn:* Es ist das Release, das die Nachricht zeigt
    - *Wird zu:* Dieselbe Nachricht: *aktualisiert*, *gemergt*, *✅ veröffentlicht*, oder, ohne Merge geschlossen, *✅ Erledigt* ohne 🔀 Mergen; sobald er wieder offen und grün ist oder ein neuer es ist, kommt eine neue Nachricht
- **Ein Lauf endete**
    - *Zählt, wenn:* `visual.yml`, der Visual Check, ist auf einem Pull Request des Repositorys an seinem Head grün, der einer des Maintainers oder eines Bots ist, und ein Bild sieht anders aus
    - *Wird zu:* Die Bilder, die anders aussehen, zuerst ihre geänderten Pixel rot, dann vorher und nachher, im Thema des Releases oder einer eigenen Sache ([Die Bilder einer sichtbaren Änderung](releases-and-failures.de.md#die-bilder-einer-sichtbaren-änderung))
- **`pull_request` closed**
    - *Zählt, wenn:* Es ist einer des Maintainers oder eines Bots, auch ein Release-Pull-Request, dessen Bilder der Pager zeigt
    - *Wird zu:* Seine Bilder sind erledigt: ✅ vor ihrem Thema

Das Issue *Upload the new social preview*, mit dem Schlüssel `social-preview` in seiner Markierung, nennt keinen Lauf, und nichts scheitert: Der Bot hält es offen, solange GitHub ein anderes Bild zeigt als das committete `.github/social-preview.png`, das nur ein Mensch hochladen kann, also sagt sein Eintrag *🖼 Lade die neue Social Preview hoch* und verlinkt das Issue, mit dem Bild zum Speichern und dem Weg zu den Einstellungen. 🛠 Fix starten kann das Bild nicht hochladen: Ein Alarm nur mit diesem Eintrag, oder mit diesem Eintrag und scheiternden Ereignissen von GitHub, bietet es nicht an, und 🛠 Fix starten eines Alarms mit weiteren Einträgen lässt ihn weg

Ein Bündel, dessen letzter Eintrag verschwunden ist, wird von selbst grün, und ein neuer Fehler danach öffnet eine neue Nachricht, die benachrichtigt.

Ein neuer Eintrag eines offenen Bündels, etwa ein Release, das scheitert, während ein Check des Alarms auf seinen Fix wartet, oder ein geleaktes Secret, während eine Warnung des Code Scannings das tut, ist ebenso neu ([Entscheidung 0022](decisions/0022-a-new-entry-of-an-open-bundle-notifies-once.md)): Die Nachricht, an Ort und Stelle geändert, listet ihn, und eine kurze Nachricht darunter in ihrem Thema, *🚨 Neu in diesem Alarm* oder *🛡 Neu in dieser Sicherheitsmeldung* mit dem Eintrag, benachrichtigt, denn eine Änderung benachrichtigt niemanden.

Sie antwortet auf die Nachricht des Bündels und hat ⬇️ **Zeigen**, das diese Nachricht ans Ende des Themas zurückbringt. Die neuen Einträge der zehn Minuten nach einer Benachrichtigung des Bündels, etwa nach einem Push, der ein paar Checks bricht, oder die Warnungen einer neuen Abfrage des Code Scannings, kommen leise, und ein Bündel, das ⏰ **Später** zurückgestellt hat, kommt sofort zurück.

Ein Eintrag, den es schon gibt und der sich ändert, etwa ein Check, der erneut scheitert, ändert die Nachricht leise, und die zweite Zustellung desselben Ereignisses durch GitHub ändert nichts.

Ein Eintrag im Alarm behält den Lauf von GitHub Actions, der scheiterte, wo er einen nennt: ein Release-Lauf über seine ID und ein Issue des Bot-Health-Bots, dessen Lauf der Pager nicht lesen kann, über den Lauf in der Markierung seines Textes, `<!-- bot-health {"run": 31, …} -->`, die der Bot bei jedem Fehlschlag neu schreibt. Ein solcher Eintrag gibt dem Alarm 🔁 **Neu starten**.

Ein Release, das scheitert, sagt unter seinem Eintrag, was kaputt ist, wie [ein scheiternder Workflow](releases-and-failures.de.md#ein-workflow-der-auf-main-scheitert): den gescheiterten Job und seinen Schritt, den ersten Fehler des Jobs und die Änderung, nach der das Release zuerst scheiterte, wenn ein Push sie brachte. Auch der Hinweis auf einen neuen Eintrag sagt es, und das Steuer-Repository bekommt kein Wort des Fehlers.

Der Eintrag eines Release verlässt den Alarm nur mit einem Erfolg, der zu seinem Fehlschlag gehört: Ein Lauf nach einem Push oder nach dem Zeitplan ist grün, sobald er nichts zu veröffentlichen findet, auch während das gescheiterte Release noch ein Entwurf ist, den nur ein Lauf von Hand oder ein späterer Versuch des gescheiterten Laufs aufnimmt.

Darum nehmen ein späterer Versuch des gescheiterten Laufs, etwa von 🔁 Neu starten, und ein Lauf, der von Hand gestartet wurde, den Eintrag heraus; jeder andere Erfolg nimmt ihn nur heraus, wenn keines der zehn neuesten Releases des Repositorys mehr ein Entwurf ist, was der Pager mit einem Token der App für `contents: write` liest, denn GitHub zeigt Entwürfe nur einem Token, das die Inhalte schreiben darf.

Releases, die sich nicht lesen lassen, behalten den Eintrag. Ein Entwurf, den der Maintainer mit Absicht behält, etwa einer, den er von Hand angelegt hat, hält den Eintrag eines Releases genauso, bis ein späterer Versuch des gescheiterten Laufs oder ein Lauf, der von Hand gestartet wurde, ihn herausnimmt.

Eine Nachricht zeigt, was ihre Sache sagt, sodass sie keinen Besuch auf GitHub braucht. Ein Beitrag zitiert die ersten 1500 Zeichen seines Issues, Pull Requests, seiner Diskussion oder seines Kommentars, ohne die HTML-Kommentare seines Formulars, maskiert und eingeklappt als `<blockquote expandable>`, in dem Platz, den sein Entwurf und seine Notiz unter den 4096 Zeichen von Telegram lassen. Ein Zitat bis 600 Zeichen und zehn Zeilen ist offen; ein längeres klappt Telegram ein, und ein Tipp klappt es aus.

Ein Release zeigt die Versionshinweise seines Pull Requests, nach `<!-- The notes of the release follow. -->` oder sonst dem ersten `---`: Überschriften fett, Punkte als *• Text #56* mit verlinkter Nummer und ohne die Links auf Commits, höchstens 15 Zeilen oder 1200 Zeichen und *… und N weitere* für den Rest, unter *⚠️ Inkompatible Änderungen*, wenn die Versionshinweise einen Abschnitt inkompatibler Änderungen haben oder die Hauptversion ab 1 steigt.

Ein Pager, der eine andere Sprache als Englisch spricht, zeigt sie in seiner, wie [die Versionshinweise in deiner Sprache](releases-and-failures.de.md#die-versionshinweise-in-deiner-sprache) sagen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-contribution-de.dark.png">
  <img src="images/screenshots/chat-contribution-de.png" alt="Ein neues Issue im Thema seines Beitrags: sam-lee meldet, dass der Sync von paperless-sync bei einem Tag mit Schrägstrich abbricht, zitiert in der Nachricht, mit den Knöpfen Antwort entwerfen, Assistent nochmal, Später und Ignorieren. Eine Minute nach Antwort entwerfen zeigt dieselbe Nachricht, bearbeitet, den Entwurf einer Antwort in der Stimme des Maintainers, mit den Knöpfen Senden, Bearbeiten, Später und Ignorieren">
</picture>

## Was benachrichtigt und was wartet

Eine Nachricht ist ihre Benachrichtigung wert, wenn für dich noch etwas zu tun bleibt, sobald du sie liest. Darum gibt der Pager dem, was meist von selbst endet, einen Moment, und erzählt von einer Ursache einmal ([Entscheidung 0362](decisions/0362-only-what-waits-for-the-maintainer-notifies.md)):

- **Ein Release, das von selbst gemergt wird, sagt nichts.** GitHub mergt einen Pull Request mit Auto-Merge binnen Sekunden nach seinem letzten Check, sodass seine Nachricht 🔀 Mergen für etwas anböte, das vorbei ist. Ist er eine halbe Stunde später noch offen, kommt die Nachricht doch, mit dem Hinweis, dass Auto-Merge an ist; und sie kommt sofort, wenn Auto-Merge ausgeschaltet wird. Ebenso wenig sagt eines, das der Release-Bot des Blueprints in seinem täglichen Lauf von selbst veröffentlicht: wo er das in seinem Pull Request sagt, oder ein Release aus bloßen Updates von Abhängigkeiten. Ein solches zeigt sich, wenn es zwei Tage später noch offen ist.
- **Ein Release, dessen Checks warten, bekommt eine halbe Stunde,** in der es vielleicht schon auf GitHub angestoßen wird. Dann kommt seine Nachricht einmal und wächst mit jedem Merge an Ort und Stelle ([Wie ein Release erscheint](releases-and-failures.de.md#wie-ein-release-erscheint)).
- **Ein Release, das scheitert, wartet auf seinen Neustart,** wie der Fehlschlag jedes anderen Workflows: zehn Minuten, bis einer startet, und so lange, wie er läuft, höchstens sechs Stunden. Ein Neustart, der auch scheiterte, meldet sich sofort.
- **Ein Fehlschlag wartet auf einen neueren Lauf seines Workflows,** der schon ansteht oder läuft, etwa den des Pushs mit der Korrektur, höchstens eine Stunde nach dem ersten Fehlschlag.
- **Ein Workflow, der kommt und geht, bekommt eine Stunde.** War er vor weniger als zwölf Stunden grün, hast du seinen letzten Fehlschlag heute gesehen: Der nächste ist nur neu, wenn er bleibt.
- **Eine Ursache benachrichtigt einmal.** Wenn ein Push mehrere Workflows scheitern lässt oder derselbe Workflow in mehreren Repositorys scheitert, etwa ein Scanner, den eine neue Sicherheitsmeldung erreicht hat, benachrichtigt die erste Nachricht. Die anderen kommen leise, jede mit eigenen Knöpfen im eigenen Thema, und nennen die, mit der sie kamen. Ist die grün und eine andere scheitert weiter, ist deren nächster Fehlschlag eine neue Nachricht, die benachrichtigt.
- **Die Bilder deines eigenen Pull Requests, der von selbst gemergt wird,** kommen leise.
- **Ein zweiter Kommentar zu einer Diskussion** binnen zehn Minuten nach dem ersten ersetzt dessen Nachricht leise, wie die schnellen Kommentare zu einem Issue einmal benachrichtigen.

Nichts geht verloren: Was leise kam, steht in seinem Thema, und [/open](buttons.de.md#open-im-chat) zählt auf, was noch wartet.

## Ruhezeiten

Mit `QUIET_HOURS` in `wrangler.jsonc`, etwa `22:00-07:00` in deiner `TIME_ZONE`, benachrichtigt zwischen diesen beiden Uhrzeiten keine Nachricht des Pagers ([Einrichten](setup.de.md#deine-kopie)). Leer, wie es kommt, benachrichtigt jede Nachricht zu ihrer Stunde.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-night-de.dark.png">
  <img src="images/screenshots/chat-night-de.png" alt="Die Nachricht von Repo Pager um 07:00, nach den Ruhezeiten: Kam in deinen Ruhezeiten und wartet noch auf dich: 3, mit dem Issue Sync bricht bei einem Tag mit Schrägstrich ab und dem Release 1.7.0 von paperless-sync und dem Alarm von repo-blueprint, jede Sache ein Link">
</picture>

- **Nichts wartet:** Jede Nachricht kommt sofort, mit ihren Knöpfen und in ihrem Thema, wie Telegram eine stumme zustellt. Wer wach ist, sieht und drückt wie am Tag.
- **Danach eine Nachricht:** *🌅 Kam in deinen Ruhezeiten und wartet noch auf dich*, die benachrichtigt, mit dem ersten Lauf des Zeitplans nach ihrem Ende. Sie zählt auf, was in ihnen kam oder Neues hatte, wie [/open](buttons.de.md#open-im-chat) es tut.
- **Nur, was dich noch braucht:** Eine Sache, die bis dahin erledigt ist, etwa ein Workflow, der wieder grün wurde, und eine, die du mit ⏰ Später beiseitegelegt hast, fehlen, und bleibt nichts übrig, kommt gar keine Nachricht.
- **Alles ist still,** auch ein geleaktes Secret und eine gemeldete Sicherheitslücke: Eine Stunde, zu der du darauf reagieren würdest, gehört nicht in die Ruhezeiten. Nur ein Pager, der [still steht](when-something-breaks.de.md#eine-einstellung-die-fehlt-oder-falsch-ist), sagt es zu jeder Stunde.

Der Pager behält die IDs der Nachrichten und der Themen, die still kamen, je höchstens 200, im Speicher des Durable Objects, und nichts von dem, was sie sagen (`src/quiet-hours.ts`). Eine Nacht, in der etwas kam, kostet eine Zeile dieses Speichers pro Nachricht, und am Morgen eine Auflistung von Workers KV mit einem Lesen jeder offenen Sache.

## Was lange wartet

Ein Beitrag, auf den niemand geantwortet hat, versinkt unter den Themen einer vollen Woche. Mit `WAITING_DAYS` in `wrangler.jsonc`, etwa `7`, kommt jeden Montagmorgen eine Nachricht, am Ende deiner [Ruhezeiten](#ruhezeiten) oder um acht Uhr: *📅 Wartet seit mehr als 7 Tagen auf dich*, mit dem, was seither offen ist, wie `/open` es aufzählt ([Entscheidung 0363](decisions/0363-what-waits-for-long-is-told-of-once-a-week.md)).

Was du mit ⏰ Später zurückgestellt hast, bleibt weg, bis es wiederkommt, und wartet nichts so lange, kommt nichts. Leer, wie es ist, erzählt der Pager von nichts ein zweites Mal. Eine Sache zählt von dem Moment an, in dem sie kam oder wieder öffnete, und eine aus der Zeit, bevor der Pager diesen Moment behielt, zählt als lange wartend. Es kostet eine Auflistung von Workers KV pro Woche, mit einem Lesen jeder offenen Sache.

## Texte und Sprachen

Jeder Text, den der Pager schickt, kommt aus einem Katalog pro Sprache, `src/texts-en.ts` und `src/texts-de.ts`, und `LANGUAGE` in `wrangler.jsonc` wählt einen: die Nachrichten und ihre Zustände, die Knöpfe, `/help`, die Antworten der Knöpfe, die Fehler, die er zeigt, und die Erinnerung an das Token.

Ein Text nennt seine Teile in geschweiften Klammern, etwa `{repo}`, und was sie füllt, etwa der Titel eines Issues oder der Name eines Checks, geht so hinein, wie GitHub es sagt. Die Regeln geben weiter, was sie meinen, etwa warum ein Release noch nicht mergen darf, als Schlüssel des Katalogs mit seinen Werten, und der Pager formuliert es; die Logs bleiben auf Englisch.

Beide Kataloge haben dieselben Schlüssel, was der Compiler prüft, und dieselben Platzhalter, Tags und Emojis, was `test/texts.test.ts` prüft: Ein neuer Text braucht einen Eintrag in beiden.

Nach einer Änderung von `LANGUAGE` spricht eine Nachricht die neue Sprache, sobald sich ihre Sache ändert; was ihr Eintrag als Text hält, etwa ihre Notiz, die Einträge eines Bündels und die Erinnerung an ein Token, das GitHub ablehnt, behält die Worte, mit denen es geschrieben wurde; die Erinnerung an den Tag eines Tokens wird neu geschrieben, wann immer sie wiederkommt.
