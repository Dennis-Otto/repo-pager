# Repo Pager

[![CI](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml)
[![CodeQL](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Dennis-Otto/repo-pager/badge)](https://scorecard.dev/viewer/?uri=github.com/Dennis-Otto/repo-pager)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/16429/badge)](https://www.bestpractices.dev/projects/16429)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/16429/baseline)](https://www.bestpractices.dev/projects/16429)
[![REUSE](https://api.reuse.software/badge/github.com/Dennis-Otto/repo-pager)](https://api.reuse.software/info/github.com/Dennis-Otto/repo-pager)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue)](LICENSE)
[![Documentation](https://img.shields.io/badge/docs-website-526cfe?logo=materialformkdocs&logoColor=white)](https://dennis-otto.github.io/repo-pager/)
[![Issues: Triage durch den Issue-Assistenten](https://img.shields.io/badge/issues-triaged%20by%20issue%20assistant-blue)](https://dennis-otto.github.io/issue-assistant/)
[![Sponsor](https://img.shields.io/badge/sponsor-%E2%99%A5-db61a2?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Dennis-Otto)

Ein Telegram-Bot auf einem Cloudflare Worker, der seinem Maintainer nur meldet, was ihn in seinen GitHub-Repositorys braucht, und es mit einem Knopf erledigt.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-alarm-de.dark.png">
  <img src="docs/images/screenshots/chat-alarm-de.png" alt="Eine Nachricht von Repo Pager in Telegram, im Thema 🚨 repo-blueprint braucht dich: Dennis-Otto/repo-blueprint braucht dich, weil das Release scheitert und Socket Security auf main scheitert, mit den Knöpfen Neu starten und Fix starten, Später und Ignorieren">
</picture>

Die Dokumentation steht auf der [Website](https://dennis-otto.github.io/repo-pager/de/). English: [README.md](README.md).

<sub>💛 Wenn dir Repo Pager nützt, kannst du [seine Entwicklung unterstützen](https://github.com/sponsors/Dennis-Otto).</sub>

## Was er tut

Der Pager schreibt nur, wenn etwas den Maintainer braucht, nie, um zu sagen, dass alles gut ist:

| Was auf GitHub passiert | Was die Nachricht anbietet |
| --- | --- |
| Jemand anderes als der Maintainer oder ein Bot eröffnet ein Issue oder einen Pull Request | ✍️ **Antwort entwerfen**: ein Entwurf in der Stimme des Maintainers, den ✅ **Senden** genau so postet, wie er angezeigt wird; 🤖 **Assistent nochmal** bei einem Issue |
| Jemand anderes als der Maintainer oder ein Bot kommentiert ein solches Issue oder einen solchen Pull Request, reviewt ihn oder antwortet im Thread eines Reviews | Dieselbe Nachricht, an Ort und Stelle bearbeitet, um den Kommentar oder das Review zu nennen, und ein Hinweis in ihrem Thema für einige schnelle Kommentare, der auf die Nachricht antwortet und sie mit ⬇️ **Zeigen** zurückbringt; sobald ihre Antwort gesendet ist, wieder ✍️ **Antwort entwerfen** |
| Jemand anderes als der Maintainer oder ein Bot pusht neue Commits auf einen solchen Pull Request, öffnet ihn oder das Issue wieder oder gibt einen Entwurf zum Review frei | Dieselbe Nachricht, mit einer Notiz wie *🔁 Neue Commits von octocat.*, und ein Hinweis in ihrem Thema, mit ⬇️ **Zeigen**; eine erledigte Sache, etwa nach deiner Bitte um Änderungen, öffnet wieder |
| Jemand anderes als der Maintainer oder ein Bot eröffnet eine Diskussion oder kommentiert eine | Sofort ihr Entwurf einer Antwort, den ✅ **Senden** als App des Pagers postet, im Thread des Kommentars, auf den er antwortet; ✏️ **Bearbeiten** |
| Ein Workflow scheitert auf `main`, bei einem Push, einem Zeitplan, einem Bot oder einem Start von Hand, und sein Neustart, falls einer kommt, scheitert auch | Eine Nachricht pro Workflow, mit den gescheiterten Jobs: Jeder Lauf, der wieder scheitert, ändert sie, mit wie oft und wann, und ein Lauf, der grün wird, macht sie ✅; 🔁 **Neu starten** der gescheiterten Jobs, ✖ **Ignorieren**. So können die Mails von GitHub Actions aus sein |
| Ein Release-Workflow scheitert, oder ein Pflicht-Check einer anderen App als GitHub Actions schlägt auf `main` fehl | 🔁 **Neu starten**, das die gescheiterten Jobs des Laufs erneut startet, für einen kurzen Ausfall von GitHub; 🛠 **Fix starten**, dessen Antwort 🔁 Neu starten mit einem ✅ **Bestätigen** vorschlägt, wenn die Logs einen solchen Ausfall zeigen |
| Ein Code-Scanning-Alarm mit Schweregrad high oder critical erscheint auf `main` | 🛠 **Fix starten** |
| Das Secret Scanning findet ein Secret, oder findet es auch öffentlich | Ein Eintrag in der Sicherheitsnachricht des Repositorys, neben seinem Code Scanning, mit der Art des Secrets und seiner Datei, nie dem Secret |
| Jemand meldet vertraulich eine Sicherheitslücke, wie `SECURITY.md` bittet | Ihr Schweregrad, ihr Link und die Tage, bis zu denen `SECURITY.md` eine Antwort verspricht, nie, was sie sagt; eine Erinnerung am Tag davor, solange sie in der Triage wartet |
| Ein Release-Pull-Request ist grün und aktuell | 🔀 **Mergen**, das das Release veröffentlicht |
| Ein Pull Request des Maintainers oder eines Bots ändert, wie etwas aussieht, wie sein Visual Check findet | Eine Nachricht pro Pull Request, die jeder neuere Head ändert, mit der Zahl der Bilder, die anders aussehen, und ein Album der drei größten Änderungen, die das Auge sieht: jede als ein Foto ihrer geänderten Stelle vorher und nachher, vom selben Einzelbild, die Änderungen rot umrahmt. Eine Änderung, die niemand sieht, kommt als eine leise Zeile, und ein Pull Request eines Bots, der sich selbst mergt, behält seine Bilder in seinem Check |
| Ein Token von dir läuft in drei Wochen ab: das von Claude im Steuer-Repository, `GITHUB_USER_TOKEN` von ✅ **Senden** oder `PAGER_FIX_TOKEN` von 🛠 **Fix starten**, oder GitHub lehnt `GITHUB_USER_TOKEN` ab | Wie du es erneuerst; ✅ **Erneuert** |

Eine Nachricht zeigt, was ihre Sache sagt, sodass du GitHub selten öffnen musst: den Anfang eines Issues, eines Pull Requests, einer Diskussion oder eines Kommentars als eingeklapptes Zitat und die Versionshinweise eines Releases, mit *⚠️ Inkompatible Änderungen* darüber, wenn es etwas bricht, sodass du weißt, was 🔀 **Mergen** veröffentlicht.

Jede Nachricht hat außerdem ✖ **Ignorieren**, das ↩️ **Zurückholen** zurücknimmt, und alle außer denen einer Diskussion und von Bildern ⏰ **Später**, das sie nach vier Stunden zurückbringt. `/open` im Chat listet, was noch auf dich wartet, nach Repository, mit dem Zeitpunkt, zu dem ⏰ Später jede Sache zurückbringt. Jede Sache bekommt **eine Nachricht**, die der Pager an Ort und Stelle ändert, wenn sich die Sache ändert, etwa *Wird gemergt … → Gemergt → ✅ Veröffentlicht*; was in einem Repository fehlschlägt, wird in einer Nachricht gebündelt, die von selbst wieder grün wird, sobald es behoben ist. Nur eine neue Sache, ein neuer Fehlschlag oder eine neue Sicherheitswarnung, die zu einem offenen Bündel kommt, ein neuer Kommentar zu einer Diskussion, einem Issue oder einem Pull Request, ein Review, neue Commits oder ein erneutes Öffnen durch einen Beitragenden, die Antwort auf einen Entwurf oder Fix und das eine Album der Bilder eines Pull Requests, nach einem Head, dessen Änderung niemand sah, benachrichtigen; mehrere neue Einträge eines Bündels kurz nacheinander, etwa nach einem Push, der ein paar Checks bricht, benachrichtigen einmal, und ein Eintrag, der erneut scheitert, ändert nur die Nachricht. Ein solcher Hinweis antwortet auf die Nachricht seiner Sache und hat ⬇️ **Zeigen**, das diese Nachricht mit ihren Knöpfen neu ans Ende ihres Themas sendet, für eine, die weit oben liegt oder die du nur bei dir gelöscht hast. Eine Diskussion, ein Issue oder ein Pull Request erledigt sich selbst, sobald du auf GitHub antwortest oder reviewst oder es geschlossen wird, eine Diskussion auch, sobald eine Antwort markiert wird, und ein Text von ✏️ **Bearbeiten** bleibt dein Entwurf, was das Steuer-Repository auch später entwirft.

Ein Ereignis von GitHub, dessen Verarbeitung im Pager scheitert, etwa bei einem kurzen Ausfall von Telegram, geht nicht verloren: GitHub stellt es von sich aus nie noch einmal zu, also lässt der Zeitplan es noch einmal zustellen, drei Versuche insgesamt, und ein Ereignis, dessen Versuche alle scheitern, wird ein Eintrag im Alarm des Steuer-Repositorys, *Ein Ereignis von GitHub scheitert: pull_request.opened*, verlinkt auf die letzten Zustellungen auf der Seite Advanced der App. Jedes Signal ändert nichts, wenn es zweimal kommt, und ein spätes Ereignis, das ein neueres seiner Art im selben Repository überholt hat, etwa ein gescheiterter Lauf vor einem gelungenen Neustart, kommt nicht noch einmal, also bringt eine zweite Zustellung keinen älteren Zustand zurück.

Ein ruhiger Tag verbirgt keinen Pager, der kaputt ist: Einmal am Tag fragt das private Steuer-Repository ihn nach seinem Zustand, und sein Lauf scheitert, worüber GitHub von sich aus benachrichtigt, wenn der Zeitplan nicht mehr läuft, Telegram den Bot ablehnt oder sein Webhook Fehler meldet, GitHub die App ablehnt oder ein Token innerhalb einer Woche abläuft, und der Pager sagt von sich aus, wenn ein eigenes Release auf Cloudflare nicht live ging. Den Tag eines Tokens von GitHub nennen die Antworten seiner API, also braucht er keine Einstellung. `/status` im Chat fragt sofort dasselbe, mit dem Schritt der Einrichtung, der jedes Ding behebt, das scheitert, und prüft so auch eine neue Instanz, bevor ihr Steuer-Repository läuft.

Jeder andere Text an den Bot geht an das private Steuer-Repository, das mit Claude Code und dem eigenen Abo des Maintainers antwortet; eine Antwort auf eine Nachricht fragt nach deren Sache. Die Worte unter einem Foto oder einer Datei gehen als Text; der Pager liest nur Text, deshalb bekommt ein Foto, eine Datei oder eine Sprachnachricht ohne Worte eine Antwort, die das sagt. Eine Antwort, die eine Aktion vorschlägt, etwa das Mergen des Releases, nach dem du gefragt hast, kommt mit einem Knopf ✅ **Bestätigen**, und ohne dessen Druck geschieht nichts. Dein Text bekommt ein 👀, wenn er geht, ein 👍, wenn seine Antwort kommt, und ein 😢, wenn keine kam, oder sofort, mit einer Nachricht, die sagt, warum, wenn er nicht gehen konnte. Jede Antwort, jeder Entwurf und jeder Fix endet mit einer Zeile zu seinem Lauf von Claude: dem Modell, dem Aufwand und den Tokens, etwa *🧮 Opus 5.5 · Hoch · 48.213 Tokens*.

Auch deine eigenen Agenten fragen über den Pager, etwa ein Orchestrator, der die Nacht über mit `gh` auf deinem PC arbeitet: Eine **Frage** kommt in einem eigenen Thema, etwa *🤔 Entscheidung: Welches Release zuerst?*, mit ihren zwei bis vier Optionen als Knöpfen, und dein Druck speichert die Antwort im privaten Steuer-Repository, wo der Agent sie mit `gh` liest, ohne ein eigenes Geheimnis. Passt keine Option, ist ein Text in ihrem Thema deine Antwort in deinen eigenen Worten, und ein Agent, der keine Antwort mehr braucht, nimmt seine Frage zurück, sodass ihre Knöpfe verschwinden. Auch der **Bericht eines Laufs** kommt in einem eigenen Thema, etwa *🧾 Lauf: Nachtlauf*, mit 🗑 Thema löschen, und geht nach den Stunden von `DONE_TOPIC_HOURS`, wie ein erledigtes Thema. [So arbeitet er](docs/how-it-works.de.md#fragen-und-berichte-deiner-agenten) hat die Befehle.

Sind die Threads von Telegram für den Bot an, **bekommt jede Sache ein eigenes Thema**, etwa *🚨 repo-blueprint braucht dich* oder *📦 repo-blueprint 1.11.1*: Ihre Nachricht mit den Knöpfen kommt zuerst, und ihre Entwürfe, die Antwort von 🛠 **Fix starten**, die Rückfrage von ✏️ **Bearbeiten** und die Antworten auf das, was du darin fragst, folgen dort. Eine Frage im Thema einer Sache geht mit dieser Sache an das Steuer-Repository, so genügt *warum?*. Eine erledigte Sache bekommt ein ✅ vor ihr Thema und einen Knopf, 🗑 **Thema löschen**, der das Thema mit jeder Nachricht auf einen Druck löscht; mit `DONE_TOPIC_HOURS` in `wrangler.jsonc` gehen erledigte Themen nach so vielen Stunden von selbst, einem Tag im eigenen Pager des Maintainers, sodass die Liste der Themen zeigt, was offen ist. Öffnet sich eine Sache wieder, etwa ein Issue mit einem neuen Kommentar, öffnet ihre nächste Nachricht ein neues Thema, mit der Nachricht der Sache zuerst. Ein Thema, das du selbst öffnest, und General beginnen ein eigenes Gespräch, und jede Antwort bleibt im Thread des Textes, auf den sie antwortet. Ohne Themen bleibt alles in der Hauptansicht, wie bisher; lehnt Telegram ein neues Thema ab, wie ab dem 9. November 2026 für jeden Bot, wartet die Sache dort und zieht mit ihrer nächsten Änderung in ein eigenes Thema, sobald Telegram wieder Themen öffnet.

Der Pager spricht Deutsch oder Englisch: `LANGUAGE` in `wrangler.jsonc` entscheidet, `de` für den eigenen Pager des Maintainers, Englisch, wenn es leer ist; jeder Zeitpunkt, etwa wann ein Workflow scheiterte, steht in der Zeitzone von `TIME_ZONE`, in UTC, wenn es leer ist. Jeder Text, den er schickt, folgt ihr, die Knöpfe und `/help` eingeschlossen, und ebenso die Antworten des Steuer-Repositorys; ein Antwortentwurf bleibt in der Sprache seines Issues oder Pull Requests, und was von GitHub kommt, etwa ein Titel, bleibt, wie es ist. Die Versionshinweise eines Release, die die Repositorys auf Englisch schreiben, kommen in der Sprache des Pagers: die Überschriften sofort, die Punkte, sobald das Steuer-Repository sie übersetzt hat, was die Nachricht an Ort und Stelle bearbeitet. Diese Seite nennt die Knöpfe, wie sie mit `de` heißen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/how-the-pager-works.de.dark.svg">
  <img src="docs/images/diagrams/how-the-pager-works.de.svg" alt="So arbeitet der Pager: GitHub schickt die Ereignisse der GitHub-App an den Worker auf Cloudflare, signiert mit dem Geheimnis ihres Webhooks. Die Regeln entscheiden, was der Maintainer braucht; alles andere endet dort. Was zählt, wird eine Nachricht in Telegram, die sich an Ort und Stelle ändert, mit Knöpfen. Ein Knopf führt eine Aktion der Positivliste auf GitHub aus, etwa das Mergen eines grünen Releases. Entwürfe, Fixes und freier Text gehen an den Workflow des privaten Steuer-Repositorys, der Claude Code mit dem Abo des Maintainers ausführt und seine Antwort signiert zurückschickt, als Entwurf, Notiz oder Vorschlag, die ein Knopf freigeben muss.">
</picture>

[So arbeitet er](docs/how-it-works.de.md) zählt die Regeln, die Knöpfe und das auf, was das Steuer-Repository zurückschickt.

## Sicherheit und Datenschutz

- **Nur der Maintainer:** Der Worker bedient nur den Chat, dessen ID `TELEGRAM_CHAT_ID` nennt, und nur dessen Nutzer; jede Anfrage beweist zuerst, woher sie kommt: der geheime Header von Telegram, die HMAC-Signatur von GitHub, die Signatur des Steuer-Repositorys mit ihrer Zeit.
- **Knöpfe statt Befehle:** Ein Knopf führt eine Aktion einer festen Positivliste aus, und nur, solange seine Sache sie noch anbietet; ein Merge prüft erneut, dass das Release an dem Stand grün ist, den die Nachricht zeigte. Was ein Issue oder ein Pull Request sagt, sind Daten: Es wird angezeigt, maskiert, und nie ausgeführt.
- **Geringste Rechte:** Die GitHub-App verlangt, was der Pager nutzt, und nichts sonst, und jedes ihrer Tokens gilt für ein Repository und die Rechte eines Aufrufs. Zwei Dinge handeln im Namen des Maintainers, mit seinem eigenen Token: eine Antwort auf ein Issue oder einen Pull Request, die er mit ✅ **Senden** freigegeben hat, und der Issue-Assistent über seine Ein-Kommentar-Regel hinaus; eine Antwort in einer Diskussion geht als App.
- **Kein Geheimnis im Repository oder in den Logs:** Die Geheimnisse liegen in Cloudflare, der Zustand in Workers KV enthält kein Geheimnis, und die Logs nennen die Antworten der APIs, nie ein Token oder den Text eines Issues.
- **Telegram ist bei Chats mit einem Bot nicht Ende-zu-Ende-verschlüsselt:** Telegram kann die Nachrichten lesen, die Titel von Issues und Antwortentwürfe zeigen. Freier Text und Entwürfe laufen nur im **privaten** Steuer-Repository, mit Claude Code und dem eigenen Abo des Maintainers, weil die Logs von Actions in einem öffentlichen Repository öffentlich sind.

## Was ein beobachtetes Repository braucht

Der Pager arbeitet in jedem Repository, in dem seine App installiert ist, aber ein paar seiner Nachrichten und ein Knopf folgen den Konventionen von [repo-blueprint](https://github.com/Dennis-Otto/repo-blueprint), der Vorlage der Repositorys seines Maintainers: seinen Release-Workflows, seinen Bots und dem Workflow seines [Issue-Assistenten](https://github.com/Dennis-Otto/issue-assistant). In einem Repository ohne sie kommen diese Nachrichten nicht, und alles andere arbeitet wie immer:

| Was der Pager tut | Was das beobachtete Repository braucht |
| --- | --- |
| Ein Beitrag, seine Kommentare, Reviews und neuen Commits; eine Diskussion; ein Workflow oder ein erforderlicher Check, der auf `main` scheitert; ✍️ **Antwort entwerfen**, ✅ **Senden**, 🔁 **Neu starten**, 🛠 **Fix starten**, ✅ **Bestätigen**, ⏰ **Später**, ✖ **Ignorieren** und ↩️ **Zurückholen** | Nichts als die App |
| Ein Code-Scanning-Alarm, ein Secret, das das Secret Scanning fand, eine vertrauliche Meldung einer Sicherheitslücke | Die Funktionen von GitHub, die sie finden: Code Scanning, Secret Scanning und Private Vulnerability Reporting, eingeschaltet in den Einstellungen des Repositorys |
| Die Release-Nachricht mit 🔀 **Mergen** | [release-please](https://github.com/googleapis/release-please), dessen Release-Pull-Request von einem Branch `release-please--…` des Repositorys selbst kommt, mit einem Titel wie `chore: release 1.2.3` |
| Ein scheiterndes Release, als Eintrag des Alarms | Die Release-Workflows des Blueprints, `.github/workflows/release.yml` und `verify-release.yml`, mit dem Build `build-release.yml`, der als Lauf des aufrufenden `release.yml` scheitert; ein Release-Workflow anderen Namens meldet sich nur, wenn er auf `main` scheitert |
| Die Bilder eines Pull Requests, der ändert, wie etwas aussieht | Der visuelle Check des Blueprints, `.github/workflows/visual.yml`, dessen Artefakt jedes Bild hält, das anders aussieht, vorher und nachher |
| Ein Fehlschlag eines Bots, den der Pager verpasst hat, und *🖼 Lade die neue Social Preview hoch* | Der Bot-Health-Bot des Blueprints, dessen Issues das Label `bot-failure` tragen; ohne ihn meldet sich ein Bot, der auf `main` scheitert, trotzdem als Workflow, der dort scheitert |
| 🤖 **Assistent nochmal** bei einem Issue | Der Workflow `.github/workflows/issue-assistant.yml` des Issue-Assistenten, der die Eingabe `override` nimmt; ohne ihn antwortet der Knopf, dass das Repository keinen Issue-Assistenten hat, und nichts startet |

## Einrichten

Repo Pager betreibt jeder selbst: Wer ihn nutzt, hat eine eigene Instanz, mit eigenem Bot, Worker, eigener GitHub-App und eigenem privatem Steuer-Repository. Es gibt keine gemeinsame App zum Installieren, damit deine Tokens und die Ereignisse deiner Repositorys deine bleiben, und jeder Pager bedient den einen Chat seines Maintainers; `wrangler.jsonc` hält die Werte einer Instanz, die deine Kopie für deine setzt. Er beobachtet die Repositorys deines persönlichen Kontos, und die einer Organisation, sobald `OWNERS` sie nennt und die App dort installiert ist, wie [Repositorys einer Organisation](docs/setup.de.md#repositorys-einer-organisation) beschreibt.

Der Pager läuft mit den kostenlosen Tarifen von Cloudflare und Telegram und bleibt an einem Tag mit 11.746 Läufen von GitHub Actions unter einem Drittel jedes Tageslimits von Cloudflare, wie [Kosten](docs/costs.de.md) zeigt. [Einrichten](docs/setup.de.md) geht jeden Schritt in seiner Reihenfolge durch: deine Kopie dieses Repositorys, der Bot bei @BotFather, der Worker auf Cloudflare, die GitHub-App aus ihrem Manifest, die Geheimnisse, der Webhook von Telegram und dein privates Steuer-Repository, das du aus [seiner öffentlichen Vorlage](https://github.com/Dennis-Otto/repo-pager-control-template) anlegst, deren README seine Jobs beschreibt. Auf deinem Rechner läuft er unter <http://localhost:8787>, mit den Geheimnissen aus `.dev.vars` (siehe `.dev.vars.example`):

```sh
npm ci --ignore-scripts
npm run dev
```

## Entwicklung

Jede Änderung kommt über einen Pull Request, dessen Titel den [Conventional Commits](https://www.conventionalcommits.org/) folgt, mit Commits, die abgezeichnet (`git commit -s`) und signiert (`git commit -S`) sind. Die Prüfungen der CI laufen lokal mit

```sh
bash scripts/check.sh
```

Die Tests laufen in workerd, der Laufzeit von Cloudflare, gegen ein simuliertes Telegram und GitHub, mit jeder Zeile und jedem Zweig abgedeckt. [CONTRIBUTING.md](CONTRIBUTING.md) erklärt die Einrichtung und die Regeln, [die Architektur](docs/architecture.md) die Module des Workers und den Weg einer Anfrage durch sie, und [die Roadmap](docs/roadmap.de.md), was der Pager in den nächsten zwölf Monaten vorhat und was nicht.

## Releases

Der Release-Bot hält einen Pull Request für das nächste Release offen, mit der Version und dem Changelog aus den gemergten Pull Requests. Sein Merge veröffentlicht das Release, mit SBOM und signierter Provenienz, und Cloudflare stellt es bereit, wie [docs/releases.de.md](docs/releases.de.md) beschreibt; [CHANGELOG.md](CHANGELOG.md) listet jede Änderung.

## Hilfe und Sicherheit

Fragen und Probleme: siehe [SUPPORT.md](SUPPORT.md). Sicherheitslücken bitte vertraulich melden, wie [SECURITY.md](SECURITY.md) beschreibt.

## Lizenz

AGPL-3.0-or-later; siehe [LICENSE](LICENSE). Jede Datei nennt ihre Lizenz in der maschinenlesbaren Form von [REUSE](https://reuse.software).
