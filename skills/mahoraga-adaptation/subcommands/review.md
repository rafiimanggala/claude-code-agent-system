# Subcommand: review

## Purpose
Scan the tentative/ directory, group similar captures, and propose tier promotions.

## Flow

1. **List tentative patterns**

   Run: `ls ~/.claude/projects/-Users-rafiimanggalajapamel/memory/adaptations/tentative/*.md`

   If empty: tell user "No tentative patterns to review" and stop.

2. **Parse frontmatter of each file**

   For each `.md` file, extract: `id`, `trigger_type`, `keywords`, `first_seen`, `occurrences`, and the body.

3. **Group captures**

   Group by:
   - Same `trigger_type`
   - Keyword overlap ≥50% (set intersection)
   - Similar tool (for D-stuckloop captures)

4. **For each group ≥2 captures:**

   - Present to user: the group summary, captures in it, and a proposed merged pattern
   - Ask the user to approve/edit/skip
   - If approved:
     - Draft a confirmed pattern using `templates/confirmed.md.tmpl`
     - Fill in PROBLEM/ROOT_CAUSE/RULE/REGEX fields based on group
     - Write to `confirmed/<slug>.md`
     - Delete the original tentative files
     - Log action to `.log/capture.log`
     - Update `INDEX.md` stats

5. **For singletons aged ≥7 days:**

   - Ask user: promote as-is, keep waiting, or archive?

6. **For singletons aged <7 days:**

   - Leave them, report count to user

7. **Update INDEX.md stats section at end**

## Rules

- NEVER auto-promote without user approval
- When extracting regex: prefer word boundaries (`\b`) over loose matches
- When extracting keywords: min 3, max 8 per pattern
- Include `Related` section pointing to source tentative files (before deletion log)

## Output to User

After review, summarize:
- N captures reviewed
- M promoted to confirmed
- K kept waiting
- L archived
- Updated INDEX.md stats
