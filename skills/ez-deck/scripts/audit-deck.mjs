#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const opts = {
    positional: [],
    outDir: null,
    playwrightFrom: null,
    offline: false,
    waitMs: 650,
    skipEditorCheck: false,
    skipControlsCheck: false,
    skipSvgCheck: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out-dir') opts.outDir = argv[++i];
    else if (a === '--playwright-from') opts.playwrightFrom = argv[++i];
    else if (a === '--wait-ms') opts.waitMs = parseInt(argv[++i], 10) || 650;
    else if (a === '--offline') opts.offline = true;
    else if (a === '--skip-editor-check') opts.skipEditorCheck = true;
    else if (a === '--skip-controls-check') opts.skipControlsCheck = true;
    else if (a === '--skip-svg-check') opts.skipSvgCheck = true;
    else if (!a.startsWith('--')) opts.positional.push(a);
  }
  return opts;
}

function loadPlaywright(fromArg) {
  const pkgNames = ['playwright', 'playwright-core'];
  const candidates = [fromArg, process.env.PLAYWRIGHT_PACKAGE_JSON].filter(Boolean);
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

  const selfReq = createRequire(import.meta.url);
  for (const pkg of pkgNames) {
    try { return selfReq(pkg); } catch {}
  }

  const globalDirs = [
    ...(process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : []),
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

  console.error('Could not resolve "playwright" or "playwright-core". Pass --playwright-from /path/to/package.json, set PLAYWRIGHT_PACKAGE_JSON, or run `npm i -D playwright`.');
  process.exit(2);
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

const opts = parseArgs(process.argv.slice(2));
const htmlArg = opts.positional[0];
if (!htmlArg) {
  console.error('Usage: node audit-deck.mjs <deck.html> [--out-dir <frames-dir>] [--playwright-from <package.json>] [--offline] [--wait-ms 650] [--skip-editor-check] [--skip-controls-check] [--skip-svg-check]');
  process.exit(1);
}

const htmlPath = path.resolve(htmlArg);
const rawHtml = fs.readFileSync(htmlPath, 'utf8');
const has100vh = detectCss100vh(rawHtml);
const hasExternalRuntime = /<script[^>]+data-vendor="deck-runtime"[^>]+src=/i.test(rawHtml);
const isOfflineInlined = rawHtml.includes('data-vendor="roughjs"') && rawHtml.includes('data-vendor="gsap"') && !hasExternalRuntime;

if (opts.outDir) fs.mkdirSync(path.resolve(opts.outDir), { recursive: true });

const { chromium } = loadPlaywright(opts.playwrightFrom);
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

await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'domcontentloaded' });
await page.addStyleTag({
  content: `
    :root { --foreground: #ffffff !important; --background: #141414 !important; }
    html, body { margin: 0 !important; padding: 0 !important; background: #141414 !important; }
    .deck-root { padding: 0 !important; max-width: none !important; margin: 0 !important; }
    .stage-frame { width: 1280px !important; height: 720px !important; border-radius: 0 !important; box-shadow: none !important; }
    .deck-bar, .notes-bar { display: none !important; }
  `
});
await page.evaluate(() => window.dispatchEvent(new Event('resize')));
await page.waitForTimeout(500);

const total = await page.evaluate(() => (window.__API__ ? window.__API__.getState().total : document.querySelectorAll('.slide').length));
const slidesReport = [];
const whiteButtonIssues = [];
const svgTextOverlaps = [];
const svgDomOverlaps = [];
const svgPathTextCollisions = [];
const svgTextClips = [];
const subtitleCollisions = [];
const lowContrastIssues = [];
const coverIssues = [];
const narrationWarnings = [];

function isTooLightColor(rgbStr) {
  const m = (rgbStr || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return false;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) > 210;
}

for (let i = 0; i < total; i++) {
  await page.evaluate((idx) => {
    if (window.__API__) {
      window.__API__.enterSlide(idx, false);
      const st = window.__API__.getState();
      for (let s = st.step; s < st.maxStep; s++) window.__API__.nextStep();
      if (typeof window.__API__.finishAnimations === 'function') {
        window.__API__.finishAnimations();
      } else if (window.gsap && window.gsap.globalTimeline) {
        window.gsap.globalTimeline.getChildren(true, true, true).forEach((t) => {
          try { t.progress(1); } catch {}
        });
      }
    }
  }, i);
  // 等待 CSS transition（如 [data-step].is-visible）完整落稳，确保截取绝对终态
  await page.waitForTimeout(opts.waitMs);

  const metrics = await page.evaluate((idx) => {
    const slide = document.querySelectorAll('.slide')[idx];
    const body = slide ? slide.querySelector('.s-body') : null;
    const sOverflowY = slide ? Math.max(0, slide.scrollHeight - slide.clientHeight) : 0;
    const sOverflowX = slide ? Math.max(0, slide.scrollWidth - slide.clientWidth) : 0;
    const bOverflowY = body ? Math.max(0, body.scrollHeight - body.clientHeight) : 0;
    const bOverflowX = body ? Math.max(0, body.scrollWidth - body.clientWidth) : 0;
    const hiddenSteps = slide ? slide.querySelectorAll('[data-step]:not(.is-visible)').length : 0;
    const svgPaths = slide ? slide.querySelectorAll('svg path, svg line, svg circle').length : 0;
    const interactiveCount = (window.__API__ && typeof window.__API__.getInteractiveItems === 'function')
      ? window.__API__.getInteractiveItems().count
      : (slide ? slide.querySelectorAll('[data-deck-item], #qaGrid .qa-btn, .qa-grid .qa-btn').length : 0);

    const btnChecks = [];
    if (slide) {
      slide.querySelectorAll('button').forEach((btn) => {
        const cs = getComputedStyle(btn);
        const txtTarget = btn.querySelector('.qa-qtxt') || btn;
        const tcs = getComputedStyle(txtTarget);
        btnChecks.push({ text: (btn.textContent || '').trim().slice(0, 24), color: tcs.color, bg: cs.backgroundColor });
      });
    }

    // SVG 文本几何巡检：同页碰撞、跨层 SVG-DOM 碰撞、画布/视口裁切、底部字幕区遮挡、弱对比度与封面核查
    const svgOverlaps = [];
    const domOverlaps = [];
    const pathHits = [];
    const svgClips = [];
    const subHits = [];
    const contrastHits = [];
    const coverHits = [];
    const narWarn = [];

    if (slide) {
      const slideRect = slide.getBoundingClientRect();
      const deckRoot = document.getElementById('deckRoot');
      const subtitlesOn = Boolean(deckRoot && deckRoot.classList.contains('subtitles-on'));
      const subEl = document.getElementById('subCapsule');
      let subBox = null;
      if (subtitlesOn) {
        // 取实际字幕胶囊与默认居中安全区（适配逐句同步字幕宽度）的并集
        const safeBox = {
          left: slideRect.left + 220,
          right: slideRect.right - 220,
          top: slideRect.bottom - 90,
          bottom: slideRect.bottom - 52
        };
        if (subEl && subEl.classList.contains('has-text')) {
          const sr = subEl.getBoundingClientRect();
          if (sr.width > 10 && sr.height > 10) {
            subBox = {
              left: Math.min(safeBox.left, sr.left),
              right: Math.max(safeBox.right, sr.right),
              top: Math.min(safeBox.top, sr.top),
              bottom: Math.max(safeBox.bottom, sr.bottom)
            };
          } else {
            subBox = safeBox;
          }
        } else {
          subBox = safeBox;
        }
      }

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
        const paper = { r: 246, g: 241, b: 230, a: 1 };
        const layers = [];
        let cur = node;
        while (cur && cur.nodeType === 1) {
          const bg = parseRgb(getComputedStyle(cur).backgroundColor);
          if (bg && bg.a > 0.02) {
            layers.push(bg);
            if (bg.a >= 0.98) break;
          }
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

      // 第 1 页必须具备独立可见主标题（h1 或 >=36px 大标题）
      if (idx === 0) {
        const h1 = slide.querySelector('h1');
        const hasVisibleH1 = Boolean(h1 && (h1.textContent || '').trim() && isVisibleNode(h1));
        if (!hasVisibleH1) {
          coverHits.push({ page: 1, reason: '第 1 页缺少可见 <h1> 主标题封面，建议设为独立居中标题封面页' });
        }
      }

      // 收集独立 HTML 卡片/浮层/正文块，用于检测是否与 SVG 文本跨层碰撞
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

        // 采集可见有描边路线/折线/山峰，用于检测“路线穿地名”与“无底正文压背景山峰/路径”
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
          // 跳过 Rough.js hachure/cross-hatch 填充排线（单 path 含多条独立 M 描边子路径）
          if (shape.tagName.toLowerCase() === 'path') {
            const dAttr = shape.getAttribute('d') || '';
            const moveCount = (dAttr.match(/[Mm]/g) || []).length;
            if (moveCount >= 4) return;
          }
          // 跳过带实心填充的闭合底块（卡片框、区域色块、箭头实心三角头等）
          if (scs.fill && scs.fill !== 'none') {
            const fillRgb = parseRgb(scs.fill);
            if (fillRgb && fillRgb.a > 0.25) return;
          }
          let totalLen = 0;
          try { totalLen = typeof shape.getTotalLength === 'function' ? shape.getTotalLength() : 0; } catch { totalLen = 0; }
          if (!Number.isFinite(totalLen) || totalLen < 12 || totalLen > 12000) return;
          const ctm = typeof shape.getScreenCTM === 'function' ? shape.getScreenCTM() : null;
          if (!ctm) return;
          const samples = Math.min(160, Math.max(8, Math.ceil(totalLen / 5)));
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
          const first = pts[0], last = pts[pts.length - 1];
          const closedDist = Math.hypot(first[0] - last[0], first[1] - last[1]);
          const boxW = maxX - minX, boxH = maxY - minY;
          // 排除闭合大框（如手绘卡片/节点矩形边框或圆圈包字），保留开放路线、折线、山峰等
          if (closedDist < 6 && boxW > 30 && boxH > 22) return;
          svgStrokes.push({ svg, shape, pts, minX, maxX, minY, maxY, sw });
        });

        const svgBg = findEffectiveBg(svg);
        svg.querySelectorAll('text').forEach((el) => {
          const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt || !isVisibleNode(el)) return;
          const r = el.getBoundingClientRect();
          if (r.width < 3 || r.height < 3) return;
          textBoxes.push({ el, svg, txt, r, clipRect });

          // 检查 SVG <text> 对比度（跳过纯装饰极低透明度文字）
          const tcs = getComputedStyle(el);
          const tOp = parseFloat(tcs.opacity);
          const fOp = parseFloat(tcs.fillOpacity);
          const tFill = parseRgb(tcs.fill);
          if (txt.length >= 2 && tFill && tFill.a >= 0.45 && (!Number.isFinite(tOp) || tOp >= 0.45) && (!Number.isFinite(fOp) || fOp >= 0.45)) {
            const ratio = contrastRatio(tFill, svgBg);
            if (ratio < 3.0) {
              contrastHits.push({
                page: idx + 1,
                text: txt.slice(0, 24),
                ratio: +ratio.toFixed(2),
                color: tcs.fill
              });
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
          if (sides.size > 0) {
            svgClips.push({
              page: idx + 1,
              text: txt.slice(0, 28),
              clippedSides: Array.from(sides),
              pos: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]
            });
          }

          if (subBox) {
            const ix = Math.min(r.right, subBox.right) - Math.max(r.left, subBox.left);
            const iy = Math.min(r.bottom, subBox.bottom) - Math.max(r.top, subBox.top);
            if (ix >= 8 && iy >= 5) {
              subHits.push({
                page: idx + 1,
                text: txt.slice(0, 28),
                pos: [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)],
                subtitleSafeTop: Math.round(subBox.top)
              });
            }
          }

          // 跨层检测：独立 HTML 卡片/正文块是否压到当前 SVG 文本
          for (const d of domBoxes) {
            if (d.el.contains(svg) || svg.contains(d.el)) continue;
            const ix = Math.min(r.right, d.r.right) - Math.max(r.left, d.r.left);
            const iy = Math.min(r.bottom, d.r.bottom) - Math.max(r.top, d.r.top);
            if (ix < 8 || iy < 5) continue;
            const textArea = Math.max(1, r.width * r.height);
            if ((ix * iy) / textArea >= 0.16) {
              domOverlaps.push({
                page: idx + 1,
                svgText: txt.slice(0, 24),
                domBlock: d.label,
                overlapPx: [Math.round(ix), Math.round(iy)]
              });
              break;
            }
          }
        });
      });

      // 检测 SVG 路线/箭头/山峰是否贯穿同一画布的 <text> 字心
      for (const tb of textBoxes) {
        // 跳过单字符纯符号标记（如封锁线上的 ✕ / •）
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
          for (const [px, py] of st.pts) {
            if (px >= core.left && px <= core.right && py >= core.top && py <= core.bottom) {
              hits++;
              if (px < hMinX) hMinX = px;
              if (px > hMaxX) hMaxX = px;
              if (py < hMinY) hMinY = py;
              if (py > hMaxY) hMaxY = py;
            }
          }
          const span = hits >= 2 ? Math.hypot(hMaxX - hMinX, hMaxY - hMinY) : 0;
          if (hits >= 2 && span >= 6) {
            hitStrokeCount++;
            maxSpan = Math.max(maxSpan, span);
          }
        }
        if (maxSpan >= 8 || hitStrokeCount >= 2) {
          pathHits.push({
            page: idx + 1,
            kind: 'svg-path-text',
            text: tb.txt.slice(0, 24),
            hitStrokes: hitStrokeCount,
            spanPx: Math.round(maxSpan),
            pos: [Math.round(tb.r.left), Math.round(tb.r.top)]
          });
        }
      }

      // 检测透明 HTML 正文/结语块是否直接压在背景 SVG 山峰/路径上
      for (const d of domBoxes) {
        const tag = d.el.tagName.toLowerCase();
        if (!['p', 'h2', 'h3', 'blockquote'].includes(tag)) continue;
        const dcs = getComputedStyle(d.el);
        const dbg = parseRgb(dcs.backgroundColor);
        if (dbg && dbg.a >= 0.72) continue;
        // 若父卡片本身有实底纸色遮罩，不视为直接压背景路径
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
            page: idx + 1,
            kind: 'dom-over-svg-path',
            text: d.label,
            hitStrokes: hitStrokeCount,
            spanPx: Math.round(maxSpan)
          });
        }
      }

      // 检测底部可见 HTML 卡片/自定义步骤条/正文块是否侵入字幕安全区（仅字幕开启时）
      if (subBox) {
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
                page: idx + 1,
                kind: 'dom-subtitle',
                text: label,
                pos: [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)],
                subtitleSafeTop: Math.round(subBox.top)
              });
            }
          }
        });
      }

      // 检测主体可见 DOM 叶子文字是否存在低对比度（<3.0:1）
      slide.querySelectorAll('p, li, td, th, h1, h2, h3, span, div, dt, dd, label, small, strong, em, code').forEach((el) => {
        if (el.closest('.s-foot') || el.closest('.edit-bar') || el.closest('.toc-mask') || el.closest('.sub-capsule') || el.closest('.eyebrow')) return;
        if (!isVisibleNode(el)) return;
        const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.nodeValue || '').trim().length > 0);
        if (!hasDirectText) return;
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (txt.length < 2) return;
        const cs = getComputedStyle(el);
        const op = parseFloat(cs.opacity);
        if (Number.isFinite(op) && op < 0.45) return;
        const fg = parseRgb(cs.color);
        if (!fg || fg.a < 0.45) return;
        const bg = findEffectiveBg(el);
        const ratio = contrastRatio(fg, bg);
        if (ratio < 3.0) {
          contrastHits.push({
            page: idx + 1,
            text: txt.slice(0, 24),
            ratio: +ratio.toFixed(2),
            color: cs.color
          });
        }
      });

      for (let aIdx = 0; aIdx < textBoxes.length; aIdx++) {
        for (let bIdx = aIdx + 1; bIdx < textBoxes.length; bIdx++) {
          const A = textBoxes[aIdx];
          const B = textBoxes[bIdx];
          if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
          // 上下各内缩 1.5px 避免正常紧凑行距的字脚贴边误报
          const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
          const iy = Math.min(A.r.bottom - 1.5, B.r.bottom - 1.5) - Math.max(A.r.top + 1.5, B.r.top + 1.5);
          if (ix < 8 || iy < 4) continue;
          const interArea = ix * iy;
          const minArea = Math.max(1, Math.min(A.r.width * A.r.height, B.r.width * B.r.height));
          if (interArea / minArea >= 0.14) {
            svgOverlaps.push({
              page: idx + 1,
              a: A.txt.slice(0, 24),
              b: B.txt.slice(0, 24),
              overlapPx: [Math.round(ix), Math.round(iy)],
              aPos: [Math.round(A.r.left), Math.round(A.r.top)],
              bPos: [Math.round(B.r.left), Math.round(B.r.top)]
            });
          }
        }
      }

      // 核对分步口播属性与 data-max-step 一致性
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
          narWarn.push({ page: idx + 1, maxStep: maxS, missingSteps: missing, outOfRangeSteps: outOfRange });
        }
      }
    }

    return {
      page: idx + 1, sOverflowY, sOverflowX, bOverflowY, bOverflowX,
      hiddenSteps, svgPaths, interactiveCount, btnChecks,
      svgOverlaps, domOverlaps, pathHits, svgClips, subHits, contrastHits, coverHits, narWarn
    };
  }, i);

  for (const b of metrics.btnChecks) {
    const bgLight = isTooLightColor(b.bg) || b.bg === 'rgba(0, 0, 0, 0)';
    if (bgLight && isTooLightColor(b.color)) {
      whiteButtonIssues.push({ page: i + 1, ...b });
    }
  }
  svgTextOverlaps.push(...metrics.svgOverlaps);
  svgDomOverlaps.push(...metrics.domOverlaps);
  svgPathTextCollisions.push(...metrics.pathHits);
  svgTextClips.push(...metrics.svgClips);
  subtitleCollisions.push(...metrics.subHits);
  lowContrastIssues.push(...metrics.contrastHits);
  coverIssues.push(...metrics.coverHits);
  narrationWarnings.push(...metrics.narWarn);

  slidesReport.push({
    page: metrics.page,
    sOverflowY: metrics.sOverflowY,
    sOverflowX: metrics.sOverflowX,
    bOverflowY: metrics.bOverflowY,
    bOverflowX: metrics.bOverflowX,
    hiddenSteps: metrics.hiddenSteps,
    svgPaths: metrics.svgPaths,
    interactiveCount: metrics.interactiveCount
  });

  if (opts.outDir) {
    await page.screenshot({ path: path.join(path.resolve(opts.outDir), 'p' + String(i + 1).padStart(2, '0') + '.png') });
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
  const bgLight = isTooLightColor(b.bg) || b.bg === 'rgba(0, 0, 0, 0)';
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

await browser.close();

const overflowPages = slidesReport.filter((s) => s.sOverflowY > 2 || s.sOverflowX > 2 || s.bOverflowY > 2 || s.bOverflowX > 2);
const hiddenPages = slidesReport.filter((s) => s.hiddenSteps > 0);
const editorGateOk = opts.skipEditorCheck ? true : editorOk;
const controlsGateOk = opts.skipControlsCheck ? true : controlsOk;
const svgOk = svgTextOverlaps.length === 0 && svgDomOverlaps.length === 0 && svgPathTextCollisions.length === 0 && svgTextClips.length === 0 && subtitleCollisions.length === 0;
const svgGateOk = opts.skipSvgCheck ? true : svgOk;
const offlineGateOk = opts.offline ? isOfflineInlined : true;
const pass = errors.length === 0 && !has100vh && overflowPages.length === 0 && hiddenPages.length === 0 && whiteButtonIssues.length === 0 && lowContrastIssues.length === 0 && coverIssues.length === 0 && editorGateOk && controlsGateOk && svgGateOk && offlineGateOk;

console.log(JSON.stringify({
  file: htmlPath,
  sizeKB: +(Buffer.byteLength(rawHtml, 'utf8') / 1024).toFixed(1),
  offlineInlined: isOfflineInlined,
  totalSlides: total,
  pass,
  has100vh,
  editorOk,
  controlsOk,
  svgOk,
  errorCount: errors.length,
  errors,
  whiteButtonIssues,
  lowContrastIssues,
  coverIssues,
  overflowPages,
  hiddenPages,
  svgTextOverlaps,
  svgDomOverlaps,
  svgPathTextCollisions,
  svgTextClips,
  subtitleCollisions,
  narrationWarnings,
  slides: slidesReport
}, null, 2));

process.exit(pass ? 0 : 1);
