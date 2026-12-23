---
title: "Telegram-Bot für GitHub: nur, was dich braucht"
---

# Repo Pager

Ein Telegram-Bot auf einem Cloudflare Worker, der seinem Maintainer nur meldet, was ihn in seinen GitHub-Repositorys braucht, und es mit einem Knopf erledigt. Du betreibst ihn selbst, mit den kostenlosen Tarifen von Cloudflare und Telegram.

[Einrichten](setup.md){ .md-button .md-button--primary } [So funktioniert er](how-it-works.md){ .md-button }

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-alarm-de.dark.png">
  <img src="images/screenshots/chat-alarm-de.png" alt="Eine Nachricht von Repo Pager in Telegram, im Thema 🚨 repo-blueprint braucht dich: Dennis-Otto/repo-blueprint braucht dich, weil das Release scheitert, im Job build beim Schritt Scan the package, mit seinem ersten Fehler als Zitat und der Änderung, seit der es scheitert, und weil Socket Security auf main scheitert, mit den Knöpfen Neu starten und Fix starten, Später und Ignorieren">
</picture>

--8<-- "README.de.md:overview"

--8<-- "README.de.md:security"

## Die Seiten

- [So arbeitet er](how-it-works.de.md): die Regeln dessen, was zählt, die Knöpfe, das Steuer-Repository, die Fragen und Berichte deiner Agenten und der Zustand.
- [Einrichten](setup.de.md): deine eigene Instanz, Schritt für Schritt.
- [Releases und Cloudflare](releases.de.md): wie ein Release live geht.
- [Kosten](costs.de.md): was ein voller Tag vom kostenlosen Tarif nimmt.
- [Architektur](architecture.md) (englisch): die Module des Workers, der Weg einer Anfrage durch sie und die Entscheidungen dahinter.
- [Sicherheitskonzept](security.md) (englisch): die Bedrohungen und was jeder entgegensteht.
- [Roadmap](roadmap.de.md): was der Pager in den nächsten zwölf Monaten vorhat und was nicht.

<!-- The targets of the links of the part "overview" of README.de.md, from this folder; markdownlint doesn't see the part that uses them. -->
<!-- markdownlint-disable MD053 -->

[what counts]: how-it-works.de.md#was-zählt
[how it works]: how-it-works.de.md
[quiet hours]: how-it-works.de.md#ruhezeiten
[organization]: setup.de.md#repositorys-einer-organisation
[costs]: costs.de.md
[watched repository]: setup.de.md#was-ein-beobachtetes-repository-braucht
[set up]: setup.de.md
