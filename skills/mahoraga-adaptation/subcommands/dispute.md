# Subcommand: dispute <id> [reason]

## Purpose
Record counter-evidence on a locked pattern when it misfires. Prevents permanent burn-in of wrong lessons.

## Arguments
- `id`, pattern slug or id
- `reason`, (optional) free-text explanation

## Flow

1. **Locate file**

   Search in `locked/<id>.md` first, then `confirmed/<id>.md`.

2. **If reason not provided, ask user**

   "Why is this pattern wrong? Under what conditions does the rule fail?"

3. **Append counter-evidence**

   In the file body, under the `## Counter-evidence` section:

   ```markdown
   - [YYYY-MM-DD] <reason>
   ```

4. **Update frontmatter**

   - `confidence: max(0, current - 0.3)`
   - `status: disputed`

5. **Check tier downgrade condition**

   - If `confidence < 0.5` AND tier is `locked`: move file to `confirmed/`
   - If `confidence < 0.3` AND tier is `confirmed`: move file to `tentative/`

6. **Count disputes**

   If this is the 3rd dispute (body has 3 counter-evidence entries):
   - Force downgrade one tier regardless of confidence
   - Warn user: "Pattern disputed 3x, downgraded to [new tier]"

7. **Update INDEX.md**

8. **Log and commit**

   - Log: `.log/capture.log` entry with `dispute: <slug>`
   - Commit: `git -C <adaptations> commit -m "dispute: <slug>"`

## Rules

- NEVER delete a disputed pattern automatically, user must run `prune` with explicit intent
- Disputed patterns stay in file, just downgraded in tier
- The dispute history is permanent audit trail
