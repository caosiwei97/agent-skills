#!/usr/bin/env node
/**
 * ez-deck 一键零污染环境自举脚本
 * 将缺失的 Playwright + 对应版本 Chromium、ffmpeg (imageio-ffmpeg 免 root 兜底) 与 edge-tts
 * 自动安装到独立缓存目录（默认 ~/.cache/ez-deck-runtime，不修改用户业务项目 package.json）。
 *
 * Usage:
 *   node scripts/setup-env.mjs [--dry-run] [--dir <path>] [--only playwright,chromium,ffmpeg,tts] [--playwright-from <package.json>] [--force]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { collectEnvReport, getDefaultRuntimeDir, whichCmd } from './env-detect.mjs';
import { resolveTtsProvider } from './tts-audio.mjs';

const VALID_COMPONENTS = new Set(['playwright', 'chromium', 'ffmpeg', 'tts']);

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    dir: null,
    only: null,
    playwrightFrom: null,
    force: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run' || a === '-n') opts.dryRun = true;
    else if (a === '--force') opts.force = true;
    else if (a === '--dir') opts.dir = argv[++i];
    else if (a.startsWith('--dir=')) opts.dir = a.slice('--dir='.length);
    else if (a === '--only') opts.only = argv[++i];
    else if (a.startsWith('--only=')) opts.only = a.slice('--only='.length);
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (a.startsWith('--playwright-from=')) opts.playwrightFrom = a.slice('--playwright-from='.length);
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node scripts/setup-env.mjs [--dry-run] [--dir <runtimeDir>] [--only playwright,chromium,ffmpeg,tts] [--playwright-from <package.json>] [--force]');
      process.exit(0);
    }
  }
  return opts;
}

function runStep(cmd, args, { cwd, env, timeout = 300000 } = {}) {
  execFileSync(cmd, args, {
    cwd,
    env: { ...process.env, ...(env || {}) },
    stdio: 'inherit',
    timeout
  });
}

function ensurePyVenv(runtimeDir) {
  const py = whichCmd('python3') || whichCmd('python');
  if (!py) throw new Error('Python 3 is required to install imageio-ffmpeg / edge-tts, but `python3` was not found in PATH.');
  const venvDir = path.join(runtimeDir, 'pyvenv');
  const venvPy = path.join(venvDir, process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python');
  if (!fs.existsSync(venvPy)) {
    fs.mkdirSync(runtimeDir, { recursive: true });
    runStep(py, ['-m', 'venv', venvDir], { timeout: 120000 });
  }
  return { venvDir, venvPy };
}

function isDirWritable(targetDir) {
  let probe = path.resolve(targetDir);
  while (!fs.existsSync(probe)) {
    const parent = path.dirname(probe);
    if (parent === probe) return false;
    probe = parent;
  }
  try {
    if (!fs.statSync(probe).isDirectory()) return false;
    if (process.platform === 'win32') {
      const sentinel = path.join(probe, `.ez-deck-write-probe-${process.pid}-${Date.now()}`);
      fs.writeFileSync(sentinel, '');
      fs.unlinkSync(sentinel);
      return true;
    }
    fs.accessSync(probe, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function resolvePlaywrightCli(runtimeDir, fromArg) {
  const binName = process.platform === 'win32' ? 'playwright.cmd' : 'playwright';
  const candidates = [];
  // 显式指定的 --playwright-from 与 PLAYWRIGHT_PACKAGE_JSON 优先，与 env-detect.mjs 保持同优先级
  for (const explicit of [fromArg, process.env.PLAYWRIGHT_PACKAGE_JSON]) {
    if (!explicit) continue;
    const base = fs.existsSync(explicit) && fs.statSync(explicit).isDirectory() ? explicit : path.dirname(path.resolve(explicit));
    candidates.push(path.join(base, 'node_modules', '.bin', binName));
  }
  candidates.push(path.join(runtimeDir, 'node_modules', '.bin', binName));
  // 扫描当前目录向上与常见全局 node_modules，优先使用与已装 playwright 同版本的 CLI，避免 npx 拉错版本
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    candidates.push(path.join(dir, 'node_modules', '.bin', binName));
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  const sysPw = whichCmd('playwright');
  if (sysPw) candidates.push(sysPw);
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return { cmd: c, argsPrefix: [] };
  }
  // 回退查全局包内置 cli.js（如 /usr/lib/node_modules/playwright/cli.js）
  const globalDirs = [
    ...(process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : []),
    path.join(runtimeDir, 'node_modules'),
    '/usr/lib/node_modules',
    '/usr/local/lib/node_modules',
    '/opt/homebrew/lib/node_modules'
  ].filter(Boolean);
  for (const gDir of globalDirs) {
    for (const pkg of ['playwright', 'playwright-core']) {
      const cliJs = path.join(gDir, pkg, 'cli.js');
      if (fs.existsSync(cliJs)) return { cmd: process.execPath, argsPrefix: [cliJs] };
    }
  }
  return null;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const explicitDir = Boolean(opts.dir);
  const runtimeDir = path.resolve(opts.dir || getDefaultRuntimeDir());
  process.env.EZ_DECK_RUNTIME_DIR = runtimeDir;

  let allow = null;
  if (opts.only) {
    const tokens = opts.only.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const invalid = tokens.filter((t) => !VALID_COMPONENTS.has(t));
    if (invalid.length > 0) {
      console.error(`Invalid --only component(s): ${invalid.join(', ')}. Allowed: ${Array.from(VALID_COMPONENTS).join(', ')}`);
      process.exit(1);
    }
    allow = new Set(tokens);
  }
  const want = (k) => (!allow || allow.has(k));

  const before = collectEnvReport({
    fromArg: opts.playwrightFrom,
    callerUrl: import.meta.url,
    resolveTtsFn: resolveTtsProvider
  });

  const needPlaywright = want('playwright') && (opts.force || !before.playwrightOk);
  // 若新装 playwright，随后必须复检对应版本的 Chromium（防历史缓存修订号错配）
  const needChromium = want('chromium') && (opts.force || !before.chromiumOk || needPlaywright);
  const needFfmpeg = want('ffmpeg') && (opts.force || !before.ffmpeg || !before.ffmpegHasX264);
  const needTts = want('tts') && (opts.force || before.ttsProvider === 'none' || before.ttsProvider === 'macos');

  const npmBin = whichCmd('npm');
  const pyBin = whichCmd('python3') || whichCmd('python');
  const brewBin = process.platform === 'darwin' ? whichCmd('brew') : null;
  const fallbackBrowsersDir = path.join(runtimeDir, 'ms-playwright');
  const candidateBrowsersDir = explicitDir
    ? fallbackBrowsersDir
    : (before.playwrightBrowsersPath || fallbackBrowsersDir);
  // 若系统预设 PLAYWRIGHT_BROWSERS_PATH 指向只读目录（常见于只读容器镜像），自动切回可写的 runtimeDir/ms-playwright
  const browsersDir = isDirWritable(candidateBrowsersDir) ? candidateBrowsersDir : fallbackBrowsersDir;
  const venvPyPath = path.join(runtimeDir, 'pyvenv', process.platform === 'win32' ? 'Scripts' : 'bin', process.platform === 'win32' ? 'python.exe' : 'python');
  const pwCliFound = resolvePlaywrightCli(runtimeDir, opts.playwrightFrom);
  const pwCliPreview = pwCliFound
    ? (pwCliFound.argsPrefix.length ? `"${pwCliFound.cmd}" "${pwCliFound.argsPrefix[0]}"` : `"${pwCliFound.cmd}"`)
    : `"${path.join(runtimeDir, 'node_modules', '.bin', process.platform === 'win32' ? 'playwright.cmd' : 'playwright')}"`;

  const plan = [];
  const errors = [];
  if (needPlaywright) {
    if (!npmBin) errors.push('`npm` is required to install Playwright, but was not found in PATH.');
    plan.push({
      component: 'playwright',
      targetDir: runtimeDir,
      command: `npm --prefix "${runtimeDir}" install --no-audit --no-fund playwright`
    });
  }
  if (needChromium) {
    plan.push({
      component: 'chromium',
      targetDir: browsersDir,
      command: `PLAYWRIGHT_BROWSERS_PATH="${browsersDir}" ${pwCliPreview} install chromium`
    });
  }
  if (needFfmpeg) {
    if (pyBin) {
      plan.push({
        component: 'ffmpeg',
        provider: 'imageio-ffmpeg',
        targetDir: path.join(runtimeDir, 'pyvenv'),
        command: `"${venvPyPath}" -m pip install --quiet imageio-ffmpeg`
      });
    } else if (brewBin) {
      plan.push({
        component: 'ffmpeg',
        provider: 'homebrew',
        command: 'brew install ffmpeg'
      });
    } else {
      const msg = 'Neither python3 nor brew was found; please install system ffmpeg manually.';
      errors.push(msg);
      plan.push({ component: 'ffmpeg', error: msg });
    }
  }
  if (needTts) {
    if (pyBin) {
      plan.push({
        component: 'tts',
        provider: 'edge-tts',
        targetDir: path.join(runtimeDir, 'pyvenv'),
        command: `"${venvPyPath}" -m pip install --quiet edge-tts`
      });
    } else {
      const msg = 'python3 not found; install edge-tts via pip/uv or set OPENAI_API_KEY.';
      errors.push(msg);
      plan.push({ component: 'tts', error: msg });
    }
  }

  const envHint = explicitDir ? `export EZ_DECK_RUNTIME_DIR="${runtimeDir}"` : null;

  if (opts.dryRun || plan.length === 0) {
    console.log(JSON.stringify({
      mode: opts.dryRun ? 'dry-run' : 'already-ready',
      runtimeDir,
      envHint,
      before,
      plannedSteps: plan,
      errors
    }, null, 2));
    process.exit(errors.length > 0 && !opts.dryRun ? 1 : 0);
  }

  fs.mkdirSync(runtimeDir, { recursive: true });
  const pkgPath = path.join(runtimeDir, 'package.json');
  if ((needPlaywright || needChromium) && !fs.existsSync(pkgPath)) {
    fs.writeFileSync(pkgPath, JSON.stringify({ name: 'ez-deck-runtime', private: true }, null, 2), 'utf8');
  }

  const results = [];
  const stepErrors = [];
  if (needPlaywright) {
    if (!npmBin) {
      const msg = '`npm` is required to install Playwright, but was not found in PATH.';
      stepErrors.push({ component: 'playwright', error: msg });
      results.push({ component: 'playwright', status: 'failed', error: msg });
    } else {
      console.error(`[ez-deck setup] Installing playwright into ${runtimeDir} ...`);
      try {
        runStep(npmBin, ['install', '--no-audit', '--no-fund', 'playwright'], { cwd: runtimeDir, timeout: 240000 });
        results.push({ component: 'playwright', status: 'installed' });
      } catch (e) {
        const msg = String(e && e.message || e);
        stepErrors.push({ component: 'playwright', error: msg });
        results.push({ component: 'playwright', status: 'failed', error: msg });
      }
    }
  }

  if (needChromium) {
    // 若刚才新装了 playwright，先复查是否已经匹配本地 Chromium，不匹配再拉取
    const mid = collectEnvReport({ fromArg: opts.playwrightFrom, callerUrl: import.meta.url, resolveTtsFn: resolveTtsProvider });
    if (opts.force || !mid.chromiumOk) {
      try {
        fs.mkdirSync(browsersDir, { recursive: true });
        const pwCli = resolvePlaywrightCli(runtimeDir, opts.playwrightFrom);
        const npxBin = whichCmd('npx');
        console.error(`[ez-deck setup] Installing Chromium into ${browsersDir} ...`);
        if (pwCli) {
          runStep(pwCli.cmd, [...pwCli.argsPrefix, 'install', 'chromium'], {
            cwd: runtimeDir,
            env: { PLAYWRIGHT_BROWSERS_PATH: browsersDir },
            timeout: 420000
          });
        } else if (npxBin) {
          runStep(npxBin, ['--yes', 'playwright', 'install', 'chromium'], {
            cwd: runtimeDir,
            env: { PLAYWRIGHT_BROWSERS_PATH: browsersDir },
            timeout: 420000
          });
        } else {
          throw new Error('Could not find playwright CLI or npx to install Chromium.');
        }
        process.env.PLAYWRIGHT_BROWSERS_PATH = browsersDir;
        results.push({ component: 'chromium', status: 'installed', path: browsersDir });
      } catch (e) {
        const msg = String(e && e.message || e);
        stepErrors.push({ component: 'chromium', error: msg });
        results.push({ component: 'chromium', status: 'failed', error: msg });
      }
    } else {
      results.push({ component: 'chromium', status: 'reused', path: mid.chromiumExecutable });
    }
  }

  const pyPkgs = [];
  if (needFfmpeg && pyBin) pyPkgs.push('imageio-ffmpeg');
  if (needTts && pyBin) pyPkgs.push('edge-tts');

  if (pyPkgs.length > 0) {
    console.error(`[ez-deck setup] Installing Python media tools (${pyPkgs.join(', ')}) into ${path.join(runtimeDir, 'pyvenv')} ...`);
    try {
      const { venvPy } = ensurePyVenv(runtimeDir);
      runStep(venvPy, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', ...pyPkgs], { timeout: 240000 });
      for (const p of pyPkgs) results.push({ component: p === 'imageio-ffmpeg' ? 'ffmpeg' : 'tts', provider: p, status: 'installed' });
    } catch (e) {
      const msg = String(e && e.message || e);
      stepErrors.push({ component: pyPkgs.join(','), error: msg });
      results.push({ component: pyPkgs.join(','), status: 'failed', error: msg });
    }
  } else if (needFfmpeg && brewBin) {
    console.error('[ez-deck setup] Installing ffmpeg via Homebrew ...');
    try {
      runStep(brewBin, ['install', 'ffmpeg'], { timeout: 300000 });
      results.push({ component: 'ffmpeg', provider: 'homebrew', status: 'installed' });
    } catch (e) {
      const msg = String(e && e.message || e);
      stepErrors.push({ component: 'ffmpeg', error: msg });
      results.push({ component: 'ffmpeg', status: 'failed', error: msg });
    }
  }
  if (needFfmpeg && !pyBin && !brewBin) {
    const msg = 'Neither python3 nor brew was found; please install system ffmpeg manually.';
    stepErrors.push({ component: 'ffmpeg', error: msg });
    results.push({ component: 'ffmpeg', status: 'failed', error: msg });
  }
  if (needTts && !pyBin) {
    const msg = 'python3 not found; install edge-tts via pip/uv or set OPENAI_API_KEY.';
    stepErrors.push({ component: 'tts', error: msg });
    results.push({ component: 'tts', status: 'failed', error: msg });
  }

  const after = collectEnvReport({
    fromArg: opts.playwrightFrom,
    callerUrl: import.meta.url,
    resolveTtsFn: resolveTtsProvider
  });

  console.log(JSON.stringify({
    mode: stepErrors.length > 0 ? 'partial-failure' : 'installed',
    runtimeDir,
    envHint,
    results,
    errors: stepErrors,
    after
  }, null, 2));
  if (stepErrors.length > 0) process.exit(1);
}

main();
