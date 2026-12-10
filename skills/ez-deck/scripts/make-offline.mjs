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

const roughPat = /<script[^>]+src="https?:\/\/[^"]*rough[^"]*\.js"[^>]*><\/script>/i;
const gsapPat = /<script[^>]+src="https?:\/\/[^"]*gsap[^"]*\.js"[^>]*><\/script>/i;
const runtimePat = /<script[^>]+data-vendor="deck-runtime"[^>]+src="[^"]+"[^>]*><\/script>/i;

const needsRough = roughPat.test(html);
const needsGsap = gsapPat.test(html);
const needsRuntime = runtimePat.test(html);

if (!needsRough && !needsGsap && !needsRuntime && html.includes('data-vendor="roughjs"') && html.includes('data-vendor="gsap"')) {
  console.log(JSON.stringify({ file: targetPath, status: 'already_offline', sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1) }));
  process.exit(0);
}

if (needsRough) {
  const roughCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'rough.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  html = html.replace(roughPat, () => `<script data-vendor="roughjs">\n${roughCode}\n</script>`);
}
if (needsGsap) {
  const gsapCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'gsap.min.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  html = html.replace(gsapPat, () => `<script data-vendor="gsap">\n${gsapCode}\n</script>`);
}
if (needsRuntime) {
  const runtimeCode = fs.readFileSync(path.join(skillRoot, 'assets', 'vendor', 'deck-runtime.js'), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  html = html.replace(runtimePat, () => `<script data-vendor="deck-runtime">\n${runtimeCode}\n</script>`);
}

fs.writeFileSync(targetPath, html, 'utf8');
console.log(JSON.stringify({
  file: targetPath,
  status: 'inlined',
  inlined: { roughjs: needsRough, gsap: needsGsap, runtime: needsRuntime },
  sizeKB: +(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)
}, null, 2));
