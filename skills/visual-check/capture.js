#!/usr/bin/env node
/**
 * visual-check capture engine, headless, no-popup, remote-safe.
 *
 * Renders a URL in headless Chromium (same Blink/Skia engine as real Chrome,
 * just no window) and writes real-pixel PNGs to disk for Claude to Read.
 *
 * Pain points covered:
 *   P1 blind        → real-pixel raster written to disk, Claude Reads it
 *   P2 popup/remote → headless only; PNG to disk; works over SSH, no GUI session
 *   P3 fidelity     → deviceScaleFactor (retina), explicit viewport, wait fonts
 *                     + content marker, lazy-load trigger (no fixed sleep for load)
 *   P4 motion       → optional multi-frame sampling at an interval
 *
 * Run via the playwright-skill executor (Playwright already installed there):
 *   VC_URL="http://localhost:3000" \
 *   node ~/.claude/skills/playwright-skill/run.js ~/.claude/skills/visual-check/capture.js
 *
 * Config (all via env, fail-fast on missing URL):
 *   VC_URL            required. Page to render.
 *   VC_OUT            output dir            (default /tmp/visual-check)
 *   VC_LABEL          file prefix           (default "render")
 *   VC_VIEWPORTS      csv widths            (default "375,768,1440")
 *   VC_DPR            device scale factor   (default "2")
 *   VC_FULLPAGE       "1" full page else fold (default "1")
 *   VC_WAIT_SELECTOR  content marker to await before shot (optional)
 *   VC_SELECTOR       capture this element only (optional)
 *   VC_FRAMES         motion frames on widest viewport (default "0" = off)
 *   VC_FRAME_INTERVAL ms between motion frames (default "400")
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const cfg = {
  url: process.env.VC_URL || '',
  out: process.env.VC_OUT || '/tmp/visual-check',
  label: process.env.VC_LABEL || 'render',
  viewports: (process.env.VC_VIEWPORTS || '375,768,1440')
    .split(',')
    .map((w) => parseInt(w.trim(), 10))
    .filter((w) => Number.isFinite(w) && w > 0),
  dpr: parseFloat(process.env.VC_DPR || '2') || 2,
  fullPage: (process.env.VC_FULLPAGE || '1') === '1',
  waitSelector: process.env.VC_WAIT_SELECTOR || '',
  selector: process.env.VC_SELECTOR || '',
  frames: parseInt(process.env.VC_FRAMES || '0', 10) || 0,
  frameInterval: parseInt(process.env.VC_FRAME_INTERVAL || '400', 10) || 400,
};

function fail(message) {
  console.error(JSON.stringify({ ok: false, error: message }));
  process.exit(1);
}

// Settle real content before the shot. This is NOT a load-wait sleep:
// fonts.ready + content marker are deterministic signals; the lazy scroll
// forces below-the-fold images to request. (seed-web-no-fixed-sleep honored.)
async function settle(page, waitSelector) {
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  if (waitSelector) {
    await page.waitForSelector(waitSelector, { state: 'visible', timeout: 15000 });
  }
  await page.evaluate(async () => {
    const step = Math.max(window.innerHeight, 400);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => requestAnimationFrame(r));
    }
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
}

async function shootViewport(browser, width) {
  const height = width < 500 ? 812 : 900; // sensible fold; full_page grows past it
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: cfg.dpr,
  });
  const page = await context.newPage();
  try {
    await page.goto(cfg.url, { waitUntil: 'load', timeout: 30000 });
    await settle(page, cfg.waitSelector);

    const file = path.join(cfg.out, `${cfg.label}_${width}.png`);
    if (cfg.selector) {
      await page.locator(cfg.selector).first().screenshot({ path: file });
    } else {
      await page.screenshot({ path: file, fullPage: cfg.fullPage });
    }
    return { viewport: width, path: file, dpr: cfg.dpr, fullPage: !cfg.selector && cfg.fullPage };
  } finally {
    await context.close();
  }
}

// Motion sampling: deliberate time-spaced frames to observe animation.
// The interval IS the point here (not a load-wait), so a paced loop is correct.
async function shootFrames(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: width < 500 ? 812 : 900 },
    deviceScaleFactor: cfg.dpr,
  });
  const page = await context.newPage();
  const frames = [];
  try {
    await page.goto(cfg.url, { waitUntil: 'load', timeout: 30000 });
    if (cfg.waitSelector) {
      await page.waitForSelector(cfg.waitSelector, { state: 'visible', timeout: 15000 });
    }
    for (let i = 0; i < cfg.frames; i += 1) {
      const file = path.join(cfg.out, `${cfg.label}_frame_${i}.png`);
      const target = cfg.selector ? page.locator(cfg.selector).first() : page;
      await target.screenshot({ path: file });
      frames.push({ index: i, path: file });
      await page.waitForTimeout(cfg.frameInterval);
    }
    return frames;
  } finally {
    await context.close();
  }
}

(async () => {
  if (!cfg.url) fail('VC_URL is required (page to render)');
  if (cfg.viewports.length === 0) fail('VC_VIEWPORTS produced no valid widths');
  fs.mkdirSync(cfg.out, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    let shots = [];
    for (const width of cfg.viewports) {
      shots = [...shots, await shootViewport(browser, width)];
    }
    const widest = Math.max(...cfg.viewports);
    const frames = cfg.frames > 0 ? await shootFrames(browser, widest) : [];

    console.log(JSON.stringify({ ok: true, url: cfg.url, out: cfg.out, shots, frames }, null, 2));
  } catch (err) {
    fail(err && err.message ? err.message : String(err));
  } finally {
    await browser.close();
  }
})();
