#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { collectEnvReport, loadPlaywright } from './env-detect.mjs';
import {
  DEFAULT_PACE_RATE,
  buildFullSrt,
  detectFfmpeg,
  muxVideoWithAudio,
  resolveTtsProvider,
  resolveVoice,
  synthesizeSegments
} from './tts-audio.mjs';

const PACE_PROFILES = {
  slow:   { baseMs: 2200, slideCps: 12, itemCps: 9.5,  minSlideMs: 3000, maxSlideMs: 15000, minItemMs: 3500, maxItemMs: 17000, stepPauseMs: 280, slidePauseMs: 500, leadInMs: 150, postAnimFloorMs: 300, cueTailPadMs: 150 },
  normal: { baseMs: 1450, slideCps: 17, itemCps: 13.5, minSlideMs: 2300, maxSlideMs: 11500, minItemMs: 2800, maxItemMs: 13500, stepPauseMs: 160, slidePauseMs: 320, leadInMs: 110, postAnimFloorMs: 220, cueTailPadMs: 110 },
  fast:   { baseMs: 950,  slideCps: 24, itemCps: 19,   minSlideMs: 1600, maxSlideMs: 8000,  minItemMs: 2000, maxItemMs: 9500,  stepPauseMs: 85,  slidePauseMs: 175, leadInMs: 65,  postAnimFloorMs: 130, cueTailPadMs: 60 }
};

function parseArgs(argv) {
  const opts = {
    positional: [],
    checkEnv: false,
    speed: null,
    pace: 'normal',
    chrome: null,
    theme: null,
    qaMode: 'all',
    tts: 'auto',
    voice: null,
    ttsRate: null,
    ttsBaseUrl: null,
    ttsModel: null,
    bgm: null,
    bgmVolume: null,
    bgmDucking: true,
    narrationFile: null,
    dumpNarration: null,
    dumpNarrationOnly: null,
    readCps: null,
    minDwell: null,
    maxDwell: null,
    autoWait: null,
    stepWait: null,
    tailWait: null,
    subtitles: null,
    subtitleMode: 'synced',
    exportSrt: null,
    resolution: '1080p',
    fps: 25,
    captureMode: 'auto',
    playwrightFrom: null
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check-env') opts.checkEnv = true;
    else if (a === '--speed') opts.speed = parseFloat(argv[++i]);
    else if (a.startsWith('--speed=')) opts.speed = parseFloat(a.slice('--speed='.length));
    else if (a === '--pace') opts.pace = argv[++i];
    else if (a.startsWith('--pace=')) opts.pace = a.slice('--pace='.length);
    else if (a === '--chrome') opts.chrome = argv[++i];
    else if (a.startsWith('--chrome=')) opts.chrome = a.slice('--chrome='.length);
    else if (a === '--theme') opts.theme = argv[++i];
    else if (a.startsWith('--theme=')) opts.theme = a.slice('--theme='.length);
    else if (a === '--qa-mode') opts.qaMode = argv[++i];
    else if (a.startsWith('--qa-mode=')) opts.qaMode = a.slice('--qa-mode='.length);
    else if (a === '--qa-steps') opts.qaMode = argv[++i];
    else if (a.startsWith('--qa-steps=')) opts.qaMode = a.slice('--qa-steps='.length);
    else if (a === '--tts') opts.tts = argv[++i];
    else if (a.startsWith('--tts=')) opts.tts = a.slice('--tts='.length);
    else if (a === '--voice') opts.voice = argv[++i];
    else if (a.startsWith('--voice=')) opts.voice = a.slice('--voice='.length);
    else if (a === '--tts-rate') opts.ttsRate = argv[++i];
    else if (a.startsWith('--tts-rate=')) opts.ttsRate = a.slice('--tts-rate='.length);
    else if (a === '--tts-base-url') opts.ttsBaseUrl = argv[++i];
    else if (a === '--tts-model') opts.ttsModel = argv[++i];
    else if (a === '--bgm') opts.bgm = argv[++i];
    else if (a.startsWith('--bgm=')) opts.bgm = a.slice('--bgm='.length);
    else if (a === '--bgm-volume') opts.bgmVolume = parseFloat(argv[++i]);
    else if (a.startsWith('--bgm-volume=')) opts.bgmVolume = parseFloat(a.slice('--bgm-volume='.length));
    else if (a === '--no-bgm-ducking') opts.bgmDucking = false;
    else if (a === '--narration-file') opts.narrationFile = argv[++i];
    else if (a === '--dump-narration') opts.dumpNarration = argv[++i];
    else if (a.startsWith('--dump-narration=')) opts.dumpNarration = a.slice('--dump-narration='.length);
    else if (a === '--dump-narration-only') {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) { opts.dumpNarrationOnly = argv[++i]; }
      else { opts.dumpNarrationOnly = '-'; }
    }
    else if (a.startsWith('--dump-narration-only=')) opts.dumpNarrationOnly = a.slice('--dump-narration-only='.length) || '-';
    else if (a === '--read-cps') opts.readCps = parseFloat(argv[++i]);
    else if (a.startsWith('--read-cps=')) opts.readCps = parseFloat(a.slice('--read-cps='.length));
    else if (a === '--min-dwell') opts.minDwell = parseInt(argv[++i], 10);
    else if (a === '--max-dwell') opts.maxDwell = parseInt(argv[++i], 10);
    else if (a === '--auto-wait') opts.autoWait = parseInt(argv[++i], 10);
    else if (a === '--step-wait') opts.stepWait = parseInt(argv[++i], 10);
    else if (a === '--tail-wait') opts.tailWait = parseInt(argv[++i], 10);
    else if (a === '--subtitles') opts.subtitles = argv[++i];
    else if (a.startsWith('--subtitles=')) opts.subtitles = a.slice('--subtitles='.length);
    else if (a === '--subtitle-mode') opts.subtitleMode = argv[++i];
    else if (a.startsWith('--subtitle-mode=')) opts.subtitleMode = a.slice('--subtitle-mode='.length);
    else if (a === '--export-srt') opts.exportSrt = argv[++i];
    else if (a.startsWith('--export-srt=')) opts.exportSrt = a.slice('--export-srt='.length);
    else if (a === '--resolution') opts.resolution = argv[++i];
    else if (a.startsWith('--resolution=')) opts.resolution = a.slice('--resolution='.length);
    else if (a === '--fps') opts.fps = parseInt(argv[++i], 10);
    else if (a.startsWith('--fps=')) opts.fps = parseInt(a.slice('--fps='.length), 10);
    else if (a === '--capture-mode') opts.captureMode = argv[++i];
    else if (a.startsWith('--capture-mode=')) opts.captureMode = a.slice('--capture-mode='.length);
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
if (opts.checkEnv) {
  console.log(JSON.stringify(collectEnvReport({
    fromArg: opts.playwrightFrom,
    callerUrl: import.meta.url,
    resolveTtsFn: resolveTtsProvider
  }), null, 2));
  process.exit(0);
}

const [htmlArg, outArg] = opts.positional;
const isDumpOnly = Boolean(opts.dumpNarrationOnly);
if (!htmlArg || (!outArg && !isDumpOnly)) {
  console.error('Usage: node record-deck-video.mjs <deck.html> <output.mp4|output.webm> [--check-env] [--dump-narration-only [out.json]] [--resolution 1080p|720p] [--fps 25|30] [--capture-mode auto|cdp-png|record-video] [--chrome full|minimal|none] [--theme default|noir|ink|mint|swiss|slate] [--tts auto|edge|openai|macos|none] [--voice yunxi|xiaoxiao|yunjian|<id>] [--tts-rate +0%] [--bgm auto|minimal|upbeat|ambient|<music.mp3>] [--bgm-volume 0.22] [--speed 0.5..2] [--pace slow|normal|fast] [--qa-mode all|skip|<N>] [--subtitles on|off] [--subtitle-mode synced|static|off] [--export-srt <out.srt>] [--narration-file <script.json>] [--dump-narration <out.json>] [--playwright-from <package.json>]');
  process.exit(1);
}

function resolveResolution(resArg) {
  const s = String(resArg || '1080p').toLowerCase().trim();
  if (s === '720p' || s === 'hd' || s === '1280x720') return { width: 1280, height: 720, label: '1280x720' };
  if (s === '1080p' || s === 'fhd' || s === '1920x1080') return { width: 1920, height: 1080, label: '1920x1080' };
  const m = s.match(/^(\d{3,4})x(\d{3,4})$/);
  if (m) {
    const w = Math.max(640, Math.min(3840, parseInt(m[1], 10) & ~1));
    const h = Math.max(360, Math.min(2160, parseInt(m[2], 10) & ~1));
    return { width: w, height: h, label: `${w}x${h}` };
  }
  return { width: 1920, height: 1080, label: '1920x1080' };
}
const recRes = resolveResolution(opts.resolution);
const recW = recRes.width;
const recH = recRes.height;
const uiScale = recW / 1280;
const recFps = Number.isFinite(opts.fps) && opts.fps >= 15 && opts.fps <= 60 ? opts.fps : 25;

const pace = PACE_PROFILES[opts.pace] ? opts.pace : 'normal';
const prof = PACE_PROFILES[pace];
let qaMode = 'all';
if (opts.qaMode === 'skip' || opts.qaMode === 'none' || opts.qaMode === '0') qaMode = 'skip';
else if (opts.qaMode === 'all') qaMode = 'all';
else {
  const n = parseInt(opts.qaMode, 10);
  qaMode = Number.isFinite(n) && n > 0 ? n : 'all';
}

const htmlPath = path.resolve(htmlArg);
const outPath = outArg ? path.resolve(outArg) : path.join(os.tmpdir(), 'unused-dump-only.mp4');
const rawHtml = fs.readFileSync(htmlPath, 'utf8');
const hasExternalRuntime = /<script[^>]+data-vendor="deck-runtime"[^>]+src=/i.test(rawHtml);
const isOfflineInlined = rawHtml.includes('data-vendor="roughjs"') && rawHtml.includes('data-vendor="gsap"') && !hasExternalRuntime;

const narrationOverrides = opts.narrationFile ? JSON.parse(fs.readFileSync(path.resolve(opts.narrationFile), 'utf8')) : {};
const { ffmpeg: ffmpegPath, ffprobe: ffprobePath } = detectFfmpeg();
const warnings = [];

let ttsInfo = isDumpOnly ? { provider: 'none', runner: null } : resolveTtsProvider(opts.tts);
let audioFallback = null;
const explicitAudioReq = opts.tts !== 'auto' && opts.tts !== 'none' && opts.tts !== 'off' && opts.tts !== 'false';

if (!isDumpOnly && ttsInfo.provider !== 'none' && !ffmpegPath) {
  const msg = 'ffmpeg not found in PATH or imageio-ffmpeg; install ffmpeg (`brew install ffmpeg` / `apt install ffmpeg` / `pip install imageio-ffmpeg`) to enable narrated video muxing.';
  if (explicitAudioReq || opts.bgm || outPath.toLowerCase().endsWith('.mp4')) {
    console.error(msg);
    process.exit(3);
  }
  ttsInfo = { provider: 'none', runner: null };
  audioFallback = msg;
}
if (ttsInfo.fallbackReason) audioFallback = ttsInfo.fallbackReason;

const voice = ttsInfo.provider !== 'none' ? resolveVoice(opts.voice, ttsInfo.provider) : null;
const ttsRate = opts.ttsRate || DEFAULT_PACE_RATE[pace] || '+0%';
const rateMatch = String(ttsRate).match(/^\+(\d+)%$/);
if (rateMatch && parseInt(rateMatch[1], 10) > 20) {
  warnings.push(`ttsRate "${ttsRate}" exceeds +20%, which may sound rushed; prefer concise copy or pace="fast" (+12%).`);
}

const queryParams = new URLSearchParams();
if (opts.subtitles === 'off' || opts.subtitles === 'on') queryParams.set('subtitles', opts.subtitles);
if (Number.isFinite(opts.speed) && opts.speed > 0) queryParams.set('speed', String(opts.speed));
if (opts.chrome === 'none' || opts.chrome === 'minimal' || opts.chrome === 'full') queryParams.set('chrome', opts.chrome);
if (opts.theme) queryParams.set('theme', opts.theme);
queryParams.set('pace', pace);
const qStr = queryParams.toString();
const fileUrlObj = pathToFileURL(htmlPath);
if (qStr) fileUrlObj.search = qStr;
const fileUrl = fileUrlObj.href;

const STAGE_LOCK_CSS = `
  html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: var(--paper, #f8fafc) !important; }
  .deck-root { padding: 0 !important; max-width: none !important; margin: 0 !important; }
  .stage-frame { width: ${recW}px !important; height: ${recH}px !important; border-radius: 0 !important; box-shadow: none !important; border: none !important; }
  .deck-bar, .notes-bar, .mobile-sub-bar, .hint-interactive { display: none !important; }
  /* 仅兼容旧版位于 .stage-frame 下的 .sub-capsule；新版位于 .stage-canvas 内已随画布等比缩放 */
  .stage-frame > .sub-capsule {
    bottom: ${Math.round(40 * uiScale)}px !important;
    max-width: ${Math.round(820 * uiScale)}px !important;
    padding: ${Math.round(4 * uiScale)}px ${Math.round(14 * uiScale)}px !important;
    border-radius: ${Math.round(7 * uiScale)}px !important;
    font-size: ${+(13.5 * uiScale).toFixed(1)}px !important;
  }
  .sub-capsule:not(.has-text) { opacity: 0 !important; visibility: hidden !important; padding: 0 !important; }
`;

const SYNCED_SUB_CSS = `
  #subCapsule { display: none !important; }
  #ezSyncedSub {
    position: absolute; left: 50%; bottom: ${Math.round(40 * uiScale)}px; transform: translateX(-50%);
    z-index: 44; max-width: ${Math.round(820 * uiScale)}px; padding: ${Math.round(4 * uiScale)}px ${Math.round(14 * uiScale)}px; border-radius: ${Math.round(7 * uiScale)}px;
    background: rgba(24, 24, 28, 0.82); color: #faf8f5;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif;
    font-size: ${+(13.5 * uiScale).toFixed(1)}px; font-weight: 500; letter-spacing: 0.015em; line-height: 1.36;
    text-align: center; box-shadow: 0 ${Math.round(4 * uiScale)}px ${Math.round(14 * uiScale)}px rgba(15, 23, 42, 0.20);
    pointer-events: none; opacity: 0; visibility: hidden; white-space: normal;
  }
  .deck-root.chrome-none #ezSyncedSub { bottom: ${Math.round(16 * uiScale)}px; }
  #ezSyncedSub.has-text { opacity: 1; visibility: visible; }
`;

async function startCdpPngCapture(context, page, { ffmpegBin, outFile, fps, isMp4, isFastMotion = false }) {
  const cdp = await context.newCDPSession(page);
  const tuneArgs = isFastMotion ? [] : ['-tune', 'stillimage'];
  const vArgs = isMp4
    ? ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'fast', ...tuneArgs, '-movflags', '+faststart']
    : ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '4', '-crf', '18', '-b:v', '4000k'];
  const ff = spawn(ffmpegBin, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'image2pipe', '-vcodec', 'png', '-r', String(fps), '-i', 'pipe:0',
    ...vArgs,
    outFile
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffStderr = '';
  ff.stderr.on('data', (chunk) => { ffStderr += chunk.toString(); });
  let stdinErr = null;
  ff.stdin.on('error', (err) => { stdinErr = err; });
  const exitPromise = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => resolve(code));
  });

  let latestPng = await page.screenshot({ type: 'png' });
  let stopped = false;
  let pumpBusy = false;
  let framesWritten = 0;

  cdp.on('Page.screencastFrame', async (ev) => {
    if (!stopped && ev && ev.data) {
      latestPng = Buffer.from(ev.data, 'base64');
    }
    try { await cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });

  const originMs = Date.now();
  const writeFrame = (buf) => new Promise((resolve) => {
    if (stdinErr || ff.stdin.destroyed) return resolve();
    if (!ff.stdin.write(buf)) ff.stdin.once('drain', resolve);
    else resolve();
  });

  const pump = async (flushAll = false) => {
    if (pumpBusy || stdinErr) return;
    pumpBusy = true;
    try {
      const targetFrames = Math.floor((Date.now() - originMs) * fps / 1000) + 1;
      const limit = flushAll ? Math.max(0, targetFrames - framesWritten) : Math.min(12, Math.max(0, targetFrames - framesWritten));
      for (let i = 0; i < limit; i++) {
        if (stdinErr) break;
        await writeFrame(latestPng);
        framesWritten++;
      }
    } finally {
      pumpBusy = false;
    }
  };

  await pump(false);
  const timer = setInterval(() => { if (!stopped) pump(false); }, 20);

  return {
    originMs,
    getFramesWritten: () => framesWritten,
    stop: async () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      while (pumpBusy) await new Promise((r) => setTimeout(r, 10));
      await pump(true);
      try { await cdp.send('Page.stopScreencast'); } catch {}
      try { await cdp.detach(); } catch {}
      if (!ff.stdin.destroyed) ff.stdin.end();
      const code = await exitPromise;
      if (code !== 0) {
        throw new Error(`CDP PNG ffmpeg capture failed (code ${code}): ${ffStderr.trim()}`);
      }
    },
    abort: () => {
      stopped = true;
      clearInterval(timer);
      try { ff.kill('SIGKILL'); } catch {}
    }
  };
}

async function getInteractiveInfo(page) {
  return await page.evaluate(() => {
    if (window.__API__ && typeof window.__API__.getInteractiveItems === 'function') {
      return window.__API__.getInteractiveItems();
    }
    const slide = document.querySelector('.slide.active');
    if (!slide) return { count: 0, activeIndex: -1, kind: 'none' };
    const custom = slide.querySelectorAll('[data-deck-item]');
    if (custom.length > 0) return { count: custom.length, activeIndex: 0, kind: 'deck-item' };
    const qas = slide.querySelectorAll('#qaGrid .qa-btn, .qa-grid .qa-btn');
    if (qas.length > 0) return { count: qas.length, activeIndex: 0, kind: 'qa' };
    return { count: 0, activeIndex: -1, kind: 'none' };
  });
}

async function selectInteractive(page, index) {
  await page.evaluate((idx) => {
    if (window.__API__ && typeof window.__API__.selectInteractiveItem === 'function') {
      window.__API__.selectInteractiveItem(idx);
      return;
    }
    const slide = document.querySelector('.slide.active');
    if (!slide) return;
    const custom = slide.querySelectorAll('[data-deck-item]');
    if (custom.length > idx) { custom[idx].click(); return; }
    if (window.__API__ && typeof window.__API__.showQa === 'function') {
      window.__API__.showQa(idx);
      return;
    }
    const qas = slide.querySelectorAll('#qaGrid .qa-btn, .qa-grid .qa-btn');
    if (qas.length > idx) qas[idx].click();
  }, index);
}

async function extractNarration(page, opt) {
  return await page.evaluate((nOpt) => {
    if (window.__API__ && typeof window.__API__.getNarrationText === 'function') {
      return window.__API__.getNarrationText(nOpt);
    }
    // 兼容不含 getNarrationText 的旧版 Deck
    const clean = (s) => String(s || '')
      .replace(/\s+/g, ' ')
      .replace(/\s*[|｜·•]\s*/g, '，')
      .replace(/\s*→\s*/g, '到')
      .replace(/[✓✔✕✖✗▶⏸⏹✎⛶«»]/g, '')
      .replace(/，{2,}/g, '，')
      .replace(/^[，。、\s]+|[，、\s]+$/g, '')
      .trim();

    const slide = document.querySelector('.slide.active') || document.querySelectorAll('.slide')[0];
    if (!slide) return { text: '', source: 'none' };
    if (nOpt.interactiveItemOnly) {
      const panel = slide.querySelector('[data-deck-item-panel].is-active, [data-deck-item-panel]:not([hidden]), .qa-ans');
      const activeBtn = slide.querySelector('[data-deck-item].is-active, .qa-btn.is-active');
      const qTitle = (panel?.querySelector('#qaQ, strong, h3')?.textContent || activeBtn?.querySelector('.qa-qtxt')?.textContent || activeBtn?.textContent || '').trim();
      const body = (panel?.querySelector('#qaA, p')?.textContent || panel?.textContent || '').trim();
      const sep = /[。？！?!.]$/.test(qTitle) ? ' ' : '。';
      const combined = qTitle && body && !body.includes(qTitle) ? `${qTitle}${sep}${body}` : (body || qTitle);
      return { text: clean(combined), source: 'legacy-item' };
    }
    const subEl = document.getElementById('subCapsule');
    const subText = (subEl && subEl.classList.contains('has-text')) ? (subEl.textContent || '').trim() : '';
    if (subText && subText !== (nOpt.prevSubText || '')) {
      return { text: clean(subText), source: 'legacy-subtitle', rawSubText: subText };
    }
    if ((nOpt.step || 1) === 1) {
      const note = (slide.getAttribute('data-note') || '').trim();
      if (note) return { text: clean(note), source: 'legacy-note', rawSubText: subText };
    }
    const heads = Array.from(slide.querySelectorAll('h1, h2, .s-sub')).map((el) => (el.textContent || '').trim()).filter(Boolean);
    return { text: clean(heads.join('。')), source: 'legacy-heading', rawSubText: subText };
  }, opt);
}

async function waitForActiveAnimations(page, speed) {
  const maxWaitMs = Math.min(35000, Math.ceil(18000 / Math.max(0.25, speed || 1)));
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    const rem = await page.evaluate((spd) => {
      if (window.__API__ && typeof window.__API__.getActiveAnimationRemainingMs === 'function') {
        return window.__API__.getActiveAnimationRemainingMs();
      }
      if (window.gsap && window.gsap.globalTimeline) {
        const calcFinite = (anim, parentScale) => {
          if (!anim) return 0;
          try {
            if (typeof anim.repeat === 'function' && anim.repeat() === -1) return 0;
            if (typeof anim.paused === 'function' && anim.paused()) return 0;
            const pScale = (parentScale && parentScale > 0) ? parentScale : 1;
            const rawTs = typeof anim.timeScale === 'function' ? anim.timeScale() : 1;
            const isRev = rawTs < 0 || (typeof anim.reversed === 'function' && anim.reversed());
            const effScale = pScale * (Math.abs(rawTs) || 1);
            const d = typeof anim.totalDuration === 'function' ? anim.totalDuration() : 0;
            if (!Number.isFinite(d) || d > 60) {
              if (typeof anim.getChildren === 'function') {
                const curT = typeof anim.time === 'function' ? anim.time() : 0;
                let childMax = 0;
                anim.getChildren(false, true, true).forEach((c) => {
                  if (!c || (typeof c.repeat === 'function' && c.repeat() === -1)) return;
                  if (typeof c.paused === 'function' && c.paused()) return;
                  const st = typeof c.startTime === 'function' ? c.startTime() : 0;
                  const delaySec = isRev ? 0 : Math.max(0, st - curT);
                  const cTd = typeof c.totalDuration === 'function' ? c.totalDuration() : 0;
                  const cFinite = Number.isFinite(cTd) && cTd <= 60;
                  const innerRem = calcFinite(c, effScale);
                  const cr = (innerRem > 0 || (cFinite && delaySec > 0)) ? (delaySec / effScale * 1000 + innerRem) : 0;
                  if (cr > childMax) childMax = cr;
                });
                return childMax;
              }
              return 0;
            }
            const tt = typeof anim.totalTime === 'function' ? anim.totalTime() : 0;
            if (isRev) {
              if (!anim.isActive() && tt <= 0.001) return 0;
              return Math.max(0, tt / effScale * 1000);
            }
            if (!anim.isActive() && anim.progress() >= 0.999) return 0;
            return Math.max(0, (d - tt) / effScale * 1000);
          } catch {
            return 0;
          }
        };
        let maxR = 0;
        window.gsap.globalTimeline.getChildren(false, true, true).forEach((t) => {
          const r = calcFinite(t, 1);
          if (r > maxR) maxR = r;
        });
        return Math.ceil(maxR);
      }
      return 0;
    }, speed);
    if (rem <= 25) break;
    await page.waitForTimeout(Math.min(200, Math.max(60, rem)));
  }
  await page.waitForTimeout(120);
}

async function measureDwell(page, measureOpts) {
  return await page.evaluate(({ mOpts, profile }) => {
    if (window.__API__ && typeof window.__API__.getReadingMetrics === 'function') {
      return window.__API__.getReadingMetrics(mOpts);
    }
    const countChars = (text) => {
      const str = String(text || '').trim();
      if (!str) return 0;
      const cjk = (str.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
      const words = (str.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_.-]+/g) || []);
      let enScore = 0;
      words.forEach((w) => { enScore += Math.min(3, Math.max(1, w.length / 4)); });
      return Math.round(cjk + enScore);
    };
    const collectText = (root) => {
      if (!root) return '';
      const parts = [];
      const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) { const t = (node.nodeValue || '').trim(); if (t) parts.push(t); return; }
        if (node.nodeType !== 1) return;
        const tag = node.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript') return;
        if (node.classList && (node.classList.contains('s-foot') || node.classList.contains('r-card-svg') || node.classList.contains('edit-bar'))) return;
        if (node.hasAttribute('hidden')) return;
        if (node.hasAttribute('data-step') && !node.classList.contains('is-visible')) return;
        try { const cs = getComputedStyle(node); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return; } catch {}
        for (let i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i]);
      };
      walk(root);
      return parts.join(' ');
    };
    const slide = document.querySelector('.slide.active') || document.querySelectorAll('.slide')[0];
    const subEl = document.getElementById('subCapsule');
    const subOn = document.getElementById('deckRoot')?.classList.contains('subtitles-on');
    const subChars = (subOn && subEl && subEl.classList.contains('has-text')) ? countChars(subEl.textContent) : 0;
    const slideCps = (mOpts.readCps && mOpts.readCps > 0) ? mOpts.readCps : profile.slideCps;
    const itemCps = (mOpts.readCps && mOpts.readCps > 0) ? Math.max(4, mOpts.readCps * 0.8) : profile.itemCps;
    const minSlideMs = (mOpts.minDwell && mOpts.minDwell > 0) ? mOpts.minDwell : profile.minSlideMs;
    const maxSlideMs = (mOpts.maxDwell && mOpts.maxDwell > 0) ? mOpts.maxDwell : profile.maxSlideMs;
    const minItemMs = (mOpts.minDwell && mOpts.minDwell > 0) ? mOpts.minDwell : profile.minItemMs;
    const maxItemMs = (mOpts.maxDwell && mOpts.maxDwell > 0) ? mOpts.maxDwell : profile.maxItemMs;
    if (mOpts.interactiveItemOnly) {
      const panel = slide.querySelector('[data-deck-item-panel].is-active, [data-deck-item-panel]:not([hidden]), .qa-ans');
      const activeBtn = slide.querySelector('[data-deck-item].is-active, .qa-btn.is-active');
      const panelChars = countChars(panel ? collectText(panel) : '');
      const btnChars = countChars(activeBtn ? activeBtn.textContent : '');
      const eff = Math.max(panelChars, btnChars) + Math.round(subChars * 0.35);
      const rawMs = profile.baseMs + Math.round((eff / itemCps) * 1000);
      return { visibleChars: panelChars, subChars, effectiveChars: eff, suggestedDwellMs: Math.max(minItemMs, Math.min(maxItemMs, rawMs)) };
    }
    const visibleChars = countChars(collectText(slide));
    const prevChars = mOpts.prevChars || 0;
    const deltaChars = prevChars > 0 ? Math.max(18, visibleChars - prevChars) : visibleChars;
    const effectiveChars = Math.max(deltaChars, subChars) + Math.round(Math.min(deltaChars, subChars) * 0.35);
    const rawMs = profile.baseMs + Math.round((effectiveChars / slideCps) * 1000);
    return { visibleChars, deltaChars, subChars, effectiveChars, suggestedDwellMs: Math.max(minSlideMs, Math.min(maxSlideMs, rawMs)) };
  }, { mOpts: measureOpts, profile: prof });
}

const tmpWorkDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deck-video-'));
const tmpAudioDir = path.join(tmpWorkDir, 'audio');
fs.mkdirSync(tmpAudioDir, { recursive: true });

const { chromium } = loadPlaywright(opts.playwrightFrom, import.meta.url);
const browser = await chromium.launch({ headless: true });
let cdpCapture = null;
let cleanedUp = false;

async function forceCleanup(exitCode = null) {
  if (cleanedUp) return;
  cleanedUp = true;
  if (cdpCapture) {
    try { cdpCapture.abort(); } catch {}
    cdpCapture = null;
  }
  try { await browser.close(); } catch {}
  try { fs.rmSync(tmpWorkDir, { recursive: true, force: true }); } catch {}
  if (exitCode !== null) process.exit(exitCode);
}
process.once('SIGINT', () => { forceCleanup(130); });
process.once('SIGTERM', () => { forceCleanup(143); });

try {
  // ===== Pass 1: 静默预扫所有拍点与交互项口播脚本 + 批量并发合成 TTS =====
  const segmentMap = new Map();
  const narrationDump = {};
  let synthSegmentsCount = 0;

  if (ttsInfo.provider !== 'none' || opts.dumpNarration || isDumpOnly) {
    const scanCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, offline: isOfflineInlined });
    const scanPage = await scanCtx.newPage();
    await scanPage.goto(fileUrl, { waitUntil: 'domcontentloaded' });
    await scanPage.addStyleTag({ content: STAGE_LOCK_CSS });
    await scanPage.evaluate(() => window.dispatchEvent(new Event('resize')));

    const total = await scanPage.evaluate(() => (window.__API__ ? window.__API__.getState().total : document.querySelectorAll('.slide').length));
    const segments = [];

    for (let idx = 0; idx < total; idx++) {
      const st = await scanPage.evaluate((i) => {
        window.__API__.enterSlide(i, false);
        return window.__API__.getState();
      }, idx);
      const maxStep = Math.max(1, st.maxStep || 1);
      let prevSubText = '';

      for (let s = 1; s <= maxStep; s++) {
        if (s > 1) await scanPage.evaluate(() => window.__API__.nextStep());
        await scanPage.evaluate(() => { if (window.__API__ && window.__API__.finishAnimations) window.__API__.finishAnimations(); });
        await scanPage.waitForTimeout(40);

        const items = (s === maxStep) ? await getInteractiveInfo(scanPage) : { count: 0 };
        const willTraverseItems = (s === maxStep && items.count > 1 && qaMode !== 'skip');

        if (willTraverseItems) {
          // 仅当页面显式写了 data-narration 引导语时才先念一段开场，否则直接逐项朗读
          const introAttr = await scanPage.evaluate(() => {
            const sl = document.querySelector('.slide.active');
            return sl ? (sl.getAttribute('data-narration') || '').trim() : '';
          });
          const introKey = `${idx + 1}:intro`;
          const introText = Object.prototype.hasOwnProperty.call(narrationOverrides, introKey) ? String(narrationOverrides[introKey] || '') : introAttr;
          if (introText) {
            segments.push({ key: introKey, slide: idx + 1, step: s, item: null, text: introText, source: 'intro-attr' });
            narrationDump[introKey] = introText;
          }

          const countToVisit = qaMode === 'all' ? items.count : Math.min(qaMode, items.count);
          for (let q = 0; q < countToVisit; q++) {
            await selectInteractive(scanPage, q);
            await scanPage.waitForTimeout(30);
            const itemKey = `${idx + 1}:item:${q + 1}`;
            const extracted = await extractNarration(scanPage, { interactiveItemOnly: true });
            const finalText = Object.prototype.hasOwnProperty.call(narrationOverrides, itemKey) ? String(narrationOverrides[itemKey] || '') : extracted.text;
            segments.push({ key: itemKey, slide: idx + 1, step: s, item: q + 1, text: finalText, source: extracted.source });
            narrationDump[itemKey] = finalText;
          }
        } else {
          const stepKey = `${idx + 1}:${s}`;
          const extracted = await extractNarration(scanPage, { step: s, prevSubText });
          prevSubText = extracted.rawSubText || prevSubText;
          const finalText = Object.prototype.hasOwnProperty.call(narrationOverrides, stepKey) ? String(narrationOverrides[stepKey] || '') : extracted.text;
          const finalSubText = Object.prototype.hasOwnProperty.call(narrationOverrides, stepKey) ? finalText : (extracted.subtitleText || finalText);
          segments.push({ key: stepKey, slide: idx + 1, step: s, item: null, text: finalText, subtitleText: finalSubText, source: extracted.source });
          narrationDump[stepKey] = finalText;
        }
      }
    }
    await scanCtx.close();

    const dumpTarget = opts.dumpNarrationOnly || opts.dumpNarration;
    if (dumpTarget) {
      let resolvedDump = null;
      if (dumpTarget !== '-') {
        resolvedDump = path.resolve(dumpTarget);
        fs.mkdirSync(path.dirname(resolvedDump), { recursive: true });
        fs.writeFileSync(resolvedDump, JSON.stringify(narrationDump, null, 2), 'utf8');
      }
      if (isDumpOnly) {
        const outPayload = {
          mode: 'dump-narration-only',
          saved: resolvedDump,
          slides: total,
          segments: segments.length,
          totalChars: segments.reduce((a, s) => a + (s.text || '').length, 0)
        };
        if (dumpTarget === '-') outPayload.narration = narrationDump;
        console.log(JSON.stringify(outPayload, null, 2));
        await forceCleanup(0);
      }
    }

    if (ttsInfo.provider !== 'none') {
      const synthResults = await synthesizeSegments(segments, {
        providerInfo: ttsInfo,
        voice,
        rate: ttsRate,
        baseUrl: opts.ttsBaseUrl,
        model: opts.ttsModel,
        tmpDir: tmpAudioDir,
        ffprobePath,
        ffmpegPath,
        concurrency: 3,
        trimSilence: true
      });
      for (const r of synthResults) {
        segmentMap.set(r.key, r);
        if (r.audioMs > 0) synthSegmentsCount++;
      }
    }
  }

  // ===== Pass 2: 音频驱动时间轴零卡顿高清录屏（优先 1080p 无损 PNG 帧管道直出，免除双压失真） =====
  const reqCaptureMode = String(opts.captureMode || 'auto').toLowerCase();
  const useCdpPng = Boolean(ffmpegPath && reqCaptureMode !== 'record-video');
  const captureModeUsed = useCdpPng ? 'cdp-png' : 'record-video';
  const recCtxOpts = {
    viewport: { width: recW, height: recH },
    deviceScaleFactor: 1,
    offline: isOfflineInlined
  };
  if (!useCdpPng) {
    recCtxOpts.recordVideo = { dir: tmpWorkDir, size: { width: recW, height: recH } };
  }
  const recCtx = await browser.newContext(recCtxOpts);
  const page = await recCtx.newPage();
  let videoOriginMs = Date.now();

  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));

  await page.goto(fileUrl, { waitUntil: 'domcontentloaded' });
  await page.addStyleTag({ content: STAGE_LOCK_CSS });
  await page.evaluate(() => {
    const root = document.getElementById('deckRoot');
    if (root) root.classList.add('is-recording');
    // 自动隐去纯快捷键交互提示，避免烤进视频画面
    document.querySelectorAll('.s-foot > span:first-child').forEach((sp) => {
      const txt = (sp.textContent || '').trim();
      if (/^快捷键[：:]|^按\s*E\s*键/.test(txt)) sp.classList.add('hint-interactive');
    });
    window.dispatchEvent(new Event('resize'));
  });

  const effectiveSpeed = await page.evaluate((reqSpeed) => {
    if (window.__API__ && typeof window.__API__.setSpeed === 'function' && Number.isFinite(reqSpeed) && reqSpeed > 0) {
      window.__API__.setSpeed(reqSpeed);
    }
    if (window.__API__ && typeof window.__API__.getSpeed === 'function') return window.__API__.getSpeed();
    if (Number.isFinite(reqSpeed) && reqSpeed > 0 && window.gsap && window.gsap.globalTimeline) {
      window.gsap.globalTimeline.timeScale(reqSpeed);
      return reqSpeed;
    }
    return (window.__DECK_CONFIG__ && window.__DECK_CONFIG__.speed) || 1;
  }, Number.isFinite(opts.speed) && opts.speed > 0 ? opts.speed : null);

  const pageSubtitlesOn = await page.evaluate(() => {
    const root = document.getElementById('deckRoot');
    if (root) return root.classList.contains('subtitles-on');
    return Boolean(window.__DECK_CONFIG__ && window.__DECK_CONFIG__.subtitles);
  });
  let effectiveSubtitleMode = (opts.subtitleMode || 'synced').toLowerCase();
  if (opts.subtitles === 'off' || !pageSubtitlesOn || effectiveSubtitleMode === 'off') {
    effectiveSubtitleMode = 'off';
  } else if (ttsInfo.provider === 'none' || synthSegmentsCount === 0) {
    effectiveSubtitleMode = 'static';
  } else if (effectiveSubtitleMode !== 'static') {
    effectiveSubtitleMode = 'synced';
  }

  if (effectiveSubtitleMode === 'synced') {
    await page.addStyleTag({ content: SYNCED_SUB_CSS });
    await page.evaluate(() => {
      window.__EZ_VIDEO_SUB_LOCK__ = true;
      window.__EZ_SUB_TIMERS__ = [];
      const host = document.querySelector('.stage-frame') || document.body;
      let el = document.getElementById('ezSyncedSub');
      if (!el) {
        el = document.createElement('div');
        el.id = 'ezSyncedSub';
        host.appendChild(el);
      }
      window.__EZ_CLEAR_SYNCED_SUB__ = (hideNow) => {
        (window.__EZ_SUB_TIMERS__ || []).forEach((id) => clearTimeout(id));
        window.__EZ_SUB_TIMERS__ = [];
        if (hideNow) {
          el.textContent = '';
          el.classList.remove('has-text');
        }
      };
      window.__EZ_SCHEDULE_SYNCED_SUB__ = (cues, offsetMs) => {
        window.__EZ_CLEAR_SYNCED_SUB__(true);
        if (!Array.isArray(cues) || !cues.length) {
          return;
        }
        // 统一补偿 CDP screencast 帧缓冲管道延迟 (~160ms)，杜绝字幕滞后音频 +350ms
        const PIPE_COMP_MS = 160;
        const showCue = (txt) => {
          el.textContent = txt || '';
          el.classList.toggle('has-text', Boolean(txt));
        };
        cues.forEach((c, i) => {
          const delay = Math.max(0, Math.round(offsetMs + (c.startMs || 0) - PIPE_COMP_MS));
          if (i === 0 && delay <= 25) {
            showCue(c.text);
          } else {
            const id = setTimeout(() => showCue(c.text), delay);
            window.__EZ_SUB_TIMERS__.push(id);
          }
        });
      };
    });
  } else if (effectiveSubtitleMode === 'off') {
    await page.addStyleTag({ content: '#subCapsule { display: none !important; }' });
  }

  // 等待字体就绪并将首页复位到首拍入场起点后立即冻结在 t=0，待 CDP 无损推帧管道就绪再放行播放（既零回闪又不吞首屏开场动画）
  await page.evaluate(async () => {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch {}
    if (window.__API__ && typeof window.__API__.enterSlide === 'function') {
      window.__API__.enterSlide(0, false);
      if (typeof window.__API__.setPaused === 'function') window.__API__.setPaused(true);
      if (window.gsap && window.gsap.globalTimeline) {
        window.gsap.globalTimeline.getChildren(true, true, true).forEach((t) => {
          try { if (typeof t.time === 'function') t.time(0); } catch {}
        });
      }
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });

  const isMp4Out = outPath.toLowerCase().endsWith('.mp4');
  const isFastMotion = pace === 'fast' || recFps >= 30;
  const rawPipeVideoPath = path.join(tmpWorkDir, isMp4Out ? 'raw_cdp.mp4' : 'raw_cdp.webm');
  let trimStartMs = 0;
  if (useCdpPng) {
    cdpCapture = await startCdpPngCapture(recCtx, page, {
      ffmpegBin: ffmpegPath,
      outFile: rawPipeVideoPath,
      fps: recFps,
      isMp4: isMp4Out,
      isFastMotion
    });
    videoOriginMs = cdpCapture.originMs;
  } else {
    trimStartMs = Math.max(0, Date.now() - videoOriginMs);
  }

  const deckInitMeta = await page.evaluate(() => {
    const st = window.__API__ ? window.__API__.getState() : null;
    return {
      total: (st && st.total) || document.querySelectorAll('.slide').length,
      theme: (st && st.theme) || 'default'
    };
  });
  const total = deckInitMeta.total;
  const resolvedTheme = deckInitMeta.theme;
  const timeline = [];
  const recordedClips = [];
  const leadInMs = prof.leadInMs || 110;
  const postAnimFloorMs = prof.postAnimFloorMs || 220;
  const cueTailPadMs = prof.cueTailPadMs || 110;

  async function clearSyncedSubNow() {
    if (effectiveSubtitleMode !== 'synced') return;
    await page.evaluate(() => {
      if (typeof window.__EZ_CLEAR_SYNCED_SUB__ === 'function') window.__EZ_CLEAR_SYNCED_SUB__(true);
    });
  }

  async function triggerSyncedSub(seg, beatWallStart) {
    if (effectiveSubtitleMode !== 'synced') return;
    const cues = (seg && Array.isArray(seg.cues) && seg.cues.length > 0)
      ? seg.cues
      : (seg && seg.text ? [{ startMs: 0, endMs: seg.audioMs || 2000, text: seg.text }] : []);
    const elapsed = Math.max(0, Date.now() - beatWallStart);
    const remainingLead = Math.max(0, leadInMs - elapsed);
    await page.evaluate(({ list, off }) => {
      if (typeof window.__EZ_SCHEDULE_SYNCED_SUB__ === 'function') {
        window.__EZ_SCHEDULE_SYNCED_SUB__(list, off);
      }
    }, { list: cues, off: remainingLead });
  }

  async function paceWithAudioOrDwell(seg, beatWallStart, fallbackDwellFn, isSlideEnd = true, isLastBeat = false) {
    if (seg && seg.audioFile && seg.audioMs > 0) {
      const startMs = Math.max(0, beatWallStart - videoOriginMs + leadInMs);
      recordedClips.push({
        key: seg.key,
        text: seg.text,
        cues: seg.cues || [],
        audioFile: seg.audioFile,
        audioMs: seg.audioMs,
        startMs
      });
      // 按 cues 真实语音尾点剥离残留静音，并按 pace 区分页内换步、跨页翻页与片尾收尾气口
      let spokenMs = seg.audioMs;
      if (Array.isArray(seg.cues) && seg.cues.length > 0) {
        const lastEnd = seg.cues[seg.cues.length - 1].endMs || 0;
        if (lastEnd > 180 && lastEnd < seg.audioMs) {
          spokenMs = Math.min(seg.audioMs, lastEnd + cueTailPadMs);
        }
      }
      const pauseMs = isLastBeat ? 120 : (isSlideEnd ? prof.slidePauseMs : prof.stepPauseMs);
      const targetWallEnd = Math.max(
        Date.now() + postAnimFloorMs,
        beatWallStart + leadInMs + spokenMs + pauseMs
      );
      const remain = targetWallEnd - Date.now();
      if (remain > 0) await page.waitForTimeout(remain);
      return;
    }
    const dwell = await fallbackDwellFn();
    if (dwell > 0) await page.waitForTimeout(dwell);
  }

  for (let idx = 0; idx < total; idx++) {
    const slideStart = Date.now();
    // 切页瞬间立刻清空上一页字幕，根除跨页残影串场
    await clearSyncedSubNow();
    const beat1Start = Date.now();
    const st = await page.evaluate((i) => {
      if (i > 0) window.__API__.enterSlide(i, false);
      else if (window.__API__ && typeof window.__API__.setPaused === 'function') window.__API__.setPaused(false);
      return window.__API__.getState();
    }, idx);

    const maxStep = Math.max(1, st.maxStep || 1);
    let prevChars = 0;
    let interactiveRecorded = 0;

    for (let s = 1; s <= maxStep; s++) {
      let beatStart = beat1Start;
      if (s > 1) {
        beatStart = Date.now();
        await page.evaluate(() => window.__API__.nextStep());
      }

      const items = (s === maxStep) ? await getInteractiveInfo(page) : { count: 0 };
      const willTraverseItems = (s === maxStep && items.count > 1 && qaMode !== 'skip');

      if (willTraverseItems) {
        const introSeg = segmentMap.get(`${idx + 1}:intro`);
        if (introSeg && introSeg.audioMs > 0) {
          await triggerSyncedSub(introSeg, beatStart);
        } else if (effectiveSubtitleMode === 'synced') {
          await triggerSyncedSub(null, beatStart);
        }
        await waitForActiveAnimations(page, effectiveSpeed);

        if (introSeg && introSeg.audioMs > 0) {
          await paceWithAudioOrDwell(introSeg, beatStart, async () => 500, false);
        } else {
          await page.waitForTimeout(500);
        }

        const countToVisit = qaMode === 'all' ? items.count : Math.min(qaMode, items.count);
        for (let q = 0; q < countToVisit; q++) {
          const itemBeatStart = Date.now();
          await selectInteractive(page, q);
          const itemSeg = segmentMap.get(`${idx + 1}:item:${q + 1}`);
          await triggerSyncedSub(itemSeg, itemBeatStart);
          await page.waitForTimeout(220);
          await paceWithAudioOrDwell(itemSeg, itemBeatStart, async () => {
            const m = await measureDwell(page, {
              pace,
              readCps: opts.readCps,
              minDwell: opts.minDwell,
              maxDwell: opts.maxDwell,
              interactiveItemOnly: true
            });
            return m.suggestedDwellMs;
          }, q === countToVisit - 1, idx === total - 1 && q === countToVisit - 1);
          interactiveRecorded++;
        }
      } else {
        const stepSeg = segmentMap.get(`${idx + 1}:${s}`);
        await triggerSyncedSub(stepSeg, beatStart);
        await waitForActiveAnimations(page, effectiveSpeed);
        await paceWithAudioOrDwell(stepSeg, beatStart, async () => {
          const m = await measureDwell(page, {
            pace,
            readCps: opts.readCps,
            minDwell: opts.minDwell,
            maxDwell: opts.maxDwell,
            prevChars: s > 1 ? prevChars : 0
          });
          prevChars = m.visibleChars || prevChars;
          let dwell = m.suggestedDwellMs;
          if (maxStep === 1 && Number.isFinite(opts.autoWait) && opts.autoWait > 0) dwell = Math.max(dwell, opts.autoWait);
          if (maxStep > 1 && Number.isFinite(opts.stepWait) && opts.stepWait > 0) dwell = Math.max(dwell, opts.stepWait);
          return dwell;
        }, s === maxStep, idx === total - 1 && s === maxStep);
      }
    }

    timeline.push({
      slide: idx + 1,
      steps: maxStep,
      interactiveItemsRecorded: interactiveRecorded,
      durationSec: +((Date.now() - slideStart) / 1000).toFixed(1)
    });
  }

  // 末句播完后平滑淡出字幕，留干净封底定格（紧凑收尾防 2s+ 尾静默）
  await clearSyncedSubNow();
  const defaultTailWait = pace === 'fast' ? (opts.bgm ? 1100 : 700) : (opts.bgm ? 1400 : 900);
  const effectiveTailWait = Number.isFinite(opts.tailWait) ? opts.tailWait : defaultTailWait;
  if (effectiveTailWait > 0) await page.waitForTimeout(effectiveTailWait);
  const desiredDurSec = +Math.max(1, (Date.now() - videoOriginMs - trimStartMs) / 1000).toFixed(3);

  let rawVideoPath = rawPipeVideoPath;
  if (cdpCapture) {
    await cdpCapture.stop();
    cdpCapture = null;
    await recCtx.close();
  } else {
    rawVideoPath = await page.video().path();
    await recCtx.close();
  }

  // ===== Pass 3: 视频流零二次压损直通（CDP 模式 -c:v copy）+ 精确毫秒拼轨 + 48kHz 响度标准化 + 可选 BGM/闪避 =====
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  let muxMeta = { hasAudio: false, clipCount: 0, bgm: false, synthBgmPreset: null, bgmDucking: false, trimStartMs: 0 };
  if (recordedClips.length > 0 || opts.bgm || (!useCdpPng && (isMp4Out || (trimStartMs >= 40 && ffmpegPath)))) {
    muxMeta = await muxVideoWithAudio({
      rawVideoPath,
      outPath,
      clips: recordedClips,
      bgmPath: opts.bgm,
      bgmVolume: (opts.bgmVolume !== null && Number.isFinite(opts.bgmVolume)) ? opts.bgmVolume : undefined,
      bgmDucking: opts.bgmDucking,
      isFastMotion,
      trimStartMs,
      targetDurSec: useCdpPng ? null : desiredDurSec,
      videoPreEncoded: useCdpPng,
      ffmpegPath,
      ffprobePath,
      tmpDir: tmpWorkDir
    });
  } else {
    fs.copyFileSync(rawVideoPath, outPath);
  }

  let exportedSrtPath = null;
  if (opts.exportSrt && recordedClips.length > 0) {
    exportedSrtPath = path.resolve(opts.exportSrt);
    fs.mkdirSync(path.dirname(exportedSrtPath), { recursive: true });
    fs.writeFileSync(exportedSrtPath, buildFullSrt(recordedClips, muxMeta.trimStartMs || 0), 'utf8');
  }

  const actualDurationSec = muxMeta.videoDurSec || +((Date.now() - videoOriginMs) / 1000).toFixed(1);
  console.log(JSON.stringify({
    saved: outPath,
    sizeMB: +(fs.statSync(outPath).size / 1024 / 1024).toFixed(2),
    resolution: recRes.label,
    fps: recFps,
    captureMode: captureModeUsed,
    slides: total,
    speed: effectiveSpeed,
    pace,
    chrome: opts.chrome || 'deck-default',
    theme: resolvedTheme,
    qaMode,
    hasAudio: muxMeta.hasAudio,
    ttsProvider: ttsInfo.provider,
    voice,
    ttsRate: ttsInfo.provider !== 'none' ? ttsRate : null,
    subtitleMode: effectiveSubtitleMode,
    exportedSrt: exportedSrtPath,
    narratedClips: synthSegmentsCount,
    bgm: Boolean(muxMeta.bgm),
    synthBgmPreset: muxMeta.synthBgmPreset || null,
    bgmDucking: Boolean(muxMeta.bgmDucking),
    audioFallback,
    actualDurationSec,
    timeline,
    warnings,
    errs
  }, null, 2));
} finally {
  await forceCleanup(null);
}
