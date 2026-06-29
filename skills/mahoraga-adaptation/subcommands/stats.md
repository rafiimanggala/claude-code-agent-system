# Subcommand: stats

## Purpose
Show summary statistics of the Mahoraga system.

## Flow

1. **Count patterns per tier**

   ```bash
   find <adaptations>/tentative -name "*.md" -maxdepth 1 | wc -l
   find <adaptations>/confirmed -name "*.md" -maxdepth 1 | wc -l
   find <adaptations>/locked -name "*.md" -maxdepth 1 | wc -l
   ```

2. **Top-matched locked patterns**

   Parse `.log/match.log`, count hits per slug, top 5.

3. **Recent captures (last 7 days)**

   `find <adaptations>/tentative -name "*.md" -mtime -7`

4. **Decay queue**

   Tentative files age >7d with occurrences 1.
   Locked files with `last_seen` >60d.

5. **Error summary**

   Last 10 lines of `.log/error.log`.

6. **Report as markdown table**

   Present all counts and top lists to user in structured format.

## Output Format

```
## Mahoraga Stats (<date>)

**Tiers:**
- Locked:    N
- Confirmed: M
- Tentative: K
- Total:     N+M+K

**Top 5 matched locked patterns (last 30d):**
1. <slug>, X matches
2. ...

**Recent captures (last 7d):** Y
**Decay candidates:** Z tentative, W locked
**Errors (last 24h):** E
```

## Rules

- This is read-only, never modify files
- Always log a health.log entry after running
