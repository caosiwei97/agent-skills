#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const opts = { positional: [], autoWait: 3400, stepWait: 2400, qaSteps: 3, subtitles: null, playwrightFrom: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--auto-wait') opts.autoWait = parseInt(argv[++i], 10) || 3400;
    else if (a === '--step-wait') opts.stepWait = parseInt(argv[++i], 10) || 2400;
    else if (a === '--qa-steps') opts.qaSteps = parseInt(argv[++i], 10) || 3;
    else if (a === '--subtitles') opts.subtitles = argv[++i];
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

function loadPlaywright(fromArg) {
  const candidates = [fromArg, process.env.PLAYWRIGHT_PACKAGE_JSON].filter(Boolean);
  let dir = process.cwd();
  for (let i = 0; i < 8; i++) {
    candidates.push(path.join(dir, 'package.json'));
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  for (const cand of candidates) {
    try {
      const target = fs.existsSync(cand) && fs.statSync(cand).isDirectory() ? path.join(cand, 'package.json') : cand;
      if (fs.existsSync(target)) return createRequire(target)('playwright');
    } catch {}
  }
  try {
    return createRequire(import.meta.url)('playwright');
  } catch {
    console.error('Could not resolve "playwright". Pass --playwright-from /path/to/package.json, set PLAYWRIGHT_PACKAGE_JSON, or run `npm i -D playwright`.');
    process.exit(2);
  }
}

const opts = parseArgs(process.argv.slice(2));
const [htmlArg, outArg] = opts.positional;
if (!htmlArg || !outArg) {
  console.error('Usage: node record-deck-video.mjs <deck.html> <output.webm> [--subtitles on|off] [--auto-wait 3400] [--step-wait 2400] [--playwright-from <package.json>]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const outPath = path.resolve(outArg);
const rawHtml = fs.readFileSync(htmlPath, 'utf8');
const isOfflineInlined = rawHtml.includes('data-vendor="roughjs"') && rawHtml.includes('data-vendor="gsap"');

const tmpVideoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-video-'));
const { chromium } = loadPlaywright(opts.playwrightFrom);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  offline: isOfflineInlined,
  recordVideo: { dir: tmpVideoDir, size: { width: 1280, height: 720 } }
});

const page = await context.newPage();
const errs = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push(String(e)));

const fileUrl = 'file://' + htmlPath + (opts.subtitles === 'off' ? '?subtitles=off' : (opts.subtitles === 'on' ? '?subtitles=on' : ''));
await page.goto(fileUrl, { waitUntil: 'domcontentloaded' });
await page.addStyleTag({
  content: `
    html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #f8f4ec !important; }
    .deck-root { padding: 0 !important; max-width: none !important; margin: 0 !important; }
    .stage-frame { width: 1280px !important; height: 720px !important; border-radius: 0 !important; box-shadow: none !important; border: none !important; }
    .deck-bar, .notes-bar { display: none !important; }
  `
});
await page.evaluate(() => window.dispatchEvent(new Event('resize')));

const info = await page.evaluate(() => window.__API__.getState());
await page.waitForTimeout(opts.autoWait);

for (let idx = 1; idx < info.total; idx++) {
  const st = await page.evaluate((i) => {
    window.__API__.enterSlide(i, false);
    return window.__API__.getState();
  }, idx);

  if (idx === info.total - 1 && st.qaCount && st.qaCount > 1) {
    await page.waitForTimeout(1600);
    const picks = Math.min(opts.qaSteps, st.qaCount);
    for (let q = 1; q < picks; q++) {
      await page.evaluate((qi) => window.__API__.showQa(qi), q);
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(600);
  } else if (st.auto || st.maxStep <= 1) {
    await page.waitForTimeout(opts.autoWait);
  } else {
    await page.waitForTimeout(opts.stepWait);
    for (let s = 1; s < st.maxStep; s++) {
      await page.evaluate(() => window.__API__.nextStep());
      await page.waitForTimeout(s === st.maxStep - 1 ? opts.stepWait + 500 : opts.stepWait);
    }
  }
}

const videoPath = await page.video().path();
await context.close();
await browser.close();

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.copyFileSync(videoPath, outPath);
fs.rmSync(tmpVideoDir, { recursive: true, force: true });

console.log(JSON.stringify({
  saved: outPath,
  sizeMB: +(fs.statSync(outPath).size / 1024 / 1024).toFixed(2),
  slides: info.total,
  errs
}, null, 2));
