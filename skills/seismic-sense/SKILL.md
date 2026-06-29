---
name: seismic
description: |
  UI/UX structural analysis without screenshots. Extract design DNA from reference sites, audit live pages, guide UI generation, and catch AI-slop design.
  Tier 1 replacement for visual review. Includes the full UI Design Protocol (spacing, typography, color, layout rules, anti-patterns) plus an anti-slop verdict engine.
  Use when: (1) Auditing UI pages, (2) Building any UI, (3) Design review, (4) the Frontend Design phase in DEVELOPER MODE.
trigger: /seismic
---

# Seismic Sense, UI/UX Structural Analysis

Inspired by Toph Beifong: "see" UI through structural vibrations, not visual pixels.

The page is read as a structural fingerprint (DOM geometry, computed styles, token
usage), scored by a deterministic rule engine, then interpreted by the model. Two
things are measured, and they are NOT the same question:

1. **Competence (craft)**, is the spacing on-grid, the type scale sane, color
   disciplined, a11y intact? These reward consistency.
2. **Slop (taste)**, is this the regression-to-mean AI default look? AI-slop is
   internally CONSISTENT, so a craft scorer rates it high. Consistency cannot
   discriminate slop. The slop layer uses real discriminators (default-token
   fingerprint, slop-signature co-occurrence, placeholder content) behind a
   co-occurrence gate so that genuinely opinionated sites are not condemned.

The final score is competence CAPPED by the slop verdict. A perfectly consistent
v0/shadcn default page scores ~4/10, not 10/10.

## Paths

The helper scripts live next to this skill. Use these absolute paths (they hold
for anyone who installs the skill at the standard location):

- Extractor: `~/.claude/skills/seismic-sense/seismic.js`
- Scorer:    `~/.claude/skills/seismic-sense/scorer.mjs`
- Blender:   `~/.claude/skills/seismic-sense/blender.mjs`

## Usage

```
/seismic audit <url>                        # Audit a live page
/seismic extract <url1> [url2] [url3]       # Extract DNA from reference sites
/seismic guide                              # Load DNA + anti-slop constraints for UI generation
```

## Mode 1: Audit

Scan a live page, score it, and provide contextual recommendations.

### Steps (execute in order):

1. **Navigate** to the URL using Playwright MCP:
   - Call `mcp__playwright__browser_navigate` with the target URL.
   - Wait for the page to fully load (web-first assertion, not a fixed sleep).

2. **Inject extractor**, read `~/.claude/skills/seismic-sense/seismic.js` and pass
   its contents to `mcp__playwright__browser_evaluate`. The file is a bare function
   expression (not an IIFE), so the evaluate tool wraps and invokes it. It returns a
   JSON fingerprint and does NOT self-execute.

3. **Score**, SECURITY CRITICAL: the fingerprint contains page-controlled strings
   (title, headings, class names). NEVER interpolate it into a shell command (no
   `echo '<json>' | node`), because a crafted page could inject shell commands.
   Instead, write the fingerprint to a temp file with the Write tool, then read it
   from stdin:
   ```bash
   node ~/.claude/skills/seismic-sense/scorer.mjs < /tmp/seismic-fp.json
   ```
   The scorer returns scores, the slop verdict, and violations (zero LLM tokens).

4. **Interpret** (Layer 3, where YOU add value), read the scorer output and the raw
   fingerprint, then produce the scorecard below with contextual insight.

### Scorecard Output Format:

```
## Seismic Scan: <url>

**Verdict: <clean | review | slop | insufficient>**   (from scorer .verdict)

| Layer       | Score | Note |
|-------------|-------|------|
| Total       | X.X/10| competence capped by slop verdict |
| Competence  | X.X/10| craft only (rewards consistency) |

| Category    | Score | Issues |
|-------------|-------|--------|
| Spacing     | X/10  | N      |
| Typography  | X/10  | N      |
| Color       | X/10  | N      |
| Semantics   | X/10  | N      |
| Hierarchy   | X/10  | N      |
| Layout      | X/10  | N      |

### Slop signature
- default-token match: NN%   (slop.defaultMatchRatio)
- co-firing axes (N): <list slop.firedAxes keys + details>
(Only present if verdict is review/slop. >=3 axes = slop, 2 = review.)

### Violations
- ❌ [error] description
- ⚠ [warn] description

### Contextual Insights
(YOUR interpretation, NOT templated. Analyze relationships between violations,
identify root causes, suggest specific fixes. Examples:)
- "15px and 16px spacing is probably a typo, standardize on 16px"
- "3 font families but 2 are footer-only, consolidate to the system font"
- "shadow on 12 elements but only 2 are cards, inconsistent elevation system"
- "competence is 9 but verdict is slop: the craft is clean, but it is the literal
   v0 default look (violet gradient + glass + emoji icons). Add a real reference
   anchor and one signature move."
```

### Important:
- The **Verdict** and **Slop signature** come straight from the scorer. If verdict
  is `slop`, lead with that, a high competence score does NOT rescue it.
- The **Violations** section is the scorer output, just format it.
- The **Contextual Insights** section is YOUR analysis, be specific, cite element
  selectors, suggest exact fixes. Do NOT just restate violations.
- If `insufficient`: say the page was too sparse to judge confidently and stop.
- If total >= 8/10 and verdict clean: brief insights only (1-2 lines).
- If total < 6/10 or verdict slop: detailed analysis with prioritized fix order.

## Mode 2: Extract

Extract design DNA from 1+ reference sites and save a composite blueprint.

### Steps:

1. For EACH URL:
   a. Navigate via Playwright MCP.
   b. Inject and run `seismic.js` (same as audit mode).
   c. Save the fingerprint to a temp file.

2. If multiple URLs, blend the fingerprints. Write the array of fingerprints to a
   temp file (never echo into a shell), then:
   ```bash
   node ~/.claude/skills/seismic-sense/blender.mjs < /tmp/seismic-fps.json
   ```

3. Save the DNA to the current project directory as `./seismic-dna.json` and report
   what was extracted and from where.

4. Present the DNA summary:
   ```
   ## Seismic DNA Extracted

   Sources: linear.app, vercel.com, stripe.com

   | Token              | Value      | Consensus |
   |--------------------|------------|-----------|
   | Section padding    | 64px       | 3/3       |
   | Body font          | Inter      | 2/3       |
   | H1 size            | 48px       | 2/3       |
   | Border radius      | 8px        | 2/3       |
   | Max content width  | 1200px     | median    |

   Saved to ./seismic-dna.json
   ```

## Mode 3: Guide (anti-slop generation)

Load saved DNA AND the anti-slop constraints as hard rules for UI generation. This
is the most important mode for preventing slop, because slop is generation-rooted:
the cure is at write time, not audit time.

### Steps:

1. Read `./seismic-dna.json` from the current project directory. If not found, tell
   the user to run `/seismic extract <reference-urls>` first. Do NOT proceed to
   generate UI without a reference anchor, a missing anchor is the #1 slop cause.

2. Present the DNA as exact constraints:
   ```
   ## Seismic DNA Loaded, Design Constraints Active

   Use these EXACT values (not approximate):
   - Spacing: [8, 16, 24, 32, 48, 64]px only
   - Font: Inter, sizes [14, 16, 24, 48]px
   - Weights: 400 (body), 500 (medium), 600 (bold)
   - Colors: max 5 brand colors (excl neutrals), with a real brand hue
   - Radius: 8px default
   - Max width: 1200px
   - Shadows: minimal (max 2-3 elements)
   ```

3. Enforce the **anti-slop ban-list** for the rest of the conversation. These are
   hard NO, not preferences:
   - NO untouched shadcn/v0 defaults: do not ship the literal default theme. Inject
     a real brand hue (not a chromaless oklch neutral), pick a non-default radius.
   - NO violet/indigo to blue gradient as the primary surface treatment.
   - NO gradient-clipped text headings.
   - NO glassmorphism (backdrop-blur translucent cards) as the house style.
   - NO blurred decorative radial-gradient "orbs" in the background.
   - NO saturated neon glow shadows.
   - NO emoji used as icons (use Lucide/Heroicons SVG with intent).
   - NO placeholder imagery (pravatar, dicebear, ui-avatars, placehold, unsplash/random).
   - NO marketing-cliche copy (empower, unlock, seamless, elevate, supercharge,
     revolutionize, next-level, cutting-edge, all-in-one).
   - NO lorem / "Feature N" / "Your text here" filler, use real content.
   - NO centering everything, left-align body, center only hero/CTA.

4. Mandate at least ONE **signature move**: a deliberate, non-default decision that
   gives the design a point of view (a distinctive type pairing, an asymmetric
   layout, a restrained but specific color, a custom illustration style). Generic =
   slop. State the signature move explicitly before writing code.

5. When you write CSS/HTML/JSX, use ONLY values from the DNA. If you need a value not
   in the DNA, flag it explicitly rather than inventing one.

## What Seismic CANNOT see (be honest about this)

Seismic reads the DOM and computed styles. The DOM gives names, values, geometry,
and frequency. It does NOT give taste. These need a screenshot (Tier 2) and are
out of scope for the structural pass:

- Color HARMONY (a palette can be on-count and still clash).
- Whether imagery looks AI-generated / plastic.
- Halation, glow quality, and other perceptual rendering.
- Intentional asymmetry vs broken layout (geometry alone is ambiguous).
- "Point of view" / brand feel beyond the measurable signature signals.
- Hover/motion design: `getMatchedCSSRules` is deprecated, so hover-state deltas are
  not detected; only `transition: none` and duration cardinality are visible.

When a verdict hinges on any of the above, say so and offer a Tier 2 screenshot pass
rather than over-claiming from structure alone.

## Rules

- Seismic = Tier 1. Screenshots = Tier 2 fallback (only on request, or for the
  perceptual checks listed above).
- NEVER estimate values, extract exact computed values.
- NEVER pipe the fingerprint through a shell string, write a temp file and read stdin.
- Scorer output is authoritative, do not override scores or the verdict.
- A high competence score does not override a slop verdict.
- Layer 3 interpretation must add NEW insight, not repeat violations.
- When auditing your own generated UI: be strict, not generous.

---

## UI Design Protocol (Always Apply During UI Work)

### MUST: Reference-First Design
Never design from imagination. Before coding UI:
1. Ask the user: "is there a reference site you like?"
2. If not: browse 2-3 similar sites (e.g. Linear, Vercel, Stripe, Notion, Raycast).
3. Extract spacing, typography scale, color usage, layout pattern from the reference.
4. Use it as an anchor, NOT a copy.

### Design Token System (use these, no random numbers)

#### Spacing Scale (px), use only these values:
`4 | 8 | 12 | 16 | 20 | 24 | 32 | 40 | 48 | 64 | 80 | 96 | 128`

Mapping:
- Inline spacing (icon-to-text): 4-8
- Component internal padding: 12-24
- Card padding: 16-24
- Section padding vertical: 48-96 (desktop), 32-48 (mobile)
- Section gap between elements: 16-32
- Page margin horizontal: 16 (mobile), 24-32 (tablet), max-w-1200px centered (desktop)

#### Typography Scale (px):
- Caption/label: 12
- Small body: 14
- Body: 16
- Large body: 18
- H4/subtitle: 20
- H3: 24
- H2: 30-36
- H1/hero: 40-60
- Display: 64-96

Rules:
- MAX 2 font families (1 heading + 1 body, or 1 for all).
- MAX 3 font sizes per section.
- Line height: 1.2 headings, 1.5-1.6 body.
- Letter spacing: -0.02em on large headings, normal on body.
- Font weight: 400 body, 500 medium, 600 semibold, 700 bold. Avoid 300/800/900.

#### Color System:
- MAX 1 primary color + 1 accent + a neutral scale.
- Neutral scale: 50/100/200/300/400/500/600/700/800/900/950.
- Primary: 1 color, 3 shades (light/default/dark).
- Background: white or slate-50 (light), slate-900/950 (dark).
- Text: slate-900 (body), slate-500-600 (secondary), primary (links/actions).
- Do NOT use more than 5 colors total (excluding neutrals).
- A real brand hue is mandatory, an all-neutral/chromaless theme reads as default slop.

#### Border & Shadow:
- Border radius: 4 (small/badge), 8 (card/button), 12 (large card), 16 (modal), full (avatar/pill).
- PICK 1 default radius per project, stay consistent.
- Shadow: only when there is a hierarchy need.
  - sm: `0 1px 2px rgba(0,0,0,0.05)`, subtle lift
  - md: `0 4px 6px rgba(0,0,0,0.07)`, card
  - lg: `0 10px 15px rgba(0,0,0,0.1)`, modal/dropdown
- Do NOT shadow every element, flat is more professional than shadow-everywhere.

#### Transitions:
- Duration: 150ms (micro), 200ms (hover), 300ms (expand/modal).
- Easing: ease-out (enter), ease-in (exit), ease-in-out (morph).
- Only animate: opacity, transform, color, background-color, box-shadow.
- Do NOT animate: width, height, padding, margin (layout thrashing).

### Layout Rules

#### Visual Hierarchy (most important):
- Every section MUST have 1 focal point, the most prominent element.
- Prominence = importance. If everything is the same size there is no hierarchy = intern-level.
- Heading > subheading > body > caption, size + weight + color must decrease progressively.
- CTA button: 1 primary per viewport, the rest secondary/ghost.

#### Whitespace:
- More whitespace = more professional. When in doubt, add space, do not remove it.
- Section padding MINIMUM 48px top+bottom (desktop).
- Empty area is breathing room, not wasted space.
- Content density: max 60-70 chars per line (max-w-prose or ~680px).

#### Grid & Alignment:
- Use a grid system: 12-column (desktop), 4-column (mobile).
- ALL content aligned to the grid, no floating random elements.
- Consistent gutter: 16px (mobile), 24px (tablet), 32px (desktop).
- Do NOT center everything, left-align body text, center only hero/CTA.

#### Responsive:
- Mobile first: 375px -> 768px -> 1024px -> 1440px.
- Do NOT hide content on mobile, restructure the layout.
- Touch target: 44px minimum.
- Do NOT scale font below 14px on mobile.

### Anti-Patterns (Hard Ban)

#### Instant Red Flags (= intern-level / slop):
- [ ] Emoji used as icons (use Lucide/Heroicons SVG).
- [ ] Gradient background without purpose (especially purple-blue / violet-indigo).
- [ ] Gradient-clipped text headings.
- [ ] Glassmorphism (backdrop-blur translucent) as the house style.
- [ ] Blurred decorative radial-gradient "orbs".
- [ ] Saturated neon glow shadows.
- [ ] Rounded card + shadow on EVERY element.
- [ ] 3-column equal grid for features (too generic).
- [ ] Center-aligning ALL text.
- [ ] More than 3 font sizes in 1 section.
- [ ] Inconsistent spacing (23px here, 37px there).
- [ ] Buttons without hierarchy (all primary).
- [ ] Placeholder text ("Lorem ipsum", "Your text here") or placeholder imagery.
- [ ] Marketing-cliche copy (empower, unlock, seamless, supercharge).
- [ ] Untouched shadcn/v0 default theme (chromaless tokens, default radius, no brand hue).

#### Signs of Professional UI:
- [ ] Consistent spacing (all multiples of 4/8).
- [ ] Clear typography hierarchy (size + weight + color).
- [ ] Generous whitespace.
- [ ] 1 primary CTA per section.
- [ ] Consistent border-radius across elements.
- [ ] Subtle hover states (opacity/color shift, not scale).
- [ ] Real content (not placeholder).
- [ ] Max 2 font families.
- [ ] Restrained color (1 brand hue + neutrals).
- [ ] At least one deliberate signature move (a point of view).

### Visual Verification (before claiming done)

#### Tier 1: Seismic Sense (`/seismic`), DEFAULT
1. `/seismic audit <url>`, structural analysis, exact values, ~88% token saving.
2. Automatic scoring: spacing, typography, color, semantics, hierarchy, layout + slop verdict.
3. Contextual insight from the model (not a template).
4. Target: total >= 8/10 AND verdict clean before claiming done.

#### Tier 2: Screenshot, FALLBACK (only on request, or for perceptual checks)
1. Screenshot at 3 viewports: 375px, 768px, 1440px.
2. Squint test: blur your eyes, is the hierarchy visible? Is the focal point clear?
3. Use this for color harmony, AI-imagery, halation, intentional-asymmetry judgments
   that the structural pass cannot make.

#### Workflow UI Build:
1. `/seismic extract <reference-urls>`, extract design DNA from reference sites.
2. `/seismic guide`, load DNA + anti-slop constraints as hard rules, declare the signature move.
3. Build UI with constraints active.
4. `/seismic audit localhost:PORT`, score + slop verdict + violations.
5. Fix violations, re-audit, loop until total >= 8/10 and verdict clean.
6. Screenshot only if a perceptual check is needed.

Tools:
- Tier 1: Seismic Sense (`/seismic`), structural analysis.
- Tier 2: Playwright (`mcp__playwright__browser_take_screenshot`), visual fallback.
- Tier 3: `open` the file + ask the user to review.

### Reference Sites (study the pattern, do NOT copy)

#### Tier S (best-in-class UI):
- linear.app, spacing, typography, dark mode
- vercel.com, clean layout, generous whitespace
- stripe.com, professional, information hierarchy
- notion.so, simplicity, functional beauty
- raycast.com, modern, purposeful animation

#### Tier A (solid reference):
- supabase.com, developer-facing, dark theme done right
- planetscale.com, typography-forward
- clerk.com, auth UI patterns
- resend.com, minimalist, focused

#### Pattern to extract:
- What is their section padding? (usually 64-96px)
- What is the max content width? (usually 1100-1280px)
- What is the hero font size? (usually 48-72px)
- How many colors do they use? (usually 1-2 + neutrals)
- How is button hierarchy handled? (1 primary, rest ghost/outline)
