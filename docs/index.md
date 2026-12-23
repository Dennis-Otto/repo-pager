---
title: Telegram bot for GitHub notifications that need you
---

<!-- Lists inside lists take four spaces here: the website shows fewer as one flat list. -->
<!-- markdownlint-configure-file { "MD007": { "indent": 4 } } -->

# Repo Pager

A Telegram bot on a Cloudflare Worker that tells its maintainer only what needs them in their GitHub repositories, and acts on it with a button. You run it yourself, on the free plans of Cloudflare and Telegram.

[Set it up](setup.md){ .md-button .md-button--primary } [How it works](how-it-works.md){ .md-button }

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/screenshots/chat-alarm-en.dark.png">
  <img src="images/screenshots/chat-alarm-en.png" alt="A message of Repo Pager in Telegram, in the topic 🚨 repo-blueprint needs you: Dennis-Otto/repo-blueprint needs you, since the release fails, in the job build at the step Scan the package, with its first error as a quote and the change since which it fails, and since Socket Security fails on main, with the buttons Rerun and Start fix, Later and Ignore">
</picture>

--8<-- "README.md:overview"

--8<-- "README.md:security"

## The pages

- [How it works](how-it-works.md): the short of it, with a page for each part:
    - [Which messages come, and when](messages.md)
    - [Issues, pull requests and discussions](contributions.md)
    - [Releases, failures and security](releases-and-failures.md)
    - [Buttons and commands](buttons.md)
    - [Topics and answers](topics.md)
    - [The control repository and your agents](control-repository.md)
    - [When something breaks](when-something-breaks.md)
- [Set up](setup.md): your own instance, step by step.
- [Releases and Cloudflare](releases.md): how a release goes live.
- [Costs](costs.md): what a busy day takes of the free plan.
- [Architecture](architecture.md): the modules of the Worker, the path of a request through them and the decisions behind them.
- [Security design](security.md): the threats, and what counters each.
- [Roadmap](roadmap.md): what the pager intends to do in the next twelve months, and what it won't.

<!-- The targets of the links of the part "overview" of README.md, from this folder; markdownlint doesn't see the part that uses them. -->
<!-- markdownlint-disable MD053 -->

[what counts]: messages.md#what-counts
[how it works]: how-it-works.md
[quiet hours]: messages.md#quiet-hours
[organization]: setup.md#repositories-of-an-organization
[costs]: costs.md
[watched repository]: setup.md#what-a-watched-repository-needs
[set up]: setup.md
