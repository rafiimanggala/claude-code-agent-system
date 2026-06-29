---
name: wrapup
description: Session wrap-up banner, auto-generate ASCII art summary of what happened in this session
trigger: /wrapup
---

# /wrapup, Session Wrap-Up Banner

Generate a visual ASCII art banner summarizing this session. Used to quickly identify what each parallel session accomplished.

## When This Triggers

1. **Manual**: User types `/wrapup`
2. **Auto (Layer 2)**: When all tasks are done and nothing left to do, generate wrapup before going idle
3. **Stop hook (Layer 1)**: Session end renders from cached state (handled by `stop.sh`)

## Instructions

### Step 1: Detect Project

Run this to get project name:
```bash
basename "$(git rev-parse --show-toplevel 2>/dev/null || echo "$PWD")"
```

### Step 2: Get Session Label

Auto-detect from branch name. JANGAN tanya user, harus fully automatic.

```bash
source ~/.claude/hooks/wrapup/common.sh
state_file="$(wrapup_state_file)"
current_label=$(jq -r '.session_label // empty' "$state_file" 2>/dev/null)
if [ -z "$current_label" ]; then
  branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "session")
  jq --arg label "$branch" '.session_label = $label' "$state_file" > "${state_file}.tmp" && mv "${state_file}.tmp" "$state_file"
fi
```

### Step 3: Analyze Conversation

From your conversation context, extract:
- **goal**: The main objective of this session (1 sentence)
- **completed**: List of things accomplished (action verbs, past tense)
- **blocked**: Things that couldn't be completed and why
- **next**: Recommended next steps

Rules:
- Completed items: max 10 most important. If > 10, summarize groups.
- Each item: max 60 chars (fits in banner box)
- Be specific: "Fixed SQL injection on /api/users" not "Fixed security issues"
- Blocked must include WHY: "OAuth rotation, waiting on a reviewer"

### Step 4: Render Banner

Run figlet for project name, then format with box-drawing:

```bash
figlet -f small "<project_name>"
```

Print the banner in this exact format:

```
╔══════════════════════════════════════════════════════╗
║  <figlet output lines, padded>                       ║
║                                                      ║
║  <session_label>  ·  <branch>  ·  <date>             ║
╠══════════════════════════════════════════════════════╣
║  GOAL  <goal text>                                   ║
╠══════════════════════════════════════════════════════╣
║  ✓ <completed item 1>                                ║
║  ✓ <completed item 2>                                ║
╠══════════════════════════════════════════════════════╣
║  ✗ <blocked item>, <reason>                         ║
╠══════════════════════════════════════════════════════╣
║  → <next step 1>                                     ║
╚══════════════════════════════════════════════════════╝
```

Alternatively, call banner.sh directly:
```bash
source ~/.claude/hooks/wrapup/common.sh
source ~/.claude/hooks/wrapup/banner.sh
state_file="$(wrapup_state_file)"
render_banner "$(cat "$state_file")"
```

### Step 5: Save State

Update the state file with accumulated data:

```bash
source ~/.claude/hooks/wrapup/common.sh
state_file="$(wrapup_state_file)"
jq \
  --arg state "WRAPPED" \
  --arg goal "<extracted_goal>" \
  --argjson completed '["item1", "item2"]' \
  --argjson blocked '["item1"]' \
  --argjson next '["item1"]' \
  --arg wrap_time "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '
  .state = $state |
  .accumulated.goal = $goal |
  .accumulated.completed = $completed |
  .accumulated.blocked = $blocked |
  .accumulated.next = $next |
  .last_wrap = $wrap_time |
  .wrap_count = (.wrap_count + 1)
  ' "$state_file" > "${state_file}.tmp" && mv "${state_file}.tmp" "$state_file"
```

### Step 6: Append Daily Log

Append summary to daily log:

```bash
source ~/.claude/hooks/wrapup/common.sh
source ~/.claude/hooks/wrapup/banner.sh
state_file="$(wrapup_state_file)"
daily_log="$(wrapup_daily_log_path)"

if [ ! -f "$daily_log" ]; then
  printf '# Daily Log, %s\n' "$(date +%Y-%m-%d)" > "$daily_log"
fi

format_daily_log "$(cat "$state_file")" >> "$daily_log"
```

## Auto-Wrapup Behavior (Layer 2)

When you detect that:
- All tasks in the session are completed
- User hasn't sent a new message in the last response
- You have nothing more to do or suggest

Then: auto-generate the wrapup banner following Steps 1-6 above. Do NOT ask for permission, just generate it.

Exceptions, do NOT auto-wrapup when:
- You are in a `/loop` or monitoring mode
- User explicitly asked you to wait or stand by
- There are pending tasks still in progress

## State File Location

```
/tmp/wrapup-{cwd_hash}/state.json
```

Where `cwd_hash` = first 8 chars of `md5 -qs "$(pwd)"`.
