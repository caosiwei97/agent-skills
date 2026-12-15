#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');

const VALID_STYLES = ['editorial', 'mechanism', 'keynote'];
const VALID_THEMES = ['default', 'noir', 'ink', 'mint', 'swiss', 'slate'];
const VALID_PACES = ['slow', 'normal', 'fast'];
const VALID_CHROMES = ['full', 'minimal', 'none'];
const DEFAULT_SUBTITLES = {
  editorial: false,
  mechanism: false,
  keynote: false
};

function clampSpeed(v) {
  const n = parseFloat(v);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.round(Math.min(3, Math.max(0.25, n)) * 100) / 100;
}

function formatSpeed(v) {
  return `${Number(v.toFixed(2))}x`;
}

function parseArgs(argv) {
  const opts = { positional: [], style: 'editorial', theme: 'default', subtitles: null, speed: 1, pace: 'normal', chrome: 'full', offline: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--style') opts.style = argv[++i];
    else if (a.startsWith('--style=')) opts.style = a.slice('--style='.length);
    else if (a === '--theme') opts.theme = argv[++i];
    else if (a.startsWith('--theme=')) opts.theme = a.slice('--theme='.length);
    else if (a === '--subtitles') opts.subtitles = argv[++i];
    else if (a.startsWith('--subtitles=')) opts.subtitles = a.slice('--subtitles='.length);
    else if (a === '--speed') opts.speed = argv[++i];
    else if (a.startsWith('--speed=')) opts.speed = a.slice('--speed='.length);
    else if (a === '--pace') opts.pace = argv[++i];
    else if (a.startsWith('--pace=')) opts.pace = a.slice('--pace='.length);
    else if (a === '--chrome') opts.chrome = argv[++i];
    else if (a.startsWith('--chrome=')) opts.chrome = a.slice('--chrome='.length);
    else if (a === '--offline') opts.offline = true;
    else if (a === '--force') opts.force = true;
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const outArg = opts.positional[0];

if (!outArg) {
  console.error('Usage: node init-deck.mjs <output.html> [--style editorial|mechanism|keynote] [--theme default|noir|ink|mint|swiss|slate] [--subtitles on|off] [--speed 0.5..2] [--pace slow|normal|fast] [--chrome full|minimal|none] [--offline] [--force]');
  process.exit(1);
}

if (!VALID_STYLES.includes(opts.style)) {
  console.error(`Invalid --style "${opts.style}". Must be one of: ${VALID_STYLES.join(', ')}`);
  process.exit(1);
}

if (!VALID_THEMES.includes(opts.theme)) {
  console.error(`Invalid --theme "${opts.theme}". Must be one of: ${VALID_THEMES.join(', ')}`);
  process.exit(1);
}

if (!VALID_PACES.includes(opts.pace)) {
  console.error(`Invalid --pace "${opts.pace}". Must be one of: ${VALID_PACES.join(', ')}`);
  process.exit(1);
}

if (!VALID_CHROMES.includes(opts.chrome)) {
  console.error(`Invalid --chrome "${opts.chrome}". Must be one of: ${VALID_CHROMES.join(', ')}`);
  process.exit(1);
}

const speed = clampSpeed(opts.speed);

let subtitlesOn = DEFAULT_SUBTITLES[opts.style];
if (opts.subtitles !== null) {
  if (opts.subtitles === 'on' || opts.subtitles === 'true' || opts.subtitles === '1') subtitlesOn = true;
  else if (opts.subtitles === 'off' || opts.subtitles === 'false' || opts.subtitles === '0') subtitlesOn = false;
  else {
    console.error(`Invalid --subtitles "${opts.subtitles}". Use "on" or "off".`);
    process.exit(1);
  }
}

const outPath = path.resolve(outArg);
if (fs.existsSync(outPath) && !opts.force) {
  console.error(`Refusing to overwrite existing file without --force: ${outPath}`);
  process.exit(1);
}

const templatePath = path.join(skillRoot, 'assets', 'templates', `${opts.style}.html`);
const fallbackPath = path.join(skillRoot, 'assets', 'templates', 'editorial.html');
let html = fs.readFileSync(fs.existsSync(templatePath) ? templatePath : fallbackPath, 'utf8');

// 同步写入 __DECK_CONFIG__ 中的 style、theme、subtitles、speed、pace 与 chrome 默认值
const cfgBlock = `/*DECK_CONFIG_START*/\nwindow.__DECK_CONFIG__ = ${JSON.stringify({
  style: opts.style,
  theme: opts.theme,
  subtitles: subtitlesOn,
  speed,
  pace: opts.pace,
  chrome: opts.chrome
}, null, 2)};\n/*DECK_CONFIG_END*/`;
html = html.replace(/\/\*DECK_CONFIG_START\*\/[\s\S]*?\/\*DECK_CONFIG_END\*\//, () => cfgBlock);

// 同步初始 DOM class（#deckRoot）、data-theme、字幕按钮与倍速按钮初始标签
const rootClasses = ['deck-root'];
if (subtitlesOn) rootClasses.push('subtitles-on');
if (opts.chrome === 'none') rootClasses.push('chrome-none');
else if (opts.chrome === 'minimal') rootClasses.push('chrome-minimal');
const themeAttr = opts.theme && opts.theme !== 'default' ? ` data-theme="${opts.theme}"` : '';
html = html.replace(/<div class="deck-root(?:\s+[^"]*)?" id="deckRoot"(?:\s+data-theme="[^"]*")?>/, () =>
  `<div class="${rootClasses.join(' ')}" id="deckRoot"${themeAttr}>`
);
html = html.replace(/<button class="ctrl-btn(?:\s+active)?" id="btnSubToggle"[^>]*>[^<]*<\/button>/, () =>
  subtitlesOn
    ? '<button class="ctrl-btn active" id="btnSubToggle">字幕 (C)：开</button>'
    : '<button class="ctrl-btn" id="btnSubToggle">字幕 (C)：关</button>'
);
html = html.replace(/<button class="ctrl-btn(?:\s+active)?" id="btnSpeed"([^>]*)>[^<]*<\/button>/, (_, attrs) =>
  Math.abs(speed - 1) > 0.01
    ? `<button class="ctrl-btn active" id="btnSpeed"${attrs}>速度 ${formatSpeed(speed)}</button>`
    : `<button class="ctrl-btn" id="btnSpeed"${attrs}>速度 ${formatSpeed(speed)}</button>`
);

const runtimeFile = path.join(skillRoot, 'assets', 'vendor', 'deck-runtime.js');
const runtimePat = /<script[^>]+data-vendor="deck-runtime"[^>]+src="[^"]+"[^>]*><\/script>/i;

if (opts.offline) {
  const roughCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'rough.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const gsapCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'gsap.min.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const runtimeCode = fs.readFileSync(runtimeFile, 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const bundle = `<script data-vendor="roughjs">\n${roughCode}\n</script>\n<script data-vendor="gsap">\n${gsapCode}\n</script>`;
  html = html.replace(
    /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/roughjs@[^"]+"><\/script>\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[^"]+"><\/script>/,
    () => bundle
  );
  html = html.replace(runtimePat, () => `<script data-vendor="deck-runtime">\n${runtimeCode}\n</script>`);
} else {
  const runtimeHref = pathToFileURL(runtimeFile).href;
  html = html.replace(runtimePat, () => `<script data-vendor="deck-runtime" src="${runtimeHref}"></script>`);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(JSON.stringify({
  created: outPath,
  style: opts.style,
  theme: opts.theme,
  subtitles: subtitlesOn,
  speed,
  pace: opts.pace,
  chrome: opts.chrome,
  offline: opts.offline,
  sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)
}, null, 2));
