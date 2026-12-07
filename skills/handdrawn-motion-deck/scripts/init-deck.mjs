#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const outArg = args.find((a) => !a.startsWith('--'));
const offline = args.includes('--offline');
const force = args.includes('--force');

if (!outArg) {
  console.error('Usage: node init-deck.mjs <output.html> [--offline] [--force]');
  process.exit(1);
}

const outPath = path.resolve(outArg);
if (fs.existsSync(outPath) && !force) {
  console.error(`Refusing to overwrite existing file without --force: ${outPath}`);
  process.exit(1);
}

let html = fs.readFileSync(path.join(skillRoot, 'assets', 'starter-deck.html'), 'utf8');

if (offline) {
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
console.log(JSON.stringify({ created: outPath, offline, sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1) }, null, 2));
