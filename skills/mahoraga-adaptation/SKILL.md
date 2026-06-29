---
name: mahoraga-adaptation
description: Autonomous self-adaptation system inspired by Mahoraga (JJK). Captures failures via Claude Code hooks (B-correction from user, D-stuckloop from tool history, F-retro from session end), then promotes patterns through tentative → confirmed → locked tiers. Invoke manually with a subcommand to review pending captures and promote them. Hooks run autonomously in the background.
---

# Mahoraga Adaptation

A skill for reviewing and promoting patterns captured by the Mahoraga hook system.

## When to Use

Invoke this skill when:
- The end-of-session summary shows captures (daily log "Mahoraga Captures" section)
- You want to clean up the tentative/ directory
- You want to generalize a confirmed pattern into permanent immunity (locked)
- A locked pattern misfired and you want to dispute it
- Weekly maintenance: prune stale patterns, check stats

## Subcommands

- `review`, Scan `tentative/`, group similar captures, propose promotions
- `promote <id>`, Move a specific tentative pattern to confirmed (with manual edits)
- `lock <id>`, Generalize a confirmed pattern into locked tier (LLM-assisted)
- `dispute <id>`, Record counter-evidence on a locked pattern, reduce its confidence
- `prune`, Archive stale locked patterns (no match >90d)
- `stats`, Show tier counts, top-matched, decay queue

## Storage Layout

```
~/.claude/projects/-Users-rafiimanggalajapamel/memory/adaptations/
├── INDEX.md
├── tentative/    ← hook captures (unverified)
├── confirmed/    ← reviewed (scope-kept)
├── locked/       ← generalized (permanent immunity)
└── .log/
```

## Invocation

```
Skill mahoraga-adaptation <subcommand> [args]
```

Each subcommand has its own detailed instruction file in `subcommands/`. Read the relevant file when invoked.

## Key Principles

1. **No full-auto promotion**, tier changes always require user review. LLM mistakes at the locked tier = permanent burn-in.
2. **Counter-evidence first**, if a pattern is disputed, that takes priority over new captures.
3. **Group before act**, batch similar captures before deciding, don't process one-by-one.
4. **Silent by default**, only surface to user when match confidence is high.
