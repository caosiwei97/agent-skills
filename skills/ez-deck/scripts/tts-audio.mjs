import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { detectFfmpeg, whichCmd } from './env-detect.mjs';

const execFileAsync = promisify(execFile);

export { detectFfmpeg };

export const VOICE_ALIASES = {
  yunxi: 'zh-CN-YunxiNeural',
  xiaoxiao: 'zh-CN-XiaoxiaoNeural',
  yunjian: 'zh-CN-YunjianNeural',
  xiaoyi: 'zh-CN-XiaoyiNeural',
  yunyang: 'zh-CN-YunyangNeural',
  'en-aria': 'en-US-AriaNeural',
  'en-guy': 'en-US-GuyNeural'
};

export const DEFAULT_EDGE_VOICE = 'zh-CN-YunxiNeural';
export const DEFAULT_PACE_RATE = { slow: '-8%', normal: '+0%', fast: '+12%' };

export function resolveVoice(voiceArg, provider) {
  if (provider === 'openai') return voiceArg || process.env.OPENAI_TTS_VOICE || 'alloy';
  if (provider === 'macos') return voiceArg || 'Tingting';
  if (!voiceArg) return DEFAULT_EDGE_VOICE;
  return VOICE_ALIASES[voiceArg.toLowerCase()] || voiceArg;
}

function detectEdgeRunner() {
  const direct = whichCmd('edge-tts');
  if (direct) return { cmd: direct, prefix: [] };
  // 检查 ez-deck 独立运行时 venv（绕开系统 PEP 668 限制且零污染宿主环境）
  const home = os.homedir();
  const venvBinDir = process.platform === 'win32' ? 'Scripts' : 'bin';
  const extraDirs = [
    process.env.EZ_DECK_RUNTIME_DIR ? path.join(process.env.EZ_DECK_RUNTIME_DIR, 'pyvenv', venvBinDir) : null,
    home ? path.join(home, '.cache', 'ez-deck-runtime', 'pyvenv', venvBinDir) : null,
    '/session/ez-deck-runtime/pyvenv/bin',
    home ? path.join(home, '.local', 'bin') : null
  ].filter(Boolean);
  for (const d of extraDirs) {
    const bin = path.join(d, process.platform === 'win32' ? 'edge-tts.exe' : 'edge-tts');
    if (fs.existsSync(bin)) return { cmd: bin, prefix: [] };
  }
  const py = whichCmd('python3') || whichCmd('python');
  if (py) {
    try {
      execFileSync(py, ['-c', 'import edge_tts'], { stdio: 'ignore', timeout: 3000 });
      return { cmd: py, prefix: ['-m', 'edge_tts'] };
    } catch {}
  }
  const uvx = whichCmd('uvx');
  if (uvx) return { cmd: uvx, prefix: ['--from', 'edge-tts', 'edge-tts'] };
  return null;
}

export function resolveTtsProvider(requested) {
  const req = (requested || 'auto').toLowerCase();
  if (req === 'none' || req === 'off' || req === 'false') return { provider: 'none', runner: null };

  if (req === 'edge') {
    const runner = detectEdgeRunner();
    if (!runner) throw new Error('Requested --tts edge, but neither `edge-tts`, `uvx`, nor `python3 -m edge_tts` was found.');
    return { provider: 'edge', runner };
  }
  if (req === 'openai') {
    if (!process.env.OPENAI_API_KEY) throw new Error('Requested --tts openai, but OPENAI_API_KEY is not set.');
    return { provider: 'openai', runner: null };
  }
  if (req === 'macos') {
    const say = whichCmd('say');
    if (!say) throw new Error('Requested --tts macos, but `say` command is unavailable on this OS.');
    return { provider: 'macos', runner: { cmd: say, prefix: [] } };
  }

  const edgeRunner = detectEdgeRunner();
  if (edgeRunner) return { provider: 'edge', runner: edgeRunner };
  if (process.env.OPENAI_API_KEY) return { provider: 'openai', runner: null };
  const say = whichCmd('say');
  if (say) return { provider: 'macos', runner: { cmd: say, prefix: [] } };
  return { provider: 'none', runner: null, fallbackReason: 'No TTS provider found (install uv/edge-tts, set OPENAI_API_KEY, or use macOS say).' };
}

export async function probeDurationMs(filePath, ffprobePath, ffmpegPath = null) {
  if (ffprobePath) {
    try {
      const { stdout } = await execFileAsync(ffprobePath, [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        filePath
      ]);
      const sec = parseFloat(stdout.trim());
      if (Number.isFinite(sec) && sec > 0) return Math.round(sec * 1000);
    } catch {}
  }
  const ff = ffmpegPath || detectFfmpeg().ffmpeg;
  if (ff) {
    let stderr = '';
    try {
      const res = await execFileAsync(ff, ['-hide_banner', '-i', filePath], { maxBuffer: 4 * 1024 * 1024 });
      stderr = res.stderr || '';
    } catch (err) {
      stderr = (err && err.stderr) ? String(err.stderr) : '';
    }
    const m = stderr.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
    if (m) {
      const sec = (+m[1] * 3600) + (+m[2] * 60) + parseFloat(m[3]);
      if (Number.isFinite(sec) && sec > 0) return Math.round(sec * 1000);
    }
    return 0;
  }
  throw new Error('ffmpeg or ffprobe is required to measure audio duration. Install ffmpeg (e.g. `brew install ffmpeg` or `pip install imageio-ffmpeg`).');
}

function parseSrtTimeToMs(ts) {
  const m = String(ts || '').trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!m) return 0;
  return (+m[1] * 3600 + +m[2] * 60 + +m[3]) * 1000 + +m[4];
}

export function formatSrtTime(ms) {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const r = clamped % 1000;
  const p2 = (n) => String(n).padStart(2, '0');
  const p3 = (n) => String(n).padStart(3, '0');
  return `${p2(h)}:${p2(m)}:${p2(s)},${p3(r)}`;
}

function cleanCueDisplay(str) {
  return String(str || '')
    .replace(/\s+/g, ' ')
    .replace(/^[，,、；;：:·•→/|｜\s]+/, '')
    .replace(/[，,、；;：:·•\s]+$/, '')
    .trim();
}

function isInsideParens(str, pos) {
  let depth = 0;
  for (let i = 0; i < pos && i < str.length; i++) {
    const ch = str[i];
    if (ch === '（' || ch === '(') depth++;
    else if ((ch === '）' || ch === ')') && depth > 0) depth--;
  }
  return depth > 0;
}

function isProtectedSplitPos(str, pos, { allowInsideParens = false } = {}) {
  if (pos <= 1 || pos >= str.length - 1) return true;
  if (!allowInsideParens && isInsideParens(str, pos)) return true;
  const left = str.slice(Math.max(0, pos - 8), pos);
  const right = str.slice(pos, Math.min(str.length, pos + 14));
  // 禁止把英文单词、协议路径（subscriptions/listen、https://domain）或键值表达（result: complete）从中间切开
  if (/[A-Za-z0-9._-]$/.test(left) && /^[A-Za-z0-9._%-]/.test(right)) return true;
  if (/(?:[A-Za-z0-9_-]|::?\/)\/$/.test(left) && /^[A-Za-z0-9_-]/.test(right)) return true;
  if (/[A-Za-z0-9_-]$/.test(left) && /^\/[A-Za-z0-9_-]/.test(right)) return true;
  if (/[A-Za-z0-9_-]:\s*$/.test(left) && /^\s*[A-Za-z0-9_-]/.test(right)) return true;
  if (/[A-Za-z0-9_-]$/.test(left) && /^:\s*[A-Za-z0-9_/-]/.test(right)) return true;
  // 禁止把“约/第/每/共 + 数字”或“数字 + 空格 + 中英文单位”劈成两半（英文单位防粘连字母，中文单位与 % 无需 \b）
  if (/(?:约|每|第|共|仅|超|达|近)\s*$/.test(left) && /^\s*\d/.test(right)) return true;
  if (/\d\s*$/.test(left) && /^\s*(?:(?:tokens?\/s|tok\/s|MB|KB|GB|TB|ms|fps|kHz|LUFS|B|M|K)(?![A-Za-z0-9_])|%|天|页|秒|分|年|次|个|万|亿|人)/i.test(right)) return true;
  // 禁止把连接符号（→ / ·）留在下一片开头
  if (/^\s*[→/·•|｜]/.test(right)) return true;
  return false;
}

function findSafeMidCut(str) {
  const mid = Math.ceil(str.length / 2);
  const maxDelta = Math.max(12, str.length - 4);
  const search = (allowInsideParens, preferPunct) => {
    for (let delta = 0; delta <= maxDelta; delta++) {
      const cands = delta === 0 ? [mid] : [mid - delta, mid + delta];
      for (const pos of cands) {
        if (pos <= 3 || pos >= str.length - 3) continue;
        if (isProtectedSplitPos(str, pos, { allowInsideParens })) continue;
        if (!preferPunct) return pos;
        const ch = str[pos - 1];
        if (/[，,、；;：:。！？!?）)—·•→/\s]/.test(ch)) return pos;
      }
    }
    return -1;
  };
  // 三阶降级：1. 括号外标点 -> 2. 括号外非标点 -> 3. 超长括号内标点(仍保英文词/数字单位) -> 4. 括号内安全非标点 -> 5. 兜底 mid
  for (const [allowIn, prefPunct] of [[false, true], [false, false], [true, true], [true, false]]) {
    const pos = search(allowIn, prefPunct);
    if (pos > 0) return pos;
  }
  return mid;
}

function splitTopLevelClauses(str) {
  const parts = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    buf += ch;
    if (ch === '（' || ch === '(') { depth++; continue; }
    if ((ch === '）' || ch === ')') && depth > 0) {
      depth--;
      if (depth === 0 && i + 1 < str.length && !/[，,、；;：:。！？!?]/.test(str[i + 1])) {
        parts.push(buf);
        buf = '';
      }
      continue;
    }
    if (depth === 0) {
      // 英文协议键值冒号（如 result: complete、https://）不作为分句点，防止劈出英文孤词
      const isAsciiKeyColon = ch === ':'
        && i > 0 && /[A-Za-z0-9_-]/.test(str[i - 1])
        && /^\s*[A-Za-z0-9_/-]/.test(str.slice(i + 1));
      if (!isAsciiKeyColon && /[，,、；;：:。！？!?·•→]/.test(ch)) {
        parts.push(buf);
        buf = '';
      } else if (ch === '—' && str[i - 1] === '—') {
        parts.push(buf);
        buf = '';
      }
    }
  }
  if (buf) parts.push(buf);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function mergeTinyTails(list, maxLen) {
  if (list.length <= 1) return list;
  const out = [];
  for (const item of list) {
    const clean = cleanCueDisplay(item);
    if (!clean) continue;
    const isTiny = clean.length <= 4 || /^[）)\]。！？!?]+$/.test(clean);
    if (out.length > 0 && isTiny && (out[out.length - 1].length + clean.length) <= maxLen + 8) {
      out[out.length - 1] = `${out[out.length - 1]}${clean}`;
    } else {
      out.push(clean);
    }
  }
  return out;
}

function splitChunkRecursive(str, maxLen, depth = 0) {
  const clean = cleanCueDisplay(str);
  if (!clean) return [];
  if (clean.length <= maxLen || depth >= 4) return [clean];
  const parts = splitTopLevelClauses(clean);
  let chunks = [];
  if (parts.length > 1) {
    let buf = '';
    for (const p of parts) {
      if (buf && (buf.length + p.length) > maxLen) {
        chunks.push(buf);
        buf = p;
      } else {
        buf += p;
      }
    }
    if (buf) chunks.push(buf);
  }
  if (chunks.length <= 1) {
    if (clean.length <= maxLen + 3) return [clean];
    const cut = findSafeMidCut(clean);
    chunks = [clean.slice(0, cut), clean.slice(cut)];
  }
  const out = [];
  for (const c of chunks) {
    const cleaned = cleanCueDisplay(c);
    if (!cleaned) continue;
    if (cleaned.length > maxLen && depth < 3) {
      out.push(...splitChunkRecursive(cleaned, maxLen, depth + 1));
    } else {
      out.push(cleaned);
    }
  }
  const merged = mergeTinyTails(out, maxLen);
  return merged.length ? merged : [clean];
}

export function splitLongCue(text, startMs, endMs, maxLen = 28) {
  const clean = cleanCueDisplay(text);
  if (!clean) return [];
  if (clean.length <= maxLen || endMs <= startMs) {
    return [{ startMs, endMs, text: clean }];
  }
  const merged = splitChunkRecursive(clean, maxLen, 0);
  if (merged.length <= 1) return [{ startMs, endMs, text: merged[0] || clean }];

  const totalChars = merged.reduce((acc, s) => acc + Math.max(1, s.length), 0);
  const dur = endMs - startMs;
  let cursor = startMs;
  return merged.map((chunk, i) => {
    const segStart = Math.round(cursor);
    const share = (Math.max(1, chunk.length) / totalChars) * dur;
    cursor += share;
    const segEnd = i === merged.length - 1 ? endMs : Math.round(cursor);
    return { startMs: segStart, endMs: Math.max(segStart + 180, segEnd), text: chunk };
  });
}

export function parseSrtCues(srtContent) {
  const blocks = String(srtContent || '').replace(/\r\n/g, '\n').trim().split(/\n\n+/);
  const rawCues = [];
  for (const b of blocks) {
    const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx < 0) continue;
    const [sStr, eStr] = lines[timeIdx].split('-->').map((s) => s.trim());
    const startMs = parseSrtTimeToMs(sStr);
    const endMs = parseSrtTimeToMs(eStr);
    const text = lines.slice(timeIdx + 1).join(' ').replace(/\s+/g, ' ').trim();
    if (text && endMs > startMs) {
      rawCues.push(...splitLongCue(text, startMs, endMs));
    }
  }
  for (let i = 1; i < rawCues.length; i++) {
    if (rawCues[i].startMs < rawCues[i - 1].endMs) {
      rawCues[i - 1].endMs = Math.max(rawCues[i - 1].startMs + 120, rawCues[i].startMs);
    }
  }
  return rawCues;
}

export function estimateSentenceCues(text, totalMs) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean || !totalMs || totalMs <= 0) return [];
  const sentences = clean.split(/(?<=[。！？!?；;])\s*/).filter(Boolean);
  const chunks = sentences.length > 0 ? sentences : [clean];
  const totalWeight = chunks.reduce((acc, s) => acc + Math.max(2, s.length), 0);
  let cur = 30;
  const usable = Math.max(240, totalMs - 60);
  const out = [];
  chunks.forEach((s, idx) => {
    const startMs = Math.round(cur);
    const dur = (Math.max(2, s.length) / totalWeight) * usable;
    cur += dur;
    const endMs = idx === chunks.length - 1 ? totalMs : Math.round(cur);
    out.push(...splitLongCue(s.trim(), startMs, Math.max(startMs + 220, endMs)));
  });
  return out;
}

export function buildFullSrt(recordedClips, trimStartMs = 0) {
  const entries = [];
  let seq = 1;
  for (const clip of recordedClips) {
    const cues = Array.isArray(clip.cues) && clip.cues.length > 0
      ? clip.cues
      : (clip.text ? [{ startMs: 0, endMs: clip.audioMs || 1000, text: clip.text }] : []);
    for (const c of cues) {
      const absStart = Math.max(0, Math.round(clip.startMs - trimStartMs + c.startMs));
      const absEnd = Math.max(absStart + 220, Math.round(clip.startMs - trimStartMs + c.endMs));
      entries.push(`${seq++}\n${formatSrtTime(absStart)} --> ${formatSrtTime(absEnd)}\n${c.text}\n`);
    }
  }
  return entries.join('\n');
}

// 温和口播读音预处理（仅发给 TTS，不污染画面书面字幕）
function normalizeForTts(text) {
  return String(text || '')
    .replace(/(\d{4})\s*[—–-]\s*(\d{4})/g, '$1 至 $2')
    .replace(/\s+/g, ' ')
    .trim();
}

// 精准剥离单段 TTS MP3 首尾死寂静音并同步回移 cues，消除拍间 1.0~1.2s 空档
async function trimClipSilence(audioFile, cues, audioMs, ffmpegPath, ffprobePath) {
  if (!ffmpegPath || !audioFile || audioMs < 350) {
    return { audioFile, audioMs, cues, leadTrimMs: 0, tailTrimMs: 0 };
  }
  let stderr = '';
  try {
    const res = await execFileAsync(ffmpegPath, [
      '-hide_banner', '-i', audioFile,
      '-af', 'silencedetect=n=-42dB:d=0.04',
      '-f', 'null', '-'
    ], { maxBuffer: 4 * 1024 * 1024, timeout: 15000 });
    stderr = res.stderr || '';
  } catch (err) {
    stderr = (err && err.stderr) ? String(err.stderr) : '';
  }
  if (!stderr) return { audioFile, audioMs, cues, leadTrimMs: 0, tailTrimMs: 0 };

  const durSec = audioMs / 1000;
  const starts = [];
  const ends = [];
  const reStart = /silence_start:\s*([\d.]+)/g;
  const reEnd = /silence_end:\s*([\d.]+)/g;
  let m;
  while ((m = reStart.exec(stderr))) starts.push(parseFloat(m[1]));
  while ((m = reEnd.exec(stderr))) ends.push(parseFloat(m[1]));

  let trimStartSec = 0;
  if (starts.length > 0 && starts[0] <= 0.03 && ends.length > 0 && ends[0] > 0.05 && ends[0] < durSec - 0.25) {
    trimStartSec = Math.max(0, ends[0] - 0.025);
  }
  let trimEndSec = durSec;
  if (starts.length > 0) {
    const lastStart = starts[starts.length - 1];
    const hasEndAfterLast = ends.some((e) => e > lastStart + 0.01 && e < durSec - 0.04);
    if (!hasEndAfterLast && lastStart > trimStartSec + 0.25 && (durSec - lastStart) > 0.09) {
      trimEndSec = Math.min(durSec, lastStart + 0.045);
    }
  }

  const leadTrimMs = Math.round(trimStartSec * 1000);
  const tailTrimMs = Math.round((durSec - trimEndSec) * 1000);
  if (leadTrimMs < 35 && tailTrimMs < 75) {
    return { audioFile, audioMs, cues, leadTrimMs: 0, tailTrimMs: 0 };
  }

  const trimmedFile = audioFile.replace(/\.[^.]+$/, '.trim.wav');
  const sliceDur = Math.max(0.2, trimEndSec - trimStartSec);
  try {
    await execFileAsync(ffmpegPath, [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', trimStartSec.toFixed(3),
      '-i', audioFile,
      '-t', sliceDur.toFixed(3),
      '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
      trimmedFile
    ], { maxBuffer: 4 * 1024 * 1024, timeout: 20000 });
    const newMs = await probeDurationMs(trimmedFile, ffprobePath, ffmpegPath);
    if (newMs >= 180) {
      const shiftedCues = (cues || []).map((c) => {
        const s = Math.max(0, Math.min(newMs - 120, Math.round(c.startMs - leadTrimMs)));
        const e = Math.max(s + 160, Math.min(newMs, Math.round(c.endMs - leadTrimMs)));
        return { ...c, startMs: s, endMs: e };
      });
      return { audioFile: trimmedFile, audioMs: newMs, cues: shiftedCues, leadTrimMs, tailTrimMs };
    }
  } catch {}
  return { audioFile, audioMs, cues, leadTrimMs: 0, tailTrimMs: 0 };
}

async function synthEdge(text, outFile, { runner, voice, rate }) {
  const srtFile = outFile.replace(/\.[^.]+$/, '.srt');
  const args = [
    ...runner.prefix,
    '--voice', voice,
    `--rate=${rate || '+0%'}`,
    `--text=${normalizeForTts(text)}`,
    '--no-progress',
    '--write-media', outFile,
    '--write-subtitles', srtFile
  ];
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await execFileAsync(runner.cmd, args, { maxBuffer: 8 * 1024 * 1024, timeout: 45000 });
      if (fs.existsSync(outFile) && fs.statSync(outFile).size > 256) {
        const cues = fs.existsSync(srtFile) ? parseSrtCues(fs.readFileSync(srtFile, 'utf8')) : [];
        return { audioFile: outFile, cues };
      }
      lastErr = new Error('edge-tts produced empty audio file');
    } catch (e) {
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
  }
  throw lastErr;
}

async function synthOpenAi(text, outFile, { voice, rate, baseUrl, model }) {
  const endpoint = (baseUrl || process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '') + '/audio/speech';
  const speedMatch = String(rate || '+0%').match(/^([+-]?\d+)%$/);
  const speedNum = speedMatch ? Math.min(2, Math.max(0.5, 1 + parseInt(speedMatch[1], 10) / 100)) : 1;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: model || process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
      voice,
      input: normalizeForTts(text),
      speed: +speedNum.toFixed(2),
      response_format: 'mp3'
    })
  });
  if (!resp.ok) throw new Error(`OpenAI TTS HTTP ${resp.status}: ${await resp.text()}`);
  const buf = Buffer.from(await resp.arrayBuffer());
  fs.writeFileSync(outFile, buf);
  return outFile;
}

async function synthMacos(text, outFile, { runner, voice, rate }) {
  const baseWpm = 195;
  const rateMatch = String(rate || '+0%').match(/^([+-]?\d+)%$/);
  const wpm = rateMatch ? Math.round(baseWpm * (1 + parseInt(rateMatch[1], 10) / 100)) : baseWpm;
  const aiffPath = outFile.replace(/\.[^.]+$/, '.aiff');
  await execFileAsync(runner.cmd, ['-v', voice, '-r', String(wpm), '-o', aiffPath, normalizeForTts(text)], { timeout: 45000 });
  return aiffPath;
}

export async function synthesizeSegments(segments, { providerInfo, voice, rate, baseUrl, model, tmpDir, ffprobePath, ffmpegPath = null, concurrency = 3, trimSilence = true }) {
  const results = new Array(segments.length);
  let cursor = 0;

  async function worker() {
    while (cursor < segments.length) {
      const idx = cursor++;
      const seg = segments[idx];
      if (!seg.text || !seg.text.trim()) {
        results[idx] = { ...seg, audioFile: null, audioMs: 0, cues: [] };
        continue;
      }
      const targetBase = path.join(tmpDir, `seg_${String(idx).padStart(3, '0')}.mp3`);
      let actualFile = targetBase;
      let cues = [];
      if (providerInfo.provider === 'edge') {
        const res = await synthEdge(seg.text, targetBase, { runner: providerInfo.runner, voice, rate });
        actualFile = res.audioFile;
        cues = res.cues;
      } else if (providerInfo.provider === 'openai') {
        actualFile = await synthOpenAi(seg.text, targetBase, { voice, rate, baseUrl, model });
      } else if (providerInfo.provider === 'macos') {
        actualFile = await synthMacos(seg.text, targetBase, { runner: providerInfo.runner, voice, rate });
      }
      let audioMs = await probeDurationMs(actualFile, ffprobePath, ffmpegPath);
      if (trimSilence && ffmpegPath && audioMs > 0) {
        const trimmed = await trimClipSilence(actualFile, cues, audioMs, ffmpegPath, ffprobePath);
        actualFile = trimmed.audioFile;
        audioMs = trimmed.audioMs;
        cues = trimmed.cues;
      }
      const displaySub = (seg.subtitleText || '').trim();
      const useCustomSub = Boolean(displaySub && displaySub !== seg.text.trim());
      if (useCustomSub && audioMs > 0) {
        cues = estimateSentenceCues(displaySub, audioMs);
      } else if (!cues.length && audioMs > 0) {
        cues = estimateSentenceCues(seg.text, audioMs);
      }
      results[idx] = { ...seg, audioFile: actualFile, audioMs, cues };
    }
  }

  const workers = [];
  const count = Math.min(concurrency, Math.max(1, segments.length));
  for (let i = 0; i < count; i++) workers.push(worker());
  await Promise.all(workers);
  return results;
}

// 零版权风险内置柔和环境垫乐生成器（支持 minimal / upbeat / ambient）
export async function generateSynthBgm(preset, durSec, ffmpegPath, tmpDir) {
  if (!ffmpegPath) return null;
  const mode = String(preset || 'minimal').toLowerCase();
  const safeDur = Math.max(4, Math.ceil(durSec + 2));
  const outWav = path.join(tmpDir, `synth_bgm_${mode}.wav`);
  let expr = '';
  if (mode === 'upbeat') {
    // 轻快现代科技感低频和弦脉动（C4/G4/B4/D5 随 2Hz 轻拍呼吸 + 温暖低音 C3）
    expr = '0.20*sin(2*PI*130.81*t)*(0.65+0.35*sin(2*PI*2.0*t))+0.12*sin(2*PI*261.63*t)*(0.5+0.5*sin(2*PI*1.0*t))+0.09*sin(2*PI*329.63*t)*(0.55+0.45*sin(2*PI*0.5*t))+0.07*sin(2*PI*392.00*t)*(0.5+0.5*sin(2*PI*0.25*t))';
  } else if (mode === 'ambient') {
    // 沉静大气叙事垫音（D3/A3/F#4/A4 缓慢潮汐呼吸）
    expr = '0.22*sin(2*PI*146.83*t)*(0.65+0.35*sin(2*PI*0.18*t))+0.14*sin(2*PI*220.00*t)*(0.6+0.4*sin(2*PI*0.12*t))+0.08*sin(2*PI*293.66*t)*(0.55+0.45*sin(2*PI*0.09*t))+0.05*sin(2*PI*369.99*t)*(0.5+0.5*sin(2*PI*0.07*t))';
  } else {
    // minimal：克制清透会议/产品发布轻垫音（C3/G3/E4）
    expr = '0.18*sin(2*PI*130.81*t)*(0.7+0.3*sin(2*PI*0.35*t))+0.12*sin(2*PI*196.00*t)*(0.65+0.35*sin(2*PI*0.22*t))+0.08*sin(2*PI*329.63*t)*(0.6+0.4*sin(2*PI*0.15*t))';
  }
  await execFileAsync(ffmpegPath, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi',
    '-i', `aevalsrc=${expr}|${expr}:s=48000:d=${safeDur}`,
    '-af', 'highpass=f=65,lowpass=f=680,volume=0.72',
    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
    outWav
  ], { maxBuffer: 8 * 1024 * 1024, timeout: 60000 });
  return fs.existsSync(outWav) ? outWav : null;
}

export async function muxVideoWithAudio({
  rawVideoPath,
  outPath,
  clips,
  bgmPath,
  bgmVolume = 0.12,
  bgmDucking = true,
  isFastMotion = false,
  trimStartMs = 0,
  targetDurSec = null,
  videoPreEncoded = false,
  ffmpegPath,
  ffprobePath,
  tmpDir
}) {
  if (!ffmpegPath) throw new Error('ffmpeg is required to mux audio or encode .mp4. Install with `brew install ffmpeg` (macOS), `apt install ffmpeg` (Linux), or `pip install imageio-ffmpeg`.');

  const isMp4 = outPath.toLowerCase().endsWith('.mp4');
  const activeClips = clips.filter((c) => c.audioFile && c.audioMs > 0);
  const rawVideoDurMs = await probeDurationMs(rawVideoPath, ffprobePath, ffmpegPath);
  const safeTrimMs = Math.max(0, Math.min(Math.round(trimStartMs || 0), Math.max(0, rawVideoDurMs - 1500)));
  const trimStartSec = +(safeTrimMs / 1000).toFixed(3);
  const rawAfterTrimSec = Math.max(1, (rawVideoDurMs - safeTrimMs) / 1000);
  const clampedTargetSec = (Number.isFinite(targetDurSec) && targetDurSec >= 1) ? Math.min(rawAfterTrimSec, targetDurSec) : rawAfterTrimSec;
  const videoDurSec = Math.max(1, clampedTargetSec);
  const trimArgs = safeTrimMs >= 40 ? ['-ss', String(trimStartSec)] : [];
  const trimTailArgs = (rawAfterTrimSec - videoDurSec) > 0.15 ? ['-t', videoDurSec.toFixed(3)] : [];
  const canStreamCopyVideo = Boolean(videoPreEncoded && trimArgs.length === 0 && trimTailArgs.length === 0);
  const tuneArgs = isFastMotion ? [] : ['-tune', 'stillimage'];

  let resolvedBgm = null;
  let synthBgmUsed = null;
  if (bgmPath) {
    const lowerBgm = String(bgmPath).toLowerCase().trim();
    if (['auto', 'minimal', 'upbeat', 'ambient'].includes(lowerBgm)) {
      const preset = lowerBgm === 'auto' ? (isFastMotion ? 'upbeat' : 'minimal') : lowerBgm;
      resolvedBgm = await generateSynthBgm(preset, videoDurSec, ffmpegPath, tmpDir);
      synthBgmUsed = preset;
    } else {
      resolvedBgm = path.resolve(bgmPath);
      if (!fs.existsSync(resolvedBgm)) throw new Error(`BGM file not found: ${resolvedBgm}`);
    }
  }

  if (activeClips.length === 0 && !resolvedBgm) {
    if ((canStreamCopyVideo || !isMp4) && trimArgs.length === 0 && trimTailArgs.length === 0) {
      fs.copyFileSync(rawVideoPath, outPath);
      return { hasAudio: false, videoDurSec: +videoDurSec.toFixed(2) };
    }
    const vEnc = isMp4
      ? ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'fast', ...tuneArgs, '-movflags', '+faststart', '-an']
      : ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '4', '-crf', '20', '-b:v', '3000k', '-an'];
    await execFileAsync(ffmpegPath, [
      '-y', ...trimArgs, '-i', rawVideoPath,
      ...trimTailArgs,
      ...vEnc,
      outPath
    ], { maxBuffer: 16 * 1024 * 1024, timeout: 180000 });
    return { hasAudio: false, videoDurSec: +videoDurSec.toFixed(2) };
  }

  const buildFilter = (useDucking) => {
    const inputArgs = ['-y', ...trimArgs, '-i', rawVideoPath];
    const filterLines = [];
    const mixLabels = [];
    let inputIdx = 1;

    for (let i = 0; i < activeClips.length; i++) {
      const c = activeClips[i];
      inputArgs.push('-i', c.audioFile);
      const delayMs = Math.max(0, Math.round(c.startMs - safeTrimMs));
      const lbl = `v${i}`;
      filterLines.push(`[${inputIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${delayMs}|${delayMs}[${lbl}]`);
      mixLabels.push(`[${lbl}]`);
      inputIdx++;
    }

    let voiceLabel = null;
    if (mixLabels.length === 1) {
      filterLines.push(`${mixLabels[0]}loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[voice_norm]`);
      voiceLabel = '[voice_norm]';
    } else if (mixLabels.length > 1) {
      filterLines.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[voice_norm]`);
      voiceLabel = '[voice_norm]';
    }

    let finalAudioLabel = voiceLabel;
    if (resolvedBgm) {
      inputArgs.push('-stream_loop', '-1', '-i', resolvedBgm);
      const fadeOutDur = Math.min(1.6, +(videoDurSec * 0.25).toFixed(2));
      const fadeOutStart = Math.max(0.5, +(videoDurSec - fadeOutDur).toFixed(2));
      const parsedVol = Number(bgmVolume);
      const defaultVol = synthBgmUsed ? 0.22 : 0.12;
      const vol = (Number.isFinite(parsedVol) && parsedVol > 0) ? Math.min(1, parsedVol) : defaultVol;
      filterLines.push(
        `[${inputIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
        `atrim=0:${videoDurSec.toFixed(3)},asetpts=PTS-STARTPTS,` +
        `volume=${vol.toFixed(3)},` +
        `afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOutStart}:d=${fadeOutDur}[bgm_base]`
      );
      if (voiceLabel && useDucking) {
        // 先将人声静音垫齐至全片总长再分路进 sidechaincompress，防止末句结束后侧链提前 EOF 把尾端 BGM 截停归零
        filterLines.push(`${voiceLabel}apad=whole_dur=${videoDurSec.toFixed(3)},atrim=0:${videoDurSec.toFixed(3)},asetpts=PTS-STARTPTS,asplit=2[v_mix][v_sc]`);
        filterLines.push(`[bgm_base][v_sc]sidechaincompress=threshold=0.025:ratio=3.5:attack=25:release=320:makeup=1[bgm_duck]`);
        filterLines.push(`[v_mix][bgm_duck]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[mixed]`);
        finalAudioLabel = '[mixed]';
      } else if (voiceLabel) {
        filterLines.push(`${voiceLabel}[bgm_base]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[mixed]`);
        finalAudioLabel = '[mixed]';
      } else {
        finalAudioLabel = '[bgm_base]';
      }
    }

    filterLines.push(`${finalAudioLabel}aresample=48000,apad=whole_dur=${videoDurSec.toFixed(3)},atrim=0:${videoDurSec.toFixed(3)},asetpts=PTS-STARTPTS[aout]`);
    return { inputArgs, filterGraph: filterLines.join(';') };
  };

  const encodeArgs = isMp4
    ? (canStreamCopyVideo
      ? ['-c:v', 'copy', '-movflags', '+faststart', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k']
      : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'fast', ...tuneArgs, '-movflags', '+faststart', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k'])
    : ((canStreamCopyVideo || (trimArgs.length === 0 && trimTailArgs.length === 0))
      ? ['-c:v', 'copy', '-c:a', 'libopus', '-ar', '48000', '-b:a', '128k']
      : ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '4', '-crf', '20', '-b:v', '3000k', '-c:a', 'libopus', '-ar', '48000', '-b:a', '128k']);

  const runMux = async (useDucking) => {
    const { inputArgs, filterGraph } = buildFilter(useDucking);
    await execFileAsync(ffmpegPath, [
      ...inputArgs,
      '-filter_complex', filterGraph,
      '-map', '0:v:0',
      '-map', '[aout]',
      ...trimTailArgs,
      ...encodeArgs,
      outPath
    ], { maxBuffer: 16 * 1024 * 1024, timeout: 300000 });
  };

  let duckingApplied = false;
  if (resolvedBgm && activeClips.length > 0 && bgmDucking) {
    try {
      await runMux(true);
      duckingApplied = true;
    } catch {
      await runMux(false);
    }
  } else {
    await runMux(false);
  }

  return {
    hasAudio: true,
    clipCount: activeClips.length,
    bgm: Boolean(resolvedBgm),
    synthBgmPreset: synthBgmUsed,
    bgmDucking: duckingApplied,
    trimStartMs: safeTrimMs,
    videoDurSec: +videoDurSec.toFixed(2)
  };
}
