import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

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
export const DEFAULT_PACE_RATE = { slow: '-8%', normal: '+0%', fast: '+14%' };

export function resolveVoice(voiceArg, provider) {
  if (provider === 'openai') return voiceArg || process.env.OPENAI_TTS_VOICE || 'alloy';
  if (provider === 'macos') return voiceArg || 'Tingting';
  if (!voiceArg) return DEFAULT_EDGE_VOICE;
  return VOICE_ALIASES[voiceArg.toLowerCase()] || voiceArg;
}

function whichCmd(name) {
  try {
    const tool = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(tool, [name], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return out.split(/\r?\n/)[0] || null;
  } catch {
    return null;
  }
}

export function detectFfmpeg() {
  const ffmpeg = process.env.FFMPEG_PATH || whichCmd('ffmpeg');
  const ffprobe = process.env.FFPROBE_PATH || whichCmd('ffprobe');
  return { ffmpeg, ffprobe };
}

function detectEdgeRunner() {
  const direct = whichCmd('edge-tts');
  if (direct) return { cmd: direct, prefix: [] };
  const uvx = whichCmd('uvx');
  if (uvx) return { cmd: uvx, prefix: ['--from', 'edge-tts', 'edge-tts'] };
  const py = whichCmd('python3') || whichCmd('python');
  if (py) {
    try {
      execFileSync(py, ['-c', 'import edge_tts'], { stdio: 'ignore' });
      return { cmd: py, prefix: ['-m', 'edge_tts'] };
    } catch {}
  }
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

  // auto: cross-platform edge-tts first -> OpenAI-compatible API -> macOS say fallback
  const edgeRunner = detectEdgeRunner();
  if (edgeRunner) return { provider: 'edge', runner: edgeRunner };
  if (process.env.OPENAI_API_KEY) return { provider: 'openai', runner: null };
  const say = whichCmd('say');
  if (say) return { provider: 'macos', runner: { cmd: say, prefix: [] } };
  return { provider: 'none', runner: null, fallbackReason: 'No TTS provider found (install uv/edge-tts, set OPENAI_API_KEY, or use macOS say).' };
}

export async function probeDurationMs(filePath, ffprobePath, ffmpegPath = null) {
  if (ffprobePath) {
    const { stdout } = await execFileAsync(ffprobePath, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath
    ]);
    const sec = parseFloat(stdout.trim());
    if (Number.isFinite(sec) && sec > 0) return Math.round(sec * 1000);
  }
  const ff = ffmpegPath || process.env.FFMPEG_PATH || whichCmd('ffmpeg');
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
  throw new Error('ffmpeg or ffprobe is required to measure audio duration. Install ffmpeg (e.g. `brew install ffmpeg`).');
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

function splitLongCue(text, startMs, endMs, maxLen = 30) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen || endMs <= startMs) {
    return [{ startMs, endMs, text: clean }];
  }
  const parts = clean.split(/(?<=[，,；;：:。！？!?])\s*/).filter(Boolean);
  let merged = [];
  if (parts.length <= 1) {
    if (clean.length <= maxLen + 4) return [{ startMs, endMs, text: clean }];
    const mid = Math.ceil(clean.length / 2);
    const spaceIdx = clean.indexOf(' ', Math.max(8, mid - 8));
    const cut = (spaceIdx > 0 && spaceIdx < clean.length - 4) ? spaceIdx : mid;
    merged = [clean.slice(0, cut).trim(), clean.slice(cut).trim()].filter(Boolean);
  } else {
    let buf = '';
    for (const p of parts) {
      if (buf && (buf.length + p.length) > maxLen) {
        merged.push(buf.trim());
        buf = p;
      } else {
        buf += p;
      }
    }
    if (buf.trim()) merged.push(buf.trim());
  }
  if (merged.length <= 1) return [{ startMs, endMs, text: clean }];

  const totalChars = merged.reduce((acc, s) => acc + Math.max(1, s.length), 0);
  const dur = endMs - startMs;
  let cursor = startMs;
  return merged.map((chunk, i) => {
    const segStart = Math.round(cursor);
    const share = (Math.max(1, chunk.length) / totalChars) * dur;
    cursor += share;
    const segEnd = i === merged.length - 1 ? endMs : Math.round(cursor);
    return { startMs: segStart, endMs: Math.max(segStart + 200, segEnd), text: chunk };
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
  // 消除相邻 cue 的微小时间交叠（edge-tts 偶尔出现前句 end 比后句 start 晚 30-50ms）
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
  let cur = 60;
  const usable = Math.max(300, totalMs - 120);
  const out = [];
  chunks.forEach((s, idx) => {
    const startMs = Math.round(cur);
    const dur = (Math.max(2, s.length) / totalWeight) * usable;
    cur += dur;
    const endMs = idx === chunks.length - 1 ? totalMs : Math.round(cur);
    out.push(...splitLongCue(s.trim(), startMs, Math.max(startMs + 250, endMs)));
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
      const absEnd = Math.max(absStart + 250, Math.round(clip.startMs - trimStartMs + c.endMs));
      entries.push(`${seq++}\n${formatSrtTime(absStart)} --> ${formatSrtTime(absEnd)}\n${c.text}\n`);
    }
  }
  return entries.join('\n');
}

async function synthEdge(text, outFile, { runner, voice, rate }) {
  const srtFile = outFile.replace(/\.[^.]+$/, '.srt');
  const args = [
    ...runner.prefix,
    '--voice', voice,
    `--rate=${rate || '+0%'}`,
    `--text=${text}`,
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
      input: text,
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
  await execFileAsync(runner.cmd, ['-v', voice, '-r', String(wpm), '-o', aiffPath, text], { timeout: 45000 });
  return aiffPath;
}

export async function synthesizeSegments(segments, { providerInfo, voice, rate, baseUrl, model, tmpDir, ffprobePath, ffmpegPath = null, concurrency = 3 }) {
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
      const audioMs = await probeDurationMs(actualFile, ffprobePath, ffmpegPath);
      if (!cues.length && audioMs > 0) {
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

export async function muxVideoWithAudio({
  rawVideoPath,
  outPath,
  clips,
  bgmPath,
  bgmVolume = 0.1,
  trimStartMs = 0,
  targetDurSec = null,
  videoPreEncoded = false,
  ffmpegPath,
  ffprobePath,
  tmpDir
}) {
  if (!ffmpegPath) throw new Error('ffmpeg is required to mux audio or encode .mp4. Install with `brew install ffmpeg` (macOS), `apt install ffmpeg` (Linux), or `winget install Gyan.FFmpeg` (Windows).');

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

  // 无旁白且无 BGM：已预编码直拷，否则做首尾裁剪与高质量容器转封装
  if (activeClips.length === 0 && !bgmPath) {
    if ((canStreamCopyVideo || !isMp4) && trimArgs.length === 0 && trimTailArgs.length === 0) {
      fs.copyFileSync(rawVideoPath, outPath);
      return { hasAudio: false, videoDurSec: +videoDurSec.toFixed(2) };
    }
    const vEnc = isMp4
      ? ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'fast', '-tune', 'stillimage', '-movflags', '+faststart', '-an']
      : ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '4', '-crf', '20', '-b:v', '3000k', '-an'];
    await execFileAsync(ffmpegPath, [
      '-y', ...trimArgs, '-i', rawVideoPath,
      ...trimTailArgs,
      ...vEnc,
      outPath
    ], { maxBuffer: 16 * 1024 * 1024, timeout: 180000 });
    return { hasAudio: false, videoDurSec: +videoDurSec.toFixed(2) };
  }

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
    // loudnorm 内部过采样会升频到 96/192kHz，必须紧跟 aresample=48000 锁回标准 48kHz
    filterLines.push(`${mixLabels[0]}loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[voice_norm]`);
    voiceLabel = '[voice_norm]';
  } else if (mixLabels.length > 1) {
    filterLines.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=longest:dropout_transition=0:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[voice_norm]`);
    voiceLabel = '[voice_norm]';
  }

  let finalAudioLabel = voiceLabel;
  if (bgmPath) {
    const resolvedBgm = path.resolve(bgmPath);
    if (!fs.existsSync(resolvedBgm)) throw new Error(`BGM file not found: ${resolvedBgm}`);
    inputArgs.push('-stream_loop', '-1', '-i', resolvedBgm);
    const fadeOutStart = Math.max(0.5, +(videoDurSec - 2.0).toFixed(2));
    const fadeOutDur = Math.min(2.0, +(videoDurSec * 0.25).toFixed(2));
    filterLines.push(
      `[${inputIdx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,` +
      `atrim=0:${videoDurSec.toFixed(3)},asetpts=PTS-STARTPTS,` +
      `volume=${Number(bgmVolume).toFixed(3)},` +
      `afade=t=in:st=0:d=1.2,afade=t=out:st=${fadeOutStart}:d=${fadeOutDur}[bgm]`
    );
    if (voiceLabel) {
      filterLines.push(`${voiceLabel}[bgm]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[mixed]`);
      finalAudioLabel = '[mixed]';
    } else {
      finalAudioLabel = '[bgm]';
    }
  }

  // 保障音频总长与视频对齐，并固定 48kHz 采样率
  filterLines.push(`${finalAudioLabel}aresample=48000,apad=whole_dur=${videoDurSec.toFixed(3)},atrim=0:${videoDurSec.toFixed(3)},asetpts=PTS-STARTPTS[aout]`);

  const filterGraph = filterLines.join(';');

  const encodeArgs = isMp4
    ? (canStreamCopyVideo
      ? ['-c:v', 'copy', '-movflags', '+faststart', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k']
      : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'fast', '-tune', 'stillimage', '-movflags', '+faststart', '-c:a', 'aac', '-ar', '48000', '-b:a', '160k'])
    : ((canStreamCopyVideo || (trimArgs.length === 0 && trimTailArgs.length === 0))
      ? ['-c:v', 'copy', '-c:a', 'libopus', '-ar', '48000', '-b:a', '128k']
      : ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '4', '-crf', '20', '-b:v', '3000k', '-c:a', 'libopus', '-ar', '48000', '-b:a', '128k']);

  await execFileAsync(ffmpegPath, [
    ...inputArgs,
    '-filter_complex', filterGraph,
    '-map', '0:v:0',
    '-map', '[aout]',
    ...trimTailArgs,
    ...encodeArgs,
    outPath
  ], { maxBuffer: 16 * 1024 * 1024, timeout: 300000 });

  return { hasAudio: true, clipCount: activeClips.length, bgm: Boolean(bgmPath), trimStartMs: safeTrimMs, videoDurSec: +videoDurSec.toFixed(2) };
}
