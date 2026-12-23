# Repo Pager

Ein Telegram-Bot auf einem Cloudflare Worker, der seinem Maintainer nur meldet, was ihn in seinen GitHub-Repositorys braucht, und es mit einem Knopf erledigt.

[![Release](https://img.shields.io/github/v/release/Dennis-Otto/repo-pager?label=Release)](https://github.com/Dennis-Otto/repo-pager/releases/latest)
[![CI](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/ci.yml)
[![Documentation](https://img.shields.io/badge/docs-website-526cfe?logo=materialformkdocs&logoColor=white)](https://dennis-otto.github.io/repo-pager/)
[![License: AGPL-3.0-or-later](https://img.shields.io/badge/license-AGPL--3.0--or--later-blue)](LICENSE)

Du betreust Repositorys auf GitHub, und in ihren Mails gehen die wenigen unter, die dich brauchen. Repo Pager schreibt dir in Telegram nur, wenn dich etwas braucht, und die Nachricht hat die Knöpfe, die es erledigen: das grüne Release mergen, die gescheiterten Jobs neu starten, die Antwort auf ein Issue senden. Du betreibst ihn selbst, mit den kostenlosen Tarifen von Cloudflare und Telegram.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-alarm-de.dark.png">
  <img src="docs/images/screenshots/chat-alarm-de.png" alt="Eine Nachricht von Repo Pager in Telegram, im Thema 🚨 repo-blueprint braucht dich: Dennis-Otto/repo-blueprint braucht dich, weil das Release scheitert, im Job build beim Schritt Scan the package, mit seinem ersten Fehler als Zitat und der Änderung, seit der es scheitert, und weil Socket Security auf main scheitert, mit den Knöpfen Neu starten und Fix starten, Später und Ignorieren">
</picture>

**[Einrichten](docs/setup.de.md)** in etwa einer Viertelstunde, mit einem Skript, das dich nach dem fragt, was es braucht · [So arbeitet er](docs/how-it-works.de.md) · [Website](https://dennis-otto.github.io/repo-pager/de/) · English: [README.md](README.md)

<sub>💛 Wenn dir Repo Pager nützt, kannst du [seine Entwicklung unterstützen](https://github.com/sponsors/Dennis-Otto).</sub>

<!-- --8<-- [start:overview] -->

## Was er dir meldet

- 🙋 **Jemand wartet auf dich:** ein Issue, ein Pull Request oder eine Diskussion von jemand anderem, und jeder Kommentar, jedes Review, jeder Push und jedes erneute Öffnen danach.
- 🔴 **Etwas scheitert auf `main`:** ein Workflow, dem ein Neustart nicht half, oder ein Release. Ein Workflow kommt mit seinem Schritt, seinem ersten Fehler und der Änderung, die ihn brach. Die Nachricht wird von selbst ✅, sobald es wieder grün ist.
- 📦 **Ein Release ist bereit:** Sein Pull Request von release-please ist grün und wartet auf deinen Merge, mit den Versionshinweisen, die er veröffentlicht.
- 🛡 **Die Sicherheit braucht dich:** ein Code-Scanning-Alarm mit Schweregrad high oder critical, ein geleaktes Secret oder eine vertrauliche Meldung einer Sicherheitslücke, ohne ein Wort dessen, was sie sagt.
- 🖼 **Etwas sieht anders aus:** die Bilder, die ein Pull Request von dir oder einem Bot ändert, vorher und nachher.
- 🔔 **Ein Token von dir läuft ab,** in drei Wochen, mit dem Weg, es zu erneuern.

Er schreibt nie, um zu sagen, dass alles gut ist. [Was zählt][what counts] hat jede Regel.

## Was du mit einem Knopf tust

- 🚀 **Veröffentlichen** lässt ein Release von selbst erscheinen, sobald seine Checks grün sind, 🔀 **Mergen** veröffentlicht ein grünes, und 🔁 **Neu starten** startet die gescheiterten Jobs noch einmal.
- ✍️ **Antwort entwerfen** lässt Claude eine in deiner Stimme schreiben. ✅ **Senden** postet sie genau so, wie sie dasteht, und ✏️ **Bearbeiten** macht sie vorher zu deiner.
- 🛠 **Fix starten** lässt Claude die Logs lesen und einen Pull Request mit dem Fix eröffnen.
- ⏰ **Später** bringt die Nachricht nach vier Stunden, morgen früh oder in einer Woche zurück, ✖ **Ignorieren** schließt sie, und ↩️ **Zurückholen** öffnet sie wieder.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/screenshots/chat-contribution-de.dark.png">
  <img src="docs/images/screenshots/chat-contribution-de.png" alt="Ein neues Issue im Thema seines Beitrags: sam-lee meldet, dass der Sync von paperless-sync bei einem Tag mit Schrägstrich abbricht, zitiert in der Nachricht, mit den Knöpfen Antwort entwerfen, Assistent nochmal, Später und Ignorieren. Eine Minute nach Antwort entwerfen zeigt dieselbe Nachricht, bearbeitet, den Entwurf einer Antwort in der Stimme des Maintainers, mit den Knöpfen Senden, Bearbeiten, Später und Ignorieren">
</picture>

Jeder andere Text an den Bot ist eine Frage an Claude, der die Sache des Themas auf GitHub liest: Im Thema eines gescheiterten Workflows genügt *warum?*, und *Was kann ich ihm antworten?* unter einem Kommentar, oder *Was kann ich in demo#12 antworten?* irgendwo im Chat, bringt die Antwort, fertig zum Senden. Eine Antwort, die eine Aktion vorschlägt, kommt mit einem Knopf ✅ **Bestätigen**. `/open` listet, was noch auf dich wartet, `/releases` jedes Release, das erscheinen könnte, jedes mit seinem Knopf, `/clear` löscht die Themen von Erledigtem, und `/status` sagt, wie es dem Pager geht.

## So arbeitet er

- **Eine Nachricht pro Sache,** die sich an Ort und Stelle ändert, wenn sich die Sache ändert, etwa *Wird gemergt … → Gemergt → ✅ Veröffentlicht*. Was in einem Repository scheitert, steht gebündelt in einer Nachricht.
- **Ein Thema pro Sache,** sobald die Threads von Telegram für den Bot an sind: Ihre Nachricht, ihre Entwürfe und deine Fragen bleiben zusammen. Ein erledigtes Thema geht mit 🗑 **Thema löschen**, oder von selbst nach den Stunden, die du einstellst.
- **Wenige Benachrichtigungen:** Nur was auf dich wartet, benachrichtigt. Was von selbst endet, etwa ein Release, das GitHub allein mergt, oder ein Fehlschlag, dessen Neustart grün wird, sagt nichts, und eine Ursache benachrichtigt einmal. Jede andere Änderung bearbeitet die Nachricht leise. In deinen [Ruhezeiten][quiet hours] kommt alles still, und was danach noch wartet, kommt als eine Nachricht.
- **Nichts geht verloren:** Ein Ereignis, das scheitert, etwa bei einem Ausfall von Telegram, kommt noch einmal, und eine Prüfung von außen sagt dir einmal am Tag, wenn der Pager selbst kaputt ist. Ist eine Einstellung falsch oder fehlt deiner GitHub-App etwas, das eine neue Version liest, sagt der Chat, was.
- **Claude schlägt nur vor:** Es läuft in einem privaten Repository von dir, mit deinem eigenen Abo, und nichts handelt auf GitHub ohne deinen Druck.
- **Deutsch oder Englisch,** wie du es einstellst, die Versionshinweise jedes Release eingeschlossen.
- **Auch deine Agenten fragen dich:** Die Frage eines Agenten auf deinem PC kommt mit ihren Optionen als Knöpfen, und der Agent liest deine Antwort mit `gh`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/diagrams/how-the-pager-works.de.dark.svg">
  <img src="docs/images/diagrams/how-the-pager-works.de.svg" alt="So arbeitet der Pager: GitHub schickt die Ereignisse der GitHub-App an den Worker auf Cloudflare, signiert mit dem Geheimnis ihres Webhooks. Die Regeln entscheiden, was der Maintainer braucht; alles andere endet dort. Was zählt, wird eine Nachricht in Telegram, die sich an Ort und Stelle ändert, mit Knöpfen. Ein Knopf führt eine Aktion der Positivliste auf GitHub aus, etwa das Mergen eines grünen Releases. Entwürfe, Fixes und freier Text gehen an den Workflow des privaten Steuer-Repositorys, der Claude Code mit dem Abo des Maintainers ausführt und seine Antwort signiert zurückschickt, als Entwurf, Notiz oder Vorschlag, die ein Knopf freigeben muss.">
</picture>

[So arbeitet er][how it works] hat die Regeln, die Zustände der Knöpfe und das, was das private Repository, das Steuer-Repository, zurückschickt.

## Was du brauchst

- **GitHub:** das Konto, dessen Repositorys der Pager beobachtet, oder [eine Organisation][organization], in der du eine App registrieren darfst.
- **Telegram und Cloudflare:** je ein Konto. Ihre kostenlosen Tarife genügen, [auch für zehn volle Repositorys][costs].
- **Auf deinem Rechner, für die Einrichtung:** Git, Node 24 und [`gh`](https://cli.github.com), angemeldet.
- **Freiwillig, ein Abo von Claude, das Claude Code enthält:** für die Entwürfe, die Fixes und die Antworten auf deine Fragen. Die Nachrichten und die Knöpfe ohne Claude gehen auch ohne es.

Der Pager arbeitet in jedem Repository. Einige Nachrichten, etwa die eines bereiten Release und die geänderter Bilder, brauchen dort mehr als die App: [Was ein beobachtetes Repository braucht][watched repository] zählt sie auf.

## Einrichten

Es gibt keine gemeinsame App zum Installieren: Jeder betreibt eine eigene Instanz, damit deine Tokens und die Ereignisse deiner Repositorys deine bleiben.

Forke dieses Repository, dann lass sein Skript alles mit dir einrichten:

```sh
gh repo fork Dennis-Otto/repo-pager --clone
cd repo-pager
npm ci --ignore-scripts
node scripts/set-up.mjs
```

1. Es schreibt deine Werte in `wrangler.jsonc` und legt dein privates Steuer-Repository aus [seiner öffentlichen Vorlage](https://github.com/Dennis-Otto/repo-pager-control-template) an.
2. Es stellt den Worker auf Cloudflare bereit, wo du dich einmal anmeldest.
3. Du legst mit @BotFather einen Bot an, fügst sein Token ein und drückst in seinem Chat auf *Start*.
4. Du bestätigst deine GitHub-App auf einer Seite von GitHub und installierst sie auf deinen Repositorys.
5. Es fragt den neuen Pager, wie es ihm geht, und sagt, was noch nicht stimmt. Von da an tut das `/status` im Chat.

Führst du es noch einmal aus, behält es, was da ist, und es zeigt kein Geheimnis. [Einrichten][set up] hat jeden Schritt auch von Hand, mit dem, wofür er da ist.

<!-- --8<-- [end:overview] -->

Auf deinem Rechner läuft der Worker unter <http://localhost:8787>, mit den Geheimnissen aus `.dev.vars` (siehe `.dev.vars.example`):

```sh
npm ci --ignore-scripts
npm run dev
```

<!-- --8<-- [start:security] -->

## Sicherheit und Datenschutz

- **Nur du:** Der Worker bedient einen Chat und dessen einen Nutzer. Jede Anfrage beweist zuerst, woher sie kommt, mit dem geheimen Header von Telegram oder der Signatur von GitHub oder des Steuer-Repositorys.
- **Knöpfe statt Befehle:** Ein Knopf führt eine Aktion einer festen Liste aus, und nur, solange seine Sache sie noch anbietet. Was ein Issue sagt, sind Daten: Es wird angezeigt, maskiert, und nie ausgeführt.
- **Geringste Rechte:** Jedes Token der GitHub-App gilt für ein Repository und die Rechte eines Aufrufs. Nur drei Knöpfe handeln in deinem Namen, mit einem Token von dir: ✅ **Senden** bei einem Issue oder Pull Request, 🤖 **Assistent nochmal** und 🚀 **Veröffentlichen**, wo GitHub der App den Auto-Merge verweigert.
- **Kein Geheimnis im Repository oder in den Logs:** Die Geheimnisse liegen in Cloudflare, und das Steuer-Repository hält seine eigenen.
- **Telegram kann den Chat lesen,** wie jeden Chat mit einem Bot: Titel von Issues, den Anfang ihrer Texte und Antwortentwürfe. Claude läuft nur im **privaten** Steuer-Repository, weil die Logs von Actions in einem öffentlichen öffentlich sind.

<!-- --8<-- [end:security] -->

[Das Sicherheitskonzept](docs/security.md) (englisch) hat die Bedrohungen und was jeder entgegensteht.

## Entwicklung

Jede Änderung kommt über einen Pull Request, dessen Titel den [Conventional Commits](https://www.conventionalcommits.org/) folgt, mit Commits, die abgezeichnet (`git commit -s`) und signiert (`git commit -S`) sind. Die Prüfungen der CI laufen lokal mit

```sh
bash scripts/check.sh
```

Die Tests laufen in workerd, der Laufzeit von Cloudflare, gegen ein simuliertes Telegram und GitHub, mit jeder Zeile und jedem Zweig abgedeckt. [CONTRIBUTING.md](CONTRIBUTING.md) erklärt die Einrichtung und die Regeln, [die Architektur](docs/architecture.md) die Module des Workers und den Weg einer Anfrage durch sie, und [die Roadmap](docs/roadmap.de.md), was der Pager in den nächsten zwölf Monaten vorhat und was nicht.

Wie das Projekt gehalten wird, nach den Prüfungen anderer:

[![CodeQL](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml/badge.svg)](https://github.com/Dennis-Otto/repo-pager/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Dennis-Otto/repo-pager/badge)](https://scorecard.dev/viewer/?uri=github.com/Dennis-Otto/repo-pager)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/16429/badge)](https://www.bestpractices.dev/projects/16429)
[![OpenSSF Baseline](https://www.bestpractices.dev/projects/16429/baseline)](https://www.bestpractices.dev/projects/16429)
[![REUSE](https://api.reuse.software/badge/github.com/Dennis-Otto/repo-pager)](https://api.reuse.software/info/github.com/Dennis-Otto/repo-pager)
[![Issues: Triage durch den Issue-Assistenten](https://img.shields.io/badge/issues-triaged%20by%20issue%20assistant-blue)](https://dennis-otto.github.io/issue-assistant/)

## Releases

Der Release-Bot hält einen Pull Request für das nächste Release offen, mit der Version und dem Changelog aus den gemergten Pull Requests. Sein Merge veröffentlicht das Release, mit SBOM und signierter Provenienz, und Cloudflare stellt es bereit, wie [docs/releases.de.md](docs/releases.de.md) beschreibt; [CHANGELOG.md](CHANGELOG.md) listet jede Änderung.

## Hilfe und Sicherheit

Fragen und Probleme: siehe [SUPPORT.md](SUPPORT.md). Sicherheitslücken bitte vertraulich melden, wie [SECURITY.md](SECURITY.md) beschreibt.

## Lizenz

AGPL-3.0-or-later; siehe [LICENSE](LICENSE). Jede Datei nennt ihre Lizenz in der maschinenlesbaren Form von [REUSE](https://reuse.software).

<!-- The targets of the links of the part "overview", which docs/index.de.md includes with targets of its own. -->

[what counts]: docs/messages.de.md#was-zählt
[how it works]: docs/how-it-works.de.md
[quiet hours]: docs/messages.de.md#ruhezeiten
[organization]: docs/setup.de.md#repositorys-einer-organisation
[costs]: docs/costs.de.md
[watched repository]: docs/setup.de.md#was-ein-beobachtetes-repository-braucht
[set up]: docs/setup.de.md
