# Subcommand: prune

## Purpose
Archive stale patterns that haven't been matched recently.

## Flow

1. **Scan for stale candidates**

   For each tier:
   - **Tentative**: files with `first_seen` older than 30 days AND `occurrences: 1` → candidates for archive
   - **Confirmed**: files with `last_seen` older than 60 days → flag to user
   - **Locked**: files with `last_seen` older than 90 days → flag to user

2. **Present candidates to user**

   Show a table:
   | Tier | ID | Age | Last Match | Action |

3. **Ask user per candidate**

   Options: `archive`, `keep`, `delete`

4. **Perform actions**

   - `archive`: move file to `<tier>/.archive/<id>.md`
   - `keep`: touch file to update mtime, set `last_seen: now`, no other change
   - `delete`: remove file permanently (git still has history)

5. **Update INDEX.md**

6. **Commit**

   ```
   git -C <adaptations> commit -m "prune: archived N, kept M, deleted K"
   ```

## Rules

- NEVER prune without explicit user per-item decision (no bulk auto-archive)
- Disputed patterns (status: disputed) are skipped in automatic scan, handled by dispute flow
- Archived patterns can be restored manually (git + file move)
