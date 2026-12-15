#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

export function whichCmd(cmd) {
  try {
    const out = execFileSync(process.platform === 'win32' ? 'where' : 'which', [cmd], {
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000
    }).toString().trim();
    return out.split(/\r?\n/)[0] || null;
  } catch {
    return null;
  }
}

/**
 * 独立于用户业务项目的 ez-deck 运行时缓存目录（用于 setup-env.mjs 自动装齐依赖）。
 * 优先尊重 EZ_DECK_RUNTIME_DIR；在容器持久化卷场景若 /session 可写且无自定义目录，亦支持扫描。
 */
export function getRuntimeCandidateDirs() {
  const home = os.homedir();
  const list = [
    process.env.EZ_DECK_RUNTIME_DIR || null,
    home ? path.join(home, '.cache', 'ez-deck-runtime') : null,
    '/session/ez-deck-runtime'
  ].filter(Boolean);
  return Array.from(new Set(list));
}

export function getDefaultRuntimeDir() {
  if (process.env.EZ_DECK_RUNTIME_DIR) return path.resolve(process.env.EZ_DECK_RUNTIME_DIR);
  const home = os.homedir();
  if (home) return path.join(home, '.cache', 'ez-deck-runtime');
  return path.join(os.tmpdir(), 'ez-deck-runtime');
}

function getPlatformChromiumRelPaths() {
  if (process.platform === 'darwin') {
    return [
      ['chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'],
      ['chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'],
      ['chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
      ['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'],
      ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell'],
      ['chrome-headless-shell-mac-x64', 'chrome-headless-shell']
    ];
  }
  if (process.platform === 'win32') {
    return [
      ['chrome-win64', 'chrome.exe'],
      ['chrome-win', 'chrome.exe'],
      ['chrome-headless-shell-win64', 'chrome-headless-shell.exe'],
      ['chrome-headless-shell-win32', 'chrome-headless-shell.exe']
    ];
  }
  return [
    ['chrome-linux64', 'chrome'],
    ['chrome-linux', 'chrome'],
    ['chrome-headless-shell-linux64', 'chrome-headless-shell'],
    ['chrome-headless-shell-linux-arm64', 'chrome-headless-shell'],
    ['chrome-linux', 'headless_shell']
  ];
}

function isExecutableFile(filePath) {
  try {
    if (!fs.statSync(filePath).isFile()) return false;
    if (process.platform !== 'win32') fs.accessSync(filePath, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function extractChromiumRevision(exePath) {
  if (!exePath) return null;
  const m = String(exePath).match(/chromium(?:_headless_shell)?-(\d+)/i);
  return m ? m[1] : null;
}

function findChromiumBinaryInDir(dir, expectedRev = null) {
  if (!dir || !fs.existsSync(dir)) return null;
  try {
    const entries = fs.readdirSync(dir).sort().reverse();
    const relPaths = getPlatformChromiumRelPaths();
    for (const e of entries) {
      const m = e.match(/^(chromium|chromium_headless_shell)-(\d+)$/i);
      if (!m) continue;
      if (expectedRev && m[2] !== String(expectedRev)) continue;
      const base = path.join(dir, e);
      for (const rel of relPaths) {
        const candidate = path.join(base, ...rel);
        if (isExecutableFile(candidate)) return candidate;
      }
    }
  } catch {}
  return null;
}

function hasChromiumBinary(dir, expectedRev = null) {
  return Boolean(findChromiumBinaryInDir(dir, expectedRev));
}

/**
 * 自动发现常见系统与容器内的 Playwright 浏览器缓存目录（无任何平台/内网硬编码）。
 * 如调用方尚未设置 PLAYWRIGHT_BROWSERS_PATH，会自动写入 process.env 供后续 launch 使用。
 */
export function resolvePlaywrightBrowsersPath() {
  const existing = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (existing && hasChromiumBinary(existing)) return existing;

  const home = os.homedir();
  const candidates = [
    ...getRuntimeCandidateDirs().map((d) => path.join(d, 'ms-playwright')),
    home ? path.join(home, '.cache', 'ms-playwright') : null,
    home ? path.join(home, 'Library', 'Caches', 'ms-playwright') : null,
    '/ms-playwright',
    '/root/.cache/ms-playwright',
    '/opt/ms-playwright',
    '/usr/local/share/ms-playwright'
  ].filter(Boolean);

  // 通用扫描 /opt/*/ms-playwright（常见于各类预装浏览器容器镜像）
  try {
    if (fs.existsSync('/opt')) {
      for (const entry of fs.readdirSync('/opt')) {
        const sub = path.join('/opt', entry, 'ms-playwright');
        if (!candidates.includes(sub)) candidates.push(sub);
      }
    }
  } catch {}

  for (const dir of candidates) {
    if (hasChromiumBinary(dir)) {
      process.env.PLAYWRIGHT_BROWSERS_PATH = dir;
      return dir;
    }
  }
  return existing || null;
}

export function loadPlaywright(fromArg, callerUrl = import.meta.url, { exitOnFail = true } = {}) {
  resolvePlaywrightBrowsersPath();
  const pkgNames = ['playwright', 'playwright-core'];
  const candidates = [
    fromArg,
    process.env.PLAYWRIGHT_PACKAGE_JSON,
    ...getRuntimeCandidateDirs().map((d) => path.join(d, 'package.json'))
  ].filter(Boolean);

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
      if (!fs.existsSync(target)) continue;
      const req = createRequire(target);
      for (const pkg of pkgNames) {
        try { return req(pkg); } catch {}
      }
    } catch {}
  }

  const selfReq = createRequire(callerUrl);
  for (const pkg of pkgNames) {
    try { return selfReq(pkg); } catch {}
  }

  const globalDirs = [
    ...(process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : []),
    ...getRuntimeCandidateDirs().map((d) => path.join(d, 'node_modules')),
    '/usr/lib/node_modules',
    '/usr/local/lib/node_modules',
    '/opt/homebrew/lib/node_modules'
  ].filter(Boolean);
  for (const gDir of globalDirs) {
    for (const pkg of pkgNames) {
      const pkgDir = path.join(gDir, pkg);
      if (!fs.existsSync(pkgDir)) continue;
      try { return selfReq(pkgDir); } catch {}
    }
  }

  const msg = 'Could not resolve "playwright" or "playwright-core". Run `node scripts/setup-env.mjs` to auto-install into ~/.cache/ez-deck-runtime, or pass --playwright-from /path/to/package.json.';
  if (!exitOnFail) throw new Error(msg);
  console.error(msg);
  process.exit(2);
}

function probeFfmpegCapabilities(bin) {
  if (!bin) return { ok: false, hasX264: false, hasAac: false };
  try {
    const out = execFileSync(bin, ['-hide_banner', '-encoders'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 4000
    }).toString();
    return {
      ok: true,
      hasX264: /\blibx264\b/.test(out),
      hasAac: /\baac\b/.test(out)
    };
  } catch {
    return { ok: false, hasX264: false, hasAac: false };
  }
}

function detectImageioFfmpeg() {
  const venvBinDir = process.platform === 'win32' ? 'Scripts' : 'bin';
  const pyExe = process.platform === 'win32' ? 'python.exe' : 'python';
  const pyCandidates = [
    ...getRuntimeCandidateDirs().map((d) => path.join(d, 'pyvenv', venvBinDir, pyExe)),
    whichCmd('python3'),
    whichCmd('python')
  ].filter((p) => p && fs.existsSync(p));

  for (const py of pyCandidates) {
    try {
      const out = execFileSync(py, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], {
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 4000
      }).toString().trim();
      if (out && fs.existsSync(out)) return out;
    } catch {}
  }
  return null;
}

export function detectFfmpeg() {
  const ffprobe = process.env.FFPROBE_PATH || whichCmd('ffprobe');
  const explicit = process.env.FFMPEG_PATH || null;
  if (explicit && fs.existsSync(explicit)) {
    return { ffmpeg: explicit, ffprobe, source: 'env' };
  }
  const sysFfmpeg = whichCmd('ffmpeg');
  if (sysFfmpeg) {
    const caps = probeFfmpegCapabilities(sysFfmpeg);
    if (caps.ok && caps.hasX264) {
      return { ffmpeg: sysFfmpeg, ffprobe, source: 'system' };
    }
    const imgFf = detectImageioFfmpeg();
    if (imgFf) {
      return { ffmpeg: imgFf, ffprobe, source: 'imageio-ffmpeg' };
    }
    if (caps.ok) {
      return { ffmpeg: sysFfmpeg, ffprobe, source: 'system-no-x264' };
    }
  }
  const imgFf = detectImageioFfmpeg();
  if (imgFf) {
    return { ffmpeg: imgFf, ffprobe, source: 'imageio-ffmpeg' };
  }
  return { ffmpeg: null, ffprobe, source: 'none' };
}

export function collectEnvReport({ fromArg = null, callerUrl = import.meta.url, resolveTtsFn = null } = {}) {
  let browsersPath = resolvePlaywrightBrowsersPath();
  let playwrightOk = false;
  let chromiumExecutable = null;
  let playwrightError = null;
  try {
    const pw = loadPlaywright(fromArg, callerUrl, { exitOnFail: false });
    playwrightOk = Boolean(pw && pw.chromium);
    if (playwrightOk && typeof pw.chromium.executablePath === 'function') {
      const exe = pw.chromium.executablePath();
      const expectedRev = extractChromiumRevision(exe);
      if (exe && isExecutableFile(exe)) {
        chromiumExecutable = exe;
      } else {
        // Playwright 1.49+ 常见容器镜像仅预装 chromium-headless-shell（headless: true 可直接启动）
        try {
          const shellExe = pw.chromium.executablePath({ channel: 'chromium-headless-shell' });
          if (shellExe && isExecutableFile(shellExe)) chromiumExecutable = shellExe;
        } catch {}
        if (!chromiumExecutable) {
          const searchDirs = Array.from(new Set([
            browsersPath,
            ...getRuntimeCandidateDirs().map((d) => path.join(d, 'ms-playwright'))
          ].filter(Boolean)));
          for (const dir of searchDirs) {
            const matched = findChromiumBinaryInDir(dir, expectedRev);
            if (matched) {
              chromiumExecutable = matched;
              if (dir !== browsersPath) {
                browsersPath = dir;
                process.env.PLAYWRIGHT_BROWSERS_PATH = dir;
              }
              break;
            }
          }
        }
      }
    }
  } catch (e) {
    playwrightError = String(e && e.message || e);
  }
  const chromiumOk = playwrightOk
    ? Boolean(chromiumExecutable)
    : Boolean(browsersPath && hasChromiumBinary(browsersPath));

  const ff = detectFfmpeg();
  const ffCaps = ff.ffmpeg ? probeFfmpegCapabilities(ff.ffmpeg) : { ok: false, hasX264: false, hasAac: false };
  let tts = null;
  if (typeof resolveTtsFn === 'function') {
    try { tts = resolveTtsFn('auto'); } catch (e) { tts = { provider: 'none', error: String(e.message || e) }; }
  }
  let cjkFonts = [];
  const fcList = whichCmd('fc-list');
  if (fcList) {
    try {
      const out = execFileSync(fcList, [':lang=zh', 'family'], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 3000 }).toString();
      cjkFonts = Array.from(new Set(out.split(/\r?\n/).map((l) => l.split(',')[0].trim()).filter(Boolean))).slice(0, 12);
    } catch {}
  }

  const missingQaDeps = [];
  if (!playwrightOk) missingQaDeps.push('playwright');
  if (!chromiumOk) missingQaDeps.push('chromium');
  const missingVideoDeps = [];
  if (!ff.ffmpeg || !ffCaps.hasX264) missingVideoDeps.push('ffmpeg');
  if (tts && tts.provider === 'none') missingVideoDeps.push('tts');
  const missingDeps = [...missingQaDeps, ...missingVideoDeps];

  return {
    node: process.version,
    platform: process.platform,
    runtimeDir: getDefaultRuntimeDir(),
    playwrightOk,
    chromiumOk,
    chromiumExecutable,
    playwrightError,
    playwrightBrowsersPath: browsersPath,
    ffmpeg: ff.ffmpeg,
    ffmpegSource: ff.source,
    ffmpegHasX264: ffCaps.hasX264,
    ffmpegHasAac: ffCaps.hasAac,
    ffprobe: ff.ffprobe,
    ttsProvider: tts ? tts.provider : null,
    ttsFallbackReason: tts && tts.fallbackReason ? tts.fallbackReason : null,
    cjkFonts,
    missingQaDeps,
    missingVideoDeps,
    missingDeps,
    readyForQa: Boolean(playwrightOk && chromiumOk),
    readyForVideo: Boolean(playwrightOk && chromiumOk && ff.ffmpeg && ffCaps.hasX264),
    setupQaCommand: missingQaDeps.length ? 'node scripts/setup-env.mjs --only playwright,chromium' : null,
    setupVideoCommand: missingDeps.length ? 'node scripts/setup-env.mjs' : null,
    setupCommand: missingDeps.length ? 'node scripts/setup-env.mjs' : null
  };
}
