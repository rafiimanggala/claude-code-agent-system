# Subcommand: promote <id>

## Purpose
Promote a single tentative pattern to confirmed tier, with manual edits.

## Arguments
- `id`, the pattern id (e.g., `2026-04-11-003`)

## Flow

1. **Locate file**

   Find: `~/.claude/projects/-Users-rafiimanggalajapamel/memory/adaptations/tentative/<id>.md`

   If not found: report error, list available IDs.

2. **Read the capture**

   Parse frontmatter + body.

3. **Show capture to user**

   Display the raw capture. Ask:
   - What is the root cause?
   - What is the adaptation rule (1-2 sentences)?
   - What regex detects this in future prompts/tool output?
   - What keywords (3-8) best summarize the pattern?
   - What scope: `global`, `project:<name>`, or `target:<domain>`?

4. **Build confirmed pattern**

   Load `templates/confirmed.md.tmpl`. Substitute placeholders with user answers.

5. **Write and cleanup**

   - Write to `confirmed/<slug>.md` where slug is a hyphenated short title
   - Delete original `tentative/<id>.md`
   - Log to `.log/capture.log`
   - Update `INDEX.md`

6. **Report to user**

   Show the final confirmed file path and remind: "To promote to locked tier later, run `Skill mahoraga-adaptation lock <slug>`"

## Rules

- Always set `confidence: 0.5` on promoted confirmed patterns
- Always preserve `first_seen` and `trigger_type` from the original
- Always update `last_seen` to now
