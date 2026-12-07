#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const opts = { positional: [], outDir: null, playwrightFrom: null, offline: false, waitMs: 650, skipEditorCheck: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir') opts.outDir = argv[++i];
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (a === '--wait-ms') opts.waitMs = parseInt(argv[++i], 10) || 650;
    else if (a === '--offline') opts.offline = true;
    else if (a === '--skip-editor-check') opts.skipEditorCheck = true;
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

function detectCss100vh(html) {
  const styleBlocks = html.match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) || [];
  for (const block of styleBlocks) {
    if (/\b100vh\b/i.test(block)) return true;
  }
  const inlineStyles = html.match(/\bstyle\s*=\s*"[^"]*"/gi) || [];
  for (const attr of inlineStyles) {
    if (/\b100vh\b/i.test(attr)) return true;
  }
  return false;
}

const opts = parseArgs(process.argv.slice(2));
const htmlArg = opts.positional[0];
if (!htmlArg) {
  console.error('Usage: node audit-deck.mjs <deck.html> [--out-dir <frames-dir>] [--playwright-from <package.json>] [--offline] [--wait-ms 650]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const rawHtml = fs.readFileSync(htmlPath, 'utf8');
const has100vh = detectCss100vh(rawHtml);
const isOfflineInlined = rawHtml.includes('data-vendor="roughjs"') && rawHtml.includes('data-vendor="gsap"');

if (opts.outDir) fs.mkdirSync(path.resolve(opts.outDir), { recursive: true });

const { chromium } = loadPlaywright(opts.playwrightFrom);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  offline: opts.offline || isOfflineInlined
});

const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

await page.goto('file://' + htmlPath, { waitUntil: 'domcontentloaded' });
await page.addStyleTag({
  content: `
    :root { --foreground: #ffffff !important; --background: #141414 !important; }
    html, body { margin: 0 !important; padding: 0 !important; background: #141414 !important; }
    .deck-root { padding: 0 !important; max-width: none !important; margin: 0 !important; }
    .stage-frame { width: 1280px !important; height: 720px !important; border-radius: 0 !important; box-shadow: none !important; }
    .deck-bar, .notes-bar { display: none !important; }
  `
});
await page.evaluate(() => window.dispatchEvent(new Event('resize')));
await page.waitForTimeout(500);

const total = await page.evaluate(() => (window.__API__ ? window.__API__.getState().total : document.querySelectorAll('.slide').length));
const slidesReport = [];
const whiteButtonIssues = [];

function isTooLightColor(rgbStr) {
  const m = (rgbStr || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return false;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) > 210;
}

for (let i = 0; i < total; i++) {
  await page.evaluate((idx) => {
    if (window.__API__) {
      window.__API__.enterSlide(idx, false);
      const st = window.__API__.getState();
      for (let s = st.step; s < st.maxStep; s++) window.__API__.nextStep();
      if (typeof window.__API__.finishAnimations === 'function') {
        window.__API__.finishAnimations();
      } else if (window.gsap && window.gsap.globalTimeline) {
        window.gsap.globalTimeline.getChildren(true, true, true).forEach((t) => {
          try { t.progress(1); } catch {}
        });
      }
    }
  }, i);
  // 等待 CSS transition（如 [data-step].is-visible 的 0.45s 过渡）完整落稳，确保截取绝对终态
  await page.waitForTimeout(opts.waitMs);

  const metrics = await page.evaluate((idx) => {
    const slide = document.querySelectorAll('.slide')[idx];
    const body = slide ? slide.querySelector('.s-body') : null;
    const sOverflowY = slide ? Math.max(0, slide.scrollHeight - slide.clientHeight) : 0;
    const sOverflowX = slide ? Math.max(0, slide.scrollWidth - slide.clientWidth) : 0;
    const bOverflowY = body ? Math.max(0, body.scrollHeight - body.clientHeight) : 0;
    const bOverflowX = body ? Math.max(0, body.scrollWidth - body.clientWidth) : 0;
    const hiddenSteps = slide ? slide.querySelectorAll('[data-step]:not(.is-visible)').length : 0;
    const svgPaths = slide ? slide.querySelectorAll('svg path, svg line, svg circle').length : 0;

    const btnChecks = [];
    if (slide) {
      slide.querySelectorAll('button').forEach((btn) => {
        const cs = getComputedStyle(btn);
        const txtTarget = btn.querySelector('.qa-qtxt') || btn;
        const tcs = getComputedStyle(txtTarget);
        btnChecks.push({ text: (btn.textContent || '').trim().slice(0, 24), color: tcs.color, bg: cs.backgroundColor });
      });
    }
    return { page: idx + 1, sOverflowY, sOverflowX, bOverflowY, bOverflowX, hiddenSteps, svgPaths, btnChecks };
  }, i);

  for (const b of metrics.btnChecks) {
    const bgLight = isTooLightColor(b.bg) || b.bg === 'rgba(0, 0, 0, 0)';
    if (bgLight && isTooLightColor(b.color)) {
      whiteButtonIssues.push({ page: i + 1, ...b });
    }
  }

  slidesReport.push({
    page: metrics.page,
    sOverflowY: metrics.sOverflowY,
    sOverflowX: metrics.sOverflowX,
    bOverflowY: metrics.bOverflowY,
    bOverflowX: metrics.bOverflowX,
    hiddenSteps: metrics.hiddenSteps,
    svgPaths: metrics.svgPaths
  });

  if (opts.outDir) {
    await page.screenshot({ path: path.join(path.resolve(opts.outDir), 'p' + String(i + 1).padStart(2, '0') + '.png') });
  }
}

let editorOk = false;
try {
  await page.evaluate(() => window.__API__.enterSlide(0, true));
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__API__.toggleEditMode(true));
  const on = await page.evaluate(() => document.getElementById('deckRoot').classList.contains('is-editing'));
  const hasExport = await page.evaluate(() => typeof window.__API__.exportEditedHtml === 'function');
  await page.evaluate(() => window.__API__.toggleEditMode(false));
  const off = await page.evaluate(() => !document.getElementById('deckRoot').classList.contains('is-editing') && document.querySelectorAll('[contenteditable]').length === 0);
  editorOk = Boolean(on && hasExport && off);
} catch {
  editorOk = false;
}

await browser.close();

const overflowPages = slidesReport.filter((s) => s.sOverflowY > 2 || s.sOverflowX > 2 || s.bOverflowY > 2 || s.bOverflowX > 2);
const hiddenPages = slidesReport.filter((s) => s.hiddenSteps > 0);
const editorGateOk = opts.skipEditorCheck ? true : editorOk;
const pass = errors.length === 0 && !has100vh && overflowPages.length === 0 && hiddenPages.length === 0 && whiteButtonIssues.length === 0 && editorGateOk;

console.log(JSON.stringify({
  file: htmlPath,
  sizeKB: +(Buffer.byteLength(rawHtml, 'utf8') / 1024).toFixed(1),
  offlineInlined: isOfflineInlined,
  totalSlides: total,
  pass,
  has100vh,
  editorOk,
  errorCount: errors.length,
  errors,
  whiteButtonIssues,
  overflowPages,
  hiddenPages,
  slides: slidesReport
}, null, 2));

process.exit(pass ? 0 : 1);
