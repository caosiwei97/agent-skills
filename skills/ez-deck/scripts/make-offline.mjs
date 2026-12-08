#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const targetArg = args.find((a) => !a.startsWith('--'));
if (!targetArg) {
  console.error('Usage: node make-offline.mjs <deck.html>');
  process.exit(1);
}

const targetPath = path.resolve(targetArg);
let html = fs.readFileSync(targetPath, 'utf8');

if (html.includes('data-vendor="roughjs"') && html.includes('data-vendor="gsap"')) {
  console.log(JSON.stringify({ file: targetPath, status: 'already_offline', sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1) }));
  process.exit(0);
}

const roughCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'rough.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
const gsapCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'gsap.min.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');

const roughPat = /<script[^>]+src="https?:\/\/[^"]*rough[^"]*\.js"[^>]*><\/script>/i;
const gsapPat = /<script[^>]+src="https?:\/\/[^"]*gsap[^"]*\.js"[^>]*><\/script>/i;

if (roughPat.test(html)) html = html.replace(roughPat, () => `<script data-vendor="roughjs">\n${roughCode}\n</script>`);
if (gsapPat.test(html)) html = html.replace(gsapPat, () => `<script data-vendor="gsap">\n${gsapCode}\n</script>`);

fs.writeFileSync(targetPath, html, 'utf8');
console.log(JSON.stringify({ file: targetPath, status: 'inlined', sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1) }, null, 2));
