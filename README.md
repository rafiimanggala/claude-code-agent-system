# Claude Code Agent System

A working sample of the custom [Claude Code](https://www.claude.com/product/claude-code) setup I build and run every day as my primary development environment. Claude Code is my daily driver: I design, build, refactor, debug, and ship production code through its CLI and agent workflows, and I have extended it with my own skills, hooks, MCP integrations, and a persistent memory layer.

This repository publishes a sanitized slice of that system as proof of depth. Anything tied to client work is removed (NDA), and a few representative skills are included in full.

## By the numbers

| Component | Scale |
|---|---|
| Custom Claude Code skills authored | 10+ (knowledge graph, UI structural audit, automated QA, code janitor, session tooling, desktop driver, web automation) |
| Lifecycle hook scripts | 100+ across ~10 subsystems (memory injection, self-adaptation, auto-QA, SOP refresh, session capture) |
| MCP server integrations | 8+ (browser automation, knowledge base, desktop and iOS control, office docs, voice) |
| Persistent memory | 350+ linked notes, 90+ daily logs giving agents long-term project context |
| Custom subagents and parallel workflows | used to fan out large tasks across many agents |

## What is in here

Five representative skills, included in full:

| Skill | What it does |
|---|---|
| **graphify** | Turns any input (code, docs, papers, images) into a knowledge graph: deterministic structural extraction plus a semantic pass, community detection, and a token-budget-aware query layer (optional Neo4j export). |
| **mahoraga-adaptation** | An autonomous self-adaptation system: it watches for corrections and stuck-loops, proposes behavior rules, and promotes confirmed ones to permanent, lockable patterns loaded at session start. |
| **seismic-sense** | Structural UI audit: reads a page as a geometric and design-token fingerprint and scores it against layout rules and anti-pattern ("slop") discriminators, mostly without spending LLM tokens. |
| **visual-check** | A pixel-level UI verification pass used after UI code generation, complementary to the structural audit. |
| **wrapup** | Generates an ASCII-art session wrap-up banner summarizing goal, completed work, blockers, and next steps, and relays it across sessions. |

## How a skill is structured

Each skill is a directory with a `SKILL.md` (front matter `name` + `description`, then the procedure) plus any supporting scripts, schemas, templates, or subcommands. Claude Code loads the skill on a keyword or slash trigger and follows it directly.

```
skills/
  graphify/             SKILL.md + version pin
  mahoraga-adaptation/  SKILL.md + schemas/ + subcommands/ + templates/
  seismic-sense/        SKILL.md
  visual-check/         SKILL.md + capture.js
  wrapup/               SKILL.md
```

## How I use this day to day

- **Build and ship:** Claude Code drives the actual coding across React, Node, .NET, Python, and PostgreSQL projects, from prompt and API design through backend and UI.
- **Automate the agent itself:** hooks inject the right project memory on each prompt, run QA after UI changes, and capture a session summary at the end.
- **Scale out:** for large tasks I orchestrate subagents and parallel agent workflows rather than working in a single context.
- **Remember across time:** a file-based memory layer keeps long-term context (decisions, project state, daily logs) so agents resume work without re-explaining.

## About

Built by Rafii Manggala, a remote AI and software engineer based in Indonesia.

- Portfolio: https://rafiimanggala.vercel.app
- GitHub: https://github.com/rafiimanggala

The skills here are shared as a portfolio artifact. They are written for my own environment, so paths and triggers are specific to it.
