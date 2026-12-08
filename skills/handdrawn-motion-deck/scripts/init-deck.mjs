#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');

const VALID_STYLES = ['editorial', 'mechanism', 'keynote'];
const DEFAULT_SUBTITLES = {
  editorial: true,
  mechanism: false,
  keynote: false
};

function parseArgs(argv) {
  const opts = { positional: [], style: 'editorial', subtitles: null, offline: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--style') opts.style = argv[++i];
    else if (a.startsWith('--style=')) opts.style = a.slice('--style='.length);
    else if (a === '--subtitles') opts.subtitles = argv[++i];
    else if (a.startsWith('--subtitles=')) opts.subtitles = a.slice('--subtitles='.length);
    else if (a === '--offline') opts.offline = true;
    else if (a === '--force') opts.force = true;
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const outArg = opts.positional[0];

if (!outArg) {
  console.error('Usage: node init-deck.mjs <output.html> [--style editorial|mechanism|keynote] [--subtitles on|off] [--offline] [--force]');
  process.exit(1);
}

if (!VALID_STYLES.includes(opts.style)) {
  console.error(`Invalid --style "${opts.style}". Must be one of: ${VALID_STYLES.join(', ')}`);
  process.exit(1);
}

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
const fallbackPath = path.join(skillRoot, 'assets', 'starter-deck.html');
let html = fs.readFileSync(fs.existsSync(templatePath) ? templatePath : fallbackPath, 'utf8');

// 同步写入 __DECK_CONFIG__ 中的 style 与 subtitles 默认值
const cfgBlock = `/*DECK_CONFIG_START*/\nwindow.__DECK_CONFIG__ = ${JSON.stringify({ style: opts.style, subtitles: subtitlesOn }, null, 2)};\n/*DECK_CONFIG_END*/`;
html = html.replace(/\/\*DECK_CONFIG_START\*\/[\s\S]*?\/\*DECK_CONFIG_END\*\//, () => cfgBlock);

// 同步初始 DOM class（#deckRoot）与字幕按钮初始标签
html = html.replace(/<div class="deck-root(?:\s+subtitles-on)?" id="deckRoot">/, () =>
  subtitlesOn ? '<div class="deck-root subtitles-on" id="deckRoot">' : '<div class="deck-root" id="deckRoot">'
);
html = html.replace(/<button class="ctrl-btn(?:\s+active)?" id="btnSubToggle">[^<]*<\/button>/, () =>
  subtitlesOn
    ? '<button class="ctrl-btn active" id="btnSubToggle">字幕 (C)：开</button>'
    : '<button class="ctrl-btn" id="btnSubToggle">字幕 (C)：关</button>'
);

if (opts.offline) {
  const roughCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'rough.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const gsapCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'gsap.min.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  const bundle = `<script data-vendor="roughjs">\n${roughCode}\n</script>\n<script data-vendor="gsap">\n${gsapCode}\n</script>`;
  html = html.replace(
    /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/roughjs@[^"]+"><\/script>\s*<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[^"]+"><\/script>/,
    () => bundle
  );
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(JSON.stringify({
  created: outPath,
  style: opts.style,
  subtitles: subtitlesOn,
  offline: opts.offline,
  sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)
}, null, 2));
