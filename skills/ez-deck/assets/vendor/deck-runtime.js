/* ez-deck shared runtime v2.3.0 (visual-surface agnostic playback, speed, auto-play, reading dwell, synced narration, WYSIWYG editor & export) */
(function (global) {
  'use strict';

  var SPEED_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  var PACE_PROFILES = {
    slow:   { baseMs: 2400, slideCps: 12, itemCps: 9.5,  minSlideMs: 3200, maxSlideMs: 16000, minItemMs: 3800, maxItemMs: 18000 },
    normal: { baseMs: 1600, slideCps: 17, itemCps: 13.5, minSlideMs: 2500, maxSlideMs: 12000, minItemMs: 3000, maxItemMs: 14000 },
    fast:   { baseMs: 1100, slideCps: 24, itemCps: 19,   minSlideMs: 1800, maxSlideMs: 8500,  minItemMs: 2200, maxItemMs: 10000 }
  };
  var NS = 'http://www.w3.org/2000/svg';

  function clampSpeed(v) {
    var n = parseFloat(v);
    if (!isFinite(n) || n <= 0) return 1;
    return Math.round(Math.min(3, Math.max(0.25, n)) * 100) / 100;
  }
  function formatSpeed(v) { return Number(v.toFixed(2)) + 'x'; }
  function normalizePace(p) { return PACE_PROFILES[p] ? p : 'normal'; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function bootEzDeck() {
    if (global.__EZ_DECK_BOOTED__) return;
    global.__EZ_DECK_BOOTED__ = true;

    var deckRoot = document.getElementById('deckRoot');
    var stageFrame = document.getElementById('stageFrame');
    var stageCanvas = document.getElementById('stageCanvas');
    if (!deckRoot || !stageFrame || !stageCanvas) return;

    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    var progressFill = document.getElementById('progressFill');
    var pgInd = document.getElementById('pgInd');
    var subCapsule = document.getElementById('subCapsule');
    var btnPrevSlide = document.getElementById('btnPrevSlide');
    var btnPrevStep = document.getElementById('btnPrevStep');
    var btnNextStep = document.getElementById('btnNextStep');
    var btnReplay = document.getElementById('btnReplay');
    var btnAutoPlay = document.getElementById('btnAutoPlay');
    var btnPause = document.getElementById('btnPause');
    var btnSpeed = document.getElementById('btnSpeed');
    var btnSubToggle = document.getElementById('btnSubToggle');
    var btnToc = document.getElementById('btnToc');
    var btnCloseToc = document.getElementById('btnCloseToc');
    var btnNotes = document.getElementById('btnNotes');
    var btnEdit = document.getElementById('btnEdit');
    var btnFull = document.getElementById('btnFull');
    var tocMask = document.getElementById('tocMask');
    var tocGrid = document.getElementById('tocGrid');
    var notesBar = document.getElementById('notesBar');
    var notesTxt = document.getElementById('notesTxt');

    var cfg = global.__DECK_CONFIG__ || (global.__DECK_CONFIG__ = { style: 'editorial', subtitles: true, speed: 1, pace: 'normal' });
    var style = cfg.style || 'editorial';
    var isEditorial = style === 'editorial';
    var isKeynote = style === 'keynote';

    var qs = new URLSearchParams(window.location.search || '');
    var subtitlesOn = (typeof cfg.subtitles === 'boolean') ? cfg.subtitles : isEditorial;
    if (qs.get('subtitles') === 'off' || qs.get('subtitles') === '0') subtitlesOn = false;
    if (qs.get('subtitles') === 'on' || qs.get('subtitles') === '1') subtitlesOn = true;
    var animSpeed = clampSpeed(qs.get('speed') || cfg.speed || 1);
    var paceMode = normalizePace(qs.get('pace') || cfg.pace || 'normal');
    var isPaused = false;
    var autoPlayOn = false;
    var autoPlayTimer = null;
    var autoPlayPrevChars = 0;
    var autoPlayVisitedItems = 0;

    var curSlide = 0, curStep = 0, lastStepStartedAt = Date.now();
    var runningTls = [], revealTimers = [], spinTimers = [];

    // 保护静态手写内联 SVG：仅标记初始为空或显式声明 data-dynamic-svg 的 svg[id] 为动态清空目标
    slides.forEach(function (slide) {
      slide.querySelectorAll('svg[id]').forEach(function (svg) {
        if (svg.hasAttribute('data-dynamic-svg') || svg.children.length === 0) {
          svg.setAttribute('data-dyn-svg', '1');
        }
      });
    });

    function applySubtitleMode(on) {
      subtitlesOn = !!on;
      cfg.subtitles = subtitlesOn;
      deckRoot.classList.toggle('subtitles-on', subtitlesOn);
      if (btnSubToggle) {
        btnSubToggle.classList.toggle('active', subtitlesOn);
        btnSubToggle.textContent = subtitlesOn ? '字幕 (C)：开' : '字幕 (C)：关';
      }
    }
    function applySpeed(rate) {
      animSpeed = clampSpeed(rate);
      cfg.speed = animSpeed;
      deckRoot.style.setProperty('--anim-speed', String(animSpeed));
      runningTls.forEach(function (t) { try { t.timeScale(animSpeed); } catch (e) {} });
      if (btnSpeed) {
        btnSpeed.textContent = '速度 ' + formatSpeed(animSpeed);
        btnSpeed.classList.toggle('active', Math.abs(animSpeed - 1) > 0.01);
      }
    }
    function cycleSpeed(delta) {
      if (typeof delta !== 'number' || delta === 0) {
        var idx = SPEED_PRESETS.findIndex(function (x) { return x > animSpeed + 0.01; });
        applySpeed(idx >= 0 ? SPEED_PRESETS[idx] : SPEED_PRESETS[0]);
        return;
      }
      if (delta > 0) {
        var up = SPEED_PRESETS.find(function (x) { return x > animSpeed + 0.01; });
        applySpeed(up !== undefined ? up : SPEED_PRESETS[SPEED_PRESETS.length - 1]);
      } else {
        var down = SPEED_PRESETS[0];
        for (var i = 0; i < SPEED_PRESETS.length; i++) {
          if (SPEED_PRESETS[i] < animSpeed - 0.01) down = SPEED_PRESETS[i];
        }
        applySpeed(down);
      }
    }
    function setPace(p) { paceMode = normalizePace(p); cfg.pace = paceMode; }
    function setPaused(paused) {
      isPaused = !!paused;
      deckRoot.classList.toggle('is-paused', isPaused);
      runningTls.forEach(function (t) { try { if (isPaused) t.pause(); else t.resume(); } catch (e) {} });
      if (btnPause) {
        btnPause.classList.toggle('active', isPaused);
        btnPause.textContent = isPaused ? '▶ 继续 (P)' : '⏸ 暂停 (P)';
      }
      if (autoPlayOn) {
        if (isPaused) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
        else { scheduleAutoPlayTick(); }
      }
    }
    function togglePause() { setPaused(!isPaused); }

    applySubtitleMode(subtitlesOn);
    applySpeed(animSpeed);
    setPace(paceMode);

    function setSubtitleDirect(text) {
      if (!subCapsule) return;
      var clean = String(text || '').trim();
      if (!clean) { subCapsule.textContent = ''; subCapsule.classList.remove('has-text'); }
      else { subCapsule.textContent = clean; subCapsule.classList.add('has-text'); }
    }
    function setSub(text) {
      if (global.__EZ_VIDEO_SUB_LOCK__) return;
      setSubtitleDirect(text);
    }
    function cueSub(tl, at, text) { tl.call(function () { setSub(text); }, null, at); }

    function resize() { stageCanvas.style.transform = 'scale(' + ((stageFrame.clientWidth || 1280) / 1280) + ')'; }
    resize();
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stageFrame);
    window.addEventListener('resize', resize);

    function clearTimers() {
      revealTimers.forEach(function (id) { clearTimeout(id); }); revealTimers = [];
      spinTimers.forEach(function (id) { clearTimeout(id); clearInterval(id); }); spinTimers = [];
    }
    function killTimelines() { clearTimers(); runningTls.forEach(function (t) { try { t.kill(); } catch (e) {} }); runningTls = []; }
    function makeTl() {
      var tl = gsap.timeline();
      tl.timeScale(animSpeed);
      if (isPaused) tl.pause();
      runningTls.push(tl);
      return tl;
    }

    /* ===== Shared Rough.js & GSAP Helpers (exposed globally & as 4th arg to SLIDE_ANIMATIONS) ===== */
    function elSvg(tag, attrs, parent) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (parent) parent.appendChild(n);
      return n;
    }
    function addTxt(svg, x, y, txt, opt) {
      opt = opt || {};
      var defaultFill = isEditorial ? '#352a22' : '#272019';
      var t = elSvg('text', {
        x: x, y: y,
        'text-anchor': opt.anchor || 'start',
        'font-size': opt.size || (isEditorial ? 14 : 13.5),
        'font-weight': opt.weight || (isEditorial ? 500 : 600),
        fill: opt.fill || defaultFill,
        'font-family': opt.mono ? 'ui-monospace, "SF Mono", Menlo, monospace' : (opt.hand ? '"Kaiti SC", "STKaiti", "LXGW WenKai", "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif' : 'inherit')
      }, svg);
      t.textContent = txt;
      return t;
    }
    function addWrappedTxt(svg, x, y, txt, maxChars, opt) {
      opt = opt || {};
      var lh = opt.lineHeight || Math.round((opt.size || 14) * 1.4);
      var lines = [], cur = '', units = 0, str = String(txt || '');
      for (var i = 0; i < str.length; i++) {
        var ch = str[i], w = ch.charCodeAt(0) > 255 ? 1 : 0.55;
        if (ch === '\n' || (units + w > (maxChars || 18) && cur.length)) {
          lines.push(cur); cur = ch === '\n' ? '' : ch; units = ch === '\n' ? 0 : w;
        } else { cur += ch; units += w; }
      }
      if (cur) lines.push(cur);
      var t = elSvg('text', {
        x: x, y: y, 'text-anchor': opt.anchor || 'start', 'font-size': opt.size || 14,
        'font-weight': opt.weight || 500, fill: opt.fill || (isEditorial ? '#352a22' : '#272019'),
        'font-family': opt.mono ? 'ui-monospace, "SF Mono", Menlo, monospace' : 'inherit'
      }, svg);
      lines.forEach(function (ln, li) { var sp = elSvg('tspan', { x: x, dy: li === 0 ? 0 : lh }, t); sp.textContent = ln; });
      return t;
    }
    function drawRough(tl, g, start, dur, stag) {
      g.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect').forEach(function (p, i) {
        var len = 260;
        try { if (p.getTotalLength) len = Math.max(10, p.getTotalLength()); } catch (e) {}
        gsap.set(p, { strokeDasharray: len + 6, strokeDashoffset: len + 6 });
        tl.to(p, { strokeDashoffset: 0, duration: dur || 0.62, ease: 'power2.out' }, (start || 0) + i * (stag || 0.032));
      });
    }
    function fadeIn(tl, el, at, dur) { gsap.set(el, { opacity: 0 }); tl.to(el, { opacity: 1, duration: dur || 0.44, ease: 'power2.out' }, at || 0); }
    function riseIn(tl, el, at, dur) { gsap.set(el, { opacity: 0, y: 10 }); tl.to(el, { opacity: 1, y: 0, duration: dur || 0.48, ease: 'power2.out' }, at || 0); }
    function roughRect(rc, x, y, w, h, r, opts) {
      r = Math.min(r || 10, w / 2, h / 2);
      var d = 'M ' + (x + r) + ' ' + y + ' H ' + (x + w - r) +
        ' Q ' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) +
        ' V ' + (y + h - r) + ' Q ' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) +
        ' H ' + (x + r) + ' Q ' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) +
        ' V ' + (y + r) + ' Q ' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Z';
      return rc.path(d, Object.assign({ roughness: 1.02, bowing: 0.78, strokeWidth: 1.55 }, opts || {}));
    }
    function roughArrow(rc, svg, x1, y1, cx, cy, x2, y2, color, tl, at, dur) {
      var d = 'M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2;
      var g = rc.path(d, { stroke: color, strokeWidth: 1.95, roughness: 0.9 });
      svg.appendChild(g); drawRough(tl, g, at, dur || 0.58, 0.03);
      var ang = Math.atan2(y2 - cy, x2 - cx), sz = 8;
      var hd = 'M ' + (x2 - sz * Math.cos(ang - 0.45)) + ' ' + (y2 - sz * Math.sin(ang - 0.45)) +
        ' L ' + x2 + ' ' + y2 + ' L ' + (x2 - sz * Math.cos(ang + 0.45)) + ' ' + (y2 - sz * Math.sin(ang + 0.45));
      var hg = rc.path(hd, { stroke: color, strokeWidth: 1.95, roughness: 0.6 });
      svg.appendChild(hg); drawRough(tl, hg, (at || 0) + (dur || 0.58) * 0.72, 0.24, 0.02);
      return [g, hg];
    }
    function drawWave(svg, col, w, tl) {
      if (!svg) return;
      svg.innerHTML = '';
      svg.setAttribute('viewBox', '0 0 ' + w + ' 12');
      svg.style.width = w + 'px';
      var rc = rough.svg(svg);
      var d = 'M 2 7 Q ' + Math.round(w * 0.28) + ' 3, ' + Math.round(w * 0.55) + ' 7 T ' + (w - 4) + ' 6';
      var g = rc.path(d, { stroke: col || '#c45a3c', strokeWidth: 2.3, roughness: 1.25, bowing: 0.9 });
      svg.appendChild(g); drawRough(tl, g, 0.08, 0.55, 0.03);
    }
    function drawSlideRule(slide, tl) {
      slide.querySelectorAll('.s-rule-svg').forEach(function (svg) {
        svg.innerHTML = '';
        var w = parseInt(svg.getAttribute('data-rule-width') || '1192', 10);
        var col = svg.getAttribute('data-rule-color') || '#b96d2d';
        var rc = rough.svg(svg);
        var g = rc.line(2, 5, w - 2, 5, { stroke: col, strokeWidth: 2.2, roughness: 1.2, bowing: 0.6 });
        svg.appendChild(g); drawRough(tl, g, 0.06, 0.55, 0.02);
      });
    }
    function ensureHandFrame(card, tl, at) {
      if (!card || card.offsetWidth < 10) return;
      var old = card.querySelector('.r-card-svg'); if (old) old.remove();
      var w = card.offsetWidth, h = card.offsetHeight;
      var svg = elSvg('svg', { class: 'r-card-svg', viewBox: '0 0 ' + w + ' ' + h });
      card.insertBefore(svg, card.firstChild);
      var rc = rough.svg(svg);
      var g = roughRect(rc, 2, 2, w - 4, h - 4, 13, { stroke: card.getAttribute('data-rc') || '#5a4f44', strokeWidth: 1.5, roughness: 1.05 });
      svg.appendChild(g); drawRough(tl, g, at || 0.1, 0.5, 0.02);
    }
    function drawMidArrow(svgId, color, label, tl, at) {
      var svg = document.getElementById(svgId); if (!svg) return;
      svg.innerHTML = '';
      var rc = rough.svg(svg);
      roughArrow(rc, svg, 4, 60, 22, 54, 40, 60, color || '#b96d2d', tl, at || 0.1, 0.45);
      if (label) fadeIn(tl, addTxt(svg, 22, 42, label, { anchor: 'middle', size: 11, weight: 800, fill: color || '#b96d2d' }), (at || 0.1) + 0.15);
    }
    function animateCounters(slide, tl) {
      slide.querySelectorAll('[data-count-int]').forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count-int'), 10) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        var obj = { v: 0 };
        tl.to(obj, { v: target, duration: 0.85, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(obj.v) + suffix; } }, 0.12);
      });
      slide.querySelectorAll('[data-count-float]').forEach(function (el) {
        var target = parseFloat(el.getAttribute('data-count-float')) || 0;
        var suffix = el.getAttribute('data-suffix') || '';
        var dec = (el.getAttribute('data-count-float').split('.')[1] || '').length;
        var obj = { v: 0 };
        tl.to(obj, { v: target, duration: 0.9, ease: 'power2.out', onUpdate: function () { el.textContent = obj.v.toFixed(dec) + suffix; } }, 0.12);
      });
    }
    function drawTerminalWindow(rc, svg, x, y, w, h, title, tl, at) {
      var g = elSvg('g', { opacity: 0 }, svg);
      g.appendChild(elSvg('rect', { x: x + 3, y: y + 5, width: w, height: h, rx: 10, fill: 'rgba(53,42,34,0.06)' }));
      g.appendChild(elSvg('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: '#fcfaf4', stroke: '#4d4137', 'stroke-width': 1.45 }));
      g.appendChild(elSvg('line', { x1: x, y1: y + 32, x2: x + w, y2: y + 32, stroke: 'rgba(53,42,34,0.16)', 'stroke-width': 1 }));
      [{ cx: x + 18, c: '#c45a3c' }, { cx: x + 34, c: '#c28232' }, { cx: x + 50, c: '#3d7a5a' }].forEach(function (dot) {
        g.appendChild(elSvg('circle', { cx: dot.cx, cy: y + 16, r: 4.5, fill: 'none', stroke: dot.c, 'stroke-width': 1.5 }));
      });
      addTxt(g, x + w / 2, y + 20, title, { anchor: 'middle', size: 12.5, weight: 500, fill: '#6b5e51', mono: true });
      fadeIn(tl, g, at || 0.1, 0.45);
      return g;
    }
    function drawRiver(rc, svg, d, opt, tl, at, dur) {
      opt = opt || {};
      var g = elSvg('g', {}, svg);
      var wash = elSvg('path', {
        d: d, fill: 'none',
        stroke: opt.washColor || 'rgba(126, 174, 206, 0.36)',
        'stroke-width': opt.width || 11,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, g);
      var ink = rc.path(d, {
        stroke: opt.stroke || '#4e80a6',
        strokeWidth: opt.strokeWidth || 1.85,
        roughness: opt.roughness != null ? opt.roughness : 1.05,
        bowing: 0.9, fill: 'none'
      });
      g.appendChild(ink);
      if (tl) {
        drawRough(tl, g, at || 0.08, dur || 0.72, 0.04);
      }
      if (opt.label && opt.labelX != null && opt.labelY != null) {
        var lbl = addTxt(g, opt.labelX, opt.labelY, opt.label, {
          anchor: opt.labelAnchor || 'middle',
          size: opt.labelSize || 13.5, weight: 600,
          fill: opt.labelColor || '#3c6e92', hand: true
        });
        if (tl) fadeIn(tl, lbl, (at || 0.08) + (dur || 0.72) * 0.55, 0.35);
      }
      return g;
    }
    function drawMountains(rc, svg, peaks, opt) {
      opt = opt || {};
      var g = elSvg('g', { opacity: opt.opacity != null ? opt.opacity : 0.88 }, svg);
      var strokeCol = opt.stroke || '#8c765a';
      var shadeCol = opt.shadeColor || 'rgba(154, 132, 102, 0.34)';
      (peaks || []).forEach(function (pk) {
        var cx = pk[0], by = pk[1], w = pk[2] || 44, h = pk[3] || 28;
        var lx = cx - w / 2, rx = cx + w / 2, ty = by - h;
        var shadeD = 'M ' + cx + ' ' + ty + ' L ' + rx + ' ' + by + ' L ' + (cx + w * 0.06) + ' ' + by + ' Z';
        g.appendChild(rc.path(shadeD, {
          stroke: 'none', fill: shadeCol, fillStyle: 'hachure',
          hachureAngle: -52, hachureGap: opt.hachureGap || 4.8,
          fillWeight: 1.05, roughness: 0.9
        }));
        var outlineD = 'M ' + lx + ' ' + by + ' L ' + cx + ' ' + ty + ' L ' + rx + ' ' + by + ' Z';
        g.appendChild(rc.path(outlineD, {
          stroke: strokeCol, strokeWidth: 1.25, roughness: 1.05, bowing: 0.8, fill: 'none'
        }));
        g.appendChild(rc.line(cx, ty, cx + w * 0.06, by, {
          stroke: strokeCol, strokeWidth: 0.9, roughness: 0.8
        }));
      });
      return g;
    }
    function drawFlag(rc, svg, x, y, opt, tl, at) {
      opt = opt || {};
      var col = opt.color || '#b83c32';
      var poleH = opt.poleHeight || 34;
      var fw = opt.flagW || 26;
      var fh = opt.flagH || 16;
      var dir = opt.flip ? -1 : 1;
      var g = elSvg('g', { transform: 'translate(' + x + ',' + y + ')' }, svg);
      elSvg('ellipse', { cx: 0, cy: 1, rx: 5, ry: 2.2, fill: 'rgba(53,42,34,0.22)' }, g);
      g.appendChild(rc.line(0, 0, 0, -poleH, { stroke: '#352a22', strokeWidth: 1.8, roughness: 0.6 }));
      var fx = dir * fw;
      var fd = 'M 0 ' + (-poleH + 1) +
        ' Q ' + (fx * 0.5) + ' ' + (-poleH - 2.5) + ' ' + fx + ' ' + (-poleH + 2) +
        ' L ' + fx + ' ' + (-poleH + 2 + fh) +
        ' Q ' + (fx * 0.5) + ' ' + (-poleH - 1.5 + fh) + ' 0 ' + (-poleH + 1 + fh) + ' Z';
      g.appendChild(rc.path(fd, { stroke: col, strokeWidth: 1.35, fill: col, fillStyle: 'solid', roughness: 0.75 }));
      var emblem = opt.emblem || 'none';
      var ecx = fx * 0.48, ecy = -poleH + 1.5 + fh * 0.5;
      if (emblem === 'star') {
        var sr = Math.min(fw, fh) * 0.32, ir = sr * 0.44, pts = [];
        for (var k = 0; k < 10; k++) {
          var rad = -Math.PI / 2 + k * Math.PI / 5;
          var rr = k % 2 === 0 ? sr : ir;
          pts.push((ecx + rr * Math.cos(rad)).toFixed(1) + ',' + (ecy + rr * Math.sin(rad)).toFixed(1));
        }
        elSvg('polygon', { points: pts.join(' '), fill: '#f6d56a' }, g);
      } else if (emblem === 'dot') {
        elSvg('circle', { cx: ecx, cy: ecy, r: Math.min(fw, fh) * 0.24, fill: '#faf6ee' }, g);
      }
      if (opt.label) {
        var lpos = opt.labelPos || 'bottom';
        var lx = 0, ly = 16, anchor = 'middle';
        if (lpos === 'right') { lx = (dir > 0 ? fw + 8 : 10); ly = -poleH + 14; anchor = 'start'; }
        else if (lpos === 'left') { lx = (dir < 0 ? -fw - 8 : -10); ly = -poleH + 14; anchor = 'end'; }
        else if (lpos === 'top') { lx = 0; ly = -poleH - 8; anchor = 'middle'; }
        addTxt(g, lx, ly, opt.label, {
          anchor: anchor, size: opt.labelSize || 14, weight: 700,
          fill: opt.labelColor || col
        });
        if (opt.sub) {
          addTxt(g, lx, ly + 16, opt.sub, {
            anchor: anchor, size: opt.subSize || 12.5, weight: 500,
            fill: opt.subColor || '#5d5044'
          });
        }
      }
      if (tl) {
        gsap.set(g, { opacity: 0 });
        tl.to(g, { opacity: 1, duration: 0.42, ease: 'power2.out' }, at || 0.2);
      }
      return g;
    }
    function drawLocationPin(rc, svg, x, y, label, opt) {
      opt = opt || {};
      var g = elSvg('g', {}, svg);
      var col = opt.color || '#352a22';
      var r = opt.r || (opt.ring ? 5 : 3.8);
      if (opt.ring) {
        elSvg('circle', { cx: x, cy: y, r: r + 3.2, fill: 'none', stroke: col, 'stroke-width': 1.35 }, g);
      }
      elSvg('circle', { cx: x, cy: y, r: r, fill: opt.ring ? '#fcfaf4' : col, stroke: col, 'stroke-width': 1.5 }, g);
      if (label) {
        var dir = opt.dir || 'right';
        var off = opt.offset != null ? opt.offset : (opt.ring ? 14 : 11);
        var lx = x + off, ly = y + 5, anchor = 'start';
        if (dir === 'left') { lx = x - off; ly = y + 5; anchor = 'end'; }
        else if (dir === 'top') { lx = x; ly = y - off; anchor = 'middle'; }
        else if (dir === 'bottom') { lx = x; ly = y + off + 11; anchor = 'middle'; }
        addTxt(g, lx, ly, label, {
          anchor: anchor, size: opt.size || 14, weight: opt.weight || 600,
          fill: opt.fill || '#352a22', hand: Boolean(opt.hand)
        });
        if (opt.sub) {
          addTxt(g, lx, ly + 15, opt.sub, {
            anchor: anchor, size: opt.subSize || 12.5, weight: 500,
            fill: opt.subFill || '#5d5044'
          });
        }
      }
      return g;
    }
    function typeText(tl, textEl, fullStr, startAt, dur) {
      var obj = { len: 0 };
      tl.to(obj, { len: fullStr.length, duration: dur || 0.85, ease: 'none', onUpdate: function () { textEl.textContent = fullStr.slice(0, Math.round(obj.len)); } }, startAt);
    }
    function attachSpinner(textEl, prefix) {
      var frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧'], idx = 0;
      function tick() {
        if (!textEl.isConnected) return;
        if (!isPaused && textEl.getAttribute('data-spinning') === '1') {
          idx = (idx + 1) % frames.length;
          textEl.textContent = frames[idx] + ' ' + prefix;
        }
        spinTimers.push(setTimeout(tick, Math.max(40, Math.round(110 / animSpeed))));
      }
      spinTimers.push(setTimeout(tick, Math.max(40, Math.round(110 / animSpeed))));
    }

    var helpers = {
      elSvg: elSvg, addTxt: addTxt, addWrappedTxt: addWrappedTxt,
      drawRough: drawRough, fadeIn: fadeIn, riseIn: riseIn,
      roughRect: roughRect, roughArrow: roughArrow,
      drawWave: drawWave, drawSlideRule: drawSlideRule, ensureHandFrame: ensureHandFrame,
      drawMidArrow: drawMidArrow, animateCounters: animateCounters,
      drawTerminalWindow: drawTerminalWindow, typeText: typeText, attachSpinner: attachSpinner,
      drawRiver: drawRiver, drawMountains: drawMountains, drawFlag: drawFlag, drawLocationPin: drawLocationPin,
      setSub: setSub, cueSub: cueSub, makeTl: makeTl
    };
    global.DeckHelpers = helpers;
    Object.keys(helpers).forEach(function (k) { global[k] = helpers[k]; });

    function resetSlide(idx) {
      killTimelines(); setSub('');
      var slide = slides[idx];
      slide.querySelectorAll('[data-step]').forEach(function (el) { el.classList.remove('is-visible'); });
      slide.querySelectorAll('svg[data-dyn-svg="1"]').forEach(function (s) { s.innerHTML = ''; });
      var tl = makeTl();
      slide.querySelectorAll('.ed-wave-svg').forEach(function (svg) {
        drawWave(svg, svg.getAttribute('data-wave-color') || '#c45a3c', parseInt(svg.getAttribute('data-wave-width') || '420', 10), tl);
      });
      drawSlideRule(slide, tl);
      slide.querySelectorAll('.r-card').forEach(function (c, i) { ensureHandFrame(c, tl, 0.08 + i * 0.035); });
    }

    function revealStepEls(idx, step) {
      slides[idx].querySelectorAll('[data-step]').forEach(function (el) {
        var st = parseInt(el.getAttribute('data-step'), 10) || 1;
        if (st <= step) el.classList.add('is-visible');
      });
    }
    function runStep(idx, step) {
      lastStepStartedAt = Date.now();
      revealStepEls(idx, step);
      var slide = slides[idx], tl = makeTl(), sid = slide.getAttribute('data-slide-id');
      var dict = global.SLIDE_ANIMATIONS || {};
      if (sid && typeof dict[sid] === 'function') dict[sid](slide, step, tl, helpers);
    }
    function finishAnimations() {
      clearTimers();
      if (isPaused) setPaused(false);
      if (slides[curSlide]) slides[curSlide].querySelectorAll('[data-step]').forEach(function (el) { el.classList.add('is-visible'); });
      runningTls.forEach(function (t) { try { t.progress(1); } catch (e) {} });
    }
    function isAutoSlide(idx) { return slides[idx].getAttribute('data-auto') === 'true'; }
    function getMaxStep(idx) { return parseInt(slides[idx].getAttribute('data-max-step') || '1', 10); }

    function getActiveAnimationRemainingMs() {
      var maxRem = 0;
      runningTls.forEach(function (tl) {
        try {
          if (!tl.isActive() && tl.progress() >= 0.999) return;
          var ts = (typeof tl.timeScale === 'function' ? tl.timeScale() : animSpeed) || animSpeed || 1;
          var rem = Math.max(0, (tl.totalDuration() - tl.totalTime()) / ts * 1000);
          if (rem > maxRem) maxRem = rem;
        } catch (e) {}
      });
      var cssBudget = Math.round(520 / animSpeed);
      var cssRem = Math.max(0, cssBudget - (Date.now() - lastStepStartedAt));
      return Math.ceil(Math.max(maxRem, cssRem));
    }

    /* ===== 可选交互子项（兼容 Q&A 卡片与任意自定义 [data-deck-item]） ===== */
    var activeQaIdx = 0;
    var qaData = Array.isArray(global.qaData) ? global.qaData : [];
    var qaQ = document.getElementById('qaQ'), qaRef = document.getElementById('qaRef'), qaA = document.getElementById('qaA');
    var qaBtns = document.querySelectorAll('#qaGrid .qa-btn');
    function showQa(i) {
      if (!qaData.length || i < 0 || i >= qaData.length) return false;
      activeQaIdx = i;
      qaBtns.forEach(function (b, idx) { b.classList.toggle('is-active', idx === i); });
      if (qaQ) qaQ.textContent = qaData[i].q || '';
      if (qaRef) qaRef.textContent = qaData[i].ref || '';
      if (qaA) qaA.textContent = qaData[i].a || '';
      lastStepStartedAt = Date.now();
      return true;
    }
    qaBtns.forEach(function (b) { b.addEventListener('click', function () { showQa(parseInt(b.getAttribute('data-qa'), 10)); }); });
    if (qaData.length) showQa(0);

    function getInteractiveButtons(slide) {
      if (!slide) return [];
      var custom = Array.prototype.slice.call(slide.querySelectorAll('[data-deck-item]'));
      if (custom.length > 0) return custom;
      return Array.prototype.slice.call(slide.querySelectorAll('#qaGrid .qa-btn, .qa-grid .qa-btn'));
    }
    function getInteractiveItems() {
      var slide = slides[curSlide];
      var btns = getInteractiveButtons(slide);
      if (!btns.length) return { count: 0, activeIndex: -1, kind: 'none' };
      var isQa = !slide.querySelector('[data-deck-item]') && qaData.length > 0;
      var activeIdx = btns.findIndex(function (b) { return b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true'; });
      if (activeIdx < 0) activeIdx = 0;
      return { count: btns.length, activeIndex: activeIdx, kind: isQa ? 'qa' : 'deck-item' };
    }
    function selectInteractiveItem(index) {
      var slide = slides[curSlide];
      var btns = getInteractiveButtons(slide);
      if (!btns.length || index < 0 || index >= btns.length) return false;
      if (!slide.querySelector('[data-deck-item]') && qaData.length > index && btns[index].hasAttribute('data-qa')) {
        return showQa(index);
      }
      btns[index].click();
      lastStepStartedAt = Date.now();
      return true;
    }

    /* ===== 按有效可见字数动态计算阅读停留时间 ===== */
    function countReadableChars(text) {
      var str = String(text || '').trim();
      if (!str) return 0;
      var cjk = (str.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) || []).length;
      var words = (str.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ').match(/[A-Za-z0-9_.-]+/g) || []);
      var enScore = 0;
      words.forEach(function (w) { enScore += Math.min(3, Math.max(1, w.length / 4)); });
      return Math.round(cjk + enScore);
    }
    function collectVisibleText(root) {
      if (!root) return '';
      var parts = [];
      function walk(node) {
        if (!node) return;
        if (node.nodeType === 3) {
          var txt = (node.nodeValue || '').trim();
          if (txt) parts.push(txt);
          return;
        }
        if (node.nodeType !== 1) return;
        var tag = node.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'noscript') return;
        if (node.classList && (node.classList.contains('s-foot') || node.classList.contains('r-card-svg') || node.classList.contains('edit-bar'))) return;
        if (node.hasAttribute('hidden') || node.getAttribute('data-editor-ui') === '1') return;
        if (node.hasAttribute('data-step') && !node.classList.contains('is-visible')) return;
        try {
          var cs = window.getComputedStyle(node);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return;
        } catch (e) {}
        for (var i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i]);
      }
      walk(root);
      return parts.join(' ');
    }
    function getReadingMetrics(opt) {
      opt = opt || {};
      var slide = slides[curSlide];
      var prof = PACE_PROFILES[normalizePace(opt.pace || paceMode)];
      var slideCps = (opt.readCps && opt.readCps > 0) ? opt.readCps : prof.slideCps;
      var itemCps = (opt.readCps && opt.readCps > 0) ? Math.max(4, opt.readCps * 0.8) : prof.itemCps;
      var minSlideMs = (opt.minDwell && opt.minDwell > 0) ? opt.minDwell : prof.minSlideMs;
      var maxSlideMs = (opt.maxDwell && opt.maxDwell > 0) ? opt.maxDwell : prof.maxSlideMs;
      var minItemMs = (opt.minDwell && opt.minDwell > 0) ? opt.minDwell : prof.minItemMs;
      var maxItemMs = (opt.maxDwell && opt.maxDwell > 0) ? opt.maxDwell : prof.maxItemMs;
      var subText = (subtitlesOn && subCapsule && subCapsule.classList.contains('has-text')) ? subCapsule.textContent : '';
      var subChars = countReadableChars(subText);

      if (opt.interactiveItemOnly) {
        var btns = getInteractiveButtons(slide);
        var activeBtn = btns.find(function (b) { return b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true'; }) || btns[0];
        var customItemDwell = activeBtn ? parseInt(activeBtn.getAttribute('data-dwell') || '0', 10) : 0;
        var panel = slide.querySelector('[data-deck-item-panel].is-active, [data-deck-item-panel]:not([hidden]), .qa-ans');
        var panelChars = countReadableChars(panel ? collectVisibleText(panel) : '');
        var btnChars = countReadableChars(activeBtn ? activeBtn.textContent : '');
        var eff = Math.max(panelChars, btnChars) + Math.round(subChars * 0.35);
        var rawItemMs = prof.baseMs + Math.round((eff / itemCps) * 1000);
        var itemDwell = customItemDwell > 0 ? customItemDwell : Math.max(minItemMs, Math.min(maxItemMs, rawItemMs));
        return { visibleChars: panelChars, subChars: subChars, effectiveChars: eff, suggestedDwellMs: itemDwell, customDwellMs: customItemDwell || null, pace: normalizePace(opt.pace || paceMode) };
      }

      var visibleChars = countReadableChars(collectVisibleText(slide));
      var prevChars = opt.prevChars || 0;
      var deltaChars = prevChars > 0 ? Math.max(18, visibleChars - prevChars) : visibleChars;
      var effectiveChars = Math.max(deltaChars, subChars) + Math.round(Math.min(deltaChars, subChars) * 0.35);
      var stepDwellAttr = slide ? parseInt(slide.getAttribute('data-dwell-step-' + curStep) || '0', 10) : 0;
      var slideDwellAttr = (slide && curStep >= getMaxStep(curSlide)) ? parseInt(slide.getAttribute('data-dwell') || '0', 10) : 0;
      var customDwell = stepDwellAttr || slideDwellAttr || 0;
      var rawMs = prof.baseMs + Math.round((effectiveChars / slideCps) * 1000);
      var dwell = customDwell > 0 ? customDwell : Math.max(minSlideMs, Math.min(maxSlideMs, rawMs));
      return { visibleChars: visibleChars, deltaChars: deltaChars, subChars: subChars, effectiveChars: effectiveChars, suggestedDwellMs: dwell, customDwellMs: customDwell || null, pace: normalizePace(opt.pace || paceMode) };
    }

    /* ===== 提取当前拍/当前交互项口播文案（服务有声视频录制） ===== */
    function cleanNarration(str) {
      return String(str || '')
        .replace(/\s+/g, ' ')
        .replace(/\s*[|｜]\s*/g, '，')
        .replace(/\s*[·•]\s*/g, '，')
        .replace(/\s*→\s*/g, '到')
        .replace(/[✓✔✕✖✗▶⏸⏹✎⛶«»]/g, '')
        .replace(/（\s*示意\s*）|\(\s*示意\s*\)/g, '')
        .replace(/，{2,}/g, '，')
        .replace(/^[，。、\s]+|[，、\s]+$/g, '')
        .trim();
    }
    function getNarrationText(opt) {
      opt = opt || {};
      var slide = slides[curSlide];
      if (!slide) return { text: '', source: 'none' };

      if (opt.interactiveItemOnly) {
        var btns = getInteractiveButtons(slide);
        var activeBtn = btns.find(function (b) { return b.classList.contains('is-active') || b.getAttribute('aria-selected') === 'true'; }) || btns[0];
        var customItem = activeBtn ? (activeBtn.getAttribute('data-narration') || '').trim() : '';
        if (customItem) return { text: cleanNarration(customItem), source: 'item-attr' };
        var panel = slide.querySelector('[data-deck-item-panel].is-active, [data-deck-item-panel]:not([hidden]), .qa-ans');
        var qTitle = '';
        if (panel) {
          var strong = panel.querySelector('#qaQ, strong, h3, h4');
          if (strong) qTitle = (strong.textContent || '').trim();
        }
        if (!qTitle && activeBtn) {
          var qt = activeBtn.querySelector('.qa-qtxt') || activeBtn;
          qTitle = (qt.textContent || '').trim();
        }
        var bodyTxt = '';
        if (panel) {
          var pEl = panel.querySelector('#qaA, p');
          if (pEl) bodyTxt = (pEl.textContent || '').trim();
          else bodyTxt = collectVisibleText(panel);
        }
        var sep = /[。？！?!.]$/.test(qTitle) ? ' ' : '。';
        var combined = qTitle && bodyTxt && bodyTxt.indexOf(qTitle) === -1 ? (qTitle + sep + bodyTxt) : (bodyTxt || qTitle);
        return { text: cleanNarration(combined), source: 'item-dom' };
      }

      var stepAttr = (slide.getAttribute('data-narration-step-' + curStep) || '').trim();
      if (stepAttr) return { text: cleanNarration(stepAttr), source: 'step-attr' };
      var maxS = getMaxStep(curSlide);
      if (curStep === 1 || curStep >= maxS) {
        var slideAttr = (slide.getAttribute('data-narration') || '').trim();
        if (slideAttr && (curStep === 1 || maxS === 1)) return { text: cleanNarration(slideAttr), source: 'slide-attr' };
      }

      // 优先使用当前拍 cueSub 写入的字幕（无论视觉字幕开关是否开启，文本都在 #subCapsule 内）
      var subText = (subCapsule && subCapsule.classList.contains('has-text')) ? (subCapsule.textContent || '').trim() : '';
      if (subText && subText !== (opt.prevSubText || '')) {
        return { text: cleanNarration(subText), source: 'subtitle', rawSubText: subText };
      }

      // 若是第 1 拍且存在口播备注 data-note
      if (curStep === 1) {
        var noteAttr = (slide.getAttribute('data-note') || '').trim();
        if (noteAttr) return { text: cleanNarration(noteAttr), source: 'note', rawSubText: subText };
      }

      // 分步页后续拍：提取当前 step 新显现的文字
      if (curStep > 1) {
        var stepNodes = slide.querySelectorAll('[data-step="' + curStep + '"]');
        if (stepNodes.length) {
          var stepParts = [];
          stepNodes.forEach(function (n) {
            var t = collectVisibleText(n);
            if (t) stepParts.push(t);
          });
          var stepJoined = cleanNarration(stepParts.join('。'));
          if (stepJoined) return { text: stepJoined, source: 'step-dom', rawSubText: subText };
        }
      }

      // 最终兜底：提取本页标题与副标题（不含页脚与交互按钮墙）
      var headingParts = [];
      slide.querySelectorAll('h1, h2, .s-sub, .ed-quote').forEach(function (el) {
        var t = (el.textContent || '').trim();
        if (t) headingParts.push(t);
      });
      var fallback = cleanNarration(headingParts.join('。'));
      if (!fallback) fallback = cleanNarration(collectVisibleText(slide).slice(0, 140));
      return { text: fallback, source: 'dom-fallback', rawSubText: subText };
    }

    function stopAutoPlay() {
      autoPlayOn = false;
      clearTimeout(autoPlayTimer); autoPlayTimer = null;
      if (btnAutoPlay) {
        btnAutoPlay.classList.remove('active');
        btnAutoPlay.textContent = '▶ 自动 (A)';
      }
    }
    function scheduleAutoPlayTick() {
      clearTimeout(autoPlayTimer); autoPlayTimer = null;
      if (!autoPlayOn || isPaused) return;
      var rem = getActiveAnimationRemainingMs();
      if (rem > 25) {
        autoPlayTimer = setTimeout(scheduleAutoPlayTick, Math.min(rem + 40, 220));
        return;
      }
      var maxS = getMaxStep(curSlide);
      var items = getInteractiveItems();
      var atLastStepWithItems = (curStep >= maxS && items.count > 1);
      var metrics = getReadingMetrics(atLastStepWithItems ? { interactiveItemOnly: true } : { prevChars: curStep > 1 ? autoPlayPrevChars : 0 });
      if (!atLastStepWithItems) autoPlayPrevChars = metrics.visibleChars;
      autoPlayTimer = setTimeout(function () {
        if (!autoPlayOn || isPaused) return;
        if (atLastStepWithItems) {
          var nextIdx = items.activeIndex + 1;
          if (autoPlayVisitedItems === 0) autoPlayVisitedItems = 1;
          if (nextIdx < items.count && autoPlayVisitedItems < items.count) {
            autoPlayVisitedItems++;
            selectInteractiveItem(nextIdx);
            scheduleAutoPlayTick();
            return;
          }
        }
        if (curStep < maxS) {
          nextStepInternal(true);
          scheduleAutoPlayTick();
        } else if (curSlide < slides.length - 1) {
          enterSlideInternal(curSlide + 1, false, true);
          scheduleAutoPlayTick();
        } else {
          stopAutoPlay();
        }
      }, metrics.suggestedDwellMs);
    }
    function setAutoPlay(on) {
      if (!on) { stopAutoPlay(); return; }
      if (isEditing) toggleEditMode(false);
      if (isPaused) setPaused(false);
      autoPlayOn = true;
      autoPlayPrevChars = 0;
      autoPlayVisitedItems = 0;
      if (btnAutoPlay) {
        btnAutoPlay.classList.add('active');
        btnAutoPlay.textContent = '⏹ 停止 (A)';
      }
      scheduleAutoPlayTick();
    }
    function toggleAutoPlay() { setAutoPlay(!autoPlayOn); }

    function updateChrome() {
      var maxS = getMaxStep(curSlide), autoS = isAutoSlide(curSlide);
      var unitStep = isEditorial ? '拍' : '步';
      var unitPage = isEditorial ? '幕' : '页';
      if (progressFill) progressFill.style.width = (((curSlide + (curStep / Math.max(1, maxS))) / slides.length) * 100) + '%';
      if (pgInd) pgInd.textContent = pad2(curSlide + 1) + '/' + pad2(slides.length) + (autoS ? ' · 自动播' : (' · ' + unitStep + ' ' + curStep + '/' + maxS));
      if (btnPrevSlide) btnPrevSlide.disabled = curSlide === 0;
      if (btnPrevStep) btnPrevStep.disabled = (curSlide === 0 && curStep <= 1);
      if (btnNextStep) {
        btnNextStep.disabled = (curSlide === slides.length - 1 && curStep >= maxS);
        btnNextStep.textContent = (curStep < maxS) ? ('下一' + unitStep + ' →') : (curSlide < slides.length - 1 ? ('下一' + unitPage + ' →') : ('已到末' + unitPage));
      }
      if (notesTxt) notesTxt.textContent = slides[curSlide].getAttribute('data-note') || '';
      var fr = slides[curSlide].querySelector('.foot-right');
      if (fr) {
        var dots = '';
        if (!autoS && maxS > 1) {
          dots = '<span class="step-dots">';
          for (var k = 1; k <= maxS; k++) dots += '<span class="step-dot ' + (k < curStep ? 'is-done' : (k === curStep ? 'is-curr' : '')) + '"></span>';
          dots += '</span>';
        }
        fr.innerHTML = dots + pad2(curSlide + 1) + ' / ' + pad2(slides.length);
      }
      document.querySelectorAll('.toc-card').forEach(function (c, i) { c.classList.toggle('is-curr', i === curSlide); });
    }

    function enterSlideInternal(idx, revealAll, keepAutoPlay) {
      if (!keepAutoPlay && autoPlayOn) stopAutoPlay();
      if (isPaused) setPaused(false);
      if (idx < 0) idx = 0; if (idx >= slides.length) idx = slides.length - 1;
      curSlide = idx; curStep = 0; autoPlayPrevChars = 0; autoPlayVisitedItems = 0;
      slides.forEach(function (s, i) { s.classList.toggle('active', i === curSlide); });
      resetSlide(curSlide);
      if (revealAll) {
        var m = getMaxStep(curSlide);
        for (var s = 1; s <= m; s++) { curStep = s; runStep(curSlide, s); }
        finishAnimations(); updateChrome();
      } else {
        curStep = 1; runStep(curSlide, 1); updateChrome();
      }
    }
    function enterSlide(idx, revealAll) { enterSlideInternal(idx, revealAll, false); }
    function nextStepInternal(keepAutoPlay) {
      if (!keepAutoPlay && autoPlayOn) stopAutoPlay();
      if (isPaused) setPaused(false);
      clearTimers();
      var maxS = getMaxStep(curSlide);
      if (curStep < maxS) {
        curStep++;
        runningTls.forEach(function (t) { try { t.progress(1); } catch (e) {} });
        runStep(curSlide, curStep);
        updateChrome();
      } else if (curSlide < slides.length - 1) {
        enterSlideInternal(curSlide + 1, false, keepAutoPlay);
      }
    }
    function nextStep() { nextStepInternal(false); }
    function prevStep() {
      if (autoPlayOn) stopAutoPlay();
      if (isPaused) setPaused(false);
      clearTimers();
      if (curStep > 1 && !isAutoSlide(curSlide)) {
        var target = curStep - 1; resetSlide(curSlide); curStep = 0;
        for (var s = 1; s <= target; s++) { curStep = s; runStep(curSlide, s); finishAnimations(); }
        updateChrome();
      } else if (curSlide > 0) enterSlideInternal(curSlide - 1, true, false);
    }
    function revealRestOfSlide() {
      var m = getMaxStep(curSlide);
      for (var s = curStep + 1; s <= m; s++) { curStep = s; runStep(curSlide, s); }
      finishAnimations(); updateChrome();
    }

    if (tocGrid) {
      var tocPrefix = isEditorial ? 'SCENE ' : (isKeynote ? 'SLIDE ' : 'PAGE ');
      var tocAccent = isEditorial ? '#e2b372' : '#f3b574';
      slides.forEach(function (s, i) {
        var b = document.createElement('button');
        b.className = 'toc-card' + (i === 0 ? ' is-curr' : '');
        b.innerHTML = '<div style="font-size:11px;color:' + tocAccent + ';font-weight:700;' + (isEditorial ? 'font-family:var(--font-mono);' : '') + '">' + tocPrefix + pad2(i + 1) + '</div><div style="font-size:12.5px;font-weight:700;margin-top:4px;">' + (s.getAttribute('data-title') || '') + '</div>';
        b.addEventListener('click', function () { tocMask.classList.remove('is-open'); enterSlide(i, false); });
        tocGrid.appendChild(b);
      });
    }

    /* ===== Built-in WYSIWYG Editor & Offline Exporter ===== */
    var ebImgBtn = document.getElementById('ebImgBtn'), ebSaveBtn = document.getElementById('ebSaveBtn'), ebExitBtn = document.getElementById('ebExitBtn'), ebImgInput = document.getElementById('ebImgInput');
    var isEditing = false, selectedImgSlot = null;
    var slotSelector = isEditorial ? '.s-body' : '.ba-body, .r-card, .s-body';
    var EDITABLE_SELECTOR = [
      '.slide h1', '.slide h2', '.slide h3', '.slide p', '.slide li', '.slide blockquote',
      '.slide .ed-meta span', '.slide .s-sub', '.slide .s-kicker',
      '.slide .rect-card-hd span', '.slide .rect-card-desc',
      '.slide .kpi-label', '.slide .kpi-val', '.slide .kpi-sub', '.slide .num-big',
      '.slide .ba-head span', '.slide .msg-bubble', '.slide .queue-item span',
      '.slide .s-foot > span:first-child', '.slide .qa-qtxt',
      '#qaQ', '#qaRef', '#qaA', '#notesTxt', '#subCapsule'
    ].join(', ');

    function syncActiveEditData() {
      if (qaData[activeQaIdx]) {
        if (qaQ) {
          qaData[activeQaIdx].q = qaQ.textContent.trim();
          var activeBtnTxt = qaBtns[activeQaIdx] && qaBtns[activeQaIdx].querySelector('.qa-qtxt');
          if (activeBtnTxt && document.activeElement === qaQ) activeBtnTxt.textContent = qaData[activeQaIdx].q;
        }
        if (qaRef) qaData[activeQaIdx].ref = qaRef.textContent.trim();
        if (qaA) qaData[activeQaIdx].a = qaA.textContent.trim();
      }
      qaBtns.forEach(function (btn, idx) {
        var qt = btn.querySelector('.qa-qtxt');
        if (qt && qaData[idx] && document.activeElement === qt) { qaData[idx].q = qt.textContent.trim(); if (idx === activeQaIdx && qaQ) qaQ.textContent = qaData[idx].q; }
      });
      if (notesTxt && slides[curSlide]) slides[curSlide].setAttribute('data-note', notesTxt.textContent.trim());
    }
    function setEditableState(on) {
      document.querySelectorAll(EDITABLE_SELECTOR).forEach(function (el) {
        if (on) {
          if (el.querySelector(EDITABLE_SELECTOR)) return;
          el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'false');
        } else {
          el.removeAttribute('contenteditable'); el.removeAttribute('spellcheck');
        }
      });
    }
    function selectImgSlot(slot) {
      if (selectedImgSlot) selectedImgSlot.classList.remove('img-slot-selected');
      selectedImgSlot = slot;
      if (selectedImgSlot) selectedImgSlot.classList.add('img-slot-selected');
    }
    function applyImageToSlot(slot, dataUrl) {
      if (!slot || !dataUrl) return;
      if (!slot.getAttribute('data-orig-html')) slot.setAttribute('data-orig-html', slot.innerHTML);
      slot.innerHTML = '<div class="custom-img-overlay"><img src="' + dataUrl + '" alt="自定义截图" /><button class="custom-img-remove" type="button" data-remove-img="1">恢复原内容</button></div>';
      var rm = slot.querySelector('[data-remove-img="1"]');
      if (rm) rm.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var orig = slot.getAttribute('data-orig-html');
        if (orig !== null) { slot.innerHTML = orig; slot.removeAttribute('data-orig-html'); if (isEditing) setEditableState(true); }
      });
    }
    function toggleEditMode(force) {
      var next = (typeof force === 'boolean') ? force : !isEditing;
      if (next === isEditing) return;
      if (next) {
        if (autoPlayOn) stopAutoPlay();
        revealRestOfSlide(); isEditing = true;
        deckRoot.classList.add('is-editing');
        if (btnEdit) { btnEdit.classList.add('active'); btnEdit.textContent = '✓ 编辑中 (E)'; }
        setEditableState(true); selectImgSlot(slides[curSlide].querySelector(slotSelector) || null);
      } else {
        syncActiveEditData(); isEditing = false;
        deckRoot.classList.remove('is-editing');
        if (btnEdit) { btnEdit.classList.remove('active'); btnEdit.textContent = '✎ 编辑 (E)'; }
        setEditableState(false); selectImgSlot(null);
      }
    }
    function exportEditedHtml() {
      syncActiveEditData();
      if (autoPlayOn) stopAutoPlay();
      if (isPaused) setPaused(false);
      var wasEditing = isEditing; if (wasEditing) toggleEditMode(false);
      var clone = document.documentElement.cloneNode(true);
      var cRoot = clone.querySelector('#deckRoot');
      if (cRoot) { cRoot.classList.remove('is-editing', 'is-paused'); cRoot.classList.toggle('subtitles-on', subtitlesOn); }
      clone.querySelectorAll('[contenteditable]').forEach(function (el) { el.removeAttribute('contenteditable'); el.removeAttribute('spellcheck'); });
      clone.querySelectorAll('.img-slot-selected').forEach(function (el) { el.classList.remove('img-slot-selected'); });
      clone.querySelectorAll('.r-card-svg').forEach(function (el) { el.remove(); });
      // 仅清空动态舞台 SVG 与标题装饰线，完整保留模型手写的静态内联 SVG
      clone.querySelectorAll('svg[data-dyn-svg="1"], .ed-wave-svg, .s-rule-svg').forEach(function (el) { el.innerHTML = ''; el.removeAttribute('data-dyn-svg'); });
      clone.querySelectorAll('[data-step]').forEach(function (el) { el.classList.remove('is-visible'); });
      clone.querySelectorAll('.slide').forEach(function (s, idx) { s.classList.toggle('active', idx === 0); });
      var cTocGrid = clone.querySelector('#tocGrid'); if (cTocGrid) cTocGrid.innerHTML = '';
      var cTocMask = clone.querySelector('#tocMask'); if (cTocMask) cTocMask.classList.remove('is-open');
      var cSub = clone.querySelector('#subCapsule'); if (cSub) { cSub.textContent = ''; cSub.classList.remove('has-text'); }

      var serialized = '<!DOCTYPE html>\n' + clone.outerHTML;
      var cfgRepl = '/*DECK_CONFIG_START*/\nwindow.__DECK_CONFIG__ = ' + JSON.stringify({
        style: style, subtitles: subtitlesOn, speed: animSpeed, pace: paceMode
      }, null, 2) + ';\n/*DECK_CONFIG_END*/';
      serialized = serialized.replace(/\/\*DECK_CONFIG_START\*\/[\s\S]*?\/\*DECK_CONFIG_END\*\//, function () { return cfgRepl; });
      if (/\/\*QA_DATA_START\*\/[\s\S]*?\/\*QA_DATA_END\*\//.test(serialized)) {
        var qaRepl = '/*QA_DATA_START*/\nwindow.qaData = ' + JSON.stringify(qaData, null, 2) + ';\n/*QA_DATA_END*/';
        serialized = serialized.replace(/\/\*QA_DATA_START\*\/[\s\S]*?\/\*QA_DATA_END\*\//, function () { return qaRepl; });
      }

      var blob = new Blob([serialized], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = (document.title || (style + '-deck')).replace(/\s+/g, '-') + '-edited.html';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      if (wasEditing) toggleEditMode(true);
      return serialized;
    }

    stageCanvas.addEventListener('click', function (e) { if (!isEditing) return; var slot = e.target.closest(slotSelector); if (slot) selectImgSlot(slot); });
    stageCanvas.addEventListener('dragover', function (e) { if (!isEditing) return; var slot = e.target.closest(slotSelector); if (slot) { e.preventDefault(); selectImgSlot(slot); } });
    stageCanvas.addEventListener('drop', function (e) {
      if (!isEditing) return;
      var slot = e.target.closest(slotSelector) || selectedImgSlot;
      if (!slot || !e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
      var file = e.dataTransfer.files[0]; if (!file.type || file.type.indexOf('image/') !== 0) return;
      e.preventDefault();
      var reader = new FileReader(); reader.onload = function () { applyImageToSlot(slot, reader.result); }; reader.readAsDataURL(file);
    });
    document.addEventListener('paste', function (e) {
      if (!isEditing || !selectedImgSlot || !e.clipboardData) return;
      var items = e.clipboardData.items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          e.preventDefault();
          var reader = new FileReader(); reader.onload = function () { applyImageToSlot(selectedImgSlot, reader.result); }; reader.readAsDataURL(items[i].getAsFile());
          return;
        }
      }
    });
    [qaQ, qaRef, qaA, notesTxt].forEach(function (el) { if (el) el.addEventListener('input', syncActiveEditData); });
    qaBtns.forEach(function (btn) { var qt = btn.querySelector('.qa-qtxt'); if (qt) qt.addEventListener('input', syncActiveEditData); });

    if (btnPrevSlide) btnPrevSlide.addEventListener('click', function () { enterSlide(curSlide - 1, false); });
    if (btnPrevStep) btnPrevStep.addEventListener('click', prevStep);
    if (btnNextStep) btnNextStep.addEventListener('click', nextStep);
    if (btnReplay) btnReplay.addEventListener('click', function () { enterSlide(curSlide, false); });
    if (btnAutoPlay) btnAutoPlay.addEventListener('click', toggleAutoPlay);
    if (btnPause) btnPause.addEventListener('click', togglePause);
    if (btnSpeed) btnSpeed.addEventListener('click', function () { cycleSpeed(0); });
    if (btnSubToggle) btnSubToggle.addEventListener('click', function () { applySubtitleMode(!subtitlesOn); });
    if (btnToc) btnToc.addEventListener('click', function () { if (autoPlayOn) stopAutoPlay(); tocMask.classList.toggle('is-open'); });
    if (btnCloseToc) btnCloseToc.addEventListener('click', function () { tocMask.classList.remove('is-open'); });
    if (btnNotes) btnNotes.addEventListener('click', function () { notesBar.classList.toggle('is-open'); btnNotes.classList.toggle('active', notesBar.classList.contains('is-open')); });
    if (btnEdit) btnEdit.addEventListener('click', function () { toggleEditMode(); });
    if (ebExitBtn) ebExitBtn.addEventListener('click', function () { toggleEditMode(false); });
    if (ebSaveBtn) ebSaveBtn.addEventListener('click', function () { exportEditedHtml(); });
    if (ebImgBtn && ebImgInput) {
      ebImgBtn.addEventListener('click', function () {
        if (!selectedImgSlot) selectImgSlot(slides[curSlide].querySelector(slotSelector));
        ebImgInput.value = ''; ebImgInput.click();
      });
      ebImgInput.addEventListener('change', function () {
        var file = ebImgInput.files && ebImgInput.files[0]; if (!file || !selectedImgSlot) return;
        var reader = new FileReader(); reader.onload = function () { applyImageToSlot(selectedImgSlot, reader.result); }; reader.readAsDataURL(file);
      });
    }
    if (btnFull) {
      btnFull.addEventListener('click', function () {
        if (!document.fullscreenElement) { if (deckRoot.requestFullscreen) deckRoot.requestFullscreen(); }
        else { if (document.exitFullscreen) document.exitFullscreen(); }
      });
      document.addEventListener('fullscreenchange', function () { setTimeout(resize, 60); btnFull.textContent = document.fullscreenElement ? '✕ 退出全屏' : '⛶ 全屏 (F)'; });
    }

    document.addEventListener('keydown', function (e) {
      var activeTag = document.activeElement && document.activeElement.tagName;
      var inEditable = isEditing && document.activeElement && (document.activeElement.isContentEditable || activeTag === 'INPUT' || activeTag === 'TEXTAREA');
      if (e.key === 'Escape') {
        if (isEditing) { toggleEditMode(false); return; }
        if (autoPlayOn) stopAutoPlay();
        if (tocMask) tocMask.classList.remove('is-open');
        return;
      }
      if ((e.metaKey || e.ctrlKey) && (e.key === 's' || e.key === 'S') && isEditing) { e.preventDefault(); exportEditedHtml(); return; }
      if (inEditable) return;
      if (e.key >= '1' && e.key <= '9') {
        var items = getInteractiveItems();
        var qi = parseInt(e.key, 10) - 1;
        if (items.count > 1 && qi < items.count) { selectInteractiveItem(qi); return; }
      }
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (tocMask) tocMask.classList.remove('is-open'); nextStep(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (tocMask) tocMask.classList.remove('is-open'); prevStep(); }
      else if (e.key === 'PageDown') { e.preventDefault(); enterSlide(curSlide + 1, false); }
      else if (e.key === 'PageUp') { e.preventDefault(); enterSlide(curSlide - 1, false); }
      else if (e.key === 'p' || e.key === 'P') { togglePause(); }
      else if (e.key === 'a' || e.key === 'A') { toggleAutoPlay(); }
      else if (e.key === '[') { cycleSpeed(-1); }
      else if (e.key === ']') { cycleSpeed(1); }
      else if (e.key === '0') { applySpeed(1); }
      else if (e.key === 'c' || e.key === 'C') { applySubtitleMode(!subtitlesOn); }
      else if (e.key === 'e' || e.key === 'E') { e.preventDefault(); toggleEditMode(); }
      else if (e.key === 'r' || e.key === 'R') { enterSlide(curSlide, false); }
      else if (e.key === 'g' || e.key === 'G') { if (autoPlayOn) stopAutoPlay(); if (tocMask) tocMask.classList.toggle('is-open'); }
      else if (e.key === 'n' || e.key === 'N') { if (btnNotes) btnNotes.click(); }
      else if (e.key === 'f' || e.key === 'F') { if (btnFull) btnFull.click(); }
    });

    global.__API__ = {
      enterSlide: enterSlide, nextStep: nextStep, prevStep: prevStep, revealRestOfSlide: revealRestOfSlide,
      finishAnimations: finishAnimations, setSubtitles: applySubtitleMode, setSubtitleDirect: setSubtitleDirect,
      setSpeed: applySpeed, getSpeed: function () { return animSpeed; }, cycleSpeed: cycleSpeed,
      setPaused: setPaused, togglePause: togglePause,
      setAutoPlay: setAutoPlay, toggleAutoPlay: toggleAutoPlay,
      setPace: setPace,
      getActiveAnimationRemainingMs: getActiveAnimationRemainingMs,
      getInteractiveItems: getInteractiveItems, selectInteractiveItem: selectInteractiveItem,
      getReadingMetrics: getReadingMetrics,
      getNarrationText: getNarrationText,
      showQa: showQa, toggleEditMode: toggleEditMode, exportEditedHtml: exportEditedHtml,
      getState: function () {
        var items = getInteractiveItems();
        return {
          style: style, slide: curSlide, step: curStep,
          maxStep: getMaxStep(curSlide), auto: isAutoSlide(curSlide), total: slides.length,
          qaCount: qaData.length, interactiveCount: items.count, interactiveKind: items.kind,
          subtitles: subtitlesOn, speed: animSpeed, paused: isPaused, autoPlay: autoPlayOn, pace: paceMode
        };
      }
    };

    enterSlide(0, false);
    if (qs.get('autoplay') === '1' || qs.get('autoplay') === 'true') setAutoPlay(true);
  }

  global.__EZ_DECK_BOOT__ = bootEzDeck;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootEzDeck);
  } else {
    // Allow inline SLIDE_ANIMATIONS defined immediately after this script to register first
    setTimeout(bootEzDeck, 0);
  }
})(window);
