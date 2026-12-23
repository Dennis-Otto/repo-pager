# Wenn etwas kaputtgeht

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Was der Pager tut, wenn ein Ereignis, ein Token, eine Einstellung oder der Pager selbst scheitert, und wie du davon hörst.

**Auf dieser Seite:** [Wenn ein Ereignis scheitert](#wenn-ein-ereignis-scheitert) · [Wenn der Pager kaputtgeht](#wenn-der-pager-kaputtgeht)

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
    - Ein Kommentar ergänzt seine Sache und überholt nichts, also kommt er immer noch einmal, und ebenso eine gemeldete Sicherheitslücke, die eine zweite Kopie einmal zeigt und keine verpassen würde, und eine Warnung von Secret Scanning: Ein Push bringt ein Ereignis pro Warnung, ein verpasstes Leak wiegt schwerer als eine späte Kopie, und die Zeit einer Behebung hält eine späte Kopie fern ([Eine vertrauliche Meldung und ein geleaktes Secret](releases-and-failures.de.md#eine-vertrauliche-meldung-und-ein-geleaktes-secret)).
    - Auch eine Check-Suite überholt nichts: Eine neuere des Repositorys ist meist die Suite eines anderen Laufs, und der Pager liest den aktuellen Stand des Laufs einer Suite, wenn sie kommt, also bringt eine späte Kopie nichts Altes zurück, und ein Scheitern auf `main`, dessen Zustellung scheiterte, meldet sich trotzdem.
    - Das Öffnen eines Issues, eines Pull Requests oder einer Diskussion gilt nie als überholt: Das neuere Ereignis seines Repositorys gehört meist zu etwas anderem, oder es ist das Label, das ein Bot eine Minute später vergeben hat, und niemand erführe von dem, der auf eine Antwort wartet. Kommt es mehr als fünf Minuten zu spät, fragt der Pager GitHub nach dem jetzigen Stand: Eines, das inzwischen geschlossen, gelöscht oder verschoben wurde, zeigt nichts, jedes andere zeigt sich mit dem Titel und dem Text, die es bis dahin hat. Bei einer Diskussion fragt er, ob sie geschlossen oder beantwortet wurde.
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
    - Sie kommt einmal pro Token und Tag, also erinnert ein erneuertes Token mit einem neuen Tag wieder drei Wochen vor diesem Tag, und noch einmal am Tag selbst, als neue Nachricht, die benachrichtigt und sagt, dass das Token abgelaufen ist: ob die erste noch offen ist, von ⏰ Später beiseitegelegt oder von ✅ Erneuert geschlossen, während GitHub noch denselben Tag nennt.
    - Der Tag des Tokens von Claude ist nur das, was du in `CLAUDE_TOKEN_EXPIRES` geschrieben hast, also ist ✅ Erneuert dort das letzte Wort: Für diesen Tag kommt nichts mehr, und die Nachricht erinnert dich daran, den neuen einzutragen, ohne den der Pager dich nächstes Jahr nicht erinnern kann.
    - Ein Tag, den es im Kalender nicht gibt, etwa `2027-02-30`, zählt als der letzte seines Monats, und `/status` sagt das.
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

`/status` fragt den Pager sofort dasselbe, aus dem Chat: `src/status.ts` ruft dasselbe `health()` auf und formuliert die Antwort in der Sprache des Pagers, eine Zeile je Teil, ✅ für das, was geht, ⚠️ für das, was scheitert, und ℹ️ für das, was fehlt, aber freiwillig ist, mit einem Link zu dem Schritt von [Einrichten](setup.de.md), der es behebt.

Sie sagt, welche Version läuft, und ein Release des Pagers, das auf dem Weg durch Workers Builds ist oder nach 30 Minuten nicht live ging; wann der Zeitplan zuletzt bis zu seinem Ende lief, den letzten Fehlschlag eines Laufs, über den die Läufe seitdem nicht hinauskamen, ob Telegram den Bot annimmt und ein Webhook gesetzt ist, und einen Fehler des Webhooks am letzten Tag; eine Woche lang das letzte Tageslimit des kostenlosen Tarifs von Cloudflare, das aufgebraucht war; ob GitHub den Schlüssel der App annimmt, was der App [fehlt](#was-der-github-app-fehlt), und ob sie auf `CONTROL_REPOSITORY` installiert ist, wie freier Text es braucht; ob `GITHUB_USER_TOKEN` gesetzt ist, und die Tage, bis jedes Token abläuft, mit ⚠️ ab drei Wochen davor, wenn seine Erinnerung kommt.

Die Grenzen sind die der Prüfung *Health*: ein Zeitplan, der älter als eine Stunde ist, und ein Fehler des Webhooks am letzten Tag. Sie liest nur, schickt dem Steuer-Repository nichts und nennt kein Geheimnis, und die Antwort geht in den Thread, aus dem die Frage kam.

Sie dient zwei Menschen: wer eine Instanz einrichtet, deren Steuer-Repository erst in Schritt 7 kommt, und in Schritt 6 erfährt, ob der Schlüssel der App, ihre Installation und der Webhook gehen; und dem Maintainer, der sich fragt, warum der Pager still ist. Sie ist die Antwort auf eine Frage, keine Nachricht, dass alles gut ist, die [Entscheidung 0013](decisions/0013-the-control-repository-checks-the-health-of-the-pager-once-a-day.md) abgelehnt hat: Ein Pager, der tot ist, kann nicht antworten, also bleibt die Prüfung von außen das, was ihn bemerkt.
