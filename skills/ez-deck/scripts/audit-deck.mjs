#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPlaywright } from './env-detect.mjs';

function parseArgs(argv) {
  const opts = {
    positional: [],
    outDir: null,
    reportPath: null,
    allSteps: false,
    sheet: true,
    summary: true,
    verbose: false,
    theme: null,
    audience: null,
    playwrightFrom: null,
    offline: false,
    waitMs: 550,
    skipEditorCheck: false,
    skipControlsCheck: false,
    skipSvgCheck: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir' || a === '--out') opts.outDir = argv[++i];
    else if (a.startsWith('--out-dir=')) opts.outDir = a.slice('--out-dir='.length);
    else if (a.startsWith('--out=')) opts.outDir = a.slice('--out='.length);
    else if (a === '--report') opts.reportPath = argv[++i];
    else if (a.startsWith('--report=')) opts.reportPath = a.slice('--report='.length);
    else if (a === '--theme') opts.theme = argv[++i];
    else if (a.startsWith('--theme=')) opts.theme = a.slice('--theme='.length);
    else if (a === '--audience') opts.audience = argv[++i];
    else if (a.startsWith('--audience=')) opts.audience = a.slice('--audience='.length);
    else if (a === '--all-steps') opts.allSteps = true;
    else if (a === '--no-sheet') opts.sheet = false;
    else if (a === '--sheet') opts.sheet = true;
    else if (a === '--summary') { opts.summary = true; opts.verbose = false; }
    else if (a === '--verbose' || a === '--full-json') { opts.verbose = true; opts.summary = false; }
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (a.startsWith('--playwright-from=')) opts.playwrightFrom = a.slice('--playwright-from='.length);
    else if (a === '--wait-ms') opts.waitMs = parseInt(argv[++i], 10) || 550;
    else if (a === '--offline') opts.offline = true;
    else if (a === '--skip-editor-check') opts.skipEditorCheck = true;
    else if (a === '--skip-controls-check') opts.skipControlsCheck = true;
    else if (a === '--skip-svg-check') opts.skipSvgCheck = true;
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

function detectCss100vh(html) {
  const styleBlocks = html.match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) || [];
  for (const block of styleBlocks) {
    if (/\b100vh\b/i.test(block)) return true;
  }
  const inlineStyles = html.match(/\bstyle\s*=\s*"[^"]*"/gi) || [];
  for (const attr of inlineStyles) {
    if (/\b100vh\b/i.test(attr)) return true;
  }
  return false;
}

function detectDetachedGsap(html) {
  const m = html.match(/\/\*SLIDE_ANIMATIONS_START\*\/([\s\S]*?)\/\*SLIDE_ANIMATIONS_END\*\//);
  if (!m) return [];
  const block = m[1];
  const warnings = [];
  const lines = block.split('\n');
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//')) return;
    if (/\bgsap\.(to|from|fromTo|timeline)\s*\(/.test(trimmed)) {
      warnings.push({ line: idx + 1, snippet: trimmed.slice(0, 88) });
    }
  });
  return warnings;
}

const opts = parseArgs(process.argv.slice(2));
const htmlArg = opts.positional[0];
if (!htmlArg) {
  console.error('Usage: node audit-deck.mjs <deck.html> [--out-dir <frames-dir>] [--all-steps] [--no-sheet] [--report <audit.json>] [--verbose] [--theme noir|ink|mint|swiss|slate] [--playwright-from <package.json>] [--offline] [--wait-ms 550]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const rawHtml = fs.readFileSync(htmlPath, 'utf8');
const has100vh = detectCss100vh(rawHtml);
const detachedGsapWarnings = detectDetachedGsap(rawHtml);
const hasExternalRuntime = /<script[^>]+data-vendor="deck-runtime"[^>]+src=/i.test(rawHtml);
const isOfflineInlined = rawHtml.includes('data-vendor="roughjs"') && rawHtml.includes('data-vendor="gsap"') && !hasExternalRuntime;

function extractScriptSubtitles(html) {
  const bySlideIdx = new Map();
  const globalSubs = [];
  const markerIdx = html.search(/(?:window\.)?SLIDE_ANIMATIONS\s*=/);
  if (markerIdx < 0) return { bySlideIdx, globalSubs };
  const tail = html.slice(markerIdx);
  const endScript = tail.indexOf('</script>');
  const body = endScript >= 0 ? tail.slice(0, endScript) : tail;

  // 建立 data-slide-id -> slideIndex 映射，同时支持数字键（0:）与命名键（why_not_all:）
  const slideIdToIdx = new Map();
  const sectionRe = /<section\b[^>]*class="[^"]*\bslide\b[^"]*"[^>]*>/gi;
  let secM, secIdx = 0;
  while ((secM = sectionRe.exec(html)) !== null) {
    const idM = secM[0].match(/data-slide-id="([^"]+)"/i);
    if (idM) slideIdToIdx.set(idM[1], secIdx);
    secIdx++;
  }

  // 定位每页动画块起点（兼容数字键 0: / "0": 与命名键 cover: / "why_not_all":）
  const anchors = [];
  const keyRe = /(?:^|[\n,{]\s*)(?:['"]?([A-Za-z0-9_-]+)['"]?)\s*:\s*(?:function\b|\([^)]*\)\s*=>)/gm;
  let km;
  while ((km = keyRe.exec(body)) !== null) {
    const k = km[1];
    if (/^\d+$/.test(k)) anchors.push({ pos: km.index, idx: parseInt(k, 10) });
    else if (slideIdToIdx.has(k)) anchors.push({ pos: km.index, idx: slideIdToIdx.get(k) });
  }
  const resolveIdx = (pos) => {
    let found = -1;
    for (const a of anchors) {
      if (a.pos <= pos) found = a.idx;
      else break;
    }
    return found;
  };

  // 提取 cueSub(..., str) / setSub(str) / setSubtitleDirect(str) 中的所有字符串字面量片段（含 + 拼接）
  const callRe = /\b(?:cueSub|setSub|setSubtitleDirect)\s*\(([\s\S]*?)\)\s*[;,\n]/g;
  let cm;
  while ((cm = callRe.exec(body)) !== null) {
    const argsText = cm[1];
    const parts = [];
    const strRe = /'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g;
    let sm;
    while ((sm = strRe.exec(argsText)) !== null) {
      const raw = sm[1] ?? sm[2] ?? sm[3] ?? '';
      if (raw.trim()) parts.push(raw.replace(/\\n/g, ' ').replace(/\\(['"`\\])/g, '$1'));
    }
    if (!parts.length) continue;
    const text = parts.join(' ').trim();
    const sIdx = resolveIdx(cm.index);
    if (sIdx >= 0) {
      if (!bySlideIdx.has(sIdx)) bySlideIdx.set(sIdx, []);
      bySlideIdx.get(sIdx).push(text);
    } else {
      globalSubs.push(text);
    }
  }
  return { bySlideIdx, globalSubs };
}
const staticScriptSubs = extractScriptSubtitles(rawHtml);

if (opts.outDir) fs.mkdirSync(path.resolve(opts.outDir), { recursive: true });

const { chromium } = loadPlaywright(opts.playwrightFrom, import.meta.url);
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
  offline: opts.offline || isOfflineInlined
});

const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });

const gotoUrlObj = pathToFileURL(htmlPath);
if (opts.theme) gotoUrlObj.searchParams.set('theme', opts.theme);
await page.goto(gotoUrlObj.href, { waitUntil: 'domcontentloaded' });
await page.addStyleTag({
  content: `
    /* 模拟 Orca 深色宿主环境注入的常见 CSS Token，确保 ez-deck 自身不会误用 --card/--border/--muted 等宿主变量导致黑底黑字 */
    :root {
      --foreground: #ffffff !important;
      --background: #141414 !important;
      --card: #161822 !important;
      --card-foreground: #f4f4f5 !important;
      --popover: #161822 !important;
      --muted: #232634 !important;
      --border: #2a2e3f !important;
      --accent: #232634 !important;
      --secondary: #1e2130 !important;
    }
    html, body { margin: 0 !important; padding: 0 !important; background: #141414 !important; }
    .deck-root { padding: 0 !important; max-width: none !important; margin: 0 !important; }
    .stage-frame { width: 1280px !important; height: 720px !important; border-radius: 0 !important; box-shadow: none !important; }
    .deck-bar, .notes-bar, .mobile-sub-bar { display: none !important; }
  `
});
await page.evaluate(() => window.dispatchEvent(new Event('resize')));
await page.waitForTimeout(450);

const deckInitState = await page.evaluate(() => {
  const st = window.__API__ ? window.__API__.getState() : null;
  const root = document.getElementById('deckRoot');
  const t = (st && st.theme) || (root && root.getAttribute('data-theme')) || 'default';
  const dark = Boolean((st && st.dark) || t === 'noir');
  // 安装运行时动态字幕历史记录器，捕获每拍中途被覆盖的 cueSub 文案
  window.__AUDIT_SUB_LOG__ = [];
  const cap = document.getElementById('subCapsule');
  if (cap) {
    const pushCap = () => {
      const txt = (cap.textContent || '').trim();
      if (txt) window.__AUDIT_SUB_LOG__.push(txt);
    };
    pushCap();
    const obs = new MutationObserver(pushCap);
    obs.observe(cap, { childList: true, characterData: true, subtree: true });
    window.__AUDIT_SUB_OBS__ = obs;
  }
  return { total: (st && st.total) || document.querySelectorAll('.slide').length, theme: t, dark };
});
const total = deckInitState.total;
const activeTheme = deckInitState.theme;
const isDarkDeck = deckInitState.dark;
const capturedFrames = [];
const slidesReport = [];
const whiteButtonIssues = [];
const svgTextOverlaps = [];
const svgDomOverlaps = [];
const svgPathTextCollisions = [];
const svgShapeTextCollisions = [];
const svgTextClips = [];
const subtitleCollisions = [];
const lowContrastIssues = [];
const coverIssues = [];
const stepLeakIssues = [];
const stepFlashWarnings = [];
const deadGroupWarnings = [];
const tinyFontWarnings = [];
const staticSlideWarnings = [];
const boxTextSoupWarnings = [];
const textCardRatioWarnings = [];
const jargonMetaphorWarnings = [];
const internalJargonWarnings = [];
const narrationWarnings = [];

function isTooLightColor(rgbStr) {
  const m = (rgbStr || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return false;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) > 210;
}

async function measureStepState(idx, stepNum, isFinalStep) {
  return await page.evaluate(({ idx: slideIdx, stepNum: curS, isFinalStep: finalCheck }) => {
    const slide = document.querySelectorAll('.slide')[slideIdx];
    const body = slide ? slide.querySelector('.s-body') : null;
    const sOverflowY = slide ? Math.max(0, slide.scrollHeight - slide.clientHeight) : 0;
    const sOverflowX = slide ? Math.max(0, slide.scrollWidth - slide.clientWidth) : 0;
    const bOverflowY = body ? Math.max(0, body.scrollHeight - body.clientHeight) : 0;
    const bOverflowX = body ? Math.max(0, body.scrollWidth - body.clientWidth) : 0;
    const hiddenSteps = slide ? slide.querySelectorAll('[data-step]:not(.is-visible)').length : 0;
    const svgPaths = slide ? slide.querySelectorAll('svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg) path, svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg) line, svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg) circle, svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg) rect').length : 0;
    const interactiveCount = (window.__API__ && typeof window.__API__.getInteractiveItems === 'function')
      ? window.__API__.getInteractiveItems().count
      : (slide ? slide.querySelectorAll('[data-deck-item], #qaGrid .qa-btn, .qa-grid .qa-btn').length : 0);

    const btnChecks = [];
    const svgOverlaps = [];
    const domOverlaps = [];
    const pathHits = [];
    const shapeHits = [];
    const svgClips = [];
    const subHits = [];
    const contrastHits = [];
    const coverHits = [];
    const narWarn = [];
    const deadGroups = [];
    const tinyFonts = [];
    let stepSubText = '';
    let stepOnlyText = '';
    let allSlideBaseText = '';
    let mainStageText = '';
    let visualAudit = { hasStageSvg: false, htmlCardCount: 0, primitiveCount: 0, containerPrimitives: 0, semanticPrimitives: 0, svgTextCount: 0, svgTotalChars: 0, longProseTextNodes: 0, plainRectBoxes: 0 };
    let fingerprint = '';

    if (slide) {
      if (finalCheck) {
        slide.querySelectorAll('button').forEach((btn) => {
          const cs = getComputedStyle(btn);
          const txtTarget = btn.querySelector('.qa-qtxt') || btn;
          const tcs = getComputedStyle(txtTarget);
          btnChecks.push({ text: (btn.textContent || '').trim().slice(0, 24), color: tcs.color, bg: cs.backgroundColor });
        });
      }

      const slideRect = slide.getBoundingClientRect();
      const deckRoot = document.getElementById('deckRoot');
      const subtitlesOn = Boolean(deckRoot && deckRoot.classList.contains('subtitles-on'));
      const subEl = document.getElementById('subCapsule');
      const hasSubText = Boolean(subEl && subEl.classList.contains('has-text'));
      const shouldCheckSub = subtitlesOn || hasSubText;

      const isVisibleNode = (node) => {
        let cur = node;
        while (cur && cur !== slide && cur.nodeType === 1) {
          const cs = getComputedStyle(cur);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.08) return false;
          cur = cur.parentElement;
        }
        return true;
      };

      const parseRgb = (str) => {
        const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : parseFloat(m[4]) };
      };
      const relLum = ({ r, g, b }) => {
        const lin = [r, g, b].map((c) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      };
      const contrastRatio = (c1, c2) => {
        const l1 = relLum(c1), l2 = relLum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      };
      const findEffectiveBg = (node) => {
        const stageFrame = document.getElementById('stageFrame');
        const stageBg = stageFrame ? parseRgb(getComputedStyle(stageFrame).backgroundColor) : null;
        const paper = (stageBg && stageBg.a >= 0.95) ? stageBg : { r: 248, g: 248, b: 246, a: 1 };
        const layers = [];
        let cur = node;
        while (cur && cur.nodeType === 1) {
          const bg = parseRgb(getComputedStyle(cur).backgroundColor);
          if (bg && bg.a > 0.02) {
            layers.push(bg);
            if (bg.a >= 0.98) break;
          }
          if (cur === stageFrame) break;
          cur = cur.parentElement;
        }
        let acc = paper;
        for (let k = layers.length - 1; k >= 0; k--) {
          const fg = layers[k];
          const a = Math.min(1, Math.max(0, fg.a));
          acc = {
            r: Math.round(fg.r * a + acc.r * (1 - a)),
            g: Math.round(fg.g * a + acc.g * (1 - a)),
            b: Math.round(fg.b * a + acc.b * (1 - a)),
            a: 1
          };
        }
        return acc;
      };

      // 计算当前拍视觉指纹（覆盖可见文本 + 可见 SVG 图形属性 + 可见卡片），用于检测跨拍零变化/空拍干念
      const visTextParts = [];
      const visSvgTokens = [];
      let visDomCount = 0;
      slide.querySelectorAll('h1, h2, h3, p, li, td, span, blockquote, .r-card, .ed-note-card, .ba-box, [data-step], [data-step-only]').forEach((el) => {
        if (el.closest('.s-foot') || el.closest('.edit-bar') || el.closest('.toc-mask')) return;
        if (!isVisibleNode(el)) return;
        visDomCount++;
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (t) visTextParts.push(t.slice(0, 32));
      });
      slide.querySelectorAll('svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg)').forEach((svg) => {
        if (!isVisibleNode(svg)) return;
        svg.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect, text').forEach((el) => {
          if (!isVisibleNode(el)) return;
          const r = el.getBoundingClientRect();
          if (r.width < 1 && r.height < 1) return;
          const cs = getComputedStyle(el);
          const tag = el.tagName.toLowerCase();
          if (tag === 'text') {
            visSvgTokens.push(`T:${(el.textContent || '').trim().slice(0, 16)}@${Math.round(r.left)},${Math.round(r.top)}`);
          } else {
            visSvgTokens.push(`${tag[0]}:${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}:${cs.fill}:${cs.stroke}:${Math.round((parseFloat(cs.opacity) || 1) * 10)}`);
          }
        });
      });
      const subNow = (subEl && subEl.classList.contains('has-text')) ? (subEl.textContent || '').trim() : '';
      fingerprint = `${visDomCount}|${visTextParts.join(';').slice(0, 800)}|${visSvgTokens.length}|${visSvgTokens.slice(0, 180).join(';')}`;

      if (finalCheck && slideIdx === 0) {
        const h1 = slide.querySelector('h1');
        const hasVisibleH1 = Boolean(h1 && (h1.textContent || '').trim() && isVisibleNode(h1));
        if (!hasVisibleH1) {
          coverHits.push({ page: 1, reason: '第 1 页缺少可见 <h1> 主标题封面，建议设为独立居中标题封面页' });
        }
      }

      // 精准识别 Rough.js hachure/cross-hatch 填充排线，避免误杀多段曲线/折线主路线
      const isRoughHachureFill = (shape, totalLen, boxW, boxH) => {
        if (shape.tagName.toLowerCase() !== 'path') return false;
        const dAttr = shape.getAttribute('d') || '';
        const moveCount = (dAttr.match(/[Mm]/g) || []).length;
        if (moveCount < 6) return false;
        // Rough.js hachure 排线每条独立短线只有 1~2 个绘笔命令（M x y C ...），而连续折线/曲线主路线每个 M 后跟随大量点
        const drawCmds = (dAttr.match(/[LlCcQqSsTtHhVvAa]/g) || []).length;
        const cmdsPerMove = drawCmds / moveCount;
        const perim = Math.max(1, 2 * (boxW + boxH));
        return (moveCount >= 8 && cmdsPerMove <= 2.35 && totalLen > perim * 1.25);
      };

      const domBoxes = [];
      slide.querySelectorAll('.r-card, .ed-note-card, .ba-box, .qa-ans, [data-deck-item-panel], article, aside, blockquote, table, p, h1, h2, h3, li').forEach((el) => {
        if (el.closest('.s-foot') || el.closest('.edit-bar') || el.closest('.toc-mask')) return;
        if (!isVisibleNode(el)) return;
        const r = el.getBoundingClientRect();
        if (r.width < 12 || r.height < 10) return;
        const hasDirectText = (el.textContent || '').trim().length > 0;
        const cs = getComputedStyle(el);
        const bg = parseRgb(cs.backgroundColor);
        const isCardLike = (bg && bg.a >= 0.4) || parseFloat(cs.borderLeftWidth) >= 2 || parseFloat(cs.borderWidth) >= 1;
        if (hasDirectText || isCardLike) {
          domBoxes.push({ el, r, label: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 22) || el.className || el.tagName });
        }
      });

      const textBoxes = [];
      const svgStrokes = [];
      const svgSolidShapes = [];
      slide.querySelectorAll('svg').forEach((svg) => {
        if (svg.classList.contains('r-card-svg') || svg.classList.contains('ed-wave-svg') || svg.classList.contains('s-rule-svg')) return;
        if (!isVisibleNode(svg)) return;
        const svgCs = getComputedStyle(svg);
        const svgRect = svg.getBoundingClientRect();
        if (svgRect.width < 10 || svgRect.height < 10) return;
        const clipRect = svgCs.overflow === 'visible'
          ? slideRect
          : {
              left: Math.max(slideRect.left, svgRect.left),
              right: Math.min(slideRect.right, svgRect.right),
              top: Math.max(slideRect.top, svgRect.top),
              bottom: Math.min(slideRect.bottom, svgRect.bottom)
            };

        const vb = svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width > 0 && svg.viewBox.baseVal.height > 0
          ? svg.viewBox.baseVal
          : null;

        // 检测终态仍为 opacity: 0 的含路径死组（排除 data-step / data-step-only / 刻意隐藏标记）
        if (finalCheck) {
          svg.querySelectorAll('g').forEach((grp) => {
            if (grp.hasAttribute('data-step') || grp.hasAttribute('data-step-only') || grp.getAttribute('data-hidden-ok') === '1') return;
            const gcs = getComputedStyle(grp);
            if (parseFloat(gcs.opacity) <= 0.02) {
              const drawnChildren = grp.querySelectorAll('path, line, polyline, polygon, circle, rect').length;
              if (drawnChildren >= 1) {
                const parentVis = grp.parentElement ? parseFloat(getComputedStyle(grp.parentElement).opacity) > 0.1 : true;
                if (parentVis) {
                  deadGroups.push({ page: slideIdx + 1, id: grp.id || grp.getAttribute('class') || 'anonymous-g', childShapes: drawnChildren });
                }
              }
            }
          });
        }

        // 采集可见有描边路线/折线/山峰
        svg.querySelectorAll('path, line, polyline').forEach((shape) => {
          if (!isVisibleNode(shape)) return;
          const scs = getComputedStyle(shape);
          if (!scs.stroke || scs.stroke === 'none') return;
          const strokeRgb = parseRgb(scs.stroke);
          if (strokeRgb && strokeRgb.a <= 0.35) return;
          const sw = parseFloat(scs.strokeWidth) || 0;
          const op = parseFloat(scs.opacity);
          const sop = parseFloat(scs.strokeOpacity);
          if (sw < 0.7 || (Number.isFinite(op) && op < 0.24) || (Number.isFinite(sop) && sop < 0.24)) return;
          const tag = (shape.tagName || '').toLowerCase();
          // <line> 与 <polyline> 天生无闭合填充面积，但浏览器默认 computed fill 为 rgb(0,0,0)，必须豁免 fill 检查
          if (tag !== 'line' && tag !== 'polyline') {
            const fillRgb = scs.fill && scs.fill !== 'none' ? parseRgb(scs.fill) : null;
            if (fillRgb && fillRgb.a > 0.25) return;
          }
          let totalLen = 0;
          try { totalLen = typeof shape.getTotalLength === 'function' ? shape.getTotalLength() : 0; } catch { totalLen = 0; }
          if (!Number.isFinite(totalLen) || totalLen < 12 || totalLen > 12000) return;
          const ctm = typeof shape.getScreenCTM === 'function' ? shape.getScreenCTM() : null;
          if (!ctm) return;
          const samples = Math.min(180, Math.max(8, Math.ceil(totalLen / 5)));
          const pts = [];
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (let s = 0; s <= samples; s++) {
            try {
              const p = shape.getPointAtLength((totalLen * s) / samples);
              const sx = p.x * ctm.a + p.y * ctm.c + ctm.e;
              const sy = p.x * ctm.b + p.y * ctm.d + ctm.f;
              pts.push([sx, sy]);
              if (sx < minX) minX = sx;
              if (sx > maxX) maxX = sx;
              if (sy < minY) minY = sy;
              if (sy > maxY) maxY = sy;
            } catch {}
          }
          if (pts.length < 2) return;
          const boxW = maxX - minX, boxH = maxY - minY;
          if (isRoughHachureFill(shape, totalLen, boxW, boxH)) return;
          const first = pts[0], last = pts[pts.length - 1];
          const closedDist = Math.hypot(first[0] - last[0], first[1] - last[1]);
          if (closedDist < 6 && boxW > 30 && boxH > 22) return;
          svgStrokes.push({ svg, shape, pts, minX, maxX, minY, maxY, sw });
        });

        const svgBg = findEffectiveBg(svg);
        // 采集实心圆点、实心小旗面/图标（用于捕获圆点撞字与旗面盖字）
        svg.querySelectorAll('circle, ellipse, path, polygon').forEach((shape) => {
          if (!isVisibleNode(shape)) return;
          const scs = getComputedStyle(shape);
          const fillRgb = scs.fill && scs.fill !== 'none' ? parseRgb(scs.fill) : null;
          if (!fillRgb || fillRgb.a < 0.45) return;
          const op = parseFloat(scs.opacity);
          if (Number.isFinite(op) && op < 0.35) return;
          const sr = shape.getBoundingClientRect();
          if (sr.width < 5 || sr.height < 5) return;
          // 排除超大背景容器底板（如整页底框/大卡片背景），聚焦小图标、圆点与旗面（≤ 96×64）
          if (sr.width > 96 || sr.height > 64) return;
          // 排除与画布背景同色的空心圆（兼容亮色纸底与 noir 暗底）
          const isNearPaper = (fillRgb.r > 236 && fillRgb.g > 232 && fillRgb.b > 220);
          const isNearSvgBg = svgBg && (Math.abs(fillRgb.r - svgBg.r) + Math.abs(fillRgb.g - svgBg.g) + Math.abs(fillRgb.b - svgBg.b) < 28);
          if (isNearPaper || isNearSvgBg) return;
          svgSolidShapes.push({ svg, shape, r: sr, tag: shape.tagName.toLowerCase() });
        });

        svg.querySelectorAll('text').forEach((el) => {
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt || !isVisibleNode(el)) return;
          const r = el.getBoundingClientRect();
          if (r.width < 3 || r.height < 3) return;
          textBoxes.push({ el, svg, txt, r, clipRect });

          const tcs = getComputedStyle(el);
          const fontSizePx = parseFloat(tcs.fontSize) || 0;
          if (finalCheck && txt.length >= 2 && fontSizePx > 0 && fontSizePx < 11.2) {
            tinyFonts.push({ page: slideIdx + 1, kind: 'svg-text', text: txt.slice(0, 20), fontSize: +fontSizePx.toFixed(1) });
          }

          if (finalCheck) {
            const tOp = parseFloat(tcs.opacity);
            const fOp = parseFloat(tcs.fillOpacity);
            const tFill = parseRgb(tcs.fill);
            if (txt.length >= 2 && tFill && tFill.a >= 0.45 && (!Number.isFinite(tOp) || tOp >= 0.45) && (!Number.isFinite(fOp) || fOp >= 0.45)) {
              // 优先查找紧密包裹文字的实心 SVG 背景块（如 badge 胶囊、深色按钮、卡片底框），再回退到 svgBg，杜绝 noir 下亮胶囊深字误报
              let effectiveSvgBg = svgBg;
              let bestWrapArea = Infinity;
              svg.querySelectorAll('rect, circle, ellipse, polygon').forEach((bgShape) => {
                if (!isVisibleNode(bgShape)) return;
                const bcs = getComputedStyle(bgShape);
                const bf = parseRgb(bcs.fill);
                const bfo = parseFloat(bcs.fillOpacity);
                const bo = parseFloat(bcs.opacity);
                const effA = (bf ? bf.a : 0) * (Number.isFinite(bfo) ? bfo : 1) * (Number.isFinite(bo) ? bo : 1);
                if (!bf || effA < 0.72) return;
                const br = bgShape.getBoundingClientRect();
                if (br.left <= r.left + 3 && br.right >= r.right - 3 && br.top <= r.top + 3 && br.bottom >= r.bottom - 3) {
                  const area = br.width * br.height;
                  if (area < bestWrapArea) {
                    bestWrapArea = area;
                    effectiveSvgBg = effA >= 0.96
                      ? { r: bf.r, g: bf.g, b: bf.b, a: 1 }
                      : {
                          r: Math.round(bf.r * effA + svgBg.r * (1 - effA)),
                          g: Math.round(bf.g * effA + svgBg.g * (1 - effA)),
                          b: Math.round(bf.b * effA + svgBg.b * (1 - effA)),
                          a: 1
                        };
                  }
                }
              });
              const isLightInk = (0.299 * tFill.r + 0.587 * tFill.g + 0.114 * tFill.b) > 210;
              if (!isLightInk || bestWrapArea < Infinity) {
                const ratio = contrastRatio(tFill, effectiveSvgBg);
                if (ratio < 3.0) {
                  contrastHits.push({
                    page: slideIdx + 1,
                    text: txt.slice(0, 24),
                    ratio: +ratio.toFixed(2),
                    color: tcs.fill
                  });
                }
              }
            }
          }

          const sides = new Set();
          if (r.left < clipRect.left - 3) sides.add('left');
          if (r.right > clipRect.right + 3) sides.add('right');
          if (r.top < clipRect.top - 3) sides.add('top');
          if (r.bottom > clipRect.bottom + 3) sides.add('bottom');
          if (svgCs.overflow !== 'visible' && vb) {
            try {
              const bb = el.getBBox();
              if (bb.width > 0 && bb.height > 0) {
                let minX = bb.x, maxX = bb.x + bb.width, minY = bb.y, maxY = bb.y + bb.height;
                const svgCtm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
                const elCtm = typeof el.getScreenCTM === 'function' ? el.getScreenCTM() : null;
                if (svgCtm && elCtm) {
                  const m = svgCtm.inverse().multiply(elCtm);
                  const corners = [
                    [bb.x, bb.y],
                    [bb.x + bb.width, bb.y],
                    [bb.x, bb.y + bb.height],
                    [bb.x + bb.width, bb.y + bb.height]
                  ];
                  minX = Infinity; maxX = -Infinity; minY = Infinity; maxY = -Infinity;
                  for (const [cx, cy] of corners) {
                    const vx = cx * m.a + cy * m.c + m.e;
                    const vy = cx * m.b + cy * m.d + m.f;
                    if (vx < minX) minX = vx;
                    if (vx > maxX) maxX = vx;
                    if (vy < minY) minY = vy;
                    if (vy > maxY) maxY = vy;
                  }
                }
                if (minX < vb.x - 3) sides.add('left');
                if (maxX > vb.x + vb.width + 3) sides.add('right');
                if (minY < vb.y - 3) sides.add('top');
                if (maxY > vb.y + vb.height + 3) sides.add('bottom');
              }
            } catch {}
          }
          if (sides.size > 0 && finalCheck) {
            svgClips.push({
              page: slideIdx + 1,
              text: txt.slice(0, 28),
              clippedSides: Array.from(sides),
              pos: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]
            });
          }

          if (finalCheck) {
            for (const d of domBoxes) {
              if (d.el.contains(svg) || svg.contains(d.el)) continue;
              const ix = Math.min(r.right, d.r.right) - Math.max(r.left, d.r.left);
              const iy = Math.min(r.bottom, d.r.bottom) - Math.max(r.top, d.r.top);
              if (ix < 8 || iy < 5) continue;
              const textArea = Math.max(1, r.width * r.height);
              if ((ix * iy) / textArea >= 0.16) {
                domOverlaps.push({
                  page: slideIdx + 1,
                  svgText: txt.slice(0, 24),
                  domBlock: d.label,
                  overlapPx: [Math.round(ix), Math.round(iy)]
                });
                break;
              }
            }
          }
        });
      });

      // 检测实心圆点/旗面撞字（排除合法的文字底徽章/圆圈包字）
      for (const tb of textBoxes) {
        if (tb.txt.length < 2) continue;
        if (tb.r.width < 14 || tb.r.height < 9) continue;
        const tArea = tb.r.width * tb.r.height;
        for (const sh of svgSolidShapes) {
          if (sh.svg !== tb.svg) continue;
          const sr = sh.r;
          // 若图形完全包裹文字（如胶囊按钮、实心圆徽章里的白字），属于合法底块，跳过
          const fullyWraps = sr.left <= tb.r.left + 2 && sr.right >= tb.r.right - 2 && sr.top <= tb.r.top + 2 && sr.bottom >= tb.r.bottom - 2;
          if (fullyWraps) continue;
          const ix = Math.min(tb.r.right, sr.right) - Math.max(tb.r.left, sr.left);
          const iy = Math.min(tb.r.bottom, sr.bottom) - Math.max(tb.r.top, sr.top);
          if (ix < 2.5 || iy < 3) continue;
          const interArea = ix * iy;
          const sArea = sr.width * sr.height;
          // 若实心圆点/旗面切入文字区域 >= 9px^2 且占较小一方面积 >= 14%，判定为撞字/盖字
          if (interArea >= 9 && (interArea / Math.min(tArea, sArea)) >= 0.14) {
            shapeHits.push({
              page: slideIdx + 1,
              step: curS,
              shape: sh.tag,
              text: tb.txt.slice(0, 24),
              overlapPx: [Math.round(ix), Math.round(iy)],
              pos: [Math.round(tb.r.left), Math.round(tb.r.top)]
            });
            break;
          }
        }
      }

      // 逐拍检测 SVG 路线/箭头/山峰是否贯穿同一画布的 <text> 字心（覆盖 data-step-only 中间拍）
      for (const tb of textBoxes) {
        if (tb.txt.length <= 2 && !/[\u4e00-\u9fffA-Za-z0-9]/.test(tb.txt)) continue;
        if (tb.r.width < 12 || tb.r.height < 9) continue;
        const insetX = Math.min(5, tb.r.width * 0.12);
        const insetY = Math.min(3.5, tb.r.height * 0.18);
        const core = {
          left: tb.r.left + insetX,
          right: tb.r.right - insetX,
          top: tb.r.top + insetY,
          bottom: tb.r.bottom - insetY
        };
        if (core.right - core.left < 6 || core.bottom - core.top < 5) continue;
        let hitStrokeCount = 0;
        let maxSpan = 0;
        for (const st of svgStrokes) {
          if (st.svg !== tb.svg) continue;
          if (st.maxX < core.left || st.minX > core.right || st.maxY < core.top || st.minY > core.bottom) continue;
          let hits = 0;
          let hMinX = Infinity, hMaxX = -Infinity, hMinY = Infinity, hMaxY = -Infinity;
          let hasAbove = false, hasBelow = false, hasLeft = false, hasRight = false;
          for (const [px, py] of st.pts) {
            if (px >= core.left && px <= core.right && py >= core.top && py <= core.bottom) {
              hits++;
              if (px < hMinX) hMinX = px;
              if (px > hMaxX) hMaxX = px;
              if (py < hMinY) hMinY = py;
              if (py > hMaxY) hMaxY = py;
            }
            if (px >= core.left && px <= core.right) {
              if (py < tb.r.top - 2) hasAbove = true;
              if (py > tb.r.bottom + 2) hasBelow = true;
            }
            if (py >= core.top && py <= core.bottom) {
              if (px < tb.r.left - 2) hasLeft = true;
              if (px > tb.r.right + 2) hasRight = true;
            }
          }
          const span = hits >= 2 ? Math.hypot(hMaxX - hMinX, hMaxY - hMinY) : 0;
          const cleanThrough = hits >= 1 && ((hasAbove && hasBelow) || (hasLeft && hasRight));
          if ((hits >= 2 && span >= 6) || cleanThrough) {
            hitStrokeCount++;
            maxSpan = Math.max(maxSpan, cleanThrough ? Math.max(span, Math.min(tb.r.height, tb.r.width)) : span);
          }
        }
        if (maxSpan >= 8 || hitStrokeCount >= 2) {
          pathHits.push({
            page: slideIdx + 1,
            step: curS,
            kind: 'svg-path-text',
            text: tb.txt.slice(0, 24),
            hitStrokes: hitStrokeCount,
            spanPx: Math.round(maxSpan),
            pos: [Math.round(tb.r.left), Math.round(tb.r.top)]
          });
        }
      }

      if (finalCheck) {
        // 检测透明 HTML 正文/结语块是否直接压在背景 SVG 山峰/路径上
        for (const d of domBoxes) {
          const tag = d.el.tagName.toLowerCase();
          if (!['p', 'h2', 'h3', 'blockquote'].includes(tag)) continue;
          const dcs = getComputedStyle(d.el);
          const dbg = parseRgb(dcs.backgroundColor);
          if (dbg && dbg.a >= 0.72) continue;
          let hasOpaqueParentCard = false;
          let pCur = d.el.parentElement;
          while (pCur && pCur !== slide) {
            const pbg = parseRgb(getComputedStyle(pCur).backgroundColor);
            if (pbg && pbg.a >= 0.72) { hasOpaqueParentCard = true; break; }
            pCur = pCur.parentElement;
          }
          if (hasOpaqueParentCard) continue;
          const box = { left: d.r.left + 4, right: d.r.right - 4, top: d.r.top + 3, bottom: d.r.bottom - 3 };
          if (box.right - box.left < 16 || box.bottom - box.top < 10) continue;
          let hitStrokeCount = 0;
          let maxSpan = 0;
          for (const st of svgStrokes) {
            if (d.el.contains(st.svg) || st.svg.contains(d.el)) continue;
            if (st.maxX < box.left || st.minX > box.right || st.maxY < box.top || st.minY > box.bottom) continue;
            let hits = 0;
            let hMinX = Infinity, hMaxX = -Infinity, hMinY = Infinity, hMaxY = -Infinity;
            for (const [px, py] of st.pts) {
              if (px >= box.left && px <= box.right && py >= box.top && py <= box.bottom) {
                hits++;
                if (px < hMinX) hMinX = px;
                if (px > hMaxX) hMaxX = px;
                if (py < hMinY) hMinY = py;
                if (py > hMaxY) hMaxY = py;
              }
            }
            if (hits >= 2) {
              hitStrokeCount++;
              maxSpan = Math.max(maxSpan, Math.hypot(hMaxX - hMinX, hMaxY - hMinY));
            }
          }
          if (hitStrokeCount >= 2 || maxSpan >= 18) {
            pathHits.push({
              page: slideIdx + 1,
              kind: 'dom-over-svg-path',
              text: d.label,
              hitStrokes: hitStrokeCount,
              spanPx: Math.round(maxSpan)
            });
          }
        }
      }

      // 专项检验字幕防遮挡：即便默认关闭字幕，只要本拍定义了字幕，亦临时开启 subtitles-on（触发 .s-body 自动让位）后实测 SVG/DOM/页脚零遮挡并即刻还原
      if (shouldCheckSub) {
        const tempEnabled = Boolean(deckRoot && !subtitlesOn);
        if (tempEnabled) deckRoot.classList.add('subtitles-on');
        try {
          const isChromeNone = Boolean(deckRoot && deckRoot.classList.contains('chrome-none'));
          const laneBottom = isChromeNone ? 16 : 40;
          const laneTop = laneBottom + 44; // 精致双行安全区（13px × 2 行 ≈ 44px）
          const safeBox = {
            left: slideRect.left + 230,
            right: slideRect.right - 230,
            top: slideRect.bottom - laneTop,
            bottom: slideRect.bottom - laneBottom
          };
          let subBox = safeBox;
          if (subEl && subEl.classList.contains('has-text')) {
            const sr = subEl.getBoundingClientRect();
            if (sr.width > 10 && sr.height > 10) {
              subBox = {
                left: Math.min(safeBox.left, sr.left),
                right: Math.max(safeBox.right, sr.right),
                top: Math.min(safeBox.top, sr.top),
                bottom: Math.max(safeBox.bottom, sr.bottom)
              };
            }
          }

          slide.querySelectorAll('svg').forEach((svg) => {
            if (svg.classList.contains('r-card-svg') || svg.classList.contains('ed-wave-svg') || svg.classList.contains('s-rule-svg')) return;
            if (!isVisibleNode(svg)) return;
            svg.querySelectorAll('text').forEach((el) => {
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || !isVisibleNode(el)) return;
              const r = el.getBoundingClientRect();
              if (r.width < 3 || r.height < 3) return;
              const ix = Math.min(r.right, subBox.right) - Math.max(r.left, subBox.left);
              const iy = Math.min(r.bottom, subBox.bottom) - Math.max(r.top, subBox.top);
              if (ix >= 8 && iy >= 5) {
                subHits.push({
                  page: slideIdx + 1,
                  step: curS,
                  kind: 'svg-subtitle',
                  text: txt.slice(0, 28),
                  pos: [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)],
                  subtitleSafeTop: Math.round(subBox.top)
                });
              }
            });
          });

          const foot = slide.querySelector('.s-foot');
          if (foot && isVisibleNode(foot)) {
            const fr = foot.getBoundingClientRect();
            const fiy = Math.min(fr.bottom, subBox.bottom) - Math.max(fr.top, subBox.top);
            if (fiy >= 3) {
              subHits.push({
                page: slideIdx + 1,
                step: curS,
                kind: 'footer-subtitle',
                text: (foot.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24),
                pos: [Math.round(fr.left), Math.round(fr.top), Math.round(fr.bottom)],
                subtitleSafeBottom: Math.round(subBox.bottom)
              });
            }
          }

          const seenSubDom = new Set();
          slide.querySelectorAll('div, article, aside, blockquote, table, p, li, [data-step]').forEach((el) => {
            if (el.closest('.s-foot') || el.closest('.edit-bar') || el.closest('.toc-mask') || el.closest('.sub-capsule')) return;
            if (el.classList.contains('s-body') || el.classList.contains('ed-cover-hero') || el.classList.contains('ed-outro-hero') || el.classList.contains('ed-map-split') || el.classList.contains('ed-map-pane') || el.classList.contains('ed-side-pane')) return;
            if (!isVisibleNode(el)) return;
            const r = el.getBoundingClientRect();
            if (r.width < 20 || r.height < 14 || r.height > 260 || r.width > 1160) return;
            const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt) return;
            const cs = getComputedStyle(el);
            const bg = parseRgb(cs.backgroundColor);
            const isCardLike = (bg && bg.a >= 0.35) || parseFloat(cs.borderWidth) >= 0.8 || parseFloat(cs.borderLeftWidth) >= 2;
            const isTextBlock = ['p', 'li', 'blockquote', 'table'].includes(el.tagName.toLowerCase());
            if (!isCardLike && !isTextBlock) return;
            const ix = Math.min(r.right, subBox.right) - Math.max(r.left, subBox.left);
            const iy = Math.min(r.bottom, subBox.bottom) - Math.max(r.top, subBox.top);
            if (ix >= 24 && iy >= 4) {
              const label = txt.slice(0, 22);
              const key = `${Math.round(r.left)}:${Math.round(r.top)}:${label}`;
              if (!seenSubDom.has(key)) {
                seenSubDom.add(key);
                subHits.push({
                  page: slideIdx + 1,
                  step: curS,
                  kind: 'dom-subtitle',
                  text: label,
                  pos: [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)],
                  subtitleSafeTop: Math.round(subBox.top)
                });
              }
            }
          });
        } finally {
          if (tempEnabled) deckRoot.classList.remove('subtitles-on');
        }
      }

      if (finalCheck) {
        slide.querySelectorAll('p, li, td, th, h1, h2, h3, span, div, dt, dd, label, small, strong, em, code').forEach((el) => {
          if (el.closest('.s-foot') || el.closest('.edit-bar') || el.closest('.toc-mask') || el.closest('.sub-capsule') || el.closest('.eyebrow')) return;
          if (!isVisibleNode(el)) return;
          const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.nodeValue || '').trim().length > 0);
          if (!hasDirectText) return;
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (txt.length < 2) return;
          const cs = getComputedStyle(el);
          const fontSizePx = parseFloat(cs.fontSize) || 0;
          if (fontSizePx > 0 && fontSizePx < 11.2 && !el.classList.contains('code-ref') && !el.classList.contains('badge')) {
            tinyFonts.push({ page: slideIdx + 1, kind: 'dom-text', text: txt.slice(0, 20), fontSize: +fontSizePx.toFixed(1) });
          }
          const op = parseFloat(cs.opacity);
          if (Number.isFinite(op) && op < 0.45) return;
          const fg = parseRgb(cs.color);
          if (!fg || fg.a < 0.45) return;
          const bg = findEffectiveBg(el);
          const ratio = contrastRatio(fg, bg);
          if (ratio < 3.0) {
            contrastHits.push({
              page: slideIdx + 1,
              text: txt.slice(0, 24),
              ratio: +ratio.toFixed(2),
              color: cs.color
            });
          }
        });
      }

      for (let aIdx = 0; aIdx < textBoxes.length; aIdx++) {
        for (let bIdx = aIdx + 1; bIdx < textBoxes.length; bIdx++) {
          const A = textBoxes[aIdx];
          const B = textBoxes[bIdx];
          if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
          const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
          const iy = Math.min(A.r.bottom - 1.5, B.r.bottom - 1.5) - Math.max(A.r.top + 1.5, B.r.top + 1.5);
          if (ix < 8 || iy < 4) continue;
          const interArea = ix * iy;
          const minArea = Math.max(1, Math.min(A.r.width * A.r.height, B.r.width * B.r.height));
          if (interArea / minArea >= 0.14) {
            svgOverlaps.push({
              page: slideIdx + 1,
              step: curS,
              a: A.txt.slice(0, 24),
              b: B.txt.slice(0, 24),
              overlapPx: [Math.round(ix), Math.round(iy)],
              aPos: [Math.round(A.r.left), Math.round(A.r.top)],
              bPos: [Math.round(B.r.left), Math.round(B.r.top)]
            });
          }
        }
      }

      // 每拍采集动态字幕 #subCapsule 与当前可见 [data-step-only] 文案（防止漏扫 cueSub 与中间拍违规词）
      const stepSubCapsule = document.getElementById('subCapsule');
      if (stepSubCapsule && (stepSubCapsule.textContent || '').trim()) {
        stepSubText = (stepSubCapsule.textContent || '').trim();
      }
      const stepOnlyParts = [];
      slide.querySelectorAll('[data-step-only]').forEach((el) => {
        if (isVisibleNode(el)) {
          const t = (el.textContent || '').trim();
          if (t) stepOnlyParts.push(t);
        }
      });
      stepOnlyText = stepOnlyParts.join(' ');

      if (finalCheck) {
        const countReadable = (str) => {
          const s = String(str || '').trim();
          if (!s) return 0;
          const cjk = (s.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
          const en = (s.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_.-]+/g) || [])
            .reduce((acc, w) => acc + Math.min(3, Math.max(1, w.length / 4)), 0);
          return Math.round(cjk + en);
        };
        const stageSvgs = Array.from(slide.querySelectorAll('svg:not(.r-card-svg):not(.ed-wave-svg):not(.s-rule-svg)'))
          .filter((svg) => {
            const r = svg.getBoundingClientRect();
            return r.width >= 120 && r.height >= 80 && isVisibleNode(svg);
          });
        const cardSet = new Set();
        slide.querySelectorAll('.r-card, .ba-box, .wall-col, .m-col, .ed-note-card, .kpi-card').forEach((el) => {
          if (isVisibleNode(el)) cardSet.add(el);
        });
        // 补充识别自定义多列卡片网格子项（如 .era-cell 等带边框圆角背景的卡片）
        if (body) {
          body.querySelectorAll('div').forEach((grid) => {
            if (!isVisibleNode(grid)) return;
            const gcs = getComputedStyle(grid);
            if (gcs.display !== 'grid') return;
            const cols = (gcs.gridTemplateColumns || '').trim().split(/\s+/).filter(Boolean).length;
            if (cols < 2) return;
            Array.from(grid.children).forEach((ch) => {
              if (!isVisibleNode(ch) || ch.tagName.toLowerCase() === 'svg') return;
              const ccs = getComputedStyle(ch);
              const bw = parseFloat(ccs.borderTopWidth) || parseFloat(ccs.borderLeftWidth) || 0;
              const br = parseFloat(ccs.borderRadius) || 0;
              const cr = ch.getBoundingClientRect();
              if (bw >= 0.8 && br >= 6 && cr.width >= 140 && cr.height >= 55) cardSet.add(ch);
            });
          });
        }
        const htmlCardCount = cardSet.size;
        const CONTAINER_PRIMS = new Set(['context-panel', 'payload-card', 'notification', 'app-window', 'terminal']);
        let primitiveCount = 0;
        let containerPrimitives = 0;
        let semanticPrimitives = 0;
        let svgTextCount = 0;
        let svgTotalChars = 0;
        let longProseTextNodes = 0;
        let plainRectBoxes = 0;
        stageSvgs.forEach((svg) => {
          svg.querySelectorAll('[data-ez-primitive]').forEach((pEl) => {
            if (!isVisibleNode(pEl)) return;
            primitiveCount++;
            const kind = pEl.getAttribute('data-ez-primitive') || '';
            if (CONTAINER_PRIMS.has(kind)) containerPrimitives++;
            else semanticPrimitives++;
          });
          // 统计容器类原语单行组合字数（label + meta）防止把长句拆成两行绕过
          svg.querySelectorAll('[data-ez-primitive="context-panel"] > g').forEach((rowG) => {
            if (!isVisibleNode(rowG)) return;
            const rowTexts = Array.from(rowG.querySelectorAll('text')).map((t) => (t.textContent || '').trim()).filter(Boolean);
            if (rowTexts.length >= 2) {
              const combined = rowTexts.slice(0, 2).join(' ');
              if (countReadable(combined) >= 28) longProseTextNodes++;
            }
          });
          svg.querySelectorAll('text').forEach((tEl) => {
            if (!isVisibleNode(tEl)) return;
            const txt = (tEl.textContent || '').trim();
            if (!txt) return;
            const rc = countReadable(txt);
            const cjk = (txt.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
            svgTextCount++;
            svgTotalChars += rc;
            if (rc >= 20 || cjk >= 16) longProseTextNodes++;
          });
          // 统计非具象原语内的裸大矩形框（SVG <rect> 或 Rough.js 路径盒）
          svg.querySelectorAll('rect, g').forEach((el) => {
            if (!isVisibleNode(el)) return;
            if (el.closest('[data-ez-primitive]')) return;
            if (el.tagName.toLowerCase() === 'g') {
              if (el.querySelector('g, text')) return;
              const paths = el.querySelectorAll('path');
              if (paths.length === 0 || paths.length > 4) return;
            }
            const r = el.getBoundingClientRect();
            if (r.width >= 130 && r.height >= 46 && r.width < 1180 && r.height < 520) {
              plainRectBoxes++;
            }
          });
        });
        visualAudit = {
          hasStageSvg: svgPaths > 2 && stageSvgs.length > 0,
          htmlCardCount,
          primitiveCount,
          containerPrimitives,
          semanticPrimitives,
          svgTextCount,
          svgTotalChars,
          longProseTextNodes,
          plainRectBoxes
        };

        allSlideBaseText = [
          slide.textContent || '',
          slide.getAttribute('data-title') || '',
          slide.getAttribute('data-note') || '',
          ...Array.from(slide.attributes)
            .filter((a) => /^data-(subtitle|narration)/.test(a.name))
            .map((a) => a.value || '')
        ].join(' ');
        const stageClone = body ? body.cloneNode(true) : null;
        mainStageText = [
          slide.querySelector('.ed-title, h1, h2')?.textContent || '',
          stageClone ? stageClone.textContent : ''
        ].join(' ');

        const maxS = parseInt(slide.getAttribute('data-max-step') || '1', 10) || 1;
        const declaredSteps = [];
        for (const attr of Array.from(slide.attributes)) {
          const m = attr.name.match(/^data-narration-step-(\d+)$/);
          if (m) declaredSteps.push(parseInt(m[1], 10));
        }
        if (declaredSteps.length > 0) {
          const outOfRange = declaredSteps.filter((n) => n < 1 || n > maxS);
          const missing = [];
          for (let k = 1; k <= maxS; k++) {
            if (!declaredSteps.includes(k)) missing.push(k);
          }
          if (outOfRange.length || missing.length) {
            narWarn.push({ page: slideIdx + 1, maxStep: maxS, missingSteps: missing, outOfRangeSteps: outOfRange });
          }
        }
      }
    }

    return {
      page: slideIdx + 1, step: curS, sOverflowY, sOverflowX, bOverflowY, bOverflowX,
      hiddenSteps, svgPaths, interactiveCount, btnChecks,
      svgOverlaps, domOverlaps, pathHits, shapeHits, svgClips, subHits, contrastHits, coverHits,
      narWarn, deadGroups, tinyFonts, stepSubText, stepOnlyText, allSlideBaseText, mainStageText, visualAudit, fingerprint
    };
  }, { idx, stepNum, isFinalStep });
}

function dedupeIssues(list, keyFn) {
  const seen = new Set();
  return list.filter((item) => {
    const k = keyFn(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const TECH_SLIDE_RE = /\b(HTTP|MCP|JSON|API|SQL|JWT|SDK|CLI|Schema|Prompt|Worker|Tool|Cache|Queue|Git|Docker|Node|TS|JS|BFS|URL|S3|REST|BFF)\b|接口|工具|沙箱|网关|缓存|服务|代码|协议/;
const UNIVERSAL_METAPHOR_BAN_RE = /拆掉?旧?门|第二扇门|两扇门|旧门|新门|同一道闸|过闸|霸榜|点名直出|点名召回|硬墙|撞车|截胡|探路|问路|规模止血|工程止血|准确率手术|检索手术|翻车|爆窗|双轨期|绕路事故|卸担|治准|临时工|工单机|大货车|拉电闸|拔线|收银台|看账本|偷师|干瞪眼|人肉|样子工程|乖乖排队|死死挡住|拿手好戏|赋能|抓手|底座|打法|收口|闭环|全链路|沉淀|基建|降本增效|深度重构/g;
const TECH_EXTRA_METAPHOR_BAN_RE = /拆门|撞上?\d*道?墙|撞墙|架构手术|检索手术|能力断层|认知断层|双轨并存|消息刷屏|工具刷屏|大服务刷屏|绕路直连|走桥/g;

function collectBannedMetaphors(text) {
  const isTech = TECH_SLIDE_RE.test(text);
  const found = new Set();
  for (const m of text.matchAll(UNIVERSAL_METAPHOR_BAN_RE)) found.add(m[0]);
  if (isTech) {
    for (const m of text.matchAll(TECH_EXTRA_METAPHOR_BAN_RE)) found.add(m[0]);
  }
  return { isTech, found: Array.from(found) };
}

for (let i = 0; i < total; i++) {
  const maxStep = await page.evaluate((idx) => {
    window.__AUDIT_SUB_LOG__ = [];
    window.__EZ_CUE_SUBS__ = [];
    if (window.__API__) {
      window.__API__.enterSlide(idx, false);
      return Math.max(1, window.__API__.getState().maxStep || 1);
    }
    const sl = document.querySelectorAll('.slide')[idx];
    return Math.max(1, parseInt(sl?.getAttribute('data-max-step') || '1', 10) || 1);
  }, i);

  let prevFp = null;
  let prevVisCards = 0;
  let finalMetrics = null;
  const slideSubTexts = [];
  const slideStepOnlyTexts = [];

  for (let s = 1; s <= maxStep; s++) {
    if (s > 1) {
      await page.evaluate(() => { if (window.__API__) window.__API__.nextStep(); });
      // 在新拍切入瞬间（35ms）采样检测非幂等 fromTo 是否把前拍已有卡片突然抹白归零
      await page.waitForTimeout(35);
      const midCards = await page.evaluate((idx) => {
        const sl = document.querySelectorAll('.slide')[idx];
        if (!sl) return 0;
        let c = 0;
        sl.querySelectorAll('.r-card, .ba-box, .kn-window, svg g[id], svg g[data-step], svg > g > g').forEach((el) => {
          if (el.getAttribute('data-hidden-ok') === '1') return;
          const cs = getComputedStyle(el);
          if (cs.display !== 'none' && parseFloat(cs.opacity) >= 0.5) c++;
        });
        return c;
      }, i);
      if (prevVisCards >= 2 && midCards < prevVisCards - 1) {
        stepFlashWarnings.push({ page: i + 1, step: s, prevVisible: prevVisCards, flashDipTo: midCards });
      }
    }

    await page.evaluate(() => {
      if (window.__API__ && typeof window.__API__.finishAnimations === 'function') {
        window.__API__.finishAnimations();
      } else if (window.gsap && window.gsap.globalTimeline) {
        window.gsap.globalTimeline.getChildren(true, true, true).forEach((t) => {
          try { t.progress(1); } catch {}
        });
      }
    });
    await page.waitForTimeout(s === maxStep ? opts.waitMs : Math.min(300, opts.waitMs));

    const isFinal = s === maxStep;
    const m = await measureStepState(i, s, isFinal);
    if (s > 1 && prevFp !== null && m.fingerprint === prevFp) {
      stepLeakIssues.push({
        page: i + 1,
        step: s,
        reason: `第 ${s} 拍与第 ${s - 1} 拍画面零视觉变化（疑似跨拍提前剧透或空拍干念）`
      });
    }
    prevFp = m.fingerprint;
    prevVisCards = await page.evaluate((idx) => {
      const sl = document.querySelectorAll('.slide')[idx];
      if (!sl) return 0;
      let c = 0;
      sl.querySelectorAll('.r-card, .ba-box, .kn-window, svg g[id], svg g[data-step], svg > g > g').forEach((el) => {
        if (el.getAttribute('data-hidden-ok') === '1') return;
        const cs = getComputedStyle(el);
        if (cs.display !== 'none' && parseFloat(cs.opacity) >= 0.5) c++;
      });
      return c;
    }, i);

    svgTextOverlaps.push(...m.svgOverlaps);
    svgPathTextCollisions.push(...m.pathHits);
    svgShapeTextCollisions.push(...m.shapeHits);
    subtitleCollisions.push(...m.subHits);
    if (m.stepSubText) slideSubTexts.push(m.stepSubText);
    if (m.stepOnlyText) slideStepOnlyTexts.push(m.stepOnlyText);

    if (opts.outDir && opts.allSteps && maxStep > 1) {
      const fname = `p${String(i + 1).padStart(2, '0')}-s${s}.png`;
      const fpath = path.join(path.resolve(opts.outDir), fname);
      await page.screenshot({ path: fpath });
      capturedFrames.push({ path: fpath, label: fname.replace(/\.png$/, '') });
    }
    if (isFinal) finalMetrics = m;
  }

  for (const b of finalMetrics.btnChecks) {
    const bgLight = isTooLightColor(b.bg) || (!isDarkDeck && b.bg === 'rgba(0, 0, 0, 0)');
    if (bgLight && isTooLightColor(b.color)) {
      whiteButtonIssues.push({ page: i + 1, ...b });
    }
  }
  svgDomOverlaps.push(...finalMetrics.domOverlaps);
  svgTextClips.push(...finalMetrics.svgClips);
  lowContrastIssues.push(...finalMetrics.contrastHits);
  coverIssues.push(...finalMetrics.coverHits);
  narrationWarnings.push(...finalMetrics.narWarn);
  deadGroupWarnings.push(...finalMetrics.deadGroups);
  tinyFontWarnings.push(...finalMetrics.tinyFonts.slice(0, 5));

  // 汇总整页静态 DOM + 运行时记录的所有动态字幕（含 cueSub 注册日志与 #subCapsule 变更历史）+ 静态源码提取的 cueSub + [data-step-only] 中间拍文本
  const runtimeSubLog = await page.evaluate(() => [
    ...(Array.isArray(window.__AUDIT_SUB_LOG__) ? window.__AUDIT_SUB_LOG__ : []),
    ...(Array.isArray(window.__EZ_CUE_SUBS__) ? window.__EZ_CUE_SUBS__ : [])
  ]);
  const staticSubsForSlide = staticScriptSubs.bySlideIdx.get(i) || [];
  const combinedSlideText = [
    finalMetrics.allSlideBaseText || '',
    ...slideSubTexts,
    ...runtimeSubLog,
    ...staticSubsForSlide,
    ...slideStepOnlyTexts
  ].join(' ');
  const { isTech: isTechSlide, found: foundMetaphors } = collectBannedMetaphors(combinedSlideText);
  if (foundMetaphors.length > 0) {
    jargonMetaphorWarnings.push({
      page: i + 1,
      terms: foundMetaphors,
      reason: '命中非技术戏剧化自造隐喻/黑话（含动态字幕与中间拍），请改用标准工程名词搭配朴实直白的中文动词'
    });
  }

  // 主舞台内部源码代号与压缩黑话扫描（--audience tech 时跳过；严格避免误报普通财务/数量数字、CSS 色值与标准 UUID）
  if (i > 0 && isTechSlide && opts.audience !== 'tech') {
    const stageText = [finalMetrics.mainStageText || '', ...slideStepOnlyTexts].join(' ');
    const internalFound = new Set();
    for (const m of stageText.matchAll(/\bLayer\s*\d+(?:\.\d+)?\b/gi)) internalFound.add(m[0]);
    // 裸 git commit hash：排除前导 #（色值）、0x（十六进制）以及 UUID 连字符片段，要求含至少 2 字母 + 2 数字
    for (const m of stageText.matchAll(/(?<![#0-9a-zA-Z_-])[0-9a-f]{7,10}(?![0-9a-zA-Z_-])/g)) {
      const tok = m[0];
      const letters = (tok.match(/[a-f]/g) || []).length;
      const digits = (tok.match(/\d/g) || []).length;
      if (letters >= 2 && digits >= 2) internalFound.add(tok);
    }
    // 内部业务错误码：仅在明确错误码语境（err/error/code/错误码/报错/返回码/防）邻近出现 5~9 位非整千数字时触发
    for (const m of stageText.matchAll(/(?:错误码|报错|返回码|err(?:or)?|code|防)\s*[:：#]?\s*([1-9]\d{4,8})\b/gi)) {
      const num = m[1];
      if (!/000$/.test(num)) internalFound.add(num);
    }
    // 未解释的超长内部源码类名（≥3 段 PascalCase 且 ≥22 字符，如 ExternalMcpCatalogService）
    for (const m of stageText.matchAll(/\b(?:[A-Z][a-z0-9]+){3,}\b/g)) {
      if (m[0].length >= 22) internalFound.add(m[0]);
    }
    // 高频压缩后端黑话（移除标准数据库术语“独占锁”）
    for (const m of stageText.matchAll(/权限上界|权限漂移|结果外溢|预算降级|身份解析|MCP\s*Wire|合成\s*ID/gi)) {
      internalFound.add(m[0]);
    }
    if (internalFound.size > 0) {
      internalJargonWarnings.push({
        page: i + 1,
        terms: Array.from(internalFound),
        reason: '主舞台出现疑似项目内部代号/裸哈希/错误码或压缩后端黑话（Cold-Reader Test 风险），请移至页脚或改写为直白行为描述'
      });
    }
  }

  if (i > 0 && i < total - 1 && finalMetrics.svgPaths <= 2 && maxStep === 1 && finalMetrics.interactiveCount === 0) {
    staticSlideWarnings.push({ page: i + 1, svgPaths: finalMetrics.svgPaths, reason: '内容页图形路径过少且单拍静止，建议排查是否退化为静态卡片/表格' });
  }

  const va = finalMetrics.visualAudit || {};
  if (i > 0 && va.hasStageSvg) {
    const charCap = va.semanticPrimitives > 0 ? 245 : (va.containerPrimitives > 0 ? 185 : 185);
    const proseWall = va.longProseTextNodes >= 4 || va.svgTotalChars >= charCap;
    const bareBoxFlow = va.primitiveCount === 0 && va.svgTextCount >= 10 && va.svgTotalChars >= 90 && va.plainRectBoxes >= 3;
    const containerOnlyWall = va.containerPrimitives > 0 && va.semanticPrimitives === 0 && va.svgTotalChars >= 165;
    if (proseWall || bareBoxFlow || containerOnlyWall) {
      boxTextSoupWarnings.push({
        page: i + 1,
        svgTotalChars: va.svgTotalChars,
        longProseTextNodes: va.longProseTextNodes,
        primitiveCount: va.primitiveCount,
        containerPrimitives: va.containerPrimitives,
        semanticPrimitives: va.semanticPrimitives,
        plainRectBoxes: va.plainRectBoxes,
        reason: containerOnlyWall
          ? '主舞台仅堆叠容器卡片原语且文字偏密（缺少流向/边界/图表/交互动效原语），疑似用高级组件搬文字，请改画具象拓扑或图表'
          : (proseWall
            ? '主舞台 SVG 内塞入过多长句或高密度文字（疑似把文档段落抄进方框），请改用单样本具象载体并精简短标签'
            : '主舞台 SVG 仅由裸矩形框与大量文字拼接（0 个具象原语），建议改用语义载体原语表达状态变化')
      });
    }
  }

  slidesReport.push({
    page: finalMetrics.page,
    maxStep,
    sOverflowY: finalMetrics.sOverflowY,
    sOverflowX: finalMetrics.sOverflowX,
    bOverflowY: finalMetrics.bOverflowY,
    bOverflowX: finalMetrics.bOverflowX,
    hiddenSteps: finalMetrics.hiddenSteps,
    svgPaths: finalMetrics.svgPaths,
    interactiveCount: finalMetrics.interactiveCount,
    hasStageSvg: Boolean(va.hasStageSvg),
    htmlCardCount: va.htmlCardCount || 0,
    primitiveCount: va.primitiveCount || 0,
    svgTotalChars: va.svgTotalChars || 0
  });

  if (opts.outDir) {
    const fname = 'p' + String(i + 1).padStart(2, '0') + '.png';
    const fpath = path.join(path.resolve(opts.outDir), fname);
    await page.screenshot({ path: fpath });
    if (!(opts.allSteps && maxStep > 1)) {
      capturedFrames.push({ path: fpath, label: fname.replace(/\.png$/, '') });
    }
  }
}

const dedupedSvgOverlaps = dedupeIssues(svgTextOverlaps, (x) => `${x.page}:${x.a}:${x.b}`);
const dedupedPathHits = dedupeIssues(svgPathTextCollisions, (x) => `${x.page}:${x.kind}:${x.text}`);
const dedupedShapeHits = dedupeIssues(svgShapeTextCollisions, (x) => `${x.page}:${x.shape}:${x.text}`);
const dedupedSubHits = dedupeIssues(subtitleCollisions, (x) => `${x.page}:${x.kind}:${x.text}`);

// 对无法按页码归属的全局脚本字幕兜底扫描一次，确保 0 漏网
if (staticScriptSubs.globalSubs.length > 0) {
  const { found: gFound } = collectBannedMetaphors(staticScriptSubs.globalSubs.join(' '));
  if (gFound.length > 0) {
    jargonMetaphorWarnings.push({
      page: 'script',
      terms: gFound,
      reason: '脚本动态字幕命中非技术戏剧化自造隐喻/黑话，请改用标准工程名词搭配朴实直白的中文动词'
    });
  }
}

// 检查正文页是否大面积或连续退化为“无主舞台图形、纯 HTML 文字卡片分步淡入”
if (slidesReport.length >= 4) {
  const coreSlides = slidesReport.slice(1, -1).filter((s) => s.interactiveCount < 2);
  const pureCardSlides = coreSlides.filter((s) => !s.hasStageSvg && s.htmlCardCount >= 2);
  let maxConsecutive = 0, curRun = 0, consecutivePages = [];
  let curSeq = [];
  let prevPage = null;
  for (const s of coreSlides) {
    if (!s.hasStageSvg && s.htmlCardCount >= 2) {
      if (prevPage !== null && s.page === prevPage + 1) {
        curRun++;
        curSeq.push(s.page);
      } else {
        curRun = 1;
        curSeq = [s.page];
      }
      prevPage = s.page;
      if (curRun > maxConsecutive) {
        maxConsecutive = curRun;
        consecutivePages = [...curSeq];
      }
    } else {
      curRun = 0;
      curSeq = [];
      prevPage = null;
    }
  }
  const ratio = coreSlides.length > 0 ? pureCardSlides.length / coreSlides.length : 0;
  if (maxConsecutive >= 2 || (coreSlides.length >= 4 && ratio > 0.35)) {
    textCardRatioWarnings.push({
      pureCardPages: pureCardSlides.map((s) => s.page),
      coreSlideCount: coreSlides.length,
      ratio: +(ratio * 100).toFixed(1),
      consecutivePages: maxConsecutive >= 2 ? consecutivePages : [],
      reason: '过多或连续正文页退化为纯 HTML 文字卡片（无主舞台具象图形），请将关键页升级为具象仿真/对比图'
    });
  }
}

// 同步检查底部工具栏按钮在暗色宿主下的对比度
const toolbarBtnChecks = await page.evaluate(() => {
  const list = [];
  document.querySelectorAll('.deck-bar button').forEach((btn) => {
    const cs = getComputedStyle(btn);
    list.push({ text: (btn.textContent || '').trim().slice(0, 24), color: cs.color, bg: cs.backgroundColor });
  });
  return list;
});
for (const b of toolbarBtnChecks) {
  const bgLight = isTooLightColor(b.bg) || (!isDarkDeck && b.bg === 'rgba(0, 0, 0, 0)');
  if (bgLight && isTooLightColor(b.color)) {
    whiteButtonIssues.push({ page: 'toolbar', ...b });
  }
}

let controlsOk = false;
try {
  controlsOk = await page.evaluate(() => {
    const api = window.__API__;
    if (!api) return false;
    const required = ['setSpeed', 'getSpeed', 'setPaused', 'togglePause', 'setAutoPlay', 'toggleAutoPlay', 'getActiveAnimationRemainingMs', 'getInteractiveItems', 'selectInteractiveItem', 'getReadingMetrics', 'getNarrationText'];
    if (required.some((fn) => typeof api[fn] !== 'function')) return false;
    const origSpeed = api.getSpeed();
    api.setSpeed(0.75);
    const speedChanged = Math.abs(api.getSpeed() - 0.75) < 0.01;
    api.setSpeed(origSpeed);
    api.setPaused(true);
    const pausedOn = api.getState().paused === true;
    api.setPaused(false);
    const pausedOff = api.getState().paused === false;
    api.setAutoPlay(true);
    const autoOn = api.getState().autoPlay === true;
    api.setAutoPlay(false);
    const autoOff = api.getState().autoPlay === false;
    const rem = api.getActiveAnimationRemainingMs();
    const reading = api.getReadingMetrics();
    return Boolean(speedChanged && pausedOn && pausedOff && autoOn && autoOff && Number.isFinite(rem) && reading && reading.suggestedDwellMs > 0);
  });
} catch {
  controlsOk = false;
}

let editorOk = false;
try {
  await page.evaluate(() => window.__API__.enterSlide(0, true));
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__API__.toggleEditMode(true));
  const on = await page.evaluate(() => document.getElementById('deckRoot').classList.contains('is-editing'));
  const hasExport = await page.evaluate(() => typeof window.__API__.exportEditedHtml === 'function');
  await page.evaluate(() => window.__API__.toggleEditMode(false));
  const off = await page.evaluate(() => !document.getElementById('deckRoot').classList.contains('is-editing') && document.querySelectorAll('[contenteditable]').length === 0);
  editorOk = Boolean(on && hasExport && off);
} catch {
  editorOk = false;
}

let fullscreenOk = false;
let mobileOk = false;
try {
  // 真实 1920x1080 全屏铺满与悬浮底栏对比度校验（独立干净页面，无 STAGE LOCK 污染）
  const fsPage = await context.newPage();
  await fsPage.setViewportSize({ width: 1920, height: 1080 });
  await fsPage.goto(gotoUrlObj.href, { waitUntil: 'domcontentloaded' });
  await fsPage.waitForTimeout(220);
  fullscreenOk = await fsPage.evaluate(() => {
    const root = document.getElementById('deckRoot');
    const frame = document.getElementById('stageFrame');
    const bar = root && root.querySelector('.deck-bar');
    const ind = document.getElementById('pgInd');
    if (!root || !frame || !window.__API__) return false;
    // 无头浏览器通常禁止原生 requestFullscreen，直接验证伪全屏铺满逻辑（与原生共用同一套 CSS/JS 尺寸计算）
    root.classList.add('is-pseudo-fullscreen', 'fs-controls-visible');
    window.dispatchEvent(new Event('resize'));
    const fr = frame.getBoundingClientRect();
    const fillsScreen = fr.width >= 1880 && fr.height >= 1050;
    let barReadable = true;
    if (bar && ind) {
      const parse = (s) => {
        const m = String(s || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        return m ? { r: +m[1], g: +m[2], b: +m[3] } : null;
      };
      const lum = (c) => {
        const lin = [c.r, c.g, c.b].map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      };
      const bg = parse(getComputedStyle(bar).backgroundColor);
      const fg = parse(getComputedStyle(ind).color);
      if (bg && fg) {
        const l1 = lum(bg), l2 = lum(fg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        barReadable = ratio >= 4.0;
      }
    }
    return Boolean(fillsScreen && barReadable);
  });
  await fsPage.close();

  // 真实 390x844 移动端竖屏自适应校验
  const mobPage = await context.newPage();
  await mobPage.setViewportSize({ width: 390, height: 844 });
  await mobPage.goto(gotoUrlObj.href, { waitUntil: 'domcontentloaded' });
  await mobPage.waitForTimeout(220);
  mobileOk = await mobPage.evaluate(() => {
    const noHorizOverflow = document.documentElement.scrollWidth <= 394;
    const frame = document.getElementById('stageFrame');
    const fr = frame ? frame.getBoundingClientRect() : null;
    const stageFits = Boolean(fr && fr.width >= 350 && fr.width <= 392 && fr.height >= 190 && fr.height <= 230);
    const nextBtn = document.getElementById('btnNextStep');
    const nr = nextBtn ? nextBtn.getBoundingClientRect() : null;
    const primaryOk = Boolean(nr && nr.width >= 50 && nr.right <= 392);
    const moreBtn = document.getElementById('btnMobileMore');
    let moreWorks = true;
    if (moreBtn) {
      moreBtn.click();
      moreWorks = document.getElementById('deckRoot').classList.contains('mobile-more-open');
    }
    return Boolean(noHorizOverflow && stageFits && primaryOk && moreWorks);
  });
  await mobPage.close();
} catch {
  fullscreenOk = false;
  mobileOk = false;
}

// 若指定 --out-dir 且未传 --no-sheet，自动按 2x2 拼图总览板合成 sheet-01.png...（大幅减少 Agent 看图步数与多图上下文膨胀）
const contactSheets = [];
if (opts.outDir && opts.sheet && capturedFrames.length > 0) {
  try {
    const outAbs = path.resolve(opts.outDir);
    // 清理同目录旧拼图，避免页数缩减时残留过期 sheet-0N.png
    try {
      for (const f of fs.readdirSync(outAbs)) {
        if (/^sheet-\d+\.png$/i.test(f)) fs.unlinkSync(path.join(outAbs, f));
      }
    } catch {}
    const cols = 2, rows = 2, perSheet = cols * rows;
    const cellW = 940, cellH = 528, pad = 16, hdrH = 30;
    const sheetW = pad * (cols + 1) + cellW * cols;
    const sheetH = pad * (rows + 1) + (cellH + hdrH) * rows;
    const sheetPage = await context.newPage();
    await sheetPage.setViewportSize({ width: sheetW, height: sheetH });
    for (let sIdx = 0; sIdx < capturedFrames.length; sIdx += perSheet) {
      const batch = capturedFrames.slice(sIdx, sIdx + perSheet);
      const items = batch.map((f) => ({
        label: f.label,
        dataUri: 'data:image/png;base64,' + fs.readFileSync(f.path).toString('base64')
      }));
      const actualRows = Math.ceil(batch.length / cols);
      const curH = pad * (actualRows + 1) + (cellH + hdrH) * actualRows;
      await sheetPage.setViewportSize({ width: sheetW, height: curH });
      await sheetPage.setContent(`<!doctype html><html><body style="margin:0;background:#111827;font-family:-apple-system,BlinkMacSystemFont,sans-serif;">
        <div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:${pad}px;padding:${pad}px;">
          ${items.map((it) => `
            <div style="background:#1f2937;border-radius:8px;overflow:hidden;border:1px solid rgba(255,255,255,0.12);">
              <div style="height:${hdrH}px;line-height:${hdrH}px;padding:0 12px;color:#f8fafc;font-size:14px;font-weight:700;letter-spacing:0.04em;">${it.label}</div>
              <img src="${it.dataUri}" style="display:block;width:${cellW}px;height:${cellH}px;object-fit:contain;background:#0f172a;" />
            </div>
          `).join('')}
        </div>
      </body></html>`, { waitUntil: 'load' });
      const sheetFile = path.join(outAbs, `sheet-${String(Math.floor(sIdx / perSheet) + 1).padStart(2, '0')}.png`);
      await sheetPage.screenshot({ path: sheetFile });
      contactSheets.push(sheetFile);
    }
    await sheetPage.close();
  } catch (e) {
    errors.push('contact-sheet-error: ' + String(e && e.message || e));
  }
}

await browser.close();

const overflowPages = slidesReport.filter((s) => s.sOverflowY > 2 || s.sOverflowX > 2 || s.bOverflowY > 2 || s.bOverflowX > 2);
const hiddenPages = slidesReport.filter((s) => s.hiddenSteps > 0);
const editorGateOk = opts.skipEditorCheck ? true : editorOk;
const controlsGateOk = opts.skipControlsCheck ? true : controlsOk;
const svgOk = dedupedSvgOverlaps.length === 0 && svgDomOverlaps.length === 0 && dedupedPathHits.length === 0 && dedupedShapeHits.length === 0 && svgTextClips.length === 0 && dedupedSubHits.length === 0;
const svgGateOk = opts.skipSvgCheck ? true : svgOk;
const offlineGateOk = opts.offline ? isOfflineInlined : true;
const responsiveGateOk = opts.skipControlsCheck ? true : (fullscreenOk && mobileOk);
const pass = errors.length === 0 && !has100vh && overflowPages.length === 0 && hiddenPages.length === 0 && whiteButtonIssues.length === 0 && lowContrastIssues.length === 0 && coverIssues.length === 0 && stepLeakIssues.length === 0 && editorGateOk && controlsGateOk && responsiveGateOk && svgGateOk && offlineGateOk;

const fullReport = {
  file: htmlPath,
  sizeKB: +(Buffer.byteLength(rawHtml, 'utf8') / 1024).toFixed(1),
  theme: activeTheme,
  darkTheme: isDarkDeck,
  offlineInlined: isOfflineInlined,
  totalSlides: total,
  pass,
  has100vh,
  editorOk,
  controlsOk,
  fullscreenOk,
  mobileOk,
  svgOk,
  errorCount: errors.length,
  errors,
  overflowPages,
  hiddenPages,
  whiteButtonIssues,
  lowContrastIssues,
  coverIssues,
  stepLeakIssues,
  svgTextOverlaps: dedupedSvgOverlaps,
  svgDomOverlaps,
  svgPathTextCollisions: dedupedPathHits,
  svgShapeTextCollisions: dedupedShapeHits,
  svgTextClips,
  subtitleCollisions: dedupedSubHits,
  warnings: {
    stepFlashWarnings,
    detachedGsapWarnings,
    deadGroupWarnings,
    tinyFontWarnings,
    staticSlideWarnings,
    boxTextSoupWarnings,
    textCardRatioWarnings,
    jargonMetaphorWarnings,
    internalJargonWarnings,
    narrationWarnings
  },
  contactSheets,
  slides: slidesReport
};

const savedReportPath = opts.reportPath
  ? path.resolve(opts.reportPath)
  : (opts.outDir ? path.join(path.resolve(opts.outDir), 'audit-report.json') : null);
if (savedReportPath) {
  fs.mkdirSync(path.dirname(savedReportPath), { recursive: true });
  fs.writeFileSync(savedReportPath, JSON.stringify(fullReport, null, 2), 'utf8');
}

if (opts.verbose) {
  console.log(JSON.stringify({ ...fullReport, fullReportPath: savedReportPath }, null, 2));
} else {
  const cap = (arr, limit = 6) => (arr.length <= limit ? arr : [...arr.slice(0, limit), `... (+${arr.length - limit} more in fullReportPath)`]);
  const blockers = {};
  const bMap = {
    errors, overflowPages, hiddenPages, whiteButtonIssues, lowContrastIssues, coverIssues,
    stepLeakIssues, svgTextOverlaps: dedupedSvgOverlaps, svgDomOverlaps, svgPathTextCollisions: dedupedPathHits,
    svgShapeTextCollisions: dedupedShapeHits, svgTextClips, subtitleCollisions: dedupedSubHits
  };
  for (const [k, v] of Object.entries(bMap)) {
    if (v.length > 0) blockers[k] = cap(v, 6);
  }
  const warningSummary = {};
  for (const [k, v] of Object.entries(fullReport.warnings)) {
    if (v.length > 0) warningSummary[k] = cap(v, 5);
  }
  console.log(JSON.stringify({
    file: htmlPath,
    sizeKB: fullReport.sizeKB,
    theme: activeTheme,
    totalSlides: total,
    pass,
    offlineInlined: isOfflineInlined,
    has100vh,
    editorOk,
    controlsOk,
    fullscreenOk,
    mobileOk,
    svgOk,
    blockerCounts: Object.fromEntries(Object.entries(bMap).filter(([, v]) => v.length > 0).map(([k, v]) => [k, v.length])),
    blockers,
    warningCounts: Object.fromEntries(Object.entries(fullReport.warnings).filter(([, v]) => v.length > 0).map(([k, v]) => [k, v.length])),
    warnings: warningSummary,
    contactSheets,
    fullReportPath: savedReportPath
  }, null, 2));
}

process.exit(pass ? 0 : 1);
