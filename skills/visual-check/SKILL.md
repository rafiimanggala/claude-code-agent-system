---
name: visual-check
description: >
  Tier 1 visual verification for UI work. Headless render -> real-pixel PNG ->
  Claude SEES it -> critique/fix loop. Adds the "eyes" Seismic lacks (Seismic =
  structure, this = pixels/taste) and a reference-diff mode (target vs render)
  that community skills miss. Headless only: no popup, runs over SSH on a
  headless Mac. Use after building/changing any UI, before claiming done.
trigger: /visual-check
---

# Visual Check, Tier 1 Eyes for UI

Seismic sees structure (DOM, spacing, type), NOT pixels. This skill is the pixel
half: render the page in headless Chromium, write real-pixel PNGs, then **Read
them** and judge what Seismic cannot (color harmony, hierarchy at a glance,
overlap, plastic AI imagery, "does it look good", does it MATCH a reference).

The model is multimodal, Reading a PNG = literally seeing it. The old blind
spot was workflow (nothing took the photo), not capability. This closes it.

## When to run

- After building or changing any UI, **before** claiming done (Tier 1, mandatory).
- Pairs with Seismic: `/seismic audit` (structure) THEN `/visual-check` (pixels).
- Reference-diff: whenever a target design exists (mockup, live site, screenshot).

## Pain-point coverage

| Pain point | How this covers it |
|---|---|
| **P1 blind on pixels** | headless render -> PNG -> `Read` -> real-pixel critique |
| **P2 popup / remote-fail** | headless Chromium only, PNG to disk. No `screencapture`/Peekaboo/computer-use. Works over SSH, no GUI session. |
| **P3 fidelity** | `deviceScaleFactor=2` (retina-sharp), explicit viewports, `waitUntil:load` + `document.fonts.ready` + content marker + lazy-load scroll. No fixed sleep for load. |
| **P4 motion** | optional `VC_FRAMES=N` samples animation across time -> frame sequence |
| **P5 no reference / slop** | reference-diff mode: Read target.png + render.png together, judge match. This is the community gap = our edge. |
| **P6 token cost** | targeted: 1 taste-check (or diff) per build, not every micro-edit. Seismic stays the cheap first pass. |

## Usage

```
/visual-check                         # auto-detect dev server, capture + critique
/visual-check http://localhost:3000   # explicit URL
/visual-check <url> --ref target.png  # reference-diff against a target image
/visual-check <url> --motion          # capture animation frames
/visual-check <url> --el ".hero"      # one element only
```

## Execution steps

### Step 1, Resolve URL
If no URL given, reuse auto-qa detection:
```bash
bash ~/.claude/skills/auto-qa/detect-server.sh
```
No server -> tell user to start dev server or pass a URL. Stop.

### Step 2, Capture (headless, real pixels)
Run the engine through the playwright-skill executor (Playwright lives there):
```bash
VC_URL="<url>" VC_OUT=/tmp/visual-check VC_LABEL=render VC_DPR=2 \
  VC_VIEWPORTS="375,768,1440" \
  node ~/.claude/skills/playwright-skill/run.js \
       ~/.claude/skills/visual-check/capture.js
```
Optional env: `VC_WAIT_SELECTOR` (content marker before shot), `VC_SELECTOR`
(single element), `VC_FRAMES`/`VC_FRAME_INTERVAL` (motion), `VC_FULLPAGE=0`
(fold only). The engine prints a JSON manifest of PNG paths.

If the JSON is `{"ok":false,...}` -> report the error, do not claim a pass.

### Step 3, SEE (Read each PNG)
`Read` every PNG in the manifest. This is the core step. For each viewport judge:

- **Hierarchy**: squint, does the most important thing read first?
- **Spacing rhythm**: consistent, or random gaps? (cross-check Seismic numbers)
- **Color**: harmony, contrast, not muddy / not 7 competing hues.
- **Overlap / clipping / overflow**: anything cut off or colliding?
- **Imagery**: real or plastic AI-generated / placeholder?
- **Slop tells**: center-everything, purple gradient default, rounded-card-soup,
  uniform weights, no focal point.
- **Responsive**: 375 vs 1440, does layout adapt or just squash?

### Step 4, Reference-diff (if `--ref`)
`Read` the target image AND the render together, then compare semantically:
- Layout structure, proportion, spacing scale match?
- Type scale + weight + family match?
- Color palette match?
- What is present in target but missing/wrong in render?

Output a concrete delta list (target says X, render shows Y, fix Z). Semantic
visual diff beats numeric pixel-diff here, it survives responsive/dynamic
content and judges intent, not raw pixels. (No pngjs/pixelmatch dependency.)

### Step 5, Verdict + fix loop
Report per viewport: PASS / issues. For each issue: quoted location + concrete
fix. If `fix` requested or in a build flow: apply top fixes, re-run Step 2-4.
Stop when no visual issues remain (or reference delta = empty).

## Rules

- **Headless only.** Never use `screencapture`, Peekaboo, or computer-use for
  this, they need a GUI session and pop windows. This must work when Rafii is
  remote on a headless Mac. (See [[feedback_headless_mac_no_gui_spawn]].)
- **No fixed sleep to wait for load.** Use the marker/fonts signals built into
  the engine. `VC_FRAMES` interval is deliberate motion sampling, not a load-wait.
- **Always Read the PNGs.** Capturing without Reading = still blind. The Read IS
  the skill.
- **Reference-first when possible.** No target -> the model regresses to the
  training mean = slop. Even one screenshot of a target kills the regression.
- This is Tier 1 alongside Seismic, not a fallback. See [[feedback_seismic_tier1]].
