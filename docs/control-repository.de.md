# Das Steuer-Repository und deine Agenten

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

[← So arbeitet er](how-it-works.de.md)

Was der Pager und das private Steuer-Repository einander schicken und wie ein Agent von dir dir eine Frage stellt. [Einrichten](setup.de.md#7-das-steuer-repository) hat die Schritte zu einem eigenen.

**Auf dieser Seite:** [Das Steuer-Repository](#das-steuer-repository) · [Fragen und Berichte deiner Agenten](#fragen-und-berichte-deiner-agenten)

## Das Steuer-Repository

Der Workflow des privaten Steuer-Repositorys des Maintainers, das `CONTROL_REPOSITORY` in `wrangler.jsonc` nennt, etwa `OWNER/repo-pager-control`, führt Claude Code mit dem eigenen Abo des Maintainers aus. Jedes Steuer-Repository ist eine private Kopie [der öffentlichen Vorlage des Steuer-Repositorys](https://github.com/Dennis-Otto/repo-pager-control-template), deren README seine Jobs, seine Sicherheit und seine Einrichtung beschreibt, und übernimmt die Änderungen der Vorlage per Pull Request seines Workflows *Template* ([Entscheidung 0019](decisions/0019-the-control-repository-comes-from-a-public-template-which-every-copy-follows.md)). Der Pager schickt ihm einen [Repository Dispatch](https://docs.github.com/rest/repos/repos#create-a-repository-dispatch-event), mit einem Token der App nur für dieses Repository:

- **`pager-draft`**
    - *Gesendet von:* ✍️ Antwort entwerfen, und eine Diskussion oder ein Kommentar zu einer, sobald er kommt
    - *Client Payload:* `item`, `repo`, `number`, `pull`, `language`; bei einer Diskussion auch `discussion`: `true` und `comment`, die GraphQL-ID des Kommentars, auf den die Antwort antwortet, falls es einen gibt; bei einem Issue oder Pull Request, den ein Kommentar geöffnet oder geändert hat, `issueComment`, die ID dieses Kommentars in der REST-API, oder `review` oder `reviewComment`, die ID eines Reviews oder eines Kommentars im Code eines Pull Requests in der REST-API, die ein Steuer-Repository von davor übergeht; mit `reviewComment` auch `inThread`: `true`, da ✅ Senden die Antwort in den Thread dieses Kommentars postet
- **`pager-fix`**
    - *Gesendet von:* 🛠 Fix starten
    - *Client Payload:* `item`, `repo`, `kind` (`alarm` oder `alert`), `entries` mit `label` und `url`, ohne ein Secret, ohne das Hochladen der Social Preview und ohne einen Eintrag, dessen `url` nicht in `repo` liegt, etwa ein Ereignis von GitHub auf der Seite *Advanced* der App, jedes `label` auf 300 Zeichen gekürzt, `language`; ohne einen solchen Eintrag antwortet der Knopf das und sendet nichts. Ein scheiternder Workflow geht als `alarm` mit einem Eintrag, dem gescheiterten Versuch. Die `url` eines gescheiterten Release-Laufs nennt seinen Versuch, etwa `…/actions/runs/3/attempts/2`, damit der Fix die Jobs dieses Versuchs liest und nicht die einer Wiederholung, die noch läuft
- **`pager-translate`**
    - *Gesendet von:* Die Nachricht eines Release in einem Pager, der nicht Englisch spricht, einmal pro Versionshinweise ([Die Versionshinweise in deiner Sprache](releases-and-failures.de.md#die-versionshinweise-in-deiner-sprache))
    - *Client Payload:* `item`, `repo`, `number`, `version`, `of` (der Schlüssel der Versionshinweise, den die Antwort nennt), `lines` (die Worte jedes Punkts, ohne seinen Bereich, höchstens 15), `language`
- **`pager-text`**
    - *Gesendet von:* Ein Text, der auf keine Rückfrage und keine [offene Frage eines Agenten](#fragen-und-berichte-deiner-agenten) antwortet
    - *Client Payload:* `text`, auch die Worte unter einem Foto oder einer Datei, höchstens 4000 Zeichen: Ein längerer Text, etwa ein eingefügtes Log, bekommt in seinem Thread eine Antwort, die das sagt, und geht nirgends hin; `message` (seine ID im Chat), `reply`: die ersten 1000 Zeichen der Nachricht, auf die der Text antwortet, oder der Unterschrift eines Bildes, falls es eine gibt, nach den Worten daraus, die der Maintainer mit *Zitieren* ausgewählt hat, jede Zeile mit `>` markiert, `thing`: die Sache, aus deren Thema der Text kam, falls es eine gibt; `releases`: `true`, was sagt, dass dieser Pager den Vorschlag annimmt, ein Release zurückzuhalten, seine Checks neu zu starten oder zu beheben, was es aufhält, sodass das Steuer-Repository einem von davor keinen bringt; `language`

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
- `{"type": "health"}`: die Prüfung des Workflows *Health*, einmal am Tag, die der Pager mit seinem [Zustand](when-something-breaks.de.md#der-zustand-des-pagers) als JSON beantwortet und die nichts ändert.

Eine Antwort auf freien Text, also eine Notiz oder ein Fehlschlag ohne `item` oder ein Vorschlag, trägt `"message": <ID>`, die `message` ihres `pager-text`. Der Pager macht dann aus dem 👀 auf diesem Text ein 👍, bei einem Fehlschlag ein 😢; ein Job, der von Hand im Actions-Tab startet, hat keinen Text und lässt sie weg. Die Antwort geht in den Thread dieses Textes, wie [der Thread einer Antwort](topics.de.md#der-thread-einer-antwort) sagt.

Jeder Body kann tragen, was der Lauf von Claude vom Wochenlimit des Abos genommen hat:

```json
"usage": {
  "turns": 4,
  "seconds": 52,
  "effort": "high",
  "models": [{"model": "claude-opus-5-5", "tokens": 48213}]
}
```

Jeder Body kann außerdem den Tag nennen, an dem `PAGER_FIX_TOKEN` des Steuer-Repositorys abläuft, den seine Prüfung *Health* einmal am Tag bei GitHub liest, für seine [Erinnerung](when-something-breaks.de.md#die-tokens-die-ablaufen): `"tokens": {"fix": "2026-12-03"}`, oder `{"fix": null}` für ein Token ohne Tag. Einen Wert, den der Pager nicht lesen kann, übergeht er, damit kein Entwurf daran scheitert, und ein älterer Pager übergeht `tokens`, daher darf jede Seite zuerst deployen.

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
| `hold` | `release` | nichts |
| `fix` | `alarm`, `alert`, `workflow`, `release` | der `path` eines Workflows |
| `rerun` | `alarm`, `workflow`, `release` | der `path` eines Workflows, wie sein `thing` ihn nennt |
| `later` | `contribution`, `alarm`, `alert`, `release` | die `number` eines Beitrags |
| `ignore` | jede der fünf | die `number` eines Beitrags, der `path` eines Workflows |

Ein scheiternder Workflow hat kein ⏰ Später, also nennt ein Vorschlag davon keinen Workflow. Sein 🔁 Neu starten und sein 🛠 Fix starten zeigen ihren Knopf nur, solange er scheitert, nicht während ein neuer Versuch oder ein Fix läuft, wie seine eigene Nachricht. Ein Release nimmt `merge` als 🔀 Mergen oder, solange seine Checks warten, als 🚀 Veröffentlichen, `hold`, solange es unterwegs ist, und `rerun` und `fix`, sobald ein Check es aufhielt.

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
