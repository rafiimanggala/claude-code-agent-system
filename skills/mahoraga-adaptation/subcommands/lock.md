# Subcommand: lock <id>

## Purpose
Generalize a confirmed pattern into the locked tier (permanent immunity). This is the most semantically-heavy subcommand and the highest-risk operation, locked patterns are auto-loaded every session and guide Claude's behavior.

## Arguments
- `id`, the confirmed pattern id or slug

## Flow

1. **Locate file**

   Find: `~/.claude/projects/-Users-rafiimanggalajapamel/memory/adaptations/confirmed/<id>.md`

2. **Read confirmed pattern**

3. **Generalize, LLM reasoning step**

   Think carefully about:
   - **Universal rule**: What is the abstract principle this pattern teaches?
     Example: "deploy firebase quota 429" → "Before deploying serverless functions, verify quota headroom"
   - **When it applies**: What contexts trigger this rule?
     (e.g., "any deployment command targeting a quota-managed serverless platform")
   - **When it does NOT apply**: What are the exceptions?
     (e.g., "dev/staging environments with unlimited test quota")
   - **Broad regex**: A pattern general enough to catch the abstract case
   - **Keywords**: 3-8 broad terms

4. **Ask user to approve the generalization**

   Present the proposed locked pattern. Warn: "This will be auto-loaded every session. Is the rule too specific? Too broad? Any exceptions missing?"

5. **On approval, write and cleanup**

   - Load `templates/locked.md.tmpl`
   - Fill in: UNIVERSAL_RULE, APPLIES_WHEN, EXCEPTIONS, REGEX, KEYWORDS
   - Generate descriptive slug (e.g., `check-quota-before-serverless-deploy.md`)
   - Write to `locked/<slug>.md`
   - Delete `confirmed/<id>.md`
   - Log action with trigger_type: manual
   - Set `confidence: 1.0`, `occurrences` preserved from confirmed
   - Update `INDEX.md`, move entry from Confirmed section to Locked section
   - Git commit: `git -C <adaptations> commit -m "lock: <slug>"`

6. **Report to user**

   Show the final locked path, the full universal rule, and token estimate for context injection.

## Rules

- The universal rule MUST be ≤2 sentences, imperative mood
- Keywords MUST be broad enough to catch variants (e.g., "deploy", "quota", "429", "limit", "serverless")
- ALWAYS include the "When it does NOT apply" section, even if placeholder like "always applies"
- ALWAYS ask for user approval, never auto-lock
- If the confirmed pattern is project-specific (scope starts with `project:`), ask whether to keep scope or generalize to global
