# So arbeitet er

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

Der Pager ist ein Cloudflare Worker mit drei Türen und einem Zeitplan: `/github` für die Ereignisse der GitHub-App, `/telegram` für die Updates des Bots, `/control` für die Antworten des privaten Steuer-Repositorys, und ein Lauf alle 15 Minuten. Jede Anfrage beweist, woher sie kommt, bevor irgendetwas anderes läuft.

In einem Lauf des Zeitplans gehen jeder Schritt und jede Sache eines Schritts für sich: Eine Sache, die Telegram oder GitHub ablehnt oder die ein abbrechendes Netz aufhält, kostet nur sich selbst, steht im Log des Workers und kommt im nächsten Lauf wieder, während die anderen Sachen und die späteren Schritte weiterlaufen, vor allem die gescheiterten Ereignisse.

Es kommen so viele Sachen wieder, wie die Aufrufe eines Laufs erlauben, zehn für jede, und der Rest wartet auf den nächsten Lauf ([Entscheidung 0023](decisions/0023-a-thing-that-fails-in-a-run-of-the-schedule-costs-only-itself.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/how-the-pager-works.de.dark.svg">
  <img src="images/diagrams/how-the-pager-works.de.svg" alt="So arbeitet der Pager: GitHub schickt die Ereignisse der GitHub-App an den Worker auf Cloudflare, signiert mit dem Geheimnis ihres Webhooks. Die Regeln entscheiden, was der Maintainer braucht; alles andere endet dort. Was zählt, wird eine Nachricht in Telegram, die sich an Ort und Stelle ändert, mit Knöpfen. Ein Knopf führt eine Aktion der Positivliste auf GitHub aus, etwa das Mergen eines grünen Releases. Entwürfe, Fixes und freier Text gehen an den Workflow des privaten Steuer-Repositorys, der Claude Code mit dem Abo des Maintainers ausführt und seine Antwort signiert zurückschickt, als Entwurf, Notiz oder Vorschlag, die ein Knopf freigeben muss.">
</picture>

**Auf dieser Seite:** [Was zählt](#was-zählt) · [Was benachrichtigt und was wartet](#was-benachrichtigt-und-was-wartet) · [Die Versionshinweise in deiner Sprache](#die-versionshinweise-in-deiner-sprache) · [Die Knöpfe](#die-knöpfe) · [Ein Workflow, der auf main scheitert](#ein-workflow-der-auf-main-scheitert) · [Eine Diskussion](#eine-diskussion) · [Ein Kommentar zu einem Issue oder Pull Request](#ein-kommentar-zu-einem-issue-oder-pull-request) · [Neue Commits, wieder offen und bereit zum Review](#neue-commits-wieder-offen-und-bereit-zum-review) · [Die Bilder einer sichtbaren Änderung](#die-bilder-einer-sichtbaren-änderung) · [Eine vertrauliche Meldung und ein geleaktes Secret](#eine-vertrauliche-meldung-und-ein-geleaktes-secret) · [Das Steuer-Repository](#das-steuer-repository) · [Fragen und Berichte deiner Agenten](#fragen-und-berichte-deiner-agenten) · [Die Reaktion auf einen Text](#die-reaktion-auf-einen-text) · [Ein Thema pro Sache](#ein-thema-pro-sache) · [Der Thread einer Antwort](#der-thread-einer-antwort) · [Texte und Sprachen](#texte-und-sprachen) · [Wenn ein Ereignis scheitert](#wenn-ein-ereignis-scheitert) · [Wenn der Pager kaputtgeht](#wenn-der-pager-kaputtgeht) · [/open im Chat](#open-im-chat) · [Was lange wartet](#was-lange-wartet) · [/clear im Chat](#clear-im-chat) · [Ruhezeiten](#ruhezeiten) · [Zustand](#zustand)

## Was zählt

`src/rules.ts` ist die eine Stelle, die entscheidet; ihre Tests gehen jede Regel durch. Der Pager bedient die Repositorys des Maintainers, `MAINTAINER_LOGIN`, und der weiteren Besitzer, die `OWNERS` nennt, etwa einer Organisation; ein Ereignis aus einem Repository eines anderen Besitzers oder einer Art, die hier nicht steht, endet ohne Nachricht. Wer als der Maintainer gilt, bleibt `MAINTAINER_LOGIN`, auch in den Repositorys von `OWNERS`.

Das Ende eines Laufs von GitHub Actions kommt als Ende seiner Check-Suite, `check_suite` completed, die GitHub einmal pro Lauf sendet, wo die Ereignisse des Laufs selbst und seiner Jobs mehrmals kommen. Der Worker beantwortet eine Suite, die nichts bedeuten kann, sofort, etwa einen Lauf, der seine Jobs übersprungen hat; für die anderen liest der Pager den Lauf der Suite, und die Ereignisse unten, die *Ein Lauf endete* sagen, richten sich nach diesem Lauf ([Kosten](costs.de.md)).

- **`issues` opened, `pull_request` opened**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer (`MAINTAINER_LOGIN`) noch ein Bot; ein Pull Request aus einem Fork zählt auch, wenn sein Branch wie einer von release-please heißt, denn nur ein Branch des Repositorys selbst macht ein Release
    - *Wird zu:* Ein Beitrag, je eine Nachricht
- **`discussion` created, `discussion_comment` created**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer noch ein Bot, die Diskussion ist keine des Maintainers, und keine Antwort von Q&A wurde gewählt
    - *Wird zu:* Ein Beitrag mit sofortigem Entwurf, einer pro Diskussion; ein neuer Kommentar wird zur Nachricht, auf die die Antwort antwortet ([unten](#eine-diskussion))
- **`discussion` answered, closed, deleted oder transferred; `discussion_comment` created vom Maintainer**
    - *Zählt, wenn:* Die Diskussion ist keine des Maintainers
    - *Wird zu:* Ihre offene Sache ist erledigt, und ihre Nachricht sagt, warum ([unten](#eine-diskussion))
- **`issue_comment` created, `pull_request_review` submitted, `pull_request_review_comment` created**
    - *Zählt, wenn:* Der Autor ist weder der Maintainer noch ein Bot, zu einem Issue oder Pull Request von keinem von beiden; ein Review, das nichts sagt außer seinen Kommentaren im Code, kommt als diese Kommentare
    - *Wird zu:* Die neueste Nachricht ihres Beitrags: Eine offene Sache nennt ihn an Ort und Stelle und benachrichtigt einmal, eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, öffnet wieder, und eine unbekannte kommt neu ([unten](#ein-kommentar-zu-einem-issue-oder-pull-request))
- **`pull_request` synchronize, reopened oder ready_for_review; `issues` reopened**
    - *Zählt, wenn:* Jemand anderes als der Maintainer oder ein Bot hat es getan, bei einem Pull Request oder Issue von keinem von beiden
    - *Wird zu:* Eine Neuigkeit ihres Beitrags, ohne Entwurf: Eine offene Sache nennt sie in ihrer Notiz und benachrichtigt einmal, eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, öffnet wieder, und eine unbekannte kommt neu ([unten](#neue-commits-wieder-offen-und-bereit-zum-review))
- **`issue_comment` created, `pull_request_review` submitted oder `pull_request_review_comment` created vom Maintainer; `issues` closed, deleted oder transferred; `pull_request` closed, gemergt oder nicht**
    - *Zählt, wenn:* Das Issue oder der Pull Request ist weder des Maintainers noch eines Bots
    - *Wird zu:* Ihre offene Sache ist erledigt, und ihre Nachricht sagt, warum ([unten](#ein-kommentar-zu-einem-issue-oder-pull-request))
- **`issues`, `pull_request` oder `discussion` edited, von wem auch immer**
    - *Zählt, wenn:* Es ist weder des Maintainers noch eines Bots
    - *Wird zu:* Ihre offene Sache zeigt den neuen Titel und Text, an Ort und Stelle bearbeitet, was niemanden benachrichtigt; das Zitat eines Kommentars und ein Entwurf bleiben
- **`check_run` completed auf dem Standard-Branch, für eine App, die das Ereignis *Check run* behält, das `github-app.json` nicht mehr verlangt**
    - *Zählt, wenn:* Die Rulesets des Branches verlangen den Check, er ist fehlgeschlagen, abgelaufen oder nicht gestartet, und er ist kein Job von GitHub Actions, dessen Lauf sich als sein Workflow meldet
    - *Wird zu:* Ein Eintrag im Alarm des Repositorys; ein Erfolg desselben Checks nimmt ihn heraus
- **Ein Lauf endete**
    - *Zählt, wenn:* `release.yml` oder `verify-release.yml` ist gescheitert, außerhalb eines Pull Requests; der Build eines Releases, `build-release.yml`, ist ein wiederverwendbarer Workflow, der als Lauf von `release.yml` scheitert
    - *Wird zu:* Ein Eintrag im Alarm, der eines ersten Versuchs erst, wenn sein Neustart nicht half ([unten](#was-benachrichtigt-und-was-wartet)); ein Erfolg, der zu dem Fehlschlag gehört, nimmt ihn heraus: ein späterer Versuch des gescheiterten Laufs, ein Lauf, der von Hand gestartet wurde, oder jeder Erfolg, nach dem kein Release mehr ein Entwurf ist
- **Ein Lauf endete auf dem Standard-Branch**
    - *Zählt, wenn:* Jeder andere Workflow ist gescheitert, abgelaufen oder nicht gestartet, in einem Lauf des Repositorys selbst außerhalb eines Pull Requests, etwa nach einem Push, nach einem Zeitplan, von einem Bot oder von Hand gestartet
    - *Wird zu:* Eine Nachricht pro Workflow, sobald ein Neustart nicht half; jeder Lauf, der wieder scheitert, ändert sie, und ein Lauf, der die gescheiterten Jobs besteht, macht sie ✅ ([unten](#ein-workflow-der-auf-main-scheitert))
- **`issues` opened von einem Bot**
    - *Zählt, wenn:* Es trägt das Label `bot-failure` des Bot-Health-Bots
    - *Wird zu:* Der Pager liest den Lauf, den das Issue nennt, und nimmt ihn als das Ende dieses Laufs seines Workflows, auch bei jeder Änderung, wie der Bot sie bei jedem neuen Fehlschlag macht: Ein Fehlschlag, den der Pager hatte, ändert nichts, und einer, den er verpasste, meldet sich jetzt. Ohne einen Lauf, den er lesen kann, ein Eintrag im Alarm, den eine Änderung ändert und das Schließen des Issues herausnimmt.
- **`code_scanning_alert` created, appeared_in_branch oder reopened auf dem Standard-Branch**
    - *Zählt, wenn:* Der Schweregrad ist high oder critical, und niemand hat die Warnung verworfen
    - *Wird zu:* Ein Eintrag in der Sicherheitsnachricht des Repositorys; behoben oder verworfen nimmt ihn heraus. Eine Warnung, die Code Scanning zuerst in einem Pull Request fand, kommt als appeared_in_branch, sobald der Merge sie auf den Standard-Branch bringt
- **`secret_scanning_alert` created, reopened oder publicly_leaked**
    - *Zählt, wenn:* Die Warnung ist nicht behoben
    - *Wird zu:* Ein Eintrag in der Sicherheitsnachricht des Repositorys, mit der Art seines Secrets und seiner Datei, nie dem Secret; resolved nimmt ihn heraus ([unten](#eine-vertrauliche-meldung-und-ein-geleaktes-secret))
- **`repository_advisory` reported**
    - *Zählt, wenn:* Eine vertrauliche Meldung einer Sicherheitslücke
    - *Wird zu:* Eine eigene Sache, *🔐 Sicherheitslücke gemeldet*, mit ihrem Schweregrad, ihrem Link und den Tagen von `SECURITY.md`, nie dem, was sie sagt ([unten](#eine-vertrauliche-meldung-und-ein-geleaktes-secret))
- **`repository_advisory` published**
    - *Zählt, wenn:* Es ist eine Meldung, die der Pager zeigt
    - *Wird zu:* Dieselbe Nachricht: *✅ Veröffentlicht*
- **`check_suite` completed auf einem Branch von release-please, oder sein `pull_request` edited, auto_merge_enabled oder auto_merge_disabled**
    - *Zählt, wenn:* Der Pull Request ist ein Release: offen, aus dem Repository selbst, kein Entwurf, in den Standard-Branch; und GitHub nennt ihn clean, mit jedem Pflicht-Check grün und aktuell, oder seine Checks laufen erst, wenn es erscheinen soll ([unten](#wie-ein-release-erscheint))
    - *Wird zu:* Die Release-Nachricht mit ihren Versionshinweisen und 🔀 **Mergen**, oder 🚀 **Veröffentlichen**, solange seine Checks warten; neue Versionshinweise ändern sie an Ort und Stelle. Eines mit Auto-Merge sagt nichts, denn GitHub mergt es von selbst ([unten](#was-benachrichtigt-und-was-wartet)), außer ein Check, den es braucht, scheitert: *⛔ Release 1.2.3 hängt fest*
- **`pull_request` synchronize, closed, gemergt oder nicht; `release` published**
    - *Zählt, wenn:* Es ist das Release, das die Nachricht zeigt
    - *Wird zu:* Dieselbe Nachricht: *aktualisiert*, *gemergt*, *✅ veröffentlicht*, oder, ohne Merge geschlossen, *✅ Erledigt* ohne 🔀 Mergen; sobald er wieder offen und grün ist oder ein neuer es ist, kommt eine neue Nachricht
- **Ein Lauf endete**
    - *Zählt, wenn:* `visual.yml`, der Visual Check, ist auf einem Pull Request des Repositorys an seinem Head grün, der einer des Maintainers oder eines Bots ist, und ein Bild sieht anders aus
    - *Wird zu:* Die Bilder, die anders aussehen, zuerst ihre geänderten Pixel rot, dann vorher und nachher, im Thema des Releases oder einer eigenen Sache ([unten](#die-bilder-einer-sichtbaren-änderung))
- **`pull_request` closed**
    - *Zählt, wenn:* Es ist einer des Maintainers oder eines Bots, auch ein Release-Pull-Request, dessen Bilder der Pager zeigt
    - *Wird zu:* Seine Bilder sind erledigt: ✅ vor ihrem Thema

Das Issue *Upload the new social preview*, mit dem Schlüssel `social-preview` in seiner Markierung, nennt keinen Lauf, und nichts scheitert: Der Bot hält es offen, solange GitHub ein anderes Bild zeigt als das committete `.github/social-preview.png`, das nur ein Mensch hochladen kann, also sagt sein Eintrag *🖼 Lade die neue Social Preview hoch* und verlinkt das Issue, mit dem Bild zum Speichern und dem Weg zu den Einstellungen. 🛠 Fix starten kann das Bild nicht hochladen: Ein Alarm nur mit diesem Eintrag, oder mit diesem Eintrag und scheiternden Ereignissen von GitHub, bietet es nicht an, und 🛠 Fix starten eines Alarms mit weiteren Einträgen lässt ihn weg

Ein Bündel, dessen letzter Eintrag verschwunden ist, wird von selbst grün, und ein neuer Fehler danach öffnet eine neue Nachricht, die benachrichtigt.

Ein neuer Eintrag eines offenen Bündels, etwa ein Release, das scheitert, während ein Check des Alarms auf seinen Fix wartet, oder ein geleaktes Secret, während eine Warnung des Code Scannings das tut, ist ebenso neu ([Entscheidung 0022](decisions/0022-a-new-entry-of-an-open-bundle-notifies-once.md)): Die Nachricht, an Ort und Stelle geändert, listet ihn, und eine kurze Nachricht darunter in ihrem Thema, *🚨 Neu in diesem Alarm* oder *🛡 Neu in dieser Sicherheitsmeldung* mit dem Eintrag, benachrichtigt, denn eine Änderung benachrichtigt niemanden.

Sie antwortet auf die Nachricht des Bündels und hat ⬇️ **Zeigen**, das diese Nachricht ans Ende des Themas zurückbringt. Die neuen Einträge der zehn Minuten nach einer Benachrichtigung des Bündels, etwa nach einem Push, der ein paar Checks bricht, oder die Warnungen einer neuen Abfrage des Code Scannings, kommen leise, und ein Bündel, das ⏰ **Später** zurückgestellt hat, kommt sofort zurück.

Ein Eintrag, den es schon gibt und der sich ändert, etwa ein Check, der erneut scheitert, ändert die Nachricht leise, und die zweite Zustellung desselben Ereignisses durch GitHub ändert nichts.

Ein Eintrag im Alarm behält den Lauf von GitHub Actions, der scheiterte, wo er einen nennt: ein Release-Lauf über seine ID und ein Issue des Bot-Health-Bots, dessen Lauf der Pager nicht lesen kann, über den Lauf in der Markierung seines Textes, `<!-- bot-health {"run": 31, …} -->`, die der Bot bei jedem Fehlschlag neu schreibt. Ein solcher Eintrag gibt dem Alarm 🔁 **Neu starten**.

Ein Release, das scheitert, sagt unter seinem Eintrag, was kaputt ist, wie [ein scheiternder Workflow](#ein-workflow-der-auf-main-scheitert): den gescheiterten Job und seinen Schritt, den ersten Fehler des Jobs und die Änderung, nach der das Release zuerst scheiterte, wenn ein Push sie brachte. Auch der Hinweis auf einen neuen Eintrag sagt es, und das Steuer-Repository bekommt kein Wort des Fehlers.

Der Eintrag eines Release verlässt den Alarm nur mit einem Erfolg, der zu seinem Fehlschlag gehört: Ein Lauf nach einem Push oder nach dem Zeitplan ist grün, sobald er nichts zu veröffentlichen findet, auch während das gescheiterte Release noch ein Entwurf ist, den nur ein Lauf von Hand oder ein späterer Versuch des gescheiterten Laufs aufnimmt.

Darum nehmen ein späterer Versuch des gescheiterten Laufs, etwa von 🔁 Neu starten, und ein Lauf, der von Hand gestartet wurde, den Eintrag heraus; jeder andere Erfolg nimmt ihn nur heraus, wenn keines der zehn neuesten Releases des Repositorys mehr ein Entwurf ist, was der Pager mit einem Token der App für `contents: write` liest, denn GitHub zeigt Entwürfe nur einem Token, das die Inhalte schreiben darf.

Releases, die sich nicht lesen lassen, behalten den Eintrag. Ein Entwurf, den der Maintainer mit Absicht behält, etwa einer, den er von Hand angelegt hat, hält den Eintrag eines Releases genauso, bis ein späterer Versuch des gescheiterten Laufs oder ein Lauf, der von Hand gestartet wurde, ihn herausnimmt.

Eine Nachricht zeigt, was ihre Sache sagt, sodass sie keinen Besuch auf GitHub braucht. Ein Beitrag zitiert die ersten 1500 Zeichen seines Issues, Pull Requests, seiner Diskussion oder seines Kommentars, ohne die HTML-Kommentare seines Formulars, maskiert und eingeklappt als `<blockquote expandable>`, in dem Platz, den sein Entwurf und seine Notiz unter den 4096 Zeichen von Telegram lassen. Ein Zitat bis 600 Zeichen und zehn Zeilen ist offen; ein längeres klappt Telegram ein, und ein Tipp klappt es aus.

Ein Release zeigt die Versionshinweise seines Pull Requests, nach `<!-- The notes of the release follow. -->` oder sonst dem ersten `---`: Überschriften fett, Punkte als *• Text #56* mit verlinkter Nummer und ohne die Links auf Commits, höchstens 15 Zeilen oder 1200 Zeichen und *… und N weitere* für den Rest, unter *⚠️ Inkompatible Änderungen*, wenn die Versionshinweise einen Abschnitt inkompatibler Änderungen haben oder die Hauptversion ab 1 steigt.

Ein Pager, der eine andere Sprache als Englisch spricht, zeigt sie in seiner, wie [die Versionshinweise in deiner Sprache](#die-versionshinweise-in-deiner-sprache) sagen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-contribution-de.dark.png">
  <img src="images/screenshots/chat-contribution-de.png" alt="Ein neues Issue im Thema seines Beitrags: sam-lee meldet, dass der Sync von paperless-sync bei einem Tag mit Schrägstrich abbricht, zitiert in der Nachricht, mit den Knöpfen Antwort entwerfen, Assistent nochmal, Später und Ignorieren. Eine Minute nach Antwort entwerfen zeigt dieselbe Nachricht, bearbeitet, den Entwurf einer Antwort in der Stimme des Maintainers, mit den Knöpfen Senden, Bearbeiten, Später und Ignorieren">
</picture>

## Was benachrichtigt und was wartet

Eine Nachricht ist ihre Benachrichtigung wert, wenn für dich noch etwas zu tun bleibt, sobald du sie liest. Darum gibt der Pager dem, was meist von selbst endet, einen Moment, und erzählt von einer Ursache einmal ([Entscheidung 0362](decisions/0362-only-what-waits-for-the-maintainer-notifies.md)):

- **Ein Release, das von selbst gemergt wird, sagt nichts.** GitHub mergt einen Pull Request mit Auto-Merge binnen Sekunden nach seinem letzten Check, sodass seine Nachricht 🔀 Mergen für etwas anböte, das vorbei ist. Ist er eine halbe Stunde später noch offen, kommt die Nachricht doch, mit dem Hinweis, dass Auto-Merge an ist; und sie kommt sofort, wenn Auto-Merge ausgeschaltet wird. Ebenso wenig sagt eines, das der Release-Bot des Blueprints in seinem täglichen Lauf von selbst veröffentlicht: wo er das in seinem Pull Request sagt, oder ein Release aus bloßen Updates von Abhängigkeiten. Ein solches zeigt sich, wenn es zwei Tage später noch offen ist.
- **Ein Release, dessen Checks warten, bekommt eine halbe Stunde,** in der es vielleicht schon auf GitHub angestoßen wird. Dann kommt seine Nachricht einmal und wächst mit jedem Merge an Ort und Stelle ([unten](#wie-ein-release-erscheint)).
- **Ein Release, das scheitert, wartet auf seinen Neustart,** wie der Fehlschlag jedes anderen Workflows: zehn Minuten, bis einer startet, und so lange, wie er läuft. Ein Neustart, der auch scheiterte, meldet sich sofort.
- **Ein Fehlschlag wartet auf einen neueren Lauf seines Workflows,** der schon ansteht oder läuft, etwa den des Pushs mit der Korrektur, höchstens eine Stunde nach dem ersten Fehlschlag.
- **Ein Workflow, der kommt und geht, bekommt eine Stunde.** War er vor weniger als zwölf Stunden grün, hast du seinen letzten Fehlschlag heute gesehen: Der nächste ist nur neu, wenn er bleibt.
- **Eine Ursache benachrichtigt einmal.** Wenn ein Push mehrere Workflows scheitern lässt oder derselbe Workflow in mehreren Repositorys scheitert, etwa ein Scanner, den eine neue Sicherheitsmeldung erreicht hat, benachrichtigt die erste Nachricht. Die anderen kommen leise, jede mit eigenen Knöpfen im eigenen Thema, und nennen die, mit der sie kamen. Ist die grün und eine andere scheitert weiter, ist deren nächster Fehlschlag eine neue Nachricht, die benachrichtigt.
- **Die Bilder deines eigenen Pull Requests, der von selbst gemergt wird,** kommen leise.
- **Ein zweiter Kommentar zu einer Diskussion** binnen zehn Minuten nach dem ersten ersetzt dessen Nachricht leise, wie die schnellen Kommentare zu einem Issue einmal benachrichtigen.

Nichts geht verloren: Was leise kam, steht in seinem Thema, und [/open](#open-im-chat) zählt auf, was noch wartet.

## Wie ein Release erscheint

Ein Release-Bot kann die Checks seines Pull Requests mit jedem Push laufen lassen oder, wie der des Blueprints seit [dessen Entscheidung 1472](https://github.com/Dennis-Otto/repo-blueprint/blob/main/docs/decisions/1472-the-checks-run-once-for-a-release-and-once-for-a-merge.md), erst, wenn jemand das Release will: Bis dahin endet sein letzter Commit mit `[skip ci]`, die Pflicht-Checks fehlen, und nichts kann ihn mergen. Der Pager liest diesen Commit und hält fehlende Checks darum weder für grün noch für gescheitert ([Entscheidung 0366](decisions/0366-a-release-whose-checks-wait-goes-out-with-one-press.md)). In jedem anderen Repository zeigt sich ein Release, sobald es grün ist, mit 🔀 **Mergen**.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/how-a-release-goes-out.de.dark.svg">
  <img src="images/diagrams/how-a-release-goes-out.de.svg" alt="Wie ein Release erscheint: Ein Merge in main gibt dem Release-Pull-Request einen neuen Head, dessen letzter Commit keinen Check startet, denn der Release-Bot des Blueprints lässt sie einmal laufen, bevor das Release gemergt wird. Veröffentlicht der Bot von selbst, einmal am Tag oder für bloße Updates von Abhängigkeiten, sagt der Pager nichts. Sonst kommt seine Nachricht nach einer halben Stunde, einmal, mit dem, was im Release steckt, und dem Knopf Veröffentlichen, und jeder weitere Merge ändert sie an Ort und Stelle. Ein Druck schaltet Auto-Merge ein; wo GitHub das der App verweigert, startet der Pager die Checks im Namen des Maintainers und mergt selbst. Die Checks laufen. Sind sie grün, erscheint das Release, und eine leise Zeile sagt es. Scheitert ein Check, den es braucht, auch beim Neustart, benachrichtigt die Nachricht, mit dem, was kaputt ist, und mit Neu starten und Fix starten.">
</picture>

- **Es wartet:** Seine Nachricht sagt, was darin steckt, und bietet 🚀 **Veröffentlichen** an. Sie benachrichtigt einmal; jeder Merge, der zum Release dazukommt, ändert sie, auch wenn er eine andere Version daraus macht. Auch der tägliche Lauf des Release-Bots kann seine Checks laufen lassen, dann ist es grün und bietet 🔀 **Mergen** an.
- **🚀 Veröffentlichen** schaltet den Auto-Merge von GitHub ein, als App und mit den Berechtigungen, die sie hat. Der Release-Bot lässt dann die Checks laufen, GitHub mergt, sobald sie grün sind, und was bis dahin in `main` gemergt wird, geht mit. Die Nachricht sagt *🚀 Unterwegs*, und `/open` zählt das Release nicht mehr auf.
- **Wo GitHub das der App verweigert,** deren Berechtigung *Pull requests* nur liest, oder wo das Repository kein Auto-Merge erlaubt, bringt der Pager das Release selbst heraus: Er startet den Workflow *Release* in deinem Namen mit `GITHUB_USER_TOKEN`, dessen Lauf die Checks bringt, erneut für jeden Head, den ein Merge in `main` erzeugt, und mergt den Head, der grün ist. Ohne das Token sagt der Knopf, dass du Auto-Merge im Pull Request einschaltest.
- **✋ Zurückhalten** nimmt es zurück, solange es unterwegs ist: Auto-Merge geht aus, oder der Pager lässt davon ab, und es wartet wieder.
- **Erschienen:** Die Nachricht sagt *✅ Veröffentlicht*, und eine Zeile darunter, *🎉 Release 1.2.3 ist erschienen*, kommt leise, wenn du 🚀 Veröffentlichen gedrückt hast.
- **Festgefahren:** Scheitert ein Check, den die Regeln von `main` verlangen, und sein Neustart auch, wird die Nachricht zu *⛔ Release 1.2.3 hängt fest*, mit dem Job, seinem Schritt und seinem ersten Fehler, und benachrichtigt, auch für ein Release mit Auto-Merge, das der Chat nicht zeigte. 🔁 **Neu starten** lässt den Check erneut laufen, und 🛠 **Fix starten** gibt ihn Claude. Derselbe Fehlschlag am nächsten Head ändert nur die Nachricht. Ein Release, das sechs Stunden nach dem Wunsch noch offen ist, eines, das GitHub offen lässt, obwohl es grün ist, und eines, dessen Pull Request geschlossen wurde, sagen es ebenso.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-wanted-de.dark.png">
  <img src="images/screenshots/chat-wanted-de.png" alt="Das Release 1.7.0 von Dennis-Otto/paperless-sync in seinem Thema: seine Hinweise unter Neue Funktionen, dass seine Checks erst laufen, wenn es erscheinen soll, und die Knöpfe Veröffentlichen, Später und Ignorieren. Nach Veröffentlichen sagt dieselbe Nachricht, dass es unterwegs ist und von selbst erscheint, sobald seine Checks grün sind, mit dem Knopf Zurückhalten, und zwölf Minuten später sagt eine Zeile, dass das Release 1.7.0 erschienen ist">
</picture>

## Die Versionshinweise in deiner Sprache

Die Repositorys schreiben ihre Changelogs auf Englisch, und GitHub behält sie so. Ein Pager auf Deutsch zeigt die Versionshinweise eines Release trotzdem auf Deutsch ([Entscheidung 0020](decisions/0020-the-notes-of-a-release-come-in-the-language-of-the-pager.md)):

- **Die Überschriften sofort,** aus dem Katalog des Pagers: die Arten von Änderungen von release-please, des Blueprints und von Keep a Changelog, etwa *Neue Funktionen* für *Features*, *Fehlerbehebungen* für *Bug fixes* oder *Bug Fixes* und *⚠ Inkompatible Änderungen* für *⚠ BREAKING CHANGES*. Eine Überschrift, die keine Art von Änderung nennt, bleibt, wie sie ist.
- **Die Punkte eine Minute später,** vom Steuer-Repository: Sobald die Nachricht auf Englisch hinausging, schickt der Pager `pager-translate` mit den Worten jedes Punkts und Textes, ohne seinen Bereich, etwa `deps:`, der bleibt, wie er ist, und das Claude des Steuer-Repositorys übersetzt sie mit dem Abo des Maintainers, nie mit einem API-Key. Seine Antwort bearbeitet die Nachricht an Ort und Stelle, was niemanden benachrichtigt.
- **Geprüft, Zeile für Zeile:** Eine übersetzte Zeile, die einen Verweis wie #791 oder einen Namen aus Code wie `anchore/syft`, `v1.56.0`, `node_modules` oder `.github` verloren hat, die einen Link hinzufügt, den ihre englische Zeile nicht hat, etwa eine URL, einen Host wie `example.com`, eine E-Mail-Adresse, eine Erwähnung wie `@a_bot` oder einen Befehl wie `/start`, die Telegram von selbst verlinken würde, die nichts sagt oder länger als 450 Zeichen ist, behält ihr Englisch; eine Antwort mit einer anderen Zahl von Zeilen oder mit mehr als 2400 Zeichen insgesamt ändert nichts.
- **Einmal pro Versionshinweise:** Der Eintrag des Release behält die Übersetzung, sodass eine spätere Änderung seiner Nachricht, etwa *gemergt* oder ein neuer Head mit denselben Versionshinweisen, nicht noch einmal fragt. Versionshinweise, die sich ändern, etwa durch eine Bearbeitung des Pull Requests, fragen neu, und ebenso ein Pager, der seither eine andere Sprache spricht; bis seine Antwort kommt, zeigt er das Englisch. Solange ein Release wartet oder unterwegs ist, ändert jeder Merge seine Versionshinweise: Die Zeilen, die es schon hatte, bleiben übersetzt, neue stehen auf Englisch da, und der Pager fragt höchstens alle drei Stunden nach ihnen, oder wenn das Release bereit zum Mergen ist. Eine Frage, die scheiterte, etwa an einem kaputten Netz, geht noch einmal mit dem Ereignis, das GitHub erneut zustellt, oder mit der nächsten Prüfung des Release.
- **Englisch, wenn sie nicht kommt:** Ein Steuer-Repository, das nicht antwortet, oder eines ohne den Job für `pager-translate` lässt das Englisch stehen, und ebenso ein Pager auf Englisch, der nichts fragt.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-release-de.dark.png">
  <img src="images/screenshots/chat-release-de.png" alt="Die Nachricht des Release 1.7.0 von Dennis-Otto/paperless-sync in seinem Thema: seine Hinweise unter Neue Funktionen, übersetzt, und dass alle Checks grün sind und Mergen es veröffentlicht, mit den Knöpfen Mergen, Später und Ignorieren">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-notes-of-a-release.de.dark.svg">
  <img src="images/diagrams/the-notes-of-a-release.de.svg" alt="Die Versionshinweise in deiner Sprache: Die Checks eines Release-Pull-Requests bestehen, und der Pager zeigt seine Nachricht sofort, mit den Überschriften der Versionshinweise in der Sprache des Pagers und den Punkten auf Englisch, was benachrichtigt. Ein Pager auf Englisch und Versionshinweise, nach denen schon gefragt wurde, enden hier. Sonst schickt der Pager die Punkte ohne ihre Bereiche an das Steuer-Repository, dessen Claude sie mit dem Abo des Maintainers übersetzt. Der Pager prüft jede Zeile: Eine, die einen Verweis wie #791 oder einen Namen aus Code verloren hat, behält ihr Englisch. Dann bearbeitet er die Nachricht an Ort und Stelle, ohne Benachrichtigung, und behält die Übersetzung für spätere Änderungen der Nachricht. Ohne Antwort bleibt das Englisch.">
</picture>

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
- **[Bericht eines Laufs](#fragen-und-berichte-deiner-agenten) in seinem Thema**, *von Anfang an done*: 🗑 Thema löschen

Eine Sache, die ⏰ Später beiseitegelegt hat, bietet bis zu ihrer Rückkehr zwei weitere Knöpfe an, ⏰ Morgen früh und ⏰ In einer Woche.

Ein neuer Kommentar von jemand anderem öffnet einen Beitrag, der *sent* oder *done* ist, wieder: ein Issue oder einen Pull Request mit den Knöpfen von *new*, eine Diskussion gleich mit ihrem Entwurf (*drafting*). Zwei Arten von Einträgen eines Alarms kann Claude nicht beheben: ein scheiterndes Ereignis von GitHub und das Hochladen der Social Preview.

- **🔀 Mergen** fragt GitHub erneut nach dem Pull Request und merged ihn per Squash nur an dem Stand, den die Nachricht zeigte, solange er noch clean ist; ein geändertes Release wartet wieder auf seine Checks. Solange GitHub prüft, ob er sich mergen lässt, wartet der Druck ein paar Sekunden und fragt erneut, und einer, der sich nicht mergen lässt, sagt, warum: ein Check, der nicht grün ist, ein Branch, der zurückliegt, oder ein Konflikt.
- **🚀 Veröffentlichen** und **✋ Zurückhalten** lassen ein Release gehen, dessen Checks warten, und nehmen es zurück ([oben](#wie-ein-release-erscheint)). Der Knopf nennt die Version, die seine Nachricht zeigte, sodass ein alter nie eine andere veröffentlicht. Ein zweiter Druck und einer, nachdem jemand anders es gemergt hat, ändern nichts und sagen, was aus dem Release wurde.
- **✅ Senden** postet den Entwurf, dessen Version sein Knopf trägt, genau so, wie die Nachricht ihn zeigte, im Namen des Maintainers, und in einer Diskussion als App; ein älterer Knopf derselben Sache lehnt ab. **✏️ Bearbeiten** bittet um den neuen Text als Antwort auf seine Rückfrage und zeigt ihn als nächsten Entwurf, der von da an der eigene des Maintainers ist: Kein Entwurf des Steuer-Repositorys ersetzt ihn, auch nicht der eines Jobs, der noch läuft. Jede Rückfrage wartet einen Tag auf ihre Antwort, unabhängig von den anderen, also können Rückfragen mehrerer Entwürfe, oder zwei eines Entwurfs, zugleich warten, und eine Antwort auf jede von ihnen wird der Entwurf ihrer eigenen Sache, nie eine Frage an das Steuer-Repository.
- **❤️ Reagieren** setzt ein ❤️ an den Kommentar, den die Nachricht zeigt, in deinem Namen, oder in einer Diskussion als App, wie ✅ Senden postet. Mehr Antwort braucht ein Dank nicht, also ist die Sache damit erledigt ([Entscheidung 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)). Sein Knopf nennt den Kommentar, sodass ein ❤️ nie an einem neueren landet, den die Nachricht nicht zeigte.
- **🤖 Assistent nochmal** startet den Workflow `issue-assistant.yml` des Repositorys auf dem Issue mit `override`, im Namen des Maintainers. Ein Repository, dessen Issue-Assistent den Override noch nicht kennt, antwortet mit 422, und der Knopf sagt das; ein Repository ohne den Workflow des Issue-Assistenten, oder eines, das `GITHUB_USER_TOKEN` nicht sieht, antwortet mit 404, und der Knopf sagt, dass es keinen Issue-Assistenten hat und nichts gestartet wurde. Nur ein Repository mit dem Issue-Assistenten von [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint) hat den Workflow, wie [Was ein beobachtetes Repository braucht](setup.de.md#was-ein-beobachtetes-repository-braucht) zeigt.
- **🔁 Neu starten** liest jeden Lauf, den die Einträge nennen, mit einem Token der App für `actions: read`, und startet seine gescheiterten Jobs erneut, wie *Re-run failed jobs* auf GitHub, mit einem Token für `actions: write`.
    - Ein Lauf, der noch läuft oder dessen neuerer Versuch läuft, und einer, der bei einem neuen Versuch schon grün wurde, bleiben, wie sie sind, und der Knopf sagt das; die Nachricht eines Workflows, dessen Lauf grün wurde, wird damit ✅.
    - Die Einträge eines Laufs, der erneut läuft, zeigen *🔁 läuft erneut …* in der Nachricht, die sich an Ort und Stelle ändert, bis der Lauf wieder scheitert oder grün wird: Ein Erfolg schließt das Issue des Bot-Health-Bots oder beendet den Fehlschlag des Releases, was den Eintrag herausnimmt, und der letzte macht den Alarm ✅.
    - Der Knopf kostet keinen Lauf von Claude, daher steht er vorn, für einen kurzen Ausfall von GitHub, etwa einen Download, der mit 504 antwortete.
    - In der Nachricht eines [Workflows](#ein-workflow-der-auf-main-scheitert) startet er die gescheiterten Jobs des neuesten gescheiterten Laufs erneut, nach demselben Blick, und die Nachricht sagt *🔁 Die gescheiterten Jobs laufen erneut …*, bis der Lauf wieder scheitert, was sie ändert, grün wird, was sie ✅ macht, oder abgebrochen wird, von Hand oder von der Concurrency-Gruppe seines Workflows, was 🔁 Neu starten mit dem Hinweis *⏹ Der erneute Lauf wurde abgebrochen.* zurückbringt.
- **✍️ Antwort entwerfen** und **🛠 Fix starten** schicken die Sache an das Steuer-Repository, dessen Antwort wie unten beschrieben zurückkommt.
    - Jeder ist ein Lauf von Claude mit dem Abo des Maintainers, der auf dessen Wochenlimit zählt, und die Antwort nennt sein Modell, seinen Aufwand und seine Tokens; ein Fix, der in den Logs einen Ausfall von GitHub oder eines Downloads findet, etwa eine 504, eine Zeitüberschreitung oder `error connecting to api.github.com`, ändert nichts und schlägt 🔁 **Neu starten** mit einem Knopf ✅ **Bestätigen** vor; ein Job, der fehlschlägt, bringt seinen Knopf zurück, und ebenso ein Job, der binnen einer Stunde keine Antwort schickte: Der Zeitplan gibt seiner Sache die Knöpfe einmal zurück, als neue Nachricht mit der Notiz *⌛ Keine Antwort vom Steuer-Repository*.
- **Ein Knopf pro Option** beantwortet die [Frage eines Agenten](#fragen-und-berichte-deiner-agenten) und speichert die Antwort; ein Text in ihrem Thema beantwortet sie in den eigenen Worten des Maintainers.
- **⏰ Später** bringt die Sache nach `LATER_HOURS` als neue Nachricht zurück, außer sie endet vorher: Eine Sache, die GitHub inzwischen beendet, etwa ein dort geschlossenes Issue, ein Alarm, dessen letzter Eintrag grün wurde, oder ein auf GitHub gemergtes Release, vergisst ihr Später, sodass ihre Nachricht keine Rückkehr verspricht und nichts zurückkommt; ein Release, das ein Update wieder bereit macht, behält es. Bis dahin sagt die Nachricht, wann sie zurückkommt, in der Zeitzone von `TIME_ZONE`: *⏰ Zurück am 04.11.2026 um 12:00 UTC.*
    - Nach dem Druck bietet es unter den Knöpfen andere Zeitpunkte an ([Entscheidung 0356](decisions/0356-later-offers-other-moments-once-pressed-and-clear-asks-first.md)): ⏰ **Morgen früh**, der nächste Morgen, also das Ende deiner [Ruhezeiten](#ruhezeiten), falls sie zwischen 4:00 und 12:00 enden, sonst 8:00, und ⏰ **In einer Woche**, dieser Morgen eine Woche später. In der Nacht ist es der Morgen, der bevorsteht, und in den drei Stunden vor einem der nächste. ⏰ Später selbst bringt seine Stunden zurück.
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
    - Das Thema eines Berichts eines Laufs hat ihn auch, und sein Druck löscht mit dem Thema den kleinen Eintrag des Berichts. Wo die Instanz `DONE_TOPIC_HOURS` setzt, löscht der Zeitplan die Themen erledigter Sachen und der Berichte von selbst, wie [Ein Thema pro Sache](#ein-thema-pro-sache) sagt.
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

## Ein Workflow, der auf main scheitert

GitHub schickt dem Auslöser jedes Laufs, der scheitert, eine Mail, und die Agenten des Pagers handeln als der Maintainer: Ein Workflow, der immer wieder scheitert, etwa einer, dessen Download bei einem Ausfall von GitHub brach, schickt eine Mail pro Lauf. Der Pager meldet ihn einmal, in einer Nachricht pro Workflow, sodass die Mails von GitHub Actions aus sein können ([Einrichten](setup.de.md#später)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-workflow-that-fails.de.dark.svg">
  <img src="images/diagrams/a-workflow-that-fails.de.svg" alt="Ein Workflow, der auf main scheitert: Ein Lauf eines Workflows scheitert auf main, bei einem Push, einem Zeitplan, einem Bot oder einem Start von Hand. Ein Neustart, der auch scheiterte, zeigt sich sofort. Ein erster Versuch wartet zehn Minuten ungesehen, denn der Bot der Checks startet die Tests und ein Release neu, und solange ein neuerer Lauf unterwegs ist. Wird einer grün, zeigt sich nichts. Sonst kommt eine Nachricht für den Workflow, mit dem Job, dem Schritt, dem ersten Fehler und der Änderung, die ihn brachte, und mit Neu starten, Fix starten und Ignorieren. Sie benachrichtigt, außer ein Fehlschlag aus demselben Grund tat es schon. Jeder Lauf, der wieder scheitert, ändert sie an Ort und Stelle, mit wie oft und wann. Ein Lauf, der die gescheiterten Jobs besteht, macht sie grün, und der nächste Fehlschlag öffnet eine neue Nachricht in ihrem Thema.">
</picture>

- **Was zählt:** ein Lauf jedes Workflows außer denen eines Releases, die der Alarm hat, der als *failure*, *timed out* oder *startup failure* auf dem Standard-Branch endet, in einem Lauf des Repositorys selbst außerhalb eines Pull Requests: ein Push, ein Zeitplan, ein Bot wie *Findings* oder *After the checks*, oder ein Start von Hand auf `main`. Ein Lauf eines Pull Requests, eines anderen Branches oder eines Forks bedeutet nichts, ebenso einer, der abgebrochen oder übersprungen wurde: Ein Pull Request zeigt seine Checks selbst. Ein Job von GitHub Actions, den ein Ruleset verlangt, ist ein Teil seines Laufs und meldet sich mit ihm, und ein Issue des Bot-Health-Bots zählt als der Lauf, den es nennt.
- **Erst wenn ein Neustart nicht half:** *After the checks*, der Bot der Checks des Blueprints, startet die gescheiterten Jobs der Tests und eines Releases binnen Minuten noch einmal. Darum wartet der Fehlschlag eines ersten Versuchs ungesehen: Sobald `WAIT` aus `src/workflows.ts`, 10 Minuten, um ist, liest der Zeitplan den Lauf. Ein Neustart, der noch läuft, bekommt 10 Minuten mehr, einer, der grün wurde, beendet die Sache ohne Nachricht, und sonst kommt ihre Nachricht, 10 bis 25 Minuten nach dem Fehlschlag. Ein neuerer Lauf, der schon unterwegs ist, bekommt ebenso 10 Minuten mehr, höchstens eine Stunde lang, und ein Workflow, der in den letzten zwölf Stunden grün war, von Anfang an eine Stunde. Ein Neustart, der auch scheiterte, der zweite Versuch oder ein späterer, zeigt sich sofort.
- **Eine Nachricht pro Workflow,** etwa *🔴 Docs scheitert auf main in Dennis-Otto/player-switch-for-autodarts*, in einem eigenen Thema: die Jobs, die im zuletzt gescheiterten Versuch scheiterten, höchstens fünf, jeder mit seinem Log verlinkt und mit dem gescheiterten Schritt, oder der Lauf, wenn GitHub sie nicht auflistet, und wann er scheiterte. Jeder Lauf, der wieder scheitert, ändert sie an Ort und Stelle, ohne Benachrichtigung: *3-mal gescheitert seit dem 08.11.2026 um 08:47 UTC, zuletzt am 08.11.2026 um 11:20 UTC*, jeder Zeitpunkt in der Zeitzone von `TIME_ZONE`, ohne sie in UTC.
- **Wieder grün:** Ein Neustart des gescheiterten Laufs, der grün wird, oder ein neuerer Lauf, in dem kein gescheiterter Job lief, ohne zu bestehen, macht sie ✅. Ein neuerer Lauf, der einen solchen Job übersprang, wie *After the checks* einen Job pro Ereignis ausführt, beendet nichts, und ein Job, den er nicht mehr auflistet, ist aus dem Workflow verschwunden. Der nächste Fehlschlag öffnet eine neue Nachricht in ihrem Thema, die benachrichtigt.
- **Was ihn brach:** der erste Fehler, den der erste dieser Jobs auf der Seite seines Laufs zeigt, als Zitat von höchstens 300 Zeichen, und die Änderung, nach der der Workflow zuerst scheiterte, *Seit: feat: a share link for every document (#309)*, mit ihrem Commit verlinkt, wenn ein Push sie brachte. Ein Fehler, der nur einen Exit-Code nennt, bleibt weg. Beide stehen da, wie GitHub sie hat, maskiert, und das Steuer-Repository bekommt vom Fehler kein Wort: Es liest die Logs selbst.
- **🔁 Neu starten** startet die gescheiterten Jobs des neuesten gescheiterten Laufs erneut; **🛠 Fix starten** schickt den Lauf an das Steuer-Repository, dessen Antwort ein Pull Request ist, ein Grund, warum nicht, oder nach einem Ausfall 🔁 Neu starten; **✖ Ignorieren** hält den Workflow still, bis ein Lauf von ihm grün wird.
- **Ein erneuter Lauf, der abgebrochen wird,** von Hand oder von der Concurrency-Gruppe seines Workflows, endet ohne Ergebnis: Die Nachricht, an Ort und Stelle geändert, scheitert wieder, mit 🔁 Neu starten und dem Hinweis *⏹ Der erneute Lauf wurde abgebrochen.* Jeder andere abgebrochene Lauf bedeutet nichts, wie bisher.
- **Was es kostet:** Ein Fehlschlag liest die Jobs seines Versuchs einmal, mit einem Token für `actions: read`, und schreibt seine Sache einmal; einer, der sich zeigt, liest auch die Fehler eines Jobs, mit einem Token für `checks: read`; ein Erfolg liest die Jobs seines Laufs nur, solange sein Workflow scheitert, und schreibt nur, wenn er die Sache beendet; ein abgebrochener Lauf liest seine Sache einmal und schreibt nur, wenn er einen erneuten Lauf von 🔁 Neu starten beendet. Jeder Lauf kommt einmal, als Ende seiner Check-Suite, deren Lauf der Pager mit demselben Token liest, sodass ein Erfolg auf main einen Lesezugriff auf Workers KV kostet und ein Lauf, der seine Jobs übersprungen hat, nichts außer seiner Anfrage ([Kosten](costs.de.md)).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-workflow-de.dark.png">
  <img src="images/screenshots/chat-workflow-de.png" alt="Das Thema 🔴 Docker E2E in paperless-sync von Repo Pager: Docker E2E scheitert auf main, im Job nextcloud beim Schritt Run the end-to-end tests, mit seinem ersten Fehler als Zitat, dass der Link eines synchronisierten Dokuments in Nextcloud 35 keine Seite öffnet, und der Änderung, seit der er scheitert, ein Freigabelink für jedes synchronisierte Dokument, mit den Knöpfen Neu starten, Fix starten und Ignorieren">
</picture>

## Eine Diskussion

Eine neue Diskussion, oder ein Kommentar zu einer, von jemand anderem als dem Maintainer oder einem Bot ist ebenfalls ein Beitrag, mit einem eigenen Thema, etwa *💬 demo#31 How do I start?*.

Der Pager bittet das Steuer-Repository sofort um ihren Entwurf, denn ihre Knöpfe senden, bearbeiten oder ignorieren diesen Entwurf, wie [Entscheidung 0006](decisions/0006-a-discussion-gets-its-draft-at-once-and-the-reply-of-the-app.md) erklärt: Die Nachricht zeigt die Diskussion, oder den Kommentar mit seinem Autor, und *✍️ Das Steuer-Repository entwirft eine Antwort …*, und der Entwurf folgt mit ✅ **Senden**, ✏️ **Bearbeiten** und ✖ **Ignorieren**.

✅ Senden postet genau diesen Entwurf mit `addDiscussionComment` der GraphQL-API von GitHub, mit einem Token der App für `discussions: write` dieses einen Repositorys, also erscheint die Antwort als die der App: an der Diskussion selbst, oder im Thread des Kommentars, auf den sie antwortet, was bei einer Antwort auf eine Antwort der Thread ihres Elternkommentars ist, denn GitHub schachtelt nur eine Ebene.

Ein Entwurf, der nicht angefragt werden konnte, etwa weil die App nicht auf dem Steuer-Repository installiert ist, lässt die Nachricht mit ✍️ **Antwort entwerfen** und einer Notiz, die sagt, warum.

Eine Diskussion ist eine Sache, mit ihrer Nummer als Schlüssel, die GitHub mit denen der Issues und Pull Requests zusammen zählt. Ein neuer Kommentar von jemand anderem wird zur Nachricht, auf die die Antwort antwortet, mit einem neuen Entwurf: Solange die Sache offen ist, ersetzt eine neue Nachricht die alte, binnen zehn Minuten nach der letzten leise, und sobald ihre Antwort gesendet ist, öffnet die Sache wieder in ihrem Thema, in dem die alte Nachricht als Verlauf bleibt.

Eine Diskussion, die der Maintainer ignoriert hat, bleibt ignoriert, bis ↩️ Zurückholen sie wieder öffnet oder ihr Eintrag 30 Tage später verfällt. Keine Sache kommt von einer Diskussion des Maintainers, samt ihren Kommentaren, denn GitHub benachrichtigt ihren Autor selbst über jeden Kommentar, und von den eigenen Antworten der App, die als Kommentare eines Bots zurückkommen.

Eine Diskussion, um die sich GitHub schon gekümmert hat, braucht keine Antwort des Pagers, so wie Bilder keine mehr brauchen, sobald ihr Pull Request geschlossen ist: Wenn der Maintainer auf GitHub selbst antwortet, auf die Diskussion oder in einem ihrer Threads, wenn eine Antwort markiert wird, oder wenn die Diskussion geschlossen, gelöscht oder in ein anderes Repository verschoben wird, ist ihre offene Sache erledigt.

Ihre Knöpfe gehen, ihr Thema bekommt ✅, und ihre Nachricht sagt, warum, etwa *💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.*, an Ort und Stelle bearbeitet, was niemanden benachrichtigt. Ein Job, der noch für sie entwirft, findet die Sache erledigt, und sein Entwurf wird nicht gezeigt. Ein neuer Kommentar von jemand anderem öffnet sie danach wieder, wie nach einer gesendeten Antwort.

**Ein Kommentar wartet, was immer aus der Frage wird** ([Entscheidung 0359](decisions/0359-a-comment-waits-whatever-becomes-of-its-question.md)):

- **Jemand anderes markiert eine Antwort, während ein Kommentar wartet,** oft mit dem Dank dafür eine Sekunde zuvor: Die Sache bleibt offen, mit *✅ Auf GitHub wurde eine Antwort markiert.* und ❤️ Reagieren. Erledigt ist sie, wenn der Maintainer die Antwort selbst markiert oder dieser Kommentar die Antwort ist.
- **Ein Kommentar unter einer Frage, die ihre Antwort hat,** kommt wie jeder andere, denn er kann etwas Weiteres fragen. Ebenso gut kann er sich nur bedanken, also wird kein Entwurf angefragt, bevor du ✍️ Antwort entwerfen drückst.

Ein Entwurf, den der Maintainer mit ✏️ Bearbeiten geschrieben hat, bleibt seiner ([Entscheidung 0009](decisions/0009-a-discussion-that-github-dealt-with-is-done-and-an-own-draft-stays.md)). Ein Job, der noch entwarf, als sein Text kam, etwa einer für einen neueren Kommentar, ersetzt ihn nicht mehr: Sein Entwurf kommt als Nachricht zum Lesen ohne Knöpfe in das Thema der Sache, und ✅ Senden postet weiter seinen Text. Auch ein neuer Kommentar von jemand anderem behält ihn: Die neue Nachricht zeigt den Kommentar mit seinem Text als Entwurf, eine Notiz sagt es, und kein Job entwirft einen anderen, sodass er ihn mit ✏️ Bearbeiten für den neuen Kommentar ändert.

Das Steuer-Repository führt die Jobs einer Sache nacheinander aus. Ein Kommentar, der kommt, während der Entwurf zu einem älteren noch geschrieben wird, wartet auf ihn: Der Pager zeigt den neuen Kommentar sofort, verwirft den älteren Entwurf, wenn er kommt, damit keine Antwort auf den älteren Kommentar in den Thread des neueren gehen kann, und fragt dann den Entwurf zum neuesten Kommentar an. ✅ Senden postet an der Diskussion selbst, wenn der Kommentar, auf den die Antwort antwortet, gelöscht ist, wie GitHubs `NOT_FOUND` dafür sagt, damit die freigegebene Antwort nicht verloren geht.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-reply-to-a-discussion.de.dark.svg">
  <img src="images/diagrams/the-reply-to-a-discussion.de.svg" alt="Die Antwort auf eine Diskussion: Jemand anderes als der Maintainer oder ein Bot eröffnet eine Diskussion oder kommentiert eine. Eine Diskussion des Maintainers endet hier. Sonst zeigt der Pager sie in ihrem Thema und bittet das Steuer-Repository sofort um einen Entwurf, den Claude in der Stimme des Maintainers schreibt. Der Entwurf kommt mit Senden, Bearbeiten und Ignorieren, und bei einem Kommentar mit einem Herz. Senden postet genau diesen Entwurf als App des Pagers, im Thread des Kommentars, auf den er antwortet, oder an der Diskussion selbst. Ein neuer Kommentar von jemand anderem wird zur Nachricht, auf die geantwortet wird, mit einem neuen Entwurf im selben Thema, während ein Text, den der Maintainer selbst geschrieben hat, der Entwurf bleibt. Wenn der Maintainer auf GitHub selbst antwortet oder eine Antwort markiert, oder die Diskussion geschlossen wird, ist die Sache erledigt: Ihre Knöpfe gehen, und ihr Thema bekommt einen Haken. Eine Antwort, die jemand anderes markiert, lässt einen wartenden Kommentar offen.">
</picture>

## Ein Kommentar zu einem Issue oder Pull Request

Ein Kommentar von jemand anderem als dem Maintainer oder einem Bot zu einem Issue oder Pull Request von jemand anderem, ein Review eines solchen Pull Requests und ein Kommentar in seinem Code, etwa eine Antwort im Thread eines Reviews, der übliche Ort einer Antwort darauf, ist die neueste Nachricht seines Beitrags, auf die die Antwort antwortet, damit eine Antwort auf die Frage des Maintainers den Chat erreicht, wie ein neuer Kommentar zu einer Diskussion ([Entscheidung 0011](decisions/0011-a-comment-on-an-issue-or-a-pull-request-edits-its-thing-and-notifies-once.md)). Ein Issue oder Pull Request des Maintainers oder eines Bots macht keine Sache, samt seinen Kommentaren, denn GitHub benachrichtigt seinen Autor selbst über jeden Kommentar, und ein Kommentar eines Bots, etwa einer des Issue-Assistenten, bedeutet nichts.

- **Eine offene Sache** behält ihre Nachricht: Sie nennt den Kommentar und seinen Autor, etwa *💬 Neuer Kommentar zu einem Issue in demo von hubot*, mit dem Link zum Kommentar, an Ort und Stelle bearbeitet, was niemanden benachrichtigt.
    - Darum tut es eine Nachricht darunter in ihrem Thema, *💬 hubot hat kommentiert: #12 It breaks*, die auf ihre Nachricht antwortet, im Thema wie in einem Chat ohne Themen, und ⬇️ **Zeigen** hat, das die Nachricht der Sache mit ✍️ Antwort entwerfen ans Ende des Themas zurückbringt.
    - Eine Nachricht, die neu ging, etwa weil der Maintainer ihr Thema gelöscht hat, nennt den Kommentar und benachrichtigt selbst, ohne eine zweite darunter. Die Kommentare, die innerhalb von zehn Minuten folgen, bearbeiten nur die Nachricht, sodass einige schnelle Kommentare einmal benachrichtigen.
    - Ein Entwurf, um den der Maintainer gebeten hat, wird für den Kommentar neu geschrieben: Ein Job, der noch entwirft, verwirft seinen Entwurf, wenn er kommt, und fragt den nächsten an, und ein gezeigter Entwurf geht, und ein neuer wird sofort angefragt.
    - Ein Text, den er mit ✏️ Bearbeiten geschrieben hat, bleibt sein Entwurf, wie in einer Diskussion, mit einer Notiz, dass ein neuer Kommentar kam.
- **Eine Sache, deren Antwort gesendet ist**, oder um die sich GitHub gekümmert hat, öffnet wieder in ihrem Thema mit ✍️ **Antwort entwerfen**, in dem die alte Nachricht als Verlauf bleibt, als neue Nachricht, die benachrichtigt.
- **Eine ignorierte Sache** bleibt ignoriert, bis ↩️ Zurückholen sie wieder öffnet oder ihr Eintrag 30 Tage später verfällt.
- **Eine unbekannte Sache**, von vor dem Pager oder deren Eintrag verfallen ist, kommt als neue.

Derselbe Kommentar zweimal, wie GitHub ein Ereignis erneut zustellt, wenn seine Antwort verloren ging, ändert nichts. Ebenso wenig ändert ein Ende aus der Zeit vor dem neuesten Kommentar oder der neuesten Aktivität, die die Sache zeigt, etwa eine Antwort des Maintainers, deren Ereignis scheiterte und erst wiederkam, als jemand schon darauf geantwortet hatte: Der Pager vergleicht die Zeiten, die GitHub nennt, und diese Antwort wartet weiter.

Ein Kommentar des Maintainers auf GitHub selbst, und das Issue geschlossen, gelöscht, etwa Spam, oder in ein anderes Repository verschoben, oder der Pull Request geschlossen oder gemergt, machen die offene Sache erledigt, wie bei einer Diskussion: Ihre Knöpfe gehen, ihr Thema bekommt ✅, und ihre Nachricht sagt, warum, etwa *💬 Du hast auf GitHub geantwortet, also sendet der Pager nichts.*, *Auf GitHub geschlossen.* oder *🔀 Gemergt.*, an Ort und Stelle bearbeitet. Ein Kommentar von jemand anderem, den er nicht beantwortet hat, etwa der Dank, mit dem jemand sein Issue schließt, behält ❤️ Reagieren.

✍️ Antwort entwerfen schickt dann `issueComment` mit der Sache, den Kommentar, auf den die Antwort antwortet. All das braucht das Ereignis *Issue comment* der App, das ihre Berechtigungen *Issues* und *Pull requests* abdecken; ohne es schließt eine Sache trotzdem mit ihrem Issue oder Pull Request.

Ein Review kommt ebenso ([Entscheidung 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Seine Nachricht sagt *💬 Neues Review zu einem Pull Request in demo von hubot*, und seine Benachrichtigung *💬 hubot hat ein Review geschrieben: #14 Fix it*, mit dem Text des Reviews als Zitat; ein Kommentar im Code ist ein *Neuer Kommentar zu einem Pull Request*.

Ein Review, das selbst nichts sagt, wie GitHub eines für jede Antwort im Thread eines Review-Kommentars macht, kommt als dieser Kommentar, während eine Zustimmung oder eine Bitte um Änderungen ohne Worte als solche eine Neuigkeit ist. Ein Review oder ein Kommentar im Code des Maintainers ist seine Antwort auf GitHub, die die Sache erledigt, sodass der übliche Weg eines Reviews, seine Bitte um Änderungen, sie beendet, bis der Beitragende antwortet.

Ein Review und ein Kommentar im Code haben eigene IDs, also vergleicht der Pager jeden mit dem neuesten seiner Art, und der Entwurf nennt ihn als `review` oder `reviewComment` statt `issueComment`. All das braucht die Ereignisse *Pull request review* und *Pull request review comment* der App, die ihre Berechtigung *Pull requests* abdeckt.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-comments-of-a-contribution.de.dark.svg">
  <img src="images/diagrams/the-comments-of-a-contribution.de.svg" alt="Die Kommentare eines Beitrags: Jemand anderes als der Maintainer oder ein Bot kommentiert, reviewt, pusht neue Commits, öffnet wieder oder gibt zum Review frei, bei einem Issue oder einem Pull Request von jemand anderem. Eines des Maintainers oder eines Bots, dasselbe Ereignis noch einmal und eine ignorierte Sache enden hier. Eine offene Sache nennt den Kommentar, das Review oder die Neuigkeit in ihrer Nachricht, an Ort und Stelle bearbeitet, und eine Nachricht darunter in ihrem Thema benachrichtigt, einmal für einige schnelle; ein Entwurf, um den der Maintainer gebeten hat, wird für einen Kommentar oder ein Review neu geschrieben, während ein Text, den er selbst geschrieben hat, der Entwurf bleibt. Eine Sache, deren Antwort gesendet ist oder um die sich GitHub gekümmert hat, etwa mit einer Bitte um Änderungen, öffnet wieder in ihrem Thema mit Antwort entwerfen, und ein Issue, das der Pager nie gezeigt hat, kommt als neue Sache. Wenn der Maintainer auf GitHub selbst kommentiert oder reviewt oder das Issue oder der Pull Request geschlossen wird, ist die Sache erledigt: Ihre Knöpfe gehen, und ihr Thema bekommt einen Haken.">
</picture>

## Neue Commits, wieder offen und bereit zum Review

Was ein Beitragender nach der ersten Nachricht ohne ein Wort tut, der nach einem Review gepushte Fix, ein wieder geöffneter Pull Request oder ein wieder geöffnetes Issue, oder ein Entwurf, der zum Review freigegeben wird, ist ebenso eine Neuigkeit seines Beitrags ([Entscheidung 0026](decisions/0026-a-review-new-commits-and-a-reopen-are-news-of-a-contribution.md)). Eine solche Aktivität von jemand anderem als dem Maintainer oder einem Bot, bei einem Pull Request oder Issue von keinem von beiden, wirkt wie ein Kommentar, aber ohne ein Wort zum Zitieren oder Beantworten und ohne Entwurf: Ein gezeigter Entwurf bleibt, damit der Maintainer ihn sendet, bearbeitet oder neu entwerfen lässt.

- **Eine offene Sache** behält ihre Nachricht, an Ort und Stelle bearbeitet mit einer Notiz wie *🔁 Neue Commits von octocat.*, *🔓 Wieder geöffnet von octocat.* oder *👀 Bereit zum Review, sagt octocat.*, und eine Nachricht darunter in ihrem Thema benachrichtigt, etwa *🔁 octocat hat neue Commits gepusht: #14 Fix it*, die auf die Nachricht der Sache antwortet und ⬇️ **Zeigen** hat. Die Kommentare und Aktivitäten von zehn Minuten benachrichtigen zusammen einmal, sodass ein Push direkt nach einer Antwort in einem Review eine Benachrichtigung ist.
- **Eine Sache, deren Antwort gesendet ist**, oder um die sich GitHub gekümmert hat, etwa mit der Bitte des Maintainers um Änderungen, öffnet wieder in ihrem Thema als neue Nachricht, die benachrichtigt, mit der Notiz und dem, worauf ihre Antwort antwortet.
- **Eine ignorierte Sache** bleibt ignoriert, und **eine unbekannte Sache** kommt als neue.

Ein Push des Maintainers oder eines Bots, etwa ein Branch, den ein Bot aktualisiert, und ein erneutes Öffnen durch einen von beiden bedeuten nichts. Der Pager merkt sich die Zeit, zu der GitHub den Pull Request oder das Issue mit jeder Art von Aktivität geändert hat, sodass dieselbe Zustellung von GitHub ein zweites Mal oder die späte eines älteren Ereignisses nichts ändert. Das sind Aktionen der Ereignisse *Pull request* und *Issues*, die die App schon hat.

## Die Bilder einer sichtbaren Änderung

Ein Repository, dessen Bilder seine App zeigen, etwa paperless-unified-search, lässt auf jedem Pull Request, der ändert, was sie zeigen, einen Visual Check laufen: Sein `visual.yml` rendert die Bilder neu, vergleicht jedes Pixel für Pixel mit dem committeten und behält jedes, das anders aussieht, in einem Artefakt seines Laufs, vorher und nachher, mit `report.json`, ihrer Liste mit dem Anteil der geänderten Pixel. Ist der Check auf einem Pull Request des Maintainers oder eines Bots grün, der auf ihn wartet, zeigt der Pager einige dieser Bilder im Chat, wie [Entscheidung 0007](decisions/0007-the-pictures-of-a-visual-change-come-from-the-artifacts-of-its-check.md) erklärt, und nicht mehr, als [Entscheidung 0029](decisions/0029-a-visual-change-sends-one-message-per-pull-request-with-the-few-changes-that-the-eye-sees.md) erlaubt:

- **Wessen:** Der Pager fragt GitHub zuerst nach dem Pull Request. Einer von jemand anderem, einer aus einem Fork, dessen Lauf keinen Pull Request nennt, und einer, der zu einem neueren Head weiterzog, bekommen nichts: Was der Pull Request eines anderen rendert, ist seins, und ein neuerer Head bringt einen eigenen Check. Ebenso wenig ein Pull Request eines Bots, etwa von Renovate, Dependabot oder dem Blueprint-Bot, den GitHub von selbst mergt, mit dem Auto-Merge, den der Bot eingeschaltet hat: Er wartet auf keine Entscheidung von dir, also bleiben seine Bilder im Bericht seines Checks. Einer ohne Auto-Merge, etwa eine Auffrischung der Lock-Dateien, die auf dich wartet, bekommt sie. Die deines eigenen Pull Requests mit Auto-Merge kommen leise.
- **Wohin:** Der Release-Pull-Request, den der Pager zeigt, bekommt sie im Thema des Releases, unter einer eigenen Nachricht, damit seine Nachricht 🔀 **Mergen** behält; hat der Maintainer dieses Thema gelöscht, öffnen sie ein neues, mit der Nachricht des Releases zuerst.
    - Jeder andere, und ein Release-Pull-Request, dessen Visual Check grün wurde, bevor das Release bereit war, bekommt eine eigene Sache, etwa *🖼 demo#8 Make it blue*, deren Nachricht sagt, wie viele Bilder anders aussehen und um wie viel höchstens, die aufzählt, deren Änderung das Auge sieht, höchstens fünf, mit dem Anteil, der sich an jedem geändert hat, und auf den Lauf des Checks verlinkt, dessen Artefakte sie alle haben, *die Änderungen rot* nur, wenn sie den Vergleich oder den Unterschied eines davon enthalten.
    - Ihr einziger Knopf ist ✖ **Ignorieren**, der ihre Bilder stoppt; der Merge oder das Schließen des Pull Requests, auch eines Releases, beendet sie, mit ✅ vor ihrem Thema.
- **Was:** ein Album, mit `sendMediaGroup` der Bot API, der drei größten Änderungen, die das Auge sieht, solange ihre Fotos in die zehn eines Albums passen ([Entscheidung 0027](decisions/0027-the-album-of-a-visual-change-shows-one-comparison-per-picture.md)); `PICTURES` in `wrangler.jsonc` setzt das herab, auf `0` für gar kein Album.
    - Ob das Auge eine Änderung sieht, sagt der Bericht, mit seiner Schwelle der Sichtbarkeit, als `visible` jedes Bildes; ein Bild, dessen Bericht `false` sagt, geht nie, und ein Bericht, der es nicht sagt, zählt jedes Bild, das er nennt.
    - Sieht das Auge keine davon, ist die Nachricht eine Zeile ohne Album, etwa *🖼 4 Bilder weichen um höchstens 0,65 % ab, was niemand sieht*, und sie kommt leise.
    - Ein Bild, dessen Check seinen Vergleich gezeichnet hat, zeigt dieses eine Foto: die Stelle seiner Änderung vorher und nachher in einem Bild, vom selben Einzelbild, die Änderungen rot umrahmt, mit der Bildunterschrift *🔍 Vorher und nachher, Einzelbild 4 von 7: `de/setup.webp`, geändert, 0,66 % seiner Pixel*, ohne das Einzelbild bei einem Bild aus einem Einzelbild.
    - Ohne Vergleich zeigt ein Bild zuerst das Bild seines Unterschieds, *🔴 Geänderte Pixel*, jedes geänderte Pixel rot, wenn sein Check eines gezeichnet hat, dann vorher und nachher ([Entscheidung 0016](decisions/0016-the-album-of-a-visual-change-shows-the-changed-pixels-first.md)); eine Animation, erkannt an `frames` im Bericht oder an den Headern ihrer Datei, zeigt ihren Unterschied allein, als *eines Einzelbilds der Animation* oder mit dem Einzelbild, das der Bericht nennt, da Telegram von jeder Seite nur das erste Einzelbild zeigt.
    - Ein Foto ist eine PNG- oder WebP-Datei von höchstens 5 MB, in einer Größe, die Telegram als Foto nimmt.
    - Ein GIF zeigt seinen Unterschied allein, der ein PNG ist, und zählt nach dem Anteil, der sich geändert hat, zu den größten Änderungen; eines ohne Unterschied, ein Video und eine größere Datei bleiben hinter dem Link, und ein Unterschied, der fehlt, kaputt oder zu groß ist, lässt sein Bild vorher und nachher. Das Album direkt nach einer neuen Nachricht kommt leise, damit beide einmal benachrichtigen.
- **Wie oft:** eine Nachricht pro Pull Request, und höchstens ein Album dazu.
    - Ein Check, der am selben Head noch einmal läuft, schickt nichts, und ein neuerer Head ändert die Nachricht an Ort und Stelle, leise, mit den neuesten Zahlen und dem Link zu seinem Check; das Album darunter bleibt das des Heads, der es geschickt hat, wie die Nachricht sagt.
    - Nur ein Head, dessen Änderung das Auge als erste sieht, nach einem, dessen Änderung niemand sah, schickt das Album dann, und es benachrichtigt. Eine Nachricht, die weg ist, etwa mit einem Thema, das der Maintainer gelöscht hat, geht neu, mit ihrem Album.
    - Ein neuerer Head, dessen Bilder alle wieder aussehen wie committet, sagt das in der Nachricht, an Ort und Stelle; ein Pull Request, dessen Bilder sich nie geändert haben, schickt gar nichts.
- **Wie:** mit einem Token der App für `actions: read` dieses einen Repositorys, das die App für 🔁 **Neu starten** hat, also ohne neues Secret.
    - Der Pager listet die Artefakte des Laufs, `visual` oder eines pro Sprache, etwa `visual-en`, und fragt GitHub nach dem ZIP jedes einzelnen, zusammen höchstens 32 MB; GitHub antwortet mit der Adresse seines Speichers, für eine Minute signiert.
    - Der Pager folgt ihr ohne das Token, das nur an GitHub geht, liest das ZIP im Speicher und entpackt nur den Bericht und die Bilder des Albums, nie auf mehr als die Größe, die das ZIP ihnen gibt.
    - Er liest die Berichte jedes Repositorys: Ihre Liste heißt `pictures` oder `images`, ein Bild ist new oder added, deleted oder removed, und seine Dateien nennt sein Eintrag, oder es sind sein Pfad in `before/` und `after/`.
    - Der Unterschied eines geänderten Bildes ist die Datei, die sein Eintrag als `diff` nennt, wie `keep` des Blueprints sie schreibt, oder als `difference`, wie homedarts-for-autodarts, oder für ein PNG sein Pfad in `diff/`.
    - Sein Vergleich ist das PNG, das sein Eintrag als `comparison` nennt, mit dem Einzelbild, das es zeigt, als `frame`, ab 1, von `frames`, wie der Visual Check des Blueprints es schreibt, und `visible`, `true` oder `false`, sagt, ob das Auge seine Änderung sieht.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/the-pictures-of-a-visual-change.de.dark.svg">
  <img src="images/diagrams/the-pictures-of-a-visual-change.de.svg" alt="Die Bilder einer sichtbaren Änderung: Der Maintainer oder ein Bot pusht auf einen Pull Request, der ändert, wie etwas aussieht, und sein Visual Check rendert die Bilder neu und behält jedes, das anders aussieht, in einem Artefakt, vorher und nachher, mit seinem Bericht, der von jedem sagt, ob das Auge seine Änderung sieht. Ist der Check grün, fragt der Pager GitHub nach dem Pull Request, mit einem Token seiner App. Einer von jemand anderem, aus einem Fork, einer, der zu einem neueren Head weiterzog, oder einer eines Bots, der sich selbst mergt, endet dort, ebenso ein Head, dessen Bilder schon kamen. Sonst liest der Pager das Artefakt mit demselben Token, über die kurzlebige Adresse seines Speichers. Sieht jedes Bild aus wie committet, kommt nichts. Sieht das Auge keine der Änderungen, kommt eine leise Zeile, mit der Zahl der Bilder, die abweichen, und um wie viel höchstens. Sieht es welche, geht ihre Nachricht in das Thema seines Releases oder einer eigenen Sache, und das Album der drei größten Änderungen, die das Auge sieht, folgt, jede als ein Vergleich desselben Frames vorher und nachher mit den Änderungen rot umrahmt, einmal pro Pull Request: Ein neuerer Head ändert die Nachricht an Ort und Stelle. Der Merge oder das Ende des Pull Requests hakt das Thema ab.">
</picture>

## Eine vertrauliche Meldung und ein geleaktes Secret

Der Blueprint schaltet in jedem Repository die vertrauliche Meldung von Sicherheitslücken und das Secret Scanning ein, und `SECURITY.md` verspricht, eine Meldung innerhalb von 7 Tagen zu bestätigen und innerhalb von 14 zu bewerten. Ohne den Pager meldet GitHub beides nur per Mail.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-vulnerability-report.de.dark.svg">
  <img src="images/diagrams/a-vulnerability-report.de.svg" alt="Eine vertrauliche Meldung einer Sicherheitslücke: Jemand meldet vertraulich eine Sicherheitslücke, und GitHub schickt das Ereignis repository_advisory reported. Der Pager behält ihre Kennung, ihren Schweregrad und ihren Tag und verwirft, was sie sagt, denn das ist unter Embargo. Ihre Nachricht, in einem eigenen Thema, zeigt den Schweregrad, den Link und die Tage, bis zu denen SECURITY.md verspricht, sie zu bestätigen und zu bewerten, mit Später und Ignorieren. Sechs Tage nach der Meldung fragt der Zeitplan GitHub nur nach dem Zustand des Advisorys. Noch in der Triage, oder wenn GitHub es nicht sagt, kommt die Nachricht noch einmal, einmal, was benachrichtigt. Als Entwurf angenommen, kommt nichts mehr. Geschlossen oder zurückgezogen, sagt die Nachricht das und ist erledigt. Sobald der Maintainer das Advisory veröffentlicht, zeigt die Nachricht Veröffentlicht, und ihr Thema bekommt ein Häkchen.">
</picture>

- **Eine vertrauliche Meldung einer Sicherheitslücke** (`repository_advisory` reported) ist eine eigene Sache, *🔐 Sicherheitslücke gemeldet in demo*: ihre Kennung, verlinkt auf das Advisory, ihr Schweregrad, wie die meldende Person ihn angab, oder *noch nicht eingestuft*, und die zwei Tage von `SECURITY.md`, gezählt ab dem Tag der Meldung, etwa *📅 Bestätige sie bis 11.11.2026 und bewerte sie bis 18.11.2026*. Sie bietet ⏰ Später und ✖ Ignorieren, und ihr veröffentlichtes Advisory hakt sie ✅ ab.
- **Was sie sagt, bleibt auf GitHub.** Eine Meldung ist unter Embargo, bis ihr Advisory veröffentlicht ist, und ein Chat von Telegram ist nicht Ende-zu-Ende-verschlüsselt: Die Nachricht zeigt nie ihre Zusammenfassung oder ihre Beschreibung, Workers KV behält keine von beiden, kein Log und keine Antwort an GitHub nennt sie, und ein Text in ihrem Thema gibt dem Steuer-Repository die Nachricht, wie der Maintainer sie sieht: das Repository, die Kennung und ihren Link, den Schweregrad und die beiden Tage, nie, was die Meldung sagt. Weder 🛠 Fix starten noch ein Entwurf von Claude sieht eine Meldung.
- **Eine Erinnerung, am Tag davor.** Sechs Tage nach der Meldung fragt der Zeitplan GitHub nach dem Zustand des Advisorys und nach nichts sonst davon, mit einem Token der App für `repository_advisories: read` (`src/advisories.ts`). Noch in der *Triage*, kommt ihre Nachricht noch einmal, was benachrichtigt, mit *⏰ Auf GitHub noch in der Triage: Bestätige sie bis 11.11.2026*; als Entwurf angenommen, braucht sie keine Erinnerung; auf GitHub geschlossen, zurückgezogen oder veröffentlicht, sagt ihre Nachricht das. Sagt GitHub der App den Zustand nicht, kommt die Erinnerung trotzdem: Eine Erinnerung zu viel ist besser als ein gebrochenes Versprechen. Eine Meldung, die den Pager erst nach ihrem sechsten Tag erreicht, bekommt keine, denn ihre erste Nachricht hat gerade benachrichtigt.
- **Ein Secret, das das Secret Scanning fand** (`secret_scanning_alert` created, reopened oder publicly_leaked), ist ein Eintrag in der Sicherheitsnachricht seines Repositorys, *🛡 Sicherheit in demo*, neben den Warnungen von Code Scanning: die Art seines Secrets und die Datei, in der es zuerst gefunden wurde, etwa *🔑 Mailchimp API Key in config/.env*, und *auch öffentlich geleakt*, sobald GitHub es auch öffentlich fand.
    - Die Datei kommt aus den Fundstellen der Warnung, `GET /repos/{owner}/{repo}/secret-scanning/alerts/{number}/locations`, mit einem Token für `secret_scanning_alerts: read`: Weder sie noch der Webhook enthalten das Secret, und der Pager liest nie die Warnung selbst, deren Antwort es enthielte. Ein Secret, das außerhalb einer Datei gefunden wurde, etwa in einem Issue, steht ohne Datei da.
    - Resolved nimmt den Eintrag heraus, und eine Sicherheitsnachricht nur aus Secrets bietet kein 🛠 Fix starten: Ein geleaktes Secret wird dort widerrufen, wo es ausgestellt wurde, und das tut keine Änderung des Codes. Steht auch Code Scanning in der Nachricht, schickt 🛠 Fix starten dem Steuer-Repository nur dessen Warnungen.
    - Eine späte Kopie eines Ereignisses von vor der Behebung eines Secrets, wie der Zeitplan sie anfordern kann, ändert nichts: Der Pager behält die Zeit der Behebung vier Stunden lang, und nur ein Ereignis danach, etwa das Secret erneut gefunden, bringt den Eintrag zurück.

## Das Steuer-Repository

Der Workflow des privaten Steuer-Repositorys des Maintainers, das `CONTROL_REPOSITORY` in `wrangler.jsonc` nennt, etwa `OWNER/repo-pager-control`, führt Claude Code mit dem eigenen Abo des Maintainers aus. Jedes Steuer-Repository ist eine private Kopie [der öffentlichen Vorlage des Steuer-Repositorys](https://github.com/Dennis-Otto/repo-pager-control-template), deren README seine Jobs, seine Sicherheit und seine Einrichtung beschreibt, und übernimmt die Änderungen der Vorlage per Pull Request seines Workflows *Template* ([Entscheidung 0019](decisions/0019-the-control-repository-comes-from-a-public-template-which-every-copy-follows.md)). Der Pager schickt ihm einen [Repository Dispatch](https://docs.github.com/rest/repos/repos#create-a-repository-dispatch-event), mit einem Token der App nur für dieses Repository:

- **`pager-draft`**
    - *Gesendet von:* ✍️ Antwort entwerfen, und eine Diskussion oder ein Kommentar zu einer, sobald er kommt
    - *Client Payload:* `item`, `repo`, `number`, `pull`, `language`; bei einer Diskussion auch `discussion`: `true` und `comment`, die GraphQL-ID des Kommentars, auf den die Antwort antwortet, falls es einen gibt; bei einem Issue oder Pull Request, den ein Kommentar geöffnet oder geändert hat, `issueComment`, die ID dieses Kommentars in der REST-API, oder `review` oder `reviewComment`, die ID eines Reviews oder eines Kommentars im Code eines Pull Requests in der REST-API, die ein Steuer-Repository von davor übergeht
- **`pager-fix`**
    - *Gesendet von:* 🛠 Fix starten
    - *Client Payload:* `item`, `repo`, `kind` (`alarm` oder `alert`), `entries` mit `label` und `url`, ohne ein Secret, ohne das Hochladen der Social Preview und ohne einen Eintrag, dessen `url` nicht in `repo` liegt, etwa ein Ereignis von GitHub auf der Seite *Advanced* der App, jedes `label` auf 300 Zeichen gekürzt, `language`; ohne einen solchen Eintrag antwortet der Knopf das und sendet nichts. Ein scheiternder Workflow geht als `alarm` mit einem Eintrag, dem gescheiterten Versuch. Die `url` eines gescheiterten Release-Laufs nennt seinen Versuch, etwa `…/actions/runs/3/attempts/2`, damit der Fix die Jobs dieses Versuchs liest und nicht die einer Wiederholung, die noch läuft
- **`pager-translate`**
    - *Gesendet von:* Die Nachricht eines Release in einem Pager, der nicht Englisch spricht, einmal pro Versionshinweise ([oben](#die-versionshinweise-in-deiner-sprache))
    - *Client Payload:* `item`, `repo`, `number`, `version`, `of` (der Schlüssel der Versionshinweise, den die Antwort nennt), `lines` (die Worte jedes Punkts, ohne seinen Bereich, höchstens 15), `language`
- **`pager-text`**
    - *Gesendet von:* Ein Text, der auf keine Rückfrage und keine [offene Frage eines Agenten](#fragen-und-berichte-deiner-agenten) antwortet
    - *Client Payload:* `text`, auch die Worte unter einem Foto oder einer Datei, höchstens 4000 Zeichen: Ein längerer Text, etwa ein eingefügtes Log, bekommt in seinem Thread eine Antwort, die das sagt, und geht nirgends hin; `message` (seine ID im Chat), `reply`: die ersten 1000 Zeichen der Nachricht, auf die der Text antwortet, oder der Unterschrift eines Bildes, falls es eine gibt, nach den Worten daraus, die der Maintainer mit *Zitieren* ausgewählt hat, jede Zeile mit `>` markiert, und `thing`: die Sache, aus deren Thema der Text kam, falls es eine gibt; `language`

`language` ist `LANGUAGE` des Workers, `en` oder `de`: Darin antwortet das Steuer-Repository dem Maintainer, die Notiz eines Fixes und der Grund eines gescheiterten Jobs eingeschlossen, während ein Antwortentwurf in der Sprache seines Issues oder Pull Requests bleibt.

Ein Text als Antwort auf eine Nachricht des Pagers handelt von ihrer Sache: *merge it*, als Antwort auf die Nachricht eines Releases, meint dieses Release.

Ebenso ein Text im Thema einer Sache, der die Sache als `thing` mitbringt: ihre `id`, `kind`, `repo` und `state`, die `number` eines Beitrags oder Releases, die `version` eines Releases und den `path` eines scheiternden Workflows, seine Datei wie `.github/workflows/docs.yml`, `links` dorthin, wo GitHub sie zeigt (ihr Issue oder Pull Request, oder die Seite eines Bündels und seine Einträge, höchstens 21), und `text`, ihre Nachricht, wie der Maintainer sie sieht, im HTML von Telegram, in dem maskiert ist, was von GitHub kommt, höchstens 1500 Zeichen. Ein Beitrag hat außerdem `drafts`: `true`, was sagt, dass dieser Pager mit der Antwort einen Entwurf nimmt, und ein scheiternder Workflow `fixes`: `true`, was sagt, dass er einen Vorschlag von 🛠 Fix starten nimmt.

Ein Text von anderswo, etwa aus General, bringt den Beitrag, den er nennt, ebenso mit: *Was kann ich in paperless-sync#724 antworten?*, mit dem Besitzer davor oder ohne, oder die Adresse seiner Seite auf GitHub, und ebenso eine Antwort auf eine Nachricht, die einen nennt, wenn der Text selbst keinen nennt. Der Pager schlägt den Namen selbst nach (`src/named.ts`), sodass das Steuer-Repository nichts Neues braucht. Ein Text, der mehrere Beiträge nennt oder einen, den der Pager nicht kennt, ist ein eigenes Gespräch.

Der Schlüssel heißt `thing`, nicht `item`: Der Steuer-Workflow führt die Jobs eines `item` nacheinander aus, und ein Text behält einen eigenen Lauf. Ein Workflow, der `thing` nicht kennt, übergeht es, so darf jede Seite zuerst deployen. Der Pager schickt keinen Text eines Issues, auch nicht den Anfang, den seine Nachricht zitiert: Der Workflow liest die Sache selbst von GitHub, als Daten: den Thread eines Beitrags, die Versionshinweise eines Release oder die Logs dessen, was scheitert, über ihre `links`, und nie eine gemeldete Sicherheitslücke. Er antwortet mit einem `POST` an `/control`:

- dem Header `X-Pager-Timestamp`, der Zeit in Sekunden seit 1970, die höchstens fünf Minuten abweichen darf;
- dem Header `X-Pager-Signature`, `sha256=` und das HMAC mit SHA-256, unter `CONTROL_SECRET`, über den Zeitstempel, einen Punkt und den Body;
- einem Body aus JSON, einem der unten genannten, von höchstens 1 MiB, der innerhalb von zehn Sekunden ganz ankommt.

Der Pager prüft die Header, bevor er den Body liest, und die Signatur, bevor die Anfrage an die Reihe kommt. Er antwortet `401` ohne eine aktuelle Zeit und eine passende Signatur, `413` bei einem größeren Body und `503` bei einem, der länger braucht, oder `500`, wenn die Verarbeitung scheitert; danach schickt das Steuer-Repository ihn noch einmal.

Der Body ist eines von:

- `{"type": "draft", "item": "<id>", "text": "<Antwort>"}`: der Entwurf einer Antwort auf einen Beitrag, höchstens 3000 Zeichen, gezeigt als neue Nachricht mit ✅ Senden. Hat der Maintainer den Entwurf selbst geschrieben, kommt der Entwurf eines Jobs als Nachricht zum Lesen in das Thema der Sache, und seiner bleibt;
- `{"type": "note", "item": "<id>", "text": "<Notiz>"}`: eine Notiz unter einer Sache, etwa der Pull Request eines Fixes. Die Notiz, die einen Job beendet, solange die Sache noch *fixing* (oder ein Beitrag *drafting*) ist, kommt in einer neuen Nachricht, die benachrichtigt, wie ein Fehlschlag; jede andere Notiz bearbeitet die Nachricht der Sache an Ort und Stelle;
- `{"type": "note", "text": "<Antwort>"}`: eine eigene Nachricht, etwa die Antwort auf freien Text;
- `{"type": "note", "text": "<Antwort>", "reply": {"item": "<id>", "text": "<Entwurf>"}}`: die Antwort auf einen Text, der um eine Antwort an die Person eines Beitrags bat. Der Pager zeigt die Antwort, und darunter den Entwurf an der Sache, mit ✅ Senden und ✏️ Bearbeiten, leise, auch wenn die Sache erledigt war; nach einem Text von anderswo kommt der Entwurf im Thema der Sache und benachrichtigt; ein Entwurf, den der Maintainer selbst geschrieben hat, bleibt, und dieser ist dann nur zum Lesen. Ein `reply`, das nicht passt, wird übergangen, und die Antwort kommt trotzdem. Ein älterer Pager ignoriert es und nennt kein `drafts`, bekommt also nie eines;
- `{"type": "proposal", "text": "<Antwort>", "action": "<Aktion>", "target": {"kind": "<Art>", "repo": "<owner/name>", "number": <Nummer>}}`: eine Antwort auf freien Text, die eine Aktion vorschlägt, als eigene Nachricht mit einem einzigen Knopf ✅ Bestätigen; ein scheiternder Workflow heißt statt mit einer Nummer mit seiner Datei, `"target": {"kind": "workflow", "repo": "<owner/name>", "path": "<Datei>"}`;
- `{"type": "failed", "item": "<id>", "text": "<Grund>"}`: ein Entwurf oder ein Fix, der nicht zustande kam, etwa weil das Wochenlimit erreicht ist. Die Sache kehrt in den Zustand vor ihrem Knopf zurück, mit dem Grund als Notiz, in einer neuen Nachricht, damit der Knopf erneut laufen kann;
- `{"type": "failed", "item": "<id>", "text": "<Grund>", "action": "rerun"}`: ein Fix ohne Änderung, der eine Aktion seines Alarms, seiner Warnung oder seines Workflows vorschlägt, etwa 🔁 Neu starten, wenn die Logs einen Ausfall von GitHub oder eines Downloads zeigen. Die Sache kehrt zurück wie oben, mit dem Grund als Notiz, aber ihre Nachricht bleibt an ihrem Platz, und die Antwort kommt im Thema der Sache als Vorschlag, mit einem einzigen Knopf ✅ Bestätigen, der benachrichtigt. Eine Sache, die die Aktion dann nicht anbietet, etwa ein Alarm, dessen Einträge keinen Lauf nennen, kehrt zurück wie bei jedem gescheiterten Job. Ein älterer Pager übergeht `action`, daher darf jede Seite zuerst deployen;
- `{"type": "failed", "text": "<Grund>"}`: freier Text, dessen Antwort nicht zustande kam, gezeigt als eigene Nachricht;
- `{"type": "translation", "item": "<id>", "of": "<Schlüssel>", "lines": ["<Zeile>", …]}`: die Versionshinweise eines Release in der Sprache des Pagers, eine Zeile für jede Zeile seines `pager-translate`, in ihrer Reihenfolge und ohne ihren Bereich, die seine Nachricht an Ort und Stelle bearbeiten. Versionshinweise, die sich seither geändert haben, oder ein Pager, der seit seiner Frage eine andere Sprache spricht, antworten 409, eine Antwort, die nicht zu ihnen passt, 422, und dieselbe Antwort noch einmal ändert nichts. Eine Übersetzung, die nicht zustande kam, schickt nichts, nie ein `failed` mit dem `item`, das eine Notiz an das Release setzen würde: Seine Nachricht behält das Englisch;
- `{"type": "health"}`: die Prüfung des Workflows *Health*, einmal am Tag, die der Pager mit seinem [Zustand](#der-zustand-des-pagers) als JSON beantwortet und die nichts ändert.

Eine Antwort auf freien Text, also eine Notiz oder ein Fehlschlag ohne `item` oder ein Vorschlag, trägt `"message": <ID>`, die `message` ihres `pager-text`. Der Pager macht dann aus dem 👀 auf diesem Text ein 👍, bei einem Fehlschlag ein 😢; ein Job, der von Hand im Actions-Tab startet, hat keinen Text und lässt sie weg. Die Antwort geht in den Thread dieses Textes, wie [der Thread einer Antwort](#der-thread-einer-antwort) sagt.

Jeder Body kann tragen, was der Lauf von Claude vom Wochenlimit des Abos genommen hat:

```json
"usage": {
  "turns": 4,
  "seconds": 52,
  "effort": "high",
  "models": [{"model": "claude-opus-5-5", "tokens": 48213}]
}
```

Jeder Body kann außerdem den Tag nennen, an dem `PAGER_FIX_TOKEN` des Steuer-Repositorys abläuft, den seine Prüfung *Health* einmal am Tag bei GitHub liest, für seine [Erinnerung](#die-tokens-die-ablaufen): `"tokens": {"fix": "2026-12-03"}`, oder `{"fix": null}` für ein Token ohne Tag. Einen Wert, den der Pager nicht lesen kann, übergeht er, damit kein Entwurf daran scheitert, und ein älterer Pager übergeht `tokens`, daher darf jede Seite zuerst deployen.

`effort` ist das `--effort`, das der Workflow gesetzt hat: `low`, `medium`, `high`, `xhigh` oder `max`. `models` nennt jedes Modell, das gearbeitet hat, höchstens fünf, mit jedem Token, das es gelesen und geschrieben hat, den Cache eingeschlossen, aus dem `modelUsage` des Ergebnisses im Transkript der Claude Code Action. Die Nachricht zeigt es unter der Antwort, in einer Zeile, in der Sprache des Pagers:

| Verbrauch | Englisch | Deutsch |
| --- | --- | --- |
| Ein Modell | *🧮 Opus 5.5 · high · 48,213 tokens* | *🧮 Opus 5.5 · Hoch · 48.213 Tokens* |
| Zwei Modelle | *🧮 Opus 5.5 93%, Haiku 5.5 7% · extra high · 48,213 tokens* | *🧮 Opus 5.5 93 %, Haiku 5.5 7 % · Extra Hoch · 48.213 Tokens* |
| Ohne `models` | *🧮 Claude: 4 turns, 52 s, from your weekly limit* | *🧮 Claude: 4 Runden, 52 s, von deinem Wochenlimit* |

Ein Modell heißt mit seinem kurzen Namen, etwa *Opus 5.5* für `claude-opus-5-5`, *Haiku 3.5* für `claude-3-5-haiku-20241022` und *Fable 5.1* für `claude-fable-5-1`; eine ID anderer Form bleibt, wie sie ist. Der Aufwand heißt auf Deutsch *Niedrig*, *Mittel*, *Hoch*, *Extra Hoch* oder *Max*, und einer, den der Pager noch nicht kennt, bleibt, wie Claude Code ihn nennt.

Ein Vorschlag nennt seine Sache so, wie das Steuer-Repository sie kennt, und der Pager schlägt sie nach:

| Aktion | Art der Sache | `number` oder `path` |
| --- | --- | --- |
| `merge` | `release` | keine |
| `assistant`, `draft` | `contribution` | die `number` des Issues, Pull Requests oder der Diskussion |
| `fix` | `alarm`, `alert`, `workflow` | der `path` eines Workflows |
| `rerun` | `alarm`, `workflow` | der `path` eines Workflows, wie sein `thing` ihn nennt |
| `later` | `contribution`, `alarm`, `alert`, `release` | die `number` eines Beitrags |
| `ignore` | jede der fünf | die `number` eines Beitrags, der `path` eines Workflows |

Ein scheiternder Workflow hat kein ⏰ Später, also nennt ein Vorschlag davon keinen Workflow. Sein 🔁 Neu starten und sein 🛠 Fix starten zeigen ihren Knopf nur, solange er scheitert, nicht während ein neuer Versuch oder ein Fix läuft, wie seine eigene Nachricht.

✅ Bestätigen trägt die Daten des eigenen Knopfs der Sache, ein Druck führt die Aktion also nur aus, solange die Sache sie noch anbietet, wie jeder Druck, und danach verschwindet der Knopf.

Ein Druck, der abgelehnt wurde, etwa von GitHub oder weil ein Check noch nicht grün ist, lässt den Knopf stehen, solange die Sache noch dasselbe anbietet, damit der Maintainer ihn noch einmal drücken kann. Eine Sache, die der Pager nicht zeigt oder die die Aktion gerade nicht anbietet, bekommt die Antwort ohne Knopf. Die `action` eines gescheiterten Fixes nennt kein `target`: Es ist die Sache des Jobs. ✅ Senden und ✏️ Bearbeiten lassen sich nicht vorschlagen: Sie bleiben bei der Nachricht des Entwurfs, die den Text zeigt, den sie posten.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-answer-de.dark.png">
  <img src="images/screenshots/chat-answer-de.png" alt="Das Thema 📦 paperless-sync 1.7.0 in Telegram: die Nachricht des Release mit den Knöpfen Mergen, Später und Ignorieren, darunter die Frage des Maintainers, ob 1.7.0 etwas von denen braucht, die von 1.6 aktualisieren, mit der Reaktion 👍, und die Antwort des Steuer-Repositorys: Nein, umbenannte Tags folgen von selbst und alle Checks sind grün, dann Mergen 1.7.0 mit dem Link zu Dennis-Otto/paperless-sync#312, Modell, Aufwand und Tokens des Laufs und dem einen Knopf Bestätigen">
</picture>

```sh
body='{"type":"note","text":"Der Fix ist in #12."}'
stamp=$(date +%s)
signature=$(printf '%s.%s' "$stamp" "$body" | openssl dgst -sha256 -hmac "$PAGER_CONTROL_SECRET" -r | cut -d' ' -f1)
curl -s "$PAGER_URL/control" -H "X-Pager-Timestamp: $stamp" -H "X-Pager-Signature: sha256=$signature" -d "$body"
```

Kein Body lässt den Pager handeln: Was das Steuer-Repository schickt, wird angezeigt, maskiert, und nie ausgeführt, und jede Aktion braucht den Druck auf einen Knopf der Positivliste. Die Antwort geht an den Worker statt direkt an Telegram, wie [Entscheidung 0003](decisions/0003-the-control-repository-answers-the-worker.md) erklärt: Das Token des Bots bleibt bei Cloudflare, und der Worker hält den Zustand, den ein Entwurf, ein fehlgeschlagener Job und ein Vorschlag brauchen.

## Fragen und Berichte deiner Agenten

Die eigenen Agenten des Maintainers, etwa ein Orchestrator, der die Nacht über auf seinem PC läuft, mit `gh` in seinem Namen angemeldet, fragen über den Pager, statt eine Zeile in einem Bericht zu hinterlassen: Eine Frage kommt als eigene Sache, in einem eigenen Thema, mit ihren Optionen als Knöpfen, und der Agent liest die Antwort aus dem privaten Steuer-Repository. Kein Geheimnis geht auf den PC: `gh` schickt das Ereignis und liest die Antwort mit der eigenen Anmeldung des Maintainers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/a-question-of-an-agent.de.dark.svg">
  <img src="images/diagrams/a-question-of-an-agent.de.svg" alt="Die Frage eines Agenten: Ein Agent des Maintainers, etwa ein Orchestrator auf seinem PC, schickt das Ereignis pager-ask mit gh an das private Steuer-Repository, mit einer Id, einer Frage und zwei bis vier Optionen. Dessen Workflow nimmt nur ein Ereignis des Maintainers selbst, prüft es und schickt es signiert an den Worker. Der Pager öffnet ein Thema für die Frage, mit einem Knopf pro Option. Der Maintainer drückt einen oder schreibt seine eigene Antwort in das Thema, und die GitHub App speichert sie als answers/id.json auf dem Branch pager-answers des Steuer-Repositorys. Der Agent liest sie dort mit gh, ohne ein eigenes Geheimnis, und wait nimmt nur eine Antwort, die neuer ist als die Frage. Ein Agent, der die Antwort nicht mehr braucht, schickt pager-withdraw: Die Knöpfe verschwinden, und das Thema sagt, dass er die Frage zurückgenommen hat.">
</picture>

Ein Agent schickt dem Steuer-Repository einen von drei [Repository Dispatches](https://docs.github.com/rest/repos/repos#create-a-repository-dispatch-event):

| Ereignistyp | Client Payload | Was der Pager zeigt |
| --- | --- | --- |
| `pager-ask` | `id`, `question`, `options` | Ein Thema *🤔 Entscheidung: …*, mit einem Knopf pro Option |
| `pager-withdraw` | `id`, und `reason`, falls es einen gibt | Die Frage verliert ihre Knöpfe, und ihre Nachricht sagt, dass der Agent sie zurückgenommen hat |
| `pager-report` | `text`, und `title`, falls es einen gibt | Ein Thema *🧾 Lauf: …*, oder *🧾 Lauf* ohne Titel, mit dem Bericht und 🗑 Thema löschen; in der Hauptansicht ohne Knopf |

```sh
gh api repos/OWNER/repo-pager-control/dispatches --input - <<'JSON'
{"event_type": "pager-ask", "client_payload": {"id": "2026-11-08-merge-order", "question": "Welches Release zuerst?", "options": ["Der Blueprint", "Der Pager"]}}
JSON
```

Der Workflow des Steuer-Repositorys nimmt nur ein Ereignis, das der Besitzer des Repositorys geschickt hat, nie eines der GitHub App oder von jemand anderem, prüft es, wie der Pager es tut, und schickt es an `/control` weiter, signiert wie jede Antwort:

- `{"type": "ask", "id": "<id>", "question": "<Frage>", "options": ["<Option>", …]}`: Die `id` benennt die Antwort, aus Buchstaben, Ziffern, Punkten, Bindestrichen und Unterstrichen, höchstens 64 Zeichen, am Anfang ein Buchstabe oder eine Ziffer; die `question` hat höchstens 1000 Zeichen; zwei bis vier `options`, jede anders und höchstens 64 Zeichen lang, werden die Knöpfe, einer pro Reihe.
    - Dieselbe `id` noch einmal fragt nichts Neues: Eine offene Frage bleibt, wie sie ist, und für eine schon beantwortete antwortet der Pager 409.
    - Der Pager behält eine Frage 30 Tage nach ihrem Ende und antwortet nur so lange 409 für ihre `id`, während eine beantwortete `id` ihre Datei auf `pager-answers` für immer behält: Dieselbe `id` fragt nach diesen 30 Tagen neu, und der Agent läse die alte Antwort als Wahl für seine neue Frage.
    - Nimm eine `id` also nie zweimal: Jede Frage braucht eine neue, mit dem Datum oder dem Lauf darin, etwa `2026-11-08-merge-order`. Ohne die GitHub App im Steuer-Repository antwortet der Pager 503, weil er die Antwort nicht speichern könnte;
- `{"type": "withdraw", "id": "<id>", "reason": "<Grund>"}`: Der Agent braucht die Antwort nicht mehr, etwa nachdem sein Warten aufgegeben hat und er ohne sie weitergemacht hat. Eine offene Frage verliert ihre Knöpfe, ihre Nachricht sagt, dass der Agent sie zurückgenommen hat, mit dem `reason`, höchstens 500 Zeichen, darunter, und ihr Thema bekommt ✅; auf `pager-answers` wird nichts gespeichert. Dieselbe `id` noch einmal ändert nichts, für eine schon beantwortete Frage antwortet der Pager 409, ihre Antwort bleibt und der Agent liest sie, und 404 für eine, die er nicht kennt, nie gefragt oder 30 Tage nach ihrem Ende vergessen. Eine zurückgenommene Frage behält ihre `id` als benutzt: Noch einmal gefragt, bekommt sie 409;
- `{"type": "report", "text": "<Bericht>", "title": "<Titel>"}`: der Bericht eines Laufs, seine ersten 3000 Zeichen, mit einem `title` von höchstens 100 Zeichen. Der Text kommt nie in den Speicher:
    - Ein Bericht in einem Thema behält einen kleinen Eintrag, bis sein Thema geht: den Thread, die ID seiner Nachricht und den Namen seines Themas, der den Titel enthält, nie den Text. Ein Bericht in der Hauptansicht behält nichts.
    - Lässt sich dieser Eintrag nicht schreiben, steht der Bericht trotzdem im Chat, und der Pager antwortet `reported`, damit nichts ihn zweimal schickt; sein 🗑 löscht das Thema trotzdem, nur `DONE_TOPIC_HOURS` nicht.

Ein Druck speichert die Antwort im Steuer-Repository, als GitHub App, mit einem Token nur für dieses Repository und seinem Recht, den Inhalt zu schreiben, das sie für die Dispatches schon hat: die Datei `answers/<id>.json` auf dem Branch `pager-answers`, den ihre erste Antwort mit einem eigenen Commit anlegt, ohne Vorgänger und ohne den Code des Repositorys, damit kein Workflow darauf läuft.

```json
{
  "id": "2026-11-08-merge-order",
  "question": "Welches Release zuerst?",
  "options": ["Der Blueprint", "Der Pager"],
  "choice": 1,
  "answer": "Der Pager",
  "answered": "2026-11-08T07:12:03.000Z"
}
```

Ein Text, den der Maintainer in das Thema einer offenen Frage schreibt, ist ihre Antwort in seinen eigenen Worten, für den Fall, dass keine der Optionen passt ([Entscheidung 0010](decisions/0010-a-text-in-the-topic-of-a-question-answers-it-and-an-agent-may-take-it-back.md)): Der Pager speichert ihn in derselben Datei, mit `choice` `null` und dem Text als `answer`, damit der Agent ihn liest, wie er einen Knopf liest, und gibt dem Text ein 👍. Er nimmt höchstens 1000 Zeichen; ein längerer, und einer, den GitHub ablehnt, bekommt im Thema eine Antwort, die sagt warum, und die Frage bleibt offen. Ist eine Frage beantwortet oder zurückgenommen, geht ein Text in ihrem Thema an das Steuer-Repository, wie im Thema jeder anderen Sache.

```json
{
  "id": "2026-11-08-merge-order",
  "question": "Welches Release zuerst?",
  "options": ["Der Blueprint", "Der Pager"],
  "choice": null,
  "answer": "Keins: Warte auf das Release von Paperless.",
  "answered": "2026-11-08T07:14:40.000Z"
}
```

Die Nachricht zeigt dann die Antwort, ihre Knöpfe verschwinden, und ihr Thema bekommt ✅. Lehnt GitHub die Antwort ab, sagt der Knopf warum, und die Frage bleibt offen, damit ein Druck sie noch einmal speichert. Eine Frage hat kein ⏰ Später und kein ✖ Ignorieren: Ein Agent wartet auf sie. Der Agent liest die Antwort mit seinem eigenen `gh`, das 404 antwortet, solange es keine gibt, für eine `id`, die noch nie gefragt wurde:

```sh
gh api -H "Accept: application/vnd.github.raw+json" "repos/OWNER/repo-pager-control/contents/answers/2026-11-08-merge-order.json?ref=pager-answers"
```

Das Skript `scripts/ask.mjs` des Steuer-Repositorys kann alles, wie seine README beschreibt: Es fragt, nimmt eine Frage zurück, berichtet und wartet auf eine Antwort. `ask` gibt die Zeit seiner Frage aus, und `wait` und `answer` mit `--since` und dieser Zeit übergehen eine ältere Antwort, etwa die einer früheren Frage mit derselben `id`.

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
- **Ein Text im Thema einer Sache handelt von dieser Sache.** Er geht mit der Sache als `thing` an das Steuer-Repository, wie [Das Steuer-Repository](#das-steuer-repository) sagt, so braucht eine Frage wie *warum?* keine weiteren Worte. Ein Thema, das der Maintainer öffnet, das Thema eines Berichts eines Laufs und General haben keine Sache: Ein Text dort handelt von dem Beitrag, den er nennt, etwa *paperless-sync#724*, oder beginnt sonst ein eigenes Gespräch. Ein Text im Thema einer offenen [Frage eines Agenten](#fragen-und-berichte-deiner-agenten) ist stattdessen ihre Antwort.
- **Ein Thema pro Sache, nie eines pro Änderung.** Das Bündel dessen, was in einem Repository fehlschlägt, behält sein Thema, auch wenn es sich wieder öffnet, nachdem es grün wurde, und ebenso seine Sicherheitsnachricht. Eine neue Version eines Releases, das noch gezeigt wird, behält das Thema der Version, die sie ersetzt, umbenannt; das nächste Release, nachdem eines veröffentlicht oder ignoriert wurde, bekommt ein eigenes.
- **✅, sobald sie erledigt ist.** Eine Sache, die geschlossen ist, oder ein Release, das gemergt ist, bekommt mit `editForumTopic` ein ✅ vor den Namen ihres Themas, und ein Bündel, das sich wieder öffnet, verliert es. Eine Umbenennung, die Telegram ablehnt, etwa nach vielen Aufrufen auf einmal, markiert die Sache, und der Zeitplan versucht sie alle 15 Minuten wieder, höchstens fünf Themen pro Lauf, einen Tag lang, auch wenn die Sache schon erledigt ist: So folgt das Thema eines Release seiner Version und bekommt sein ✅ doch noch ([Entscheidung 0020](decisions/0020-the-notes-of-a-release-come-in-the-language-of-the-pager.md)). Ihr einziger Knopf ist dann 🗑 **Thema löschen**, der das Thema mit jeder seiner Nachrichten löscht ([Entscheidung 0031](decisions/0031-a-done-topic-goes-with-a-button-and-after-the-hours-of-the-instance.md)).
- **Ein erledigtes Thema geht nach den Stunden der Instanz.** `DONE_TOPIC_HOURS` in `wrangler.jsonc` sagt, wann der Zeitplan das Thema einer Sache löscht, die erledigt oder ignoriert ist:
    - `24` behält es einen Tag, nachdem die Sache erledigt war, `0` löscht es mit dem nächsten Lauf des Zeitplans, binnen 15 Minuten, und ein leerer Wert behält jedes erledigte Thema, bis du es löschst.
    - Eine Sache, die sich rechtzeitig wieder öffnet, behält ihr Thema, das sein ✅ verliert, und kein Thema einer Sache, die noch auf etwas wartet, geht: keines, das ⏰ Später beiseitegelegt hat, kein Entwurf, kein Fix und keine Frage.
    - Die Löschungen gehen mit den Läufen des Zeitplans, höchstens zehn Sachen pro Lauf, ein Release mit den Themen seiner Versionen davor, ohne eigene Anfrage: Jede kostet ein Lesen und ein Schreiben von Workers KV und einen Aufruf von Telegram, und ein Thema einer Version davor einen Aufruf mehr, wie [Kosten](costs.de.md) sagt.
    - Ein Thema, das Telegram nicht löschen will, versucht jeder Lauf einen Tag lang wieder, dann bleibt es.
    - Das Thema eines [Berichts eines Laufs](#fragen-und-berichte-deiner-agenten) geht genauso, ab dem Moment, in dem der Bericht kam: Er ist von Anfang an erledigt, also bekommt sein Name nie ein ✅, und `0` nimmt es mit dem nächsten Lauf, binnen 15 Minuten. Seine Löschung löscht auch seinen Eintrag, was ein Löschen statt eines Schreibens kostet. Die Themen der Berichte von vor dieser Version haben keinen Eintrag, und nichts kann sie finden: Lösche sie einmal von Hand ([Entscheidung 0035](decisions/0035-the-topic-of-a-report-goes-like-the-topic-of-a-done-thing.md)).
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

## Texte und Sprachen

Jeder Text, den der Pager schickt, kommt aus einem Katalog pro Sprache, `src/texts-en.ts` und `src/texts-de.ts`, und `LANGUAGE` in `wrangler.jsonc` wählt einen: die Nachrichten und ihre Zustände, die Knöpfe, `/help`, die Antworten der Knöpfe, die Fehler, die er zeigt, und die Erinnerung an das Token.

Ein Text nennt seine Teile in geschweiften Klammern, etwa `{repo}`, und was sie füllt, etwa der Titel eines Issues oder der Name eines Checks, geht so hinein, wie GitHub es sagt. Die Regeln geben weiter, was sie meinen, etwa warum ein Release noch nicht mergen darf, als Schlüssel des Katalogs mit seinen Werten, und der Pager formuliert es; die Logs bleiben auf Englisch.

Beide Kataloge haben dieselben Schlüssel, was der Compiler prüft, und dieselben Platzhalter, Tags und Emojis, was `test/texts.test.ts` prüft: Ein neuer Text braucht einen Eintrag in beiden.

Nach einer Änderung von `LANGUAGE` spricht eine Nachricht die neue Sprache, sobald sich ihre Sache ändert; was ihr Eintrag als Text hält, etwa ihre Notiz, die Einträge eines Bündels und die Erinnerung an ein Token, das GitHub ablehnt, behält die Worte, mit denen es geschrieben wurde; die Erinnerung an den Tag eines Tokens wird neu geschrieben, wann immer sie wiederkommt.

## Wenn ein Ereignis scheitert

GitHub stellt ein Ereignis eines Webhooks von sich aus nie noch einmal zu. Scheitert seine Verarbeitung, etwa weil Telegram `429` oder einen `5xx` antwortet, oder GitHub einen `5xx`, während der Pager einen Pull Request liest, antwortet der Pager `500`, und der Zeitplan übernimmt, in `src/deliveries.ts`:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/when-an-event-fails.de.dark.svg">
  <img src="images/diagrams/when-an-event-fails.de.svg" alt="Wenn ein Ereignis von GitHub scheitert: GitHub stellt dem Pager ein Ereignis zu, und seine Verarbeitung scheitert, etwa bei einem Ausfall von Telegram, sodass der Pager 500 antwortet, oder keine Antwort kommt rechtzeitig. GitHub stellt es von sich aus nie noch einmal zu. Alle 15 Minuten liest der Zeitplan die Zustellungen des Webhooks der App der letzten drei Stunden und lässt GitHub das Ereignis noch einmal zustellen, bis zu drei Versuche insgesamt und zehn Ereignisse pro Lauf. Ein Versuch, der gelingt, beendet es, und da jedes Signal nichts ändert, wenn es zweimal kommt, ist eine erneute Zustellung sicher. Scheitert auch der dritte Versuch, bekommt der Alarm des Steuer-Repositorys einen Eintrag, Ein Ereignis von GitHub scheitert, verlinkt auf die letzten Zustellungen auf der Seite Advanced der App. Der Maintainer kann es dort noch einmal zustellen, und ein Versuch, der gelingt, nimmt den Eintrag heraus.">
</picture>

- **Jeder Lauf liest die Zustellungen des Webhooks der App** der letzten drei Stunden, die neuesten zuerst, mit `GET /app/hook/deliveries`, 100 pro Seite, auf zwei Listen, da eine volle Flotte mehr bringt, als ein Lauf lesen kann: Hunderte Workflow-Läufe in einer Viertelstunde, jeder mit eigenen Zustellungen.
    - Zuerst die gescheiterten, `status=failure`, höchstens drei Seiten, die auch an einem vollen Tag Stunden zurückreichen; dann die Zustellungen jedes Ausgangs nur bis zur neuesten, die der Lauf davor las, höchstens zwanzig Seiten, die die Antworten bringen, die nicht rechtzeitig kamen und die die Liste der gescheiterten auslässt, und die Versuche, die gelangen.
    - Was die nächsten Läufe davon brauchen, die Antworten, die nicht rechtzeitig kamen, die erneut angeforderten Versuche, die gelangen, und das neueste gelungene Ereignis jeder Art und jedes Repositorys, behält der Lauf drei Stunden lang im Speicher des Durable Object.
    - Enden die Seiten, bevor sie drei Stunden oder den Lauf davor erreichen, sagt es das Log des Workers, mit dem, wie weit sie reichten. Die Versuche eines Ereignisses teilen seine `guid`, und jeder hat eine eigene ID.
- **Ein Ereignis, dessen neuester Versuch scheiterte, kommt noch einmal:** ein `5xx` des Pagers, oder `0`, wenn innerhalb der zehn Sekunden von GitHub keine Antwort kam. Ein `2xx` ist gelungen, und ein `4xx` ist eine Ablehnung des Pagers, etwa einer falschen Signatur, die er wieder ablehnen würde. Der Zeitplan bittet mit `POST /app/hook/deliveries/{id}/attempts` darum, die ältesten zuerst, für höchstens zehn Ereignisse pro Lauf und drei Versuche pro Ereignis, seine erste Zustellung eingeschlossen. Er zählt nur ein Ereignis, dessen erste Zustellung er gelesen hat, sodass er alle seine Versuche kennt: Ein Ereignis, das älter als drei Stunden ist, bekommt keine mehr.
- **Eine zweite Zustellung ist sicher:** Jedes Signal hinterlässt denselben Zustand, wenn es zweimal kommt, wie `test/deliveries.test.ts` für jede Art von Signal prüft. Ein Beitrag, der schon gezeigt wird, dieselbe Diskussion oder derselbe Kommentar, derselbe Eintrag eines Bündels, ein Release am selben Head und die Bilder desselben Heads ändern beim zweiten Mal nichts, und keine Nachricht geht. Scheitert eine Benachrichtigung unter einer Nachricht, etwa wenn Telegram auf einen neuen Kommentar, einen neuen Eintrag eines Bündels oder einen Push auf einen Pull Request mit `429` antwortet, nimmt sie zurück, was ihr Signal gespeichert hat: Die Sache vergisst den Kommentar, den Eintrag oder die Aktivität, sodass die nächste Zustellung das Ereignis als neu erkennt und die Benachrichtigung sendet.
- **Ein spätes Ereignis, das ein neueres überholt hat, kommt nicht noch einmal:** Eine erneute Zustellung kommt bis zu 45 Minuten spät, und ihr Signal vertraut einem Payload, der bis dahin veraltet sein kann, etwa ein Lauf, der vor einem gelungenen Neustart scheiterte und den Alarm wieder öffnen würde, oder ein Release an einem Head, der sich seitdem bewegt hat.
    - Darum kommt ein Ereignis eines Laufs oder eines Checks, eine Warnung von Code Scanning, ein Issue, ein Pull Request, eine Diskussion oder ein Release nicht noch einmal, sobald ein neueres Ereignis derselben Art im selben Repository gelungen ist, was die Liste an `event` und `repository_id` zeigt; das neuere gilt, wie bevor der Pager überhaupt ein Ereignis noch einmal anforderte.
    - Ein Kommentar ergänzt seine Sache und überholt nichts, also kommt er immer noch einmal, und ebenso eine gemeldete Sicherheitslücke, die eine zweite Kopie einmal zeigt und keine verpassen würde, und eine Warnung von Secret Scanning: Ein Push bringt ein Ereignis pro Warnung, ein verpasstes Leak wiegt schwerer als eine späte Kopie, und die Zeit einer Behebung hält eine späte Kopie fern ([oben](#eine-vertrauliche-meldung-und-ein-geleaktes-secret)).
    - Auch eine Check-Suite überholt nichts: Eine neuere des Repositorys ist meist die Suite eines anderen Laufs, und der Pager liest den aktuellen Stand des Laufs einer Suite, wenn sie kommt, also bringt eine späte Kopie nichts Altes zurück, und ein Scheitern auf `main`, dessen Zustellung scheiterte, meldet sich trotzdem.
    - Das Öffnen eines Issues oder eines Pull Requests gilt nie als überholt: Das neuere Ereignis seines Repositorys gehört meist zu etwas anderem, oder es ist das Label, das ein Bot eine Minute später vergeben hat, und niemand erführe von dem, der auf eine Antwort wartet. Kommt es mehr als fünf Minuten zu spät, fragt der Pager GitHub nach dem jetzigen Stand: Eines, das inzwischen geschlossen, gelöscht oder verschoben wurde, zeigt nichts, jedes andere zeigt sich mit dem Titel und dem Text, die es bis dahin hat.
    - Die Regel ist grob: Auch ein neueres Ereignis eines anderen Checks oder eines anderen Pull Requests des Repositorys zählt, und das gescheiterte bleibt dann weg, wie zuvor. Eine App, die die Ereignisse von Läufen und Jobs noch sendet, bekommt sie im Worker beantwortet, der sonst nichts dafür braucht.
- **Eine Flut von Nachrichten wartet kurz:** Antwortet Telegram mit `429` und bittet, höchstens drei Sekunden zu warten (`retry_after`), wartet der Aufruf und versucht es einmal mehr, was eine Flut von Ereignissen, auch von denen, die noch einmal kommen, im Limit des Chats hält.
- **Kein Aufruf wartet ewig:** Der Pager bearbeitet eine Änderung nach der anderen, also hielte ein Aufruf an Telegram oder GitHub, der hängt, jedes Ereignis, jeden Druck auf einen Knopf und den Zeitplan hinter sich auf. Jeder Aufruf endet nach fünf Sekunden, samt dem Lesen seiner Antwort, und der Download eines Artefakts nach zwanzig (`src/deadlines.ts`). Ein Aufruf, der dort endet, ist ein Fehler seiner API wie ein `5xx`: Das Ereignis antwortet `500` und kommt noch einmal, und ein Knopf antwortet *⏳ GitHub hat nicht rechtzeitig geantwortet*.
- **Ein Ereignis, dessen dritter Versuch scheitert,** ist ein Eintrag im Alarm des Steuer-Repositorys, des eigenen des Pagers: *🚨 Ein Ereignis von GitHub scheitert: pull_request.opened*, verlinkt auf die Seite Advanced der App, auf der GitHub jede Zustellung mit der Antwort des Pagers zeigt und **Redeliver** anbietet. Er kommt einmal, nach der `guid` des Ereignisses, und ein Versuch, der später gelingt, etwa einer, um den dort gebeten wurde, nimmt ihn heraus, was den Alarm grün macht, wenn er der letzte Eintrag war. Ein Eintrag, den der Alarm schon zeigt, auch einer, der ignoriert wurde, bleibt, wie er ist. Ein Alarm mit nur solchen Einträgen bietet kein 🛠 Fix starten, da Claude weder die Zustellungen noch die Logs des Workers sieht.
- **Im kostenlosen Tarif:** Eine Anfrage eines Workers macht höchstens 50 Aufrufe ins Netz. Die Zustellungen kommen zuletzt in einem Lauf und zählen die Aufrufe der Schritte vor ihnen: Die Seiten der gescheiterten und die erneuten Zustellungen nehmen, was übrig ist, und die Seiten jedes Ausgangs lassen die Aufrufe von zehn erneuten Zustellungen und einer Änderung des Alarms übrig, sodass, was sie nicht lesen können, auf den nächsten Lauf wartet; ein Lauf ohne Platz für eine einzige von ihnen sieht keinen Erfolg seit dem Lauf davor, also lässt er nichts erneut zustellen und den Alarm, wie er ist, und der nächste Lauf entscheidet.
    - Jede Änderung des Alarms braucht Platz für vierzehn Aufrufe; was nicht passt, kommt im nächsten Lauf. Der Pager schreibt für die Versuche nichts in Workers KV, da die Liste der Zustellungen sie zählt, und er signiert ein JWT der App für alle Aufrufe von sieben Minuten.

Das braucht keine Berechtigung der App und kein Geheimnis: Das JWT der App liest die Zustellungen ihres eigenen Webhooks und bittet um sie.

## Wenn der Pager kaputtgeht

Der Pager schreibt nur, wenn etwas seinen Maintainer braucht, also sieht ein ruhiger Tag gleich aus, ob alles gut ist oder der Pager tot: ein Token des Bots, das Telegram nicht mehr annimmt, ein Webhook, der nichts mehr zustellt, ein Zeitplan, der nicht mehr läuft, ein Schlüssel der App, den GitHub ablehnt, oder ein Token des Maintainers, das abgelaufen ist.

Zwei Dinge sagen es dem Maintainer vorher: die Erinnerungen an die Tokens, die ablaufen, und eine Prüfung des Zustands des Pagers einmal am Tag, aus dem Steuer-Repository, deren Scheitern dort ein Issue eröffnet. Das Issue erwähnt den Maintainer, also meldet GitHub es ihm auch, wenn die Mails von GitHub Actions aus sind ([Einrichten](setup.de.md#später)) und wenn Telegram oder der Worker kaputt ist. Solange Telegram den Bot annimmt, sagt es auch der Chat.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/diagrams/when-the-pager-breaks.de.dark.svg">
  <img src="images/diagrams/when-the-pager-breaks.de.svg" alt="Wenn der Pager kaputtgeht: Einmal am Tag schickt der Workflow Health des privaten Steuer-Repositorys dem Pager den signierten Body health. Der Pager antwortet, wann sein Zeitplan zuletzt lief, ob Telegram das Token des Bots annimmt und an seinen Webhook zustellt, ob GitHub den Schlüssel der App annimmt und wann die Tokens ablaufen, ohne ein Geheimnis. Ist alles gut, besteht der Lauf, und niemand hört etwas. Ist etwas falsch oder antwortet der Pager nicht, scheitert der Lauf mit einem Fehler, der es nennt, und eröffnet im Steuer-Repository ein Issue, das den Maintainer erwähnt, auch wenn Telegram oder der Worker kaputt ist; der nächste Lauf, der besteht, schließt es. Außerdem liest der Zeitplan einmal am Tag den Tag von GITHUB_USER_TOKEN bei GitHub, und drei Wochen bevor ein Token abläuft, kommt eine Erinnerung in einem eigenen Thema, mit dem Weg, es zu erneuern.">
</picture>

### Die Tokens, die ablaufen

- **`CLAUDE_CODE_OAUTH_TOKEN` des Steuer-Repositorys**
    - *Gebraucht von:* jedem Job von Claude
    - *Sein Tag kommt aus:* `CLAUDE_TOKEN_EXPIRES` in `wrangler.jsonc`
    - *So erneuerst du es:* `claude setup-token`, `gh secret set CLAUDE_CODE_OAUTH_TOKEN` und der neue Tag in `wrangler.jsonc`
- **`GITHUB_USER_TOKEN` des Workers**
    - *Gebraucht von:* ✅ Senden bei einem Issue oder Pull Request, 🤖 Assistent nochmal
    - *Sein Tag kommt aus:* dem Header `github-authentication-token-expiration` von GitHub, den der Zeitplan einmal am Tag liest
    - *So erneuerst du es:* auf GitHub neu erzeugen, dann `npx wrangler secret put GITHUB_USER_TOKEN`
- **`PAGER_FIX_TOKEN` des Steuer-Repositorys**
    - *Gebraucht von:* dem Pull Request von 🛠 Fix starten
    - *Sein Tag kommt aus:* `tokens.fix`, das die Prüfung *Health* des Steuer-Repositorys einmal am Tag aus demselben Header liest
    - *So erneuerst du es:* auf GitHub neu erzeugen, dann `gh secret set PAGER_FIX_TOKEN`

- **Drei Wochen vor dem Tag eines Tokens** kommt eine 🔔 Erinnerung in einem eigenen Thema, etwa *🔔 GitHub-Token des Pagers*, mit dem Tag und dem Weg, das Token zu erneuern; ⏰ Später legt sie beiseite, und kommt sie zurück, sagt sie, wie viele Tage dann noch bleiben.
    - Sie schließt sich von selbst, ohne Benachrichtigung, sobald das Token einen neuen Tag hat oder nicht mehr beobachtet wird, mit dem nächsten Lauf des Zeitplans, der es sieht, und sagt das; ✅ Erneuert schließt sie schon vorher.
    - Sie kommt einmal pro Token und Tag, also erinnert ein erneuertes Token mit einem neuen Tag wieder drei Wochen vor diesem Tag, und noch einmal am Tag selbst, als neue Nachricht, die benachrichtigt und sagt, dass das Token abgelaufen ist: ob die erste noch offen ist, von ⏰ Später beiseitegelegt oder von ✅ Erneuert geschlossen, während der Tag derselbe blieb.
    - Ein Token ohne Tag, oder ein Header, den der Pager nicht lesen kann, erinnert an nichts.
- **Einmal am Tag,** nach dem Tag in UTC, fragt der Zeitplan GitHub mit `GET /rate_limit` nach `GITHUB_USER_TOKEN`, was gegen kein Limit der API zählt, und liest den Header der Antwort: Ein feingranulares Token läuft nach 30 Tagen ab, wenn sein Maintainer keinen anderen Tag gewählt hat. Nach einem neuen Token fragt er sofort, was der Pager an einem kurzen Hash davon im Speicher des Durable Objects erkennt; das Token selbst liegt nirgends außer in den Geheimnissen von Cloudflare. Antwortet GitHub nicht, sagt es das Log, und der nächste Lauf fragt erneut.
- **Ein Token, das GitHub ablehnt,** mit `401`, weil es abgelaufen ist oder widerrufen wurde, bekommt eine eigene Erinnerung, einmal, bis GitHub es wieder annimmt, was sie schließt. Sie tritt an die Stelle der Erinnerung an den Tag des Tokens, falls die noch offen ist. ✅ Senden, 🤖 Assistent nochmal und ein 🚀 Veröffentlichen, das der Pager selbst besorgt, antworten dann *GitHub lehnt GITHUB_USER_TOKEN ab: Das Token ist abgelaufen oder wurde widerrufen*, statt einer bloßen Ablehnung.

### Was der GitHub-App fehlt

Ein Release des Pagers kann ein Ereignis lesen oder eine Berechtigung nutzen, die die GitHub-App einer Instanz noch nicht hat. GitHub schickt dann nichts und lehnt nichts ab, also wäre der Pager nur still. Darum vergleicht er die App selbst mit [`github-app.json`](https://github.com/Dennis-Otto/repo-pager/blob/main/github-app.json), ihrem Manifest (`src/app.ts`):

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-app-de.dark.png">
  <img src="images/screenshots/chat-app-de.png" alt="Die Erinnerung im Thema 🔔 GitHub-App des Pagers: GitHub hält etwas vom Pager fern, also kommt nie, was davon abhängt. Die App hat das Ereignis Repository advisory nicht abonniert. Sechs Schritte sagen, wie es dazukommt: die Seite der App öffnen, die Berechtigung Repository security advisories setzen, das Ereignis anhaken, die Berechtigung neu setzen, wenn das Ereignis nicht in der Liste steht, speichern, und es lassen, wenn das nicht hilft. Die Knöpfe sind Erledigt und Später">
</picture>

- **Wann:** mit dem ersten Lauf des Zeitplans nach einer neuen Version und jedes Tages in UTC, mit zwei Aufrufen von GitHub, `GET /app` und `GET /app/installations`; und wann immer `/status` fragt.
- **Was er nennt:** jede Berechtigung, die der App fehlt oder die sie nur zum Lesen hat, jedes Ereignis, das sie nicht abonniert hat, und jedes Konto, das eine Berechtigung noch nicht angenommen hat oder auf dem die App ausgesetzt ist, mit der Seite von GitHub, die es behebt. Eine Installation eines Fremden bei einer öffentlichen App zählt nicht.
- **Wie ein Ereignis dazukommt:** Die Seite der App listet ein Ereignis erst, wenn die App die Berechtigung hat, die es braucht; [`github-app-events.json`](https://github.com/Dennis-Otto/repo-pager/blob/main/github-app-events.json) nennt sie für jedes. Darum sagen die Erinnerung und `/status`, ein Schritt pro Zeile, welche Berechtigung dort zuerst stehen muss, was zu tun ist, wenn das Ereignis trotzdem nicht in der Liste steht, und was ohne es höchstens per Mail von GitHub kommt.
- **Als Erinnerung,** einmal: *🔔 GitHub-App des Pagers*, in einem eigenen Thema, mit ✅ Erledigt und ⏰ Später. Solange sie offen ist, sieht der Zeitplan jede Stunde wieder nach, bearbeitet sie an Ort und Stelle, wenn ein Teil davon da ist, und beendet sie von selbst, sobald nichts mehr fehlt.
- **Mit ✅ Erledigt beiseitegelegt,** erinnert nichts mehr an das, was sie nannte, weder eine neue Version des Pagers noch ein gelöschtes Thema noch die Zeit, die vergeht: Nur etwas anderes, das fehlt, tut es, oder was zwischendurch da war. Der Speicher des Durable Objects behält diese Liste, und `/status` nennt weiter, was fehlt, mit einer Zeile, dass du es beiseitegelegt hast.

Ein Ereignis mehr, als das Manifest nennt, etwa *Check run*, ist kein Fehler und wird nicht genannt.

### Eine Einstellung, die fehlt oder falsch ist

Ohne ein Secret, oder mit einer Variablen in `wrangler.jsonc`, die er nicht nehmen kann, etwa `LATER_HOURS` mit `vier`, bedient der Pager nichts, da er sonst auf eine Vermutung hin handelte: Er antwortet `503`, und die Ereignisse von GitHub aus den letzten drei Stunden kommen noch einmal, sobald die Einstellung stimmt ([Wenn ein Ereignis scheitert](#wenn-ein-ereignis-scheitert)). Solange das Token des Bots und die Chat-ID da sind, sagt er es im Chat (`src/wrong-settings.ts`):

- **Der nächste Lauf des Zeitplans** schickt eine Nachricht, *🛑 Der Pager steht still*, mit jeder Einstellung bei ihrem Namen und dem, was sie nimmt, nie ihrem Wert. Sie wird an Ort und Stelle bearbeitet, wenn sich die Liste ändert, und wird ✅ mit dem ersten Lauf, dessen Einstellungen stimmen.
- **Ein Text an den Bot,** etwa `/status`, bekommt dieselbe Liste als Antwort, und ein Druck auf einen Knopf einen Hinweis, der den Weg dorthin nennt, sobald auch das Secret des Webhooks da ist.

### Der Zustand des Pagers

Der Workflow *Health* des Steuer-Repositorys läuft einmal am Tag und von Hand, mit `permissions: {}` oben und nur mit dem, was sein Checkout und sein Issue brauchen, `contents: read` und `issues: write`, und schickt `{"type": "health"}` an `/control`, signiert wie jede Antwort des Steuer-Repositorys. Der Pager antwortet mit JSON, das kein Geheimnis nennt:

```json
{
  "version": "1.2.3",
  "release": null,
  "schedule": "2026-11-08T06:45:00.000Z",
  "failure": null,
  "limit": null,
  "telegram": {
    "ok": true,
    "webhook": true,
    "pending": 0,
    "lastError": {"at": "2026-11-07T21:12:03.000Z", "message": "Wrong response from the webhook: 502 Bad Gateway"}
  },
  "github": {"ok": true},
  "tokens": {
    "claude": {"expires": "2027-10-07"},
    "user": {"expires": "2026-12-03"},
    "fix": {"expires": "2026-12-04"}
  }
}
```

- `version` ist die Version des Pagers, die läuft, aus `package.json`, die das Release in dem Commit erhöht, den Workers Builds bereitstellt.
- `release` ist das Release des eigenen Repositorys des Pagers, das `package.json` nennt, das der Worker noch nicht ausführt: `version` und `at`, wann GitHub es veröffentlichte; `null`, wenn der Worker das neueste Release ausführt, von dem er hörte. Der Pager hört von dem Release durch das Ereignis `release`, wie für die Nachricht jedes Releases, wenn seine App auf seinem eigenen Repository installiert ist. Ging das Release 30 Minuten danach nicht live, sagt der Zeitplan das einmal, in einer eigenen Nachricht: Ein Build von Workers Builds, der das Release nur hochlud, oder einer, der nie startete, zeigt sich sonst nirgends. Ein Worker dieses Releases oder eines neueren nimmt es zurück.
- `schedule` ist, wann der Zeitplan zuletzt bis zu seinem Ende lief, was er im Speicher des Durable Objects notiert, oder `null`, wenn er das nie tat. Ein Lauf, in dem eine Sache scheiterte, läuft nicht bis zu seinem Ende, also macht eine Sache, die immer wieder scheitert, den Zeitplan älter als eine Stunde.
- `failure` ist die letzte Sache, die in einem Lauf des Zeitplans scheiterte, oder `null`, wenn nie eine scheiterte: `at`, wann; `what`, der Schritt und die Sache über ihre ID, etwa `the things that come back, thing i3f0c9a1b2d4e5f6`; und `error`, die Antwort von Telegram oder GitHub, etwa `Telegram sendMessage: Bad Request: message is too long`. Eine nach `schedule` ist das, worüber die Läufe seitdem nicht hinauskommen.
- `limit` ist das letzte Tageslimit des kostenlosen Tarifs von Cloudflare, das der Pager aufgebraucht hat, oder `null`, wenn er das nie tat: `limit`, welches, etwa `kvWrites`, und `at`, wann ([Kosten](costs.de.md)).
- `telegram` sagt, ob Telegram das Token des Bots annimmt, mit `getMe`, ob er in deinen Chat schreiben darf, mit `sendChatAction`, das dort einen Moment lang *schreibt* zeigt und scheitert, sobald du den Bot blockiert hast, und aus `getWebhookInfo`, ob ein Webhook gesetzt ist, wie viele Updates noch auf ihn warten und seinen letzten Fehler, wenn Telegram einen hält. Eine Ablehnung ist `{"ok": false, "error": "Telegram getMe: Unauthorized"}`.
- `github` sagt, ob GitHub den Schlüssel der App annimmt, mit `GET /app` und dem JWT der App; eine Ablehnung nennt die Antwort von GitHub. Fehlt der App oder einer Installation etwas aus `github-app.json`, nennt es `missing`: `permissions` und `events` der App, die `url` der Seite, die sie ergänzt, und `installations`, jede mit ihrem `account`, ihrer `url`, `suspended` und ihren `permissions` ([oben](#was-der-github-app-fehlt)).
- `tokens` nennt, was der Pager von jedem Token weiß: seinen Tag, `null` für keinen, und bei `user` auch `refused`, den Tag, seit dem GitHub es ablehnt. Ein Token, von dem der Pager noch nichts weiß, fehlt.

Der Lauf scheitert mit einem `::error::`, das nennt, was falsch ist, wenn der Pager nicht antwortet, der Zeitplan älter als eine Stunde ist, Telegram den Bot ablehnt, kein Webhook gesetzt ist oder er am letzten Tag einen Fehler gemeldet hat, GitHub die App ablehnt oder ein Token innerhalb einer Woche abläuft oder abgelehnt wird.

Ein gescheiterter Lauf eröffnet ein Issue im Steuer-Repository, *The health check of the pager fails*, das nennt, was falsch ist, und den Maintainer erwähnt, jedes weitere Scheitern fügt einen Kommentar hinzu, und der nächste Lauf, der besteht, schließt es. Solange Telegram den Bot annimmt, sagt der Pager dasselbe im Chat.

Die Prüfung kostet etwa eine Minute der Actions-Minuten des privaten Repositorys am Tag, an einem Tag, der scheitert, eine mehr, und kein Geheimnis außer dem, das seine Antworten signiert, und `PAGER_FIX_TOKEN`, dessen Tag sie liest.

### /status im Chat

`/status` fragt den Pager sofort dasselbe, aus dem Chat: `src/status.ts` ruft dasselbe `health()` auf und formuliert die Antwort in der Sprache des Pagers, eine Zeile je Teil, ✅ für das, was geht, ⚠️ für das, was scheitert, und ℹ️ für das, was fehlt, aber freiwillig ist, mit dem Schritt von [Einrichten](setup.de.md), der es behebt.

Sie sagt, welche Version läuft, und ein Release des Pagers, das auf dem Weg durch Workers Builds ist oder nach 30 Minuten nicht live ging; wann der Zeitplan zuletzt bis zu seinem Ende lief, den letzten Fehlschlag eines Laufs, über den die Läufe seitdem nicht hinauskamen, ob Telegram den Bot annimmt und ein Webhook gesetzt ist, und einen Fehler des Webhooks am letzten Tag; eine Woche lang das letzte Tageslimit des kostenlosen Tarifs von Cloudflare, das aufgebraucht war; ob GitHub den Schlüssel der App annimmt, was der App [fehlt](#was-der-github-app-fehlt), und ob sie auf `CONTROL_REPOSITORY` installiert ist, wie freier Text es braucht; ob `GITHUB_USER_TOKEN` gesetzt ist, und die Tage, bis jedes Token abläuft, mit ⚠️ ab drei Wochen davor, wenn seine Erinnerung kommt.

Die Grenzen sind die der Prüfung *Health*: ein Zeitplan, der älter als eine Stunde ist, und ein Fehler des Webhooks am letzten Tag. Sie liest nur, schickt dem Steuer-Repository nichts und nennt kein Geheimnis, und die Antwort geht in den Thread, aus dem die Frage kam.

Sie dient zwei Menschen: wer eine Instanz einrichtet, deren Steuer-Repository erst in Schritt 7 kommt, und in Schritt 6 erfährt, ob der Schlüssel der App, ihre Installation und der Webhook gehen; und dem Maintainer, der sich fragt, warum der Pager still ist. Sie ist die Antwort auf eine Frage, keine Nachricht, dass alles gut ist, die [Entscheidung 0013](decisions/0013-the-control-repository-checks-the-health-of-the-pager-once-a-day.md) abgelehnt hat: Ein Pager, der tot ist, kann nicht antworten, also bleibt die Prüfung von außen das, was ihn bemerkt.

## /open im Chat

Die Themen des Chats sind seine Übersicht, und eine erledigte oder ignorierte Sache behält ihr Thema ([Entscheidung 0005](decisions/0005-one-topic-per-thing-kept-when-done.md)), also hieße die Frage *Was braucht mich noch?* nach ein paar Tagen weg, sie durchzuscrollen und ✅ von offen mit dem Auge zu unterscheiden. `/open` beantwortet sie in einer Nachricht, aus `src/open.ts`: eine Zeile pro Sache, die offen ist und noch einen Knopf bietet, nach Repository gruppiert, jede mit dem Namen ihres Themas und auf ihre Seite auf GitHub verlinkt, und *⏰ zurück am …* bei einer, die ⏰ Später beiseitegelegt hat.

Eine Sache, die keinen Knopf bietet, etwa ein Workflow, dessen Neustart durch *After the checks* noch grün werden kann, oder ein Release, das gerade gemergt wird, wartet auf GitHub, nicht auf den Maintainer, und bleibt draußen, wie erledigte und ignorierte Sachen. Ist nichts offen, sagt sie das in einer Zeile, und eine Liste, die für eine Nachricht zu lang ist, zählt den Rest in ihrer letzten Zeile.

Sie kostet eine Liste von Workers KV, die jeden geschlossenen Eintrag an seiner Zeit des Verfalls auslässt, und einen Lesevorgang pro offener Sache, was ein Befehl des Maintainers selten genug für den kostenlosen Tarif verlangt. Sie handelt auf nichts und schickt dem Steuer-Repository nichts, und ihre Antwort geht in den Thread, aus dem die Frage kam: Wie `/status` ist sie die Antwort auf eine Frage, keine Nachricht, dass alles gut ist.

## Was lange wartet

Ein Beitrag, auf den niemand geantwortet hat, versinkt unter den Themen einer vollen Woche. Mit `WAITING_DAYS` in `wrangler.jsonc`, etwa `7`, kommt jeden Montagmorgen eine Nachricht, am Ende deiner [Ruhezeiten](#ruhezeiten) oder um acht Uhr: *📅 Wartet seit mehr als 7 Tagen auf dich*, mit dem, was seither offen ist, wie `/open` es aufzählt ([Entscheidung 0363](decisions/0363-what-waits-for-long-is-told-of-once-a-week.md)).

Was du mit ⏰ Später zurückgestellt hast, bleibt weg, bis es wiederkommt, und wartet nichts so lange, kommt nichts. Leer, wie es ist, erzählt der Pager von nichts ein zweites Mal. Eine Sache zählt von dem Moment an, in dem sie kam oder wieder öffnete, und eine aus der Zeit, bevor der Pager diesen Moment behielt, zählt als lange wartend. Es kostet eine Auflistung von Workers KV pro Woche, mit einem Lesen jeder offenen Sache.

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

Das Menü von Telegram hat `/clear`, `/open`, `/status` und `/help`, in der Sprache des Pagers: Der Zeitplan registriert sie einmal für jede Liste, nur für deinen Chat (`src/commands.ts`).

## Ruhezeiten

Mit `QUIET_HOURS` in `wrangler.jsonc`, etwa `22:00-07:00` in deiner `TIME_ZONE`, benachrichtigt zwischen diesen beiden Uhrzeiten keine Nachricht des Pagers ([Einrichten](setup.de.md#deine-kopie)). Leer, wie es kommt, benachrichtigt jede Nachricht zu ihrer Stunde.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-night-de.dark.png">
  <img src="images/screenshots/chat-night-de.png" alt="Die Nachricht von Repo Pager um 07:00, nach den Ruhezeiten: Kam in deinen Ruhezeiten und wartet noch auf dich: 3, mit dem Issue Sync bricht bei einem Tag mit Schrägstrich ab und dem Release 1.7.0 von paperless-sync und dem Alarm von repo-blueprint, jede Sache ein Link">
</picture>

- **Nichts wartet:** Jede Nachricht kommt sofort, mit ihren Knöpfen und in ihrem Thema, wie Telegram eine stumme zustellt. Wer wach ist, sieht und drückt wie am Tag.
- **Danach eine Nachricht:** *🌅 Kam in deinen Ruhezeiten und wartet noch auf dich*, die benachrichtigt, mit dem ersten Lauf des Zeitplans nach ihrem Ende. Sie zählt auf, was in ihnen kam oder Neues hatte, wie [/open](#open-im-chat) es tut.
- **Nur, was dich noch braucht:** Eine Sache, die bis dahin erledigt ist, etwa ein Workflow, der wieder grün wurde, und eine, die du mit ⏰ Später beiseitegelegt hast, fehlen, und bleibt nichts übrig, kommt gar keine Nachricht.
- **Alles ist still,** auch ein geleaktes Secret und eine gemeldete Sicherheitslücke: Eine Stunde, zu der du darauf reagieren würdest, gehört nicht in die Ruhezeiten. Nur ein Pager, der [still steht](#eine-einstellung-die-fehlt-oder-falsch-ist), sagt es zu jeder Stunde.

Der Pager behält die IDs der Nachrichten und der Themen, die still kamen, je höchstens 200, im Speicher des Durable Objects, und nichts von dem, was sie sagen (`src/quiet-hours.ts`). Eine Nacht, in der etwas kam, kostet eine Zeile dieses Speichers pro Nachricht, und am Morgen eine Auflistung von Workers KV mit einem Lesen jeder offenen Sache.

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
- wann er die GitHub-App zuletzt mit ihrem Manifest verglichen hat, welche Nachrichten in den Ruhezeiten kamen, und die Nachricht, die von einer falschen Einstellung sprach.

In Workers KV nähme ein Schreibvorgang alle 15 Minuten ein Zehntel seiner 1000 Schreibvorgänge am Tag.
