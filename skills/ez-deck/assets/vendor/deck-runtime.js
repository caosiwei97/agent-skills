/* ez-deck shared runtime v2.6.0 (hand-drawn default, concrete visual carriers + anti-box-with-text primitives, true fullscreen fit, responsive mobile + touch gestures, compact non-blocking subtitles, visual-surface agnostic playback, speed, auto-play, reading dwell, synced narration, multi-domain motion primitives, WYSIWYG editor & export) */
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
    var mobileSubBar = document.getElementById('mobileSubBar');
    var deckBar = deckRoot.querySelector('.deck-bar');
    var btnMobileMore = document.getElementById('btnMobileMore');
    var btnMobileFull = document.getElementById('btnMobileFull');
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

    var cfg = global.__DECK_CONFIG__ || (global.__DECK_CONFIG__ = { style: 'editorial', theme: 'default', subtitles: false, speed: 1, pace: 'normal', chrome: 'full' });
    var style = cfg.style || 'editorial';
    var isEditorial = style === 'editorial';
    var isKeynote = style === 'keynote';

    var THEME_PALETTES = {
      noir: {
        dark: true,
        paper: '#0d1118', paper2: '#131924', card: '#161e2b', cardSoft: '#1b2536',
        barBg: '#1c2638', sidebarBg: '#111824',
        ink: '#f1f5f9', ink2: '#cbd5e1', ink3: '#94a3b8',
        line: 'rgba(226,232,240,0.14)', lineStrong: 'rgba(226,232,240,0.28)',
        accent: '#38bdf8', accent2: '#f59e0b', accentSoft: 'rgba(56,189,248,0.14)',
        blue: '#38bdf8', blueSoft: 'rgba(56,189,248,0.14)',
        red: '#f87171', redSoft: 'rgba(248,113,113,0.14)',
        green: '#34d399', greenSoft: 'rgba(52,211,153,0.14)',
        amber: '#fbbf24', amberSoft: 'rgba(251,191,36,0.15)',
        halo: '#0d1118', shadow: 'rgba(0,0,0,0.42)',
        stageBg: 'radial-gradient(ellipse at 50% -10%, rgba(56,189,248,0.11), transparent 58%), radial-gradient(ellipse at 85% 95%, rgba(245,158,11,0.06), transparent 50%), #0d1118',
        topbarBg: 'rgba(13,17,24,0.92)', btnBg: '#1a2333', btnBorder: 'rgba(226,232,240,0.18)', btnInk: '#e2e8f0',
        activeBtnBg: '#38bdf8', activeBtnInk: '#0b1120',
        subBg: 'rgba(15,23,42,0.92)', subBorder: '1px solid rgba(226,232,240,0.22)', subInk: '#f8fafc',
        dotBg: 'rgba(226,232,240,0.22)'
      },
      ink: {
        dark: false,
        paper: '#f5f4ee', paper2: '#eceae0', card: '#fbfaf6', cardSoft: '#f2f0e6',
        barBg: '#eae7dc', sidebarBg: '#f0eee4',
        ink: '#1c2624', ink2: '#3d4d49', ink3: '#5c6d68',
        line: 'rgba(28,38,36,0.13)', lineStrong: 'rgba(28,38,36,0.26)',
        accent: '#235d6e', accent2: '#b83b2a', accentSoft: 'rgba(35,93,110,0.10)',
        blue: '#235d6e', blueSoft: 'rgba(35,93,110,0.10)',
        red: '#b83b2a', redSoft: 'rgba(184,59,42,0.10)',
        green: '#2d6a4f', greenSoft: 'rgba(45,106,79,0.11)',
        amber: '#a4641e', amberSoft: 'rgba(164,100,30,0.12)',
        halo: '#f5f4ee', shadow: 'rgba(28,38,36,0.08)',
        stageBg: 'radial-gradient(ellipse at 14% 12%, rgba(35,93,110,0.05), transparent 52%), radial-gradient(ellipse at 88% 88%, rgba(184,59,42,0.045), transparent 48%), #f5f4ee',
        topbarBg: 'rgba(245,244,238,0.94)', btnBg: '#fbfaf6', btnBorder: 'rgba(28,38,36,0.16)', btnInk: '#1c2624',
        activeBtnBg: '#235d6e', activeBtnInk: '#fbfaf6',
        subBg: 'rgba(28,38,36,0.90)', subBorder: 'none', subInk: '#f5f4ee',
        dotBg: 'rgba(28,38,36,0.18)'
      },
      mint: {
        dark: false,
        paper: '#f3f8f6', paper2: '#e7f1ed', card: '#ffffff', cardSoft: '#eef6f3',
        barBg: '#e8f2ee', sidebarBg: '#eff7f4',
        ink: '#0f2925', ink2: '#2b4c46', ink3: '#4f7069',
        line: 'rgba(15,118,110,0.14)', lineStrong: 'rgba(15,118,110,0.28)',
        accent: '#0f766e', accent2: '#d97706', accentSoft: 'rgba(15,118,110,0.10)',
        blue: '#0284c7', blueSoft: 'rgba(2,132,199,0.10)',
        red: '#dc2626', redSoft: 'rgba(220,38,38,0.10)',
        green: '#0f766e', greenSoft: 'rgba(15,118,110,0.11)',
        amber: '#d97706', amberSoft: 'rgba(217,119,6,0.12)',
        halo: '#f3f8f6', shadow: 'rgba(15,41,37,0.07)',
        stageBg: 'radial-gradient(ellipse at 80% 10%, rgba(15,118,110,0.06), transparent 55%), #f3f8f6',
        topbarBg: 'rgba(243,248,246,0.94)', btnBg: '#ffffff', btnBorder: 'rgba(15,118,110,0.18)', btnInk: '#0f2925',
        activeBtnBg: '#0f766e', activeBtnInk: '#ffffff',
        subBg: 'rgba(15,41,37,0.90)', subBorder: 'none', subInk: '#f3f8f6',
        dotBg: 'rgba(15,41,37,0.18)'
      },
      swiss: {
        dark: false,
        paper: '#ffffff', paper2: '#f5f5f4', card: '#fafaf9', cardSoft: '#f4f4f2',
        barBg: '#f0f0ee', sidebarBg: '#f7f7f5',
        ink: '#111111', ink2: '#333333', ink3: '#595959',
        line: 'rgba(17,17,17,0.15)', lineStrong: 'rgba(17,17,17,0.34)',
        accent: '#dc2626', accent2: '#111111', accentSoft: 'rgba(220,38,38,0.09)',
        blue: '#1d4ed8', blueSoft: 'rgba(29,78,216,0.09)',
        red: '#dc2626', redSoft: 'rgba(220,38,38,0.09)',
        green: '#15803d', greenSoft: 'rgba(21,128,61,0.10)',
        amber: '#475569', amberSoft: 'rgba(71,85,105,0.10)',
        halo: '#ffffff', shadow: 'rgba(17,17,17,0.07)',
        stageBg: 'linear-gradient(rgba(17,17,17,0.068) 1px, transparent 1px), linear-gradient(90deg, rgba(17,17,17,0.068) 1px, transparent 1px), #ffffff',
        stageBgSize: '32px 32px',
        topbarBg: 'rgba(255,255,255,0.95)', btnBg: '#ffffff', btnBorder: 'rgba(17,17,17,0.22)', btnInk: '#111111',
        activeBtnBg: '#dc2626', activeBtnInk: '#ffffff',
        subBg: 'rgba(17,17,17,0.92)', subBorder: 'none', subInk: '#ffffff',
        dotBg: 'rgba(17,17,17,0.18)'
      },
      slate: {
        dark: false,
        paper: '#f4f6fa', paper2: '#e8edf5', card: '#ffffff', cardSoft: '#eef2f9',
        barBg: '#e9eef6', sidebarBg: '#f1f4fa',
        ink: '#0f1b33', ink2: '#334466', ink3: '#586988',
        line: 'rgba(30,58,138,0.13)', lineStrong: 'rgba(30,58,138,0.26)',
        accent: '#1e3a8a', accent2: '#b45309', accentSoft: 'rgba(30,58,138,0.09)',
        blue: '#1e3a8a', blueSoft: 'rgba(30,58,138,0.10)',
        red: '#be123c', redSoft: 'rgba(190,18,60,0.09)',
        green: '#15803d', greenSoft: 'rgba(21,128,61,0.10)',
        amber: '#b45309', amberSoft: 'rgba(180,83,9,0.11)',
        halo: '#f4f6fa', shadow: 'rgba(15,27,51,0.08)',
        stageBg: 'radial-gradient(ellipse at 20% 0%, rgba(30,58,138,0.055), transparent 55%), #f4f6fa',
        topbarBg: 'rgba(244,246,250,0.95)', btnBg: '#ffffff', btnBorder: 'rgba(30,58,138,0.18)', btnInk: '#0f1b33',
        activeBtnBg: '#1e3a8a', activeBtnInk: '#ffffff',
        subBg: 'rgba(15,27,51,0.91)', subBorder: 'none', subInk: '#f4f6fa',
        dotBg: 'rgba(15,27,51,0.18)'
      }
    };

    function getBasePalette() {
      if (isKeynote) {
        return {
          dark: false, paper: '#f8fafc', paper2: '#f1f5f9', card: '#ffffff', cardSoft: '#f8fafc',
          barBg: '#f1f5f9', sidebarBg: '#f8fafc',
          ink: '#0f172a', ink2: '#334155', ink3: '#64748b',
          line: 'rgba(15,23,42,0.14)', lineStrong: 'rgba(15,23,42,0.24)',
          accent: '#2563eb', accent2: '#ea580c', accentSoft: 'rgba(37,99,235,0.10)',
          blue: '#2563eb', blueSoft: '#dbeafe', red: '#dc2626', redSoft: '#fee2e2',
          green: '#059669', greenSoft: '#d1fae5', amber: '#d97706', amberSoft: '#fef3c7',
          halo: '#f8fafc', shadow: 'rgba(15,23,42,0.08)'
        };
      }
      if (isEditorial) {
        return {
          dark: false, paper: '#f7f2e6', paper2: '#efe6d5', card: '#fcfaf4', cardSoft: '#f7f2e8',
          barBg: '#f3eee4', sidebarBg: '#f7f2e8',
          ink: '#352a22', ink2: '#52473d', ink3: '#6b5e51',
          line: 'rgba(53,42,34,0.16)', lineStrong: 'rgba(53,42,34,0.28)',
          accent: '#c45a3c', accent2: '#2d68a6', accentSoft: 'rgba(196,90,60,0.10)',
          blue: '#2d68a6', blueSoft: '#e5effd', red: '#c45a3c', redSoft: '#fde8e2',
          green: '#3a7a4a', greenSoft: '#e3f3e8', amber: '#b45309', amberSoft: '#fef3c7',
          halo: '#f7f2e6', shadow: 'rgba(53,42,34,0.07)'
        };
      }
      return {
        dark: false, paper: '#fbf8f2', paper2: '#f3eee4', card: '#ffffff', cardSoft: '#f8f4ec',
        barBg: '#f3eee4', sidebarBg: '#f7f2e8',
        ink: '#272019', ink2: '#52473d', ink3: '#736558',
        line: 'rgba(39,32,25,0.16)', lineStrong: 'rgba(39,32,25,0.28)',
        accent: '#2563eb', accent2: '#b96d2d', accentSoft: 'rgba(37,99,235,0.10)',
        blue: '#2563eb', blueSoft: '#e5effd', red: '#b83c32', redSoft: '#fde8e6',
        green: '#2a7b4f', greenSoft: '#e3f4ea', amber: '#b45309', amberSoft: '#fef3c7',
        halo: '#fbf8f2', shadow: 'rgba(39,32,25,0.07)'
      };
    }

    var qs = new URLSearchParams(window.location.search || '');
    var themeName = String(qs.get('theme') || cfg.theme || deckRoot.getAttribute('data-theme') || 'default').toLowerCase().trim();
    if (themeName !== 'default' && !THEME_PALETTES[themeName]) themeName = 'default';
    var activePalette = THEME_PALETTES[themeName] || getBasePalette();

    function applyTheme(nextTheme) {
      var t = String(nextTheme || 'default').toLowerCase().trim();
      if (t !== 'default' && !THEME_PALETTES[t]) t = 'default';
      themeName = t;
      cfg.theme = t;
      activePalette = THEME_PALETTES[t] || getBasePalette();
      if (t === 'default') deckRoot.removeAttribute('data-theme');
      else deckRoot.setAttribute('data-theme', t);

      var stEl = document.getElementById('ez-theme-tokens');
      if (t === 'default') {
        if (stEl) stEl.remove();
        return;
      }
      if (!stEl) {
        stEl = document.createElement('style');
        stEl.id = 'ez-theme-tokens';
        document.head.appendChild(stEl);
      }
      var p = activePalette;
      var bgSizeRule = p.stageBgSize ? 'background-size: ' + p.stageBgSize + ' !important;' : '';
      var darkCardRules = p.dark ? [
        '.deck-root[data-theme="noir"] .r-card, .deck-root[data-theme="noir"] .ed-card, .deck-root[data-theme="noir"] .ed-note-card, .deck-root[data-theme="noir"] .ba-box, .deck-root[data-theme="noir"] .ba-col, .deck-root[data-theme="noir"] .ba-body, .deck-root[data-theme="noir"] .sim-win, .deck-root[data-theme="noir"] .kn-window, .deck-root[data-theme="noir"] .kpi-box, .deck-root[data-theme="noir"] .kpi-card, .deck-root[data-theme="noir"] .qa-ans, .deck-root[data-theme="noir"] [data-deck-item-panel], .deck-root[data-theme="noir"] .queue-tray, .deck-root[data-theme="noir"] .queue-item, .deck-root[data-theme="noir"] .custom-img-overlay, .deck-root[data-theme="noir"] .toc-card, .deck-root[data-theme="noir"] .toc-panel { background: ' + p.card + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink + ' !important; box-shadow: 0 10px 28px rgba(0,0,0,0.36); }',
        '.deck-root[data-theme="noir"] .ba-body, .deck-root[data-theme="noir"] .sim-win, .deck-root[data-theme="noir"] .queue-item { box-shadow: none !important; }',
        '.deck-root[data-theme="noir"] .sim-bar, .deck-root[data-theme="noir"] .kn-win-bar { background: ' + p.barBg + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink2 + ' !important; }',
        '.deck-root[data-theme="noir"] .msg-bubble.bot { background: ' + p.cardSoft + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink + ' !important; }',
        '.deck-root[data-theme="noir"] .ed-legend, .deck-root[data-theme="noir"] .pill, .deck-root[data-theme="noir"] .kn-pill, .deck-root[data-theme="noir"] .badge, .deck-root[data-theme="noir"] .tag { background: ' + p.cardSoft + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink2 + ' !important; }',
        '.deck-root[data-theme="noir"] .b-blue, .deck-root[data-theme="noir"] .ba-box.is-after .ba-head, .deck-root[data-theme="noir"] .ba-head.sys-a { background: rgba(56,189,248,0.16) !important; color: #7dd3fc !important; }',
        '.deck-root[data-theme="noir"] .b-ochre, .deck-root[data-theme="noir"] .ba-head.sys-b { background: rgba(245,158,11,0.16) !important; color: #fcd34d !important; }',
        '.deck-root[data-theme="noir"] .b-green { background: rgba(52,211,153,0.16) !important; color: #6ee7b7 !important; }',
        '.deck-root[data-theme="noir"] .b-red, .deck-root[data-theme="noir"] .ba-box.is-before .ba-head { background: rgba(248,113,113,0.16) !important; color: #fca5a5 !important; }',
        '.deck-root[data-theme="noir"] .stage-frame button, .deck-root[data-theme="noir"] .qa-btn, .deck-root[data-theme="noir"] .qa-btn .qa-qtxt { color: ' + p.ink + ' !important; }',
        '.deck-root[data-theme="noir"] .qa-btn { background: ' + p.card + ' !important; border-color: ' + p.line + ' !important; }',
        '.deck-root[data-theme="noir"] .qa-btn.is-active, .deck-root[data-theme="noir"] [data-deck-item].is-active { background: rgba(56,189,248,0.18) !important; border-color: #38bdf8 !important; }',
        '.deck-root[data-theme="noir"] .qa-btn.is-active .qa-qtxt { color: #7dd3fc !important; }',
        '.deck-root[data-theme="noir"] .s-kicker { background: rgba(56,189,248,0.16) !important; color: #7dd3fc !important; }',
        '.deck-root[data-theme="noir"] .notes-bar { background: #141c28 !important; border-color: ' + p.line + ' !important; color: ' + p.ink2 + ' !important; }',
        '.deck-root[data-theme="noir"] code, .deck-root[data-theme="noir"] pre, .deck-root[data-theme="noir"] .code-ref { background: #0a0f18 !important; color: #e2e8f0 !important; border-color: ' + p.line + ' !important; }'
      ].join('\n') : '';
      stEl.textContent = [
        '.deck-root[data-theme="' + t + '"] {',
        '  --paper: ' + p.paper + '; --paper-2: ' + p.paper2 + '; --paper-soft: ' + p.paper2 + '; --paper-card: ' + p.card + ';',
        '  --card: ' + p.card + '; --surface: ' + p.card + '; --card-bg: ' + p.card + ';',
        '  --ink: ' + p.ink + '; --ink-2: ' + p.ink2 + '; --ink-3: ' + p.ink3 + ';',
        '  --line: ' + p.line + '; --line-strong: ' + p.lineStrong + ';',
        '  --accent: ' + p.accent + '; --accent-2: ' + p.accent2 + '; --accent-soft: ' + p.accentSoft + ';',
        '  --blue: ' + p.blue + '; --blue-soft: ' + p.blueSoft + '; --blue-bg: ' + p.blueSoft + ';',
        '  --red: ' + p.red + '; --red-soft: ' + p.redSoft + '; --red-bg: ' + p.redSoft + ';',
        '  --green: ' + p.green + '; --green-soft: ' + p.greenSoft + '; --green-bg: ' + p.greenSoft + ';',
        '  --amber: ' + p.amber + '; --amber-soft: ' + p.amberSoft + '; --ochre-bg: ' + p.amberSoft + ';',
        '  --terracotta: ' + p.accent + '; --terra: ' + p.accent + '; --slate: ' + p.blue + '; --ochre: ' + p.amber + '; --olive: ' + p.green + '; --sage: ' + p.green + ';',
        '  color: ' + p.ink + ';',
        '}',
        '.deck-root[data-theme="' + t + '"] .stage-frame { background: ' + p.stageBg + ' !important; ' + bgSizeRule + ' border-color: ' + p.line + ' !important; color: ' + p.ink + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .stage-canvas { background: transparent !important; }',
        '.deck-root[data-theme="' + t + '"] .stage-canvas::after { box-shadow: none !important; }',
        '.deck-root[data-theme="' + t + '"]:not(:fullscreen):not(.is-pseudo-fullscreen) .deck-bar { background: ' + p.topbarBg + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink2 + ' !important; }',
        '.deck-root[data-theme="' + t + '"]:not(:fullscreen):not(.is-pseudo-fullscreen) .ctrl-btn { background: ' + p.btnBg + ' !important; border-color: ' + p.btnBorder + ' !important; color: ' + p.btnInk + ' !important; }',
        '.deck-root[data-theme="' + t + '"]:not(:fullscreen):not(.is-pseudo-fullscreen) .ctrl-btn.active, .deck-root[data-theme="' + t + '"]:not(:fullscreen):not(.is-pseudo-fullscreen) .ctrl-btn.primary { background: ' + p.activeBtnBg + ' !important; border-color: ' + p.activeBtnBg + ' !important; color: ' + p.activeBtnInk + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .mobile-sub-bar { background: ' + p.card + ' !important; border-color: ' + p.line + ' !important; color: ' + p.ink + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .top-progress-fill, .deck-root[data-theme="' + t + '"] .progress-fill { background: ' + p.accent + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .step-dot { background: ' + p.dotBg + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .step-dot.is-done, .deck-root[data-theme="' + t + '"] .step-dot.is-curr { background: ' + p.accent + ' !important; }',
        '.deck-root[data-theme="' + t + '"] .sub-capsule, .deck-root[data-theme="' + t + '"] #ezSyncedSub { background: ' + p.subBg + ' !important; color: ' + p.subInk + ' !important; border: ' + p.subBorder + ' !important; }',
        '.deck-root[data-theme="' + t + '"] svg text.svg-halo { stroke: ' + p.halo + ' !important; }',
        '.deck-root[data-theme="' + t + '"] h1, .deck-root[data-theme="' + t + '"] h2, .deck-root[data-theme="' + t + '"] h3 { color: ' + p.ink + '; }',
        darkCardRules
      ].join('\n');
    }
    applyTheme(themeName);
    var subtitlesOn = (typeof cfg.subtitles === 'boolean') ? cfg.subtitles : false;
    if (qs.get('subtitles') === 'off' || qs.get('subtitles') === '0') subtitlesOn = false;
    if (qs.get('subtitles') === 'on' || qs.get('subtitles') === '1') subtitlesOn = true;
    var animSpeed = clampSpeed(qs.get('speed') || cfg.speed || 1);
    var paceMode = normalizePace(qs.get('pace') || cfg.pace || 'normal');
    var chromeMode = qs.get('chrome') || cfg.chrome || 'full';
    if (chromeMode !== 'none' && chromeMode !== 'minimal') chromeMode = 'full';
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
    function applyChrome(mode) {
      chromeMode = (mode === 'none' || mode === 'minimal') ? mode : 'full';
      cfg.chrome = chromeMode;
      deckRoot.classList.toggle('chrome-none', chromeMode === 'none');
      deckRoot.classList.toggle('chrome-minimal', chromeMode === 'minimal');
    }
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
      if (typeof scheduleHideFsControls === 'function' && isFullscreenActive()) scheduleHideFsControls();
    }
    function togglePause() { setPaused(!isPaused); }

    applySubtitleMode(subtitlesOn);
    applySpeed(animSpeed);
    setPace(paceMode);
    applyChrome(chromeMode);

    function setSubtitleDirect(text) {
      var clean = String(text || '').trim();
      if (subCapsule) {
        if (!clean) { subCapsule.textContent = ''; subCapsule.classList.remove('has-text'); }
        else { subCapsule.textContent = clean; subCapsule.classList.add('has-text'); }
      }
      if (mobileSubBar) {
        if (!clean) { mobileSubBar.textContent = ''; mobileSubBar.classList.remove('has-text'); }
        else { mobileSubBar.textContent = clean; mobileSubBar.classList.add('has-text'); }
      }
    }
    function setSub(text) {
      if (global.__EZ_VIDEO_SUB_LOCK__) return;
      setSubtitleDirect(text);
    }
    function cueSub(tl, at, text) {
      if (text) {
        if (!Array.isArray(window.__EZ_CUE_SUBS__)) window.__EZ_CUE_SUBS__ = [];
        window.__EZ_CUE_SUBS__.push(String(text));
      }
      tl.call(function () { setSub(text); }, null, at);
    }

    var fsIdleTimer = null;
    var fsHoveringBar = false;
    function getNativeFullscreenEl() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }
    function isFullscreenActive() {
      return Boolean(getNativeFullscreenEl() || deckRoot.classList.contains('is-pseudo-fullscreen'));
    }
    function syncFullscreenButton() {
      var active = isFullscreenActive();
      if (btnFull) {
        btnFull.textContent = active ? '✕ 退出全屏' : '⛶ 全屏 (F)';
        btnFull.classList.toggle('active', active);
      }
      if (btnMobileFull) {
        btnMobileFull.textContent = active ? '✕' : '⛶';
        btnMobileFull.classList.toggle('active', active);
      }
    }
    function scheduleHideFsControls() {
      clearTimeout(fsIdleTimer);
      fsIdleTimer = null;
      if (!isFullscreenActive()) return;
      if (fsHoveringBar || isEditing || isPaused || (notesBar && notesBar.classList.contains('is-open')) || deckRoot.classList.contains('mobile-more-open')) {
        deckRoot.classList.add('fs-controls-visible');
        return;
      }
      fsIdleTimer = setTimeout(function () {
        if (!fsHoveringBar && !isEditing && !isPaused && !(notesBar && notesBar.classList.contains('is-open')) && !deckRoot.classList.contains('mobile-more-open')) {
          deckRoot.classList.remove('fs-controls-visible');
        }
      }, 2600);
    }
    function wakeFsControls() {
      if (!isFullscreenActive()) return;
      deckRoot.classList.add('fs-controls-visible');
      scheduleHideFsControls();
    }
    function enterPseudoFullscreen() {
      deckRoot.classList.add('is-pseudo-fullscreen');
      document.documentElement.classList.add('ez-fs-lock');
      document.body.classList.add('ez-fs-lock');
      syncFullscreenButton();
      resize();
      wakeFsControls();
    }
    function exitPseudoFullscreen() {
      deckRoot.classList.remove('is-pseudo-fullscreen', 'fs-controls-visible');
      document.documentElement.classList.remove('ez-fs-lock');
      document.body.classList.remove('ez-fs-lock');
      clearTimeout(fsIdleTimer);
      fsIdleTimer = null;
      syncFullscreenButton();
      resize();
    }
    function enterFullscreen() {
      if (isFullscreenActive()) return;
      var req = deckRoot.requestFullscreen || deckRoot.webkitRequestFullscreen;
      if (typeof req === 'function') {
        try {
          var p = req.call(deckRoot);
          if (p && typeof p.catch === 'function') {
            p.catch(function () { enterPseudoFullscreen(); });
          } else {
            // 部分旧版 WebKit 同步返回 undefined，若短暂延迟后未进入原生全屏则降级伪全屏
            setTimeout(function () { if (!getNativeFullscreenEl()) enterPseudoFullscreen(); }, 180);
          }
          return;
        } catch (e) {
          enterPseudoFullscreen();
          return;
        }
      }
      enterPseudoFullscreen();
    }
    function exitFullscreen() {
      if (deckRoot.classList.contains('is-pseudo-fullscreen')) {
        exitPseudoFullscreen();
        return;
      }
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (getNativeFullscreenEl() && typeof ex === 'function') {
        try {
          var p = ex.call(document);
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (e) {}
      }
    }
    function toggleFullscreen() {
      if (isFullscreenActive()) exitFullscreen();
      else enterFullscreen();
    }

    function resize() {
      var fs = isFullscreenActive();
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 720;
      var isMobileLandscape = !fs && vh <= 520 && vw > vh && vw <= 960;
      if (fs) {
        var availW = Math.max(320, deckRoot.clientWidth || vw);
        var availH = Math.max(180, deckRoot.clientHeight || vh);
        var scale = Math.min(availW / 1280, availH / 720);
        var fw = Math.max(320, Math.floor(1280 * scale));
        var fh = Math.max(180, Math.floor(720 * scale));
        var wStr = fw + 'px';
        var hStr = fh + 'px';
        if (stageFrame.style.width !== wStr) stageFrame.style.width = wStr;
        if (stageFrame.style.height !== hStr) stageFrame.style.height = hStr;
        stageCanvas.style.transform = 'scale(' + (fw / 1280) + ')';
      } else if (isMobileLandscape) {
        var maxH = Math.max(180, vh - 56);
        var rootW = Math.max(320, (deckRoot.clientWidth || vw) - 12);
        var maxW = Math.min(rootW, Math.floor(maxH * 16 / 9));
        var mh = Math.floor(maxW * 9 / 16);
        var mwStr = maxW + 'px';
        var mhStr = mh + 'px';
        if (stageFrame.style.width !== mwStr) stageFrame.style.width = mwStr;
        if (stageFrame.style.height !== mhStr) stageFrame.style.height = mhStr;
        stageCanvas.style.transform = 'scale(' + (maxW / 1280) + ')';
      } else {
        if (stageFrame.style.width) stageFrame.style.width = '';
        if (stageFrame.style.height) stageFrame.style.height = '';
        stageCanvas.style.transform = 'scale(' + ((stageFrame.clientWidth || 1280) / 1280) + ')';
      }
    }
    resize();
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(deckRoot);
      new ResizeObserver(function () {
        if (!isFullscreenActive()) {
          stageCanvas.style.transform = 'scale(' + ((stageFrame.clientWidth || 1280) / 1280) + ')';
        }
      }).observe(stageFrame);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });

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
      var defaultFill = activePalette.ink;
      var attrs = {
        x: x, y: y,
        'text-anchor': opt.anchor || 'start',
        'font-size': opt.size || (isEditorial ? 14 : 13.5),
        'font-weight': opt.weight || (isEditorial ? 500 : 600),
        fill: opt.fill || defaultFill,
        'font-family': opt.mono ? 'ui-monospace, "SF Mono", Menlo, monospace' : (opt.hand ? '"Kaiti SC", "STKaiti", "LXGW WenKai", "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif' : 'inherit')
      };
      if (opt.halo) attrs.class = (opt.className ? opt.className + ' ' : '') + 'svg-halo';
      else if (opt.className) attrs.class = opt.className;
      var t = elSvg('text', attrs, svg);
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
      var attrs = {
        x: x, y: y, 'text-anchor': opt.anchor || 'start', 'font-size': opt.size || 14,
        'font-weight': opt.weight || 500, fill: opt.fill || activePalette.ink,
        'font-family': opt.mono ? 'ui-monospace, "SF Mono", Menlo, monospace' : 'inherit'
      };
      if (opt.halo) attrs.class = (opt.className ? opt.className + ' ' : '') + 'svg-halo';
      else if (opt.className) attrs.class = opt.className;
      var t = elSvg('text', attrs, svg);
      lines.forEach(function (ln, li) { var sp = elSvg('tspan', { x: x, dy: li === 0 ? 0 : lh }, t); sp.textContent = ln; });
      return t;
    }
    function drawRough(tl, g, start, dur, stag) {
      if (!g) return;
      var t0 = start || 0;
      // 免疫 opacity:0 死组陷阱：启动描线瞬间确保容器可见
      try {
        var opAttr = g.getAttribute && g.getAttribute('opacity');
        if (opAttr === '0' || (g.style && g.style.opacity === '0')) {
          tl.set(g, { opacity: 1 }, t0);
        }
      } catch (e) {}
      g.querySelectorAll('path, line, polyline, polygon, circle, ellipse, rect').forEach(function (p, i) {
        var len = 260;
        try { if (p.getTotalLength) len = Math.max(10, p.getTotalLength()); } catch (e) {}
        gsap.set(p, { strokeDasharray: len + 6, strokeDashoffset: len + 6 });
        tl.to(p, { strokeDashoffset: 0, duration: dur || 0.62, ease: 'power2.out' }, t0 + i * (stag || 0.032));
      });
    }
    function fadeIn(tl, el, at, dur) { gsap.set(el, { opacity: 0 }); tl.to(el, { opacity: 1, duration: dur || 0.44, ease: 'power2.out' }, at || 0); }
    function riseIn(tl, el, at, dur) { gsap.set(el, { opacity: 0, y: 10 }); tl.to(el, { opacity: 1, y: 0, duration: dur || 0.48, ease: 'power2.out' }, at || 0); }
    function toElList(target) {
      if (!target) return [];
      if (Array.isArray(target)) return target.filter(Boolean);
      if (typeof target.length === 'number' && !target.nodeType) return Array.prototype.slice.call(target).filter(Boolean);
      return [target];
    }
    // 幂等入场原语：首次显现播放入场动画，后续切拍再次调用保持可见绝不抹白回闪
    function revealOnce(tl, target, at, opt) {
      opt = opt || {};
      var list = toElList(target);
      var dur = opt.dur || 0.42;
      var dy = opt.dy != null ? opt.dy : 0;
      var stag = opt.stagger || 0.05;
      var base = at || 0;
      list.forEach(function (el, idx) {
        if (el.getAttribute('data-ez-shown') === '1') {
          tl.set(el, { opacity: 1 }, base);
          return;
        }
        el.setAttribute('data-ez-shown', '1');
        var fromProps = { opacity: 0 };
        var toProps = { opacity: 1, duration: dur, ease: opt.ease || 'power2.out' };
        if (dy) { fromProps.y = dy; toProps.y = 0; }
        gsap.set(el, fromProps);
        tl.to(el, toProps, base + idx * stag);
      });
    }
    function stepSwap(tl, outTarget, inTarget, at, dur) {
      var t0 = at || 0, d = dur || 0.34;
      toElList(outTarget).forEach(function (el) {
        tl.to(el, { opacity: 0, duration: d * 0.7, ease: 'power2.in' }, t0);
      });
      toElList(inTarget).forEach(function (el) {
        el.setAttribute('data-ez-shown', '1');
        gsap.set(el, { opacity: 0 });
        tl.to(el, { opacity: 1, duration: d, ease: 'power2.out' }, t0 + d * 0.35);
      });
    }
    function dimEl(tl, target, at, toOpacity) {
      var list = toElList(target);
      if (!list.length) return;
      tl.to(list, { opacity: toOpacity != null ? toOpacity : 0.28, duration: 0.36, ease: 'power2.out' }, at || 0);
    }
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
      var g = rc.path(d, { stroke: col || activePalette.accent, strokeWidth: 2.3, roughness: 1.25, bowing: 0.9 });
      svg.appendChild(g); drawRough(tl, g, 0.08, 0.55, 0.03);
    }
    function drawSlideRule(slide, tl) {
      slide.querySelectorAll('.s-rule-svg').forEach(function (svg) {
        svg.innerHTML = '';
        var w = parseInt(svg.getAttribute('data-rule-width') || '1192', 10);
        var rawCol = svg.getAttribute('data-rule-color');
        var col = (themeName !== 'default' && (!rawCol || rawCol === '#2563eb' || rawCol === '#b96d2d')) ? activePalette.accent : (rawCol || activePalette.accent);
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
      var rawRc = card.getAttribute('data-rc');
      var strokeCol = (themeName !== 'default' && (!rawRc || rawRc === '#2563eb' || rawRc === '#5a4f44')) ? activePalette.accent : (rawRc || activePalette.lineStrong);
      var g = roughRect(rc, 2, 2, w - 4, h - 4, 13, { stroke: strokeCol, strokeWidth: 1.5, roughness: 1.05 });
      svg.appendChild(g); drawRough(tl, g, at || 0.1, 0.5, 0.02);
    }
    function drawMidArrow(svgId, color, label, tl, at) {
      var svg = document.getElementById(svgId); if (!svg) return;
      svg.innerHTML = '';
      var rc = rough.svg(svg);
      var c = color || activePalette.accent2;
      roughArrow(rc, svg, 4, 60, 22, 54, 40, 60, c, tl, at || 0.1, 0.45);
      if (label) fadeIn(tl, addTxt(svg, 22, 42, label, { anchor: 'middle', size: 12, weight: 800, fill: c }), (at || 0.1) + 0.15);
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
      var g = elSvg('g', { opacity: 0, 'data-ez-primitive': 'terminal' }, svg);
      g.appendChild(elSvg('rect', { x: x + 3, y: y + 5, width: w, height: h, rx: 10, fill: activePalette.shadow }));
      g.appendChild(elSvg('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: activePalette.card, stroke: activePalette.lineStrong, 'stroke-width': 1.45 }));
      g.appendChild(elSvg('line', { x1: x, y1: y + 32, x2: x + w, y2: y + 32, stroke: activePalette.line, 'stroke-width': 1 }));
      [{ cx: x + 18, c: activePalette.red }, { cx: x + 34, c: activePalette.amber }, { cx: x + 50, c: activePalette.green }].forEach(function (dot) {
        g.appendChild(elSvg('circle', { cx: dot.cx, cy: y + 16, r: 4.5, fill: 'none', stroke: dot.c, 'stroke-width': 1.5 }));
      });
      addTxt(g, x + w / 2, y + 20, title, { anchor: 'middle', size: 12.5, weight: 500, fill: activePalette.ink2, mono: true });
      fadeIn(tl, g, at || 0.1, 0.45);
      return g;
    }
    function drawRiver(rc, svg, d, opt, tl, at, dur) {
      opt = opt || {};
      var g = elSvg('g', { 'data-ez-primitive': 'map-river' }, svg);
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
          fill: opt.labelColor || '#3c6e92', hand: true, halo: true
        });
        if (tl) fadeIn(tl, lbl, (at || 0.08) + (dur || 0.72) * 0.55, 0.35);
      }
      return g;
    }
    function drawMountains(rc, svg, peaks, opt) {
      opt = opt || {};
      var g = elSvg('g', { opacity: opt.opacity != null ? opt.opacity : 0.88, 'data-ez-primitive': 'map-mountains' }, svg);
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
      var col = opt.color || activePalette.red;
      var poleH = opt.poleHeight || 34;
      var fw = opt.flagW || 26;
      var fh = opt.flagH || 16;
      var dir = opt.flip ? -1 : 1;
      var g = elSvg('g', { transform: 'translate(' + x + ',' + y + ')', 'data-ez-primitive': 'map-flag' }, svg);
      elSvg('ellipse', { cx: 0, cy: 1, rx: 5, ry: 2.2, fill: activePalette.shadow }, g);
      g.appendChild(rc.line(0, 0, 0, -poleH, { stroke: activePalette.ink2, strokeWidth: 1.8, roughness: 0.6 }));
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
          fill: opt.labelColor || col, halo: true
        });
        if (opt.sub) {
          addTxt(g, lx, ly + 16, opt.sub, {
            anchor: anchor, size: opt.subSize || 12.5, weight: 500,
            fill: opt.subColor || activePalette.ink2, halo: true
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
      var g = elSvg('g', { 'data-ez-primitive': 'map-pin' }, svg);
      var col = opt.color || activePalette.ink;
      var r = opt.r || (opt.ring ? 5 : 3.8);
      if (opt.ring) {
        elSvg('circle', { cx: x, cy: y, r: r + 3.2, fill: 'none', stroke: col, 'stroke-width': 1.35 }, g);
      }
      elSvg('circle', { cx: x, cy: y, r: r, fill: opt.ring ? activePalette.paper : col, stroke: col, 'stroke-width': 1.5 }, g);
      if (label) {
        var dir = opt.dir || 'right';
        var off = opt.offset != null ? opt.offset : (opt.ring ? 14 : 11);
        var lx = x + off, ly = y + 5, anchor = 'start';
        if (dir === 'left') { lx = x - off; ly = y + 5; anchor = 'end'; }
        else if (dir === 'top') { lx = x; ly = y - off; anchor = 'middle'; }
        else if (dir === 'bottom') { lx = x; ly = y + off + 11; anchor = 'middle'; }
        addTxt(g, lx, ly, label, {
          anchor: anchor, size: opt.size || 14, weight: opt.weight || 600,
          fill: opt.fill || activePalette.ink, hand: Boolean(opt.hand), halo: true
        });
        if (opt.sub) {
          addTxt(g, lx, ly + 15, opt.sub, {
            anchor: anchor, size: opt.subSize || 12.5, weight: 500,
            fill: opt.subFill || activePalette.ink2, halo: true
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

    /* ===== Cross-Domain Motion Primitives (v2.6.0: Tech / System Carriers / Product UI / News Data / Commercial Ad) ===== */
    var clipSeq = 0;
    function estLabelW(str, fontSize, opt) {
      opt = opt || {};
      var chars = Array.from(String(str || ''));
      var fs = fontSize || 12;
      var scale = (opt.bold ? 1.05 : 1) * (opt.mono ? 1.04 : 1);
      var w = 0;
      for (var i = 0; i < chars.length; i++) {
        var cp = chars[i].codePointAt(0);
        if (cp > 0xFFFF) {
          w += fs * 1.15;
        } else if (cp > 255) {
          w += fs * 1.02;
        } else if (' ilI1|.,:;\'"!()[]'.indexOf(chars[i]) !== -1) {
          w += fs * 0.36;
        } else if (cp >= 65 && cp <= 90) {
          w += fs * 0.68;
        } else {
          w += fs * 0.58;
        }
      }
      return Math.ceil(w * scale);
    }
    function fitText(str, maxW, fontSize, opt) {
      var s = String(str || '');
      if (!maxW || maxW <= 0 || estLabelW(s, fontSize, opt) <= maxW) return s;
      var chars = Array.from(s);
      var ell = '…';
      var ellW = estLabelW(ell, fontSize, opt);
      while (chars.length > 1 && estLabelW(chars.join(''), fontSize, opt) + ellW > maxW) {
        chars.pop();
      }
      return chars.join('') + ell;
    }
    // 1. 沿任意 SVG 路径飞行的动态数据包/消息流（替代静态线条）
    function animatePacketFlow(rc, svg, d, opt, tl, at, dur) {
      opt = opt || {};
      var col = opt.color || '#2563eb';
      var t0 = at || 0, duration = dur || 0.9;
      var g = elSvg('g', { 'data-ez-primitive': 'packet-flow' }, svg);
      var track = elSvg('path', {
        d: d, fill: 'none', stroke: opt.trackColor || 'rgba(37,99,235,0.22)',
        'stroke-width': opt.trackWidth || 2.4, 'stroke-linecap': 'round',
        'stroke-dasharray': opt.dashed ? '6 5' : 'none'
      }, g);
      var len = 200;
      try { len = Math.max(20, track.getTotalLength()); } catch (e) {}
      var endPt = { x: 0, y: 0 }, prevPt = { x: 0, y: 0 }, startPt = { x: 0, y: 0 };
      try {
        startPt = track.getPointAtLength(0);
        endPt = track.getPointAtLength(len);
        prevPt = track.getPointAtLength(Math.max(0, len - 8));
      } catch (e) {}
      var ang = Math.atan2(endPt.y - prevPt.y, endPt.x - prevPt.x), sz = 8.5;
      var arrow = elSvg('path', {
        d: 'M ' + (endPt.x - sz * Math.cos(ang - 0.45)).toFixed(1) + ' ' + (endPt.y - sz * Math.sin(ang - 0.45)).toFixed(1) +
           ' L ' + endPt.x.toFixed(1) + ' ' + endPt.y.toFixed(1) +
           ' L ' + (endPt.x - sz * Math.cos(ang + 0.45)).toFixed(1) + ' ' + (endPt.y - sz * Math.sin(ang + 0.45)).toFixed(1),
        fill: 'none', stroke: col, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, g);
      var count = Math.max(1, Math.min(4, opt.count || 1));
      var badgeW = opt.label ? (opt.labelWidth || Math.max(58, estLabelW(opt.label, 12) + 22)) : 14;
      for (var k = 0; k < count; k++) {
        var isLabelPkt = Boolean(opt.label && k === 0);
        var pkt = elSvg('g', { opacity: 0, 'data-hidden-ok': isLabelPkt ? '0' : '1' }, g);
        if (isLabelPkt) {
          elSvg('rect', { x: -badgeW / 2, y: -32, width: badgeW, height: 22, rx: 11, fill: col }, pkt);
          addTxt(pkt, 0, -17, opt.label, { anchor: 'middle', size: 12, weight: 700, fill: activePalette.dark ? '#0b1120' : '#ffffff', mono: Boolean(opt.mono) });
        } else {
          elSvg('circle', { cx: 0, cy: 0, r: opt.radius || 5.5, fill: col, stroke: '#ffffff', 'stroke-width': 1.8 }, pkt);
        }
        var prog = { p: 0 };
        var targetP = isLabelPkt ? 0.52 : 0.92;
        var kStart = t0 + k * (opt.stagger || 0.24);
        if (tl) {
          tl.set(pkt, { x: startPt.x, y: startPt.y, opacity: 1 }, kStart);
          tl.to(prog, {
            p: targetP, duration: duration, ease: opt.ease || 'power1.inOut',
            onUpdate: (function (node, state) {
              return function () {
                try {
                  var pt = track.getPointAtLength(len * state.p);
                  node.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
                } catch (e) {}
              };
            })(pkt, prog)
          }, kStart);
          if (!isLabelPkt && opt.keepEnd !== true) tl.to(pkt, { opacity: 0, duration: 0.18 }, kStart + duration);
        } else {
          var restPt = startPt;
          try { restPt = track.getPointAtLength(len * targetP); } catch (e) {}
          pkt.setAttribute('transform', 'translate(' + restPt.x.toFixed(1) + ',' + restPt.y.toFixed(1) + ')');
          pkt.setAttribute('opacity', isLabelPkt || opt.keepEnd === true ? '1' : '0');
        }
      }
      if (tl) {
        if (opt.dashed) {
          fadeIn(tl, track, t0, Math.min(0.4, duration * 0.5));
        } else {
          gsap.set(track, { strokeDasharray: len + 4, strokeDashoffset: len + 4 });
          tl.to(track, { strokeDashoffset: 0, duration: Math.min(0.45, duration * 0.55), ease: 'power2.out' }, t0);
        }
        fadeIn(tl, arrow, t0 + Math.min(0.32, duration * 0.4), 0.2);
      }
      return g;
    }

    // 2. 日志/WAL 顺序追加轨（支持动态 append、移动指针、truncate 归零）
    function createAppendTrack(rc, svg, x, y, w, h, opt) {
      opt = opt || {};
      var slots = Math.max(3, opt.slots || 8);
      var gap = opt.gap != null ? opt.gap : 6;
      var pad = 10;
      var slotW = (w - pad * 2 - gap * (slots - 1)) / slots;
      var slotH = h - 24;
      var g = elSvg('g', { 'data-ez-primitive': 'append-track' }, svg);
      var bg = elSvg('rect', {
        x: x, y: y, width: w, height: h, rx: 10,
        fill: opt.bg || activePalette.card,
        stroke: opt.stroke || activePalette.lineStrong, 'stroke-width': 1.4
      }, g);
      if (opt.title) {
        addTxt(g, x + 10, y - 8, opt.title, { size: 12.5, weight: 700, fill: opt.titleColor || activePalette.ink2, mono: Boolean(opt.mono) });
      }
      var cells = [];
      for (var i = 0; i < slots; i++) {
        var cx = x + pad + i * (slotW + gap), cy = y + 12;
        elSvg('rect', { x: cx, y: cy, width: slotW, height: slotH, rx: 6, fill: 'none', stroke: activePalette.line, 'stroke-dasharray': '4 3', 'stroke-width': 1.1 }, g);
        var fillG = elSvg('g', { opacity: 0, 'data-hidden-ok': '1' }, g);
        var rect = elSvg('rect', { x: cx, y: cy, width: slotW, height: slotH, rx: 6, fill: opt.fill || activePalette.blueSoft, stroke: opt.accent || activePalette.blue, 'stroke-width': 1.5 }, fillG);
        var txt = addTxt(fillG, cx + slotW / 2, cy + slotH / 2 + 4.5, '', { anchor: 'middle', size: 12, weight: 700, fill: activePalette.dark ? '#e0f2fe' : '#1e3a8a', mono: true });
        cells.push({ g: fillG, rect: rect, txt: txt, cx: cx + slotW / 2, topY: y, botY: y + h });
      }
      var pointers = {};
      function ensurePointer(name, color, pos) {
        if (pointers[name]) return pointers[name];
        var isTop = pos !== 'bottom';
        var pg = elSvg('g', { opacity: 0 }, g);
        var py = isTop ? (y - 6) : (y + h + 6);
        var tri = isTop
          ? 'M 0 0 L -5 -8 L 5 -8 Z'
          : 'M 0 0 L -5 8 L 5 8 Z';
        elSvg('path', { d: tri, fill: color || '#b96d2d' }, pg);
        addTxt(pg, 0, isTop ? -13 : 22, name, { anchor: 'middle', size: 12, weight: 800, fill: color || '#b96d2d', mono: true });
        pointers[name] = { g: pg, py: py };
        return pointers[name];
      }
      return {
        g: g,
        bg: bg,
        append: function (slotIdx, label, styleOpt, tl, at) {
          var cell = cells[slotIdx];
          if (!cell) return;
          styleOpt = styleOpt || {};
          if (styleOpt.fill) cell.rect.setAttribute('fill', styleOpt.fill);
          if (styleOpt.stroke) cell.rect.setAttribute('stroke', styleOpt.stroke);
          if (styleOpt.textColor) cell.txt.setAttribute('fill', styleOpt.textColor);
          cell.txt.textContent = label || ('F' + (slotIdx + 1));
          if (tl) {
            gsap.set(cell.g, { opacity: 0, y: -6 });
            tl.to(cell.g, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, at || 0);
          } else {
            cell.g.setAttribute('opacity', '1');
          }
        },
        movePointer: function (name, slotIdx, pOpt, tl, at) {
          pOpt = pOpt || {};
          var clamped = Math.max(0, Math.min(slots - 1, slotIdx));
          var p = ensurePointer(name, pOpt.color, pOpt.pos);
          var tx = cells[clamped].cx, ty = p.py;
          if (tl) {
            tl.to(p.g, { opacity: 1, x: tx, y: ty, duration: 0.42, ease: 'power2.out' }, at || 0);
          } else {
            p.g.setAttribute('transform', 'translate(' + tx + ',' + ty + ')');
            p.g.setAttribute('opacity', '1');
          }
        },
        truncate: function (fromIdx, tl, at) {
          var t0 = at || 0;
          for (var i = fromIdx; i < cells.length; i++) {
            if (tl) tl.to(cells[i].g, { opacity: 0.14, duration: 0.35, ease: 'power2.inOut' }, t0 + (i - fromIdx) * 0.04);
            else cells[i].g.setAttribute('opacity', '0.14');
          }
        }
      };
    }

    // 3. 有界写队列（单源数据联动槽位填充比例、计数读数与背压色，根除数字与视觉自相矛盾）
    function createBoundedQueue(rc, svg, x, y, w, h, opt) {
      opt = opt || {};
      var capacity = Math.max(1, opt.capacity || 256);
      var visualSlots = Math.max(4, Math.min(12, opt.slots || 8));
      var g = elSvg('g', { 'data-ez-primitive': 'bounded-queue' }, svg);
      elSvg('rect', {
        x: x, y: y, width: w, height: h, rx: 10,
        fill: opt.bg || activePalette.card, stroke: activePalette.lineStrong, 'stroke-width': 1.4
      }, g);
      addTxt(g, x + 12, y + 20, opt.title || 'Write Queue', { size: 12.5, weight: 800, fill: activePalette.ink });
      var countTxt = addTxt(g, x + w - 12, y + 20, '0 / ' + capacity, { anchor: 'end', size: 12.5, weight: 800, fill: activePalette.blue, mono: true });
      var padX = 12, gap = 5, barY = y + 30, barH = Math.max(18, h - 54);
      var sw = (w - padX * 2 - gap * (visualSlots - 1)) / visualSlots;
      var slotRects = [];
      for (var i = 0; i < visualSlots; i++) {
        slotRects.push(elSvg('rect', {
          x: x + padX + i * (sw + gap), y: barY, width: sw, height: barH, rx: 5,
          fill: activePalette.barBg, stroke: activePalette.line, 'stroke-width': 1
        }, g));
      }
      var statusTxt = addTxt(g, x + 12, y + h - 8, opt.idleLabel || '空闲', { size: 12, weight: 600, fill: activePalette.ink3 });
      return {
        g: g,
        setState: function (count, label, tl, at) {
          var safeN = Math.max(0, Math.min(capacity, Math.round(count)));
          var ratio = safeN / capacity;
          var activeSlots = safeN === 0 ? 0 : Math.max(1, Math.round(ratio * visualSlots));
          var isFull = ratio >= 0.95;
          var isWarn = !isFull && ratio >= 0.7;
          var fillCol = isFull ? activePalette.red : (isWarn ? activePalette.amber : activePalette.blue);
          var textCol = isFull ? activePalette.red : (isWarn ? activePalette.amber : activePalette.blue);
          var apply = function () {
            countTxt.textContent = safeN + ' / ' + capacity;
            countTxt.setAttribute('fill', textCol);
            statusTxt.textContent = label || (isFull ? '队列满载 · 触发背压' : (isWarn ? '高水位预警' : '正常入队'));
            statusTxt.setAttribute('fill', isFull ? activePalette.red : (isWarn ? activePalette.amber : activePalette.ink2));
            slotRects.forEach(function (r, idx) {
              r.setAttribute('fill', idx < activeSlots ? fillCol : activePalette.barBg);
              r.setAttribute('fill-opacity', idx < activeSlots ? '0.88' : '1');
            });
          };
          if (tl) tl.call(apply, null, at || 0);
          else apply();
        }
      };
    }

    // 4. 高质感现代应用窗口壳（支持 keynote 清透风格 / mechanism 暖纸风格 / 可选侧栏）
    function drawAppWindow(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var g = elSvg('g', { 'data-ez-primitive': 'app-window' }, svg);
      var barH = opt.barHeight || 34;
      var surface = opt.bg || activePalette.card;
      var barBg = opt.barBg || activePalette.barBg;
      var border = opt.stroke || activePalette.lineStrong;
      elSvg('rect', { x: x + 4, y: y + 7, width: w, height: h, rx: 12, fill: activePalette.shadow }, g);
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: 12, fill: surface, stroke: border, 'stroke-width': 1.4 }, g);
      elSvg('path', {
        d: 'M ' + (x + 12) + ' ' + y + ' H ' + (x + w - 12) + ' Q ' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 12) +
           ' V ' + (y + barH) + ' H ' + x + ' V ' + (y + 12) + ' Q ' + x + ' ' + y + ' ' + (x + 12) + ' ' + y + ' Z',
        fill: barBg
      }, g);
      elSvg('line', { x1: x, y1: y + barH, x2: x + w, y2: y + barH, stroke: border, 'stroke-width': 1 }, g);
      [{ dx: 18, c: '#ef4444' }, { dx: 34, c: '#f59e0b' }, { dx: 50, c: '#22c55e' }].forEach(function (d) {
        elSvg('circle', { cx: x + d.dx, cy: y + barH / 2, r: 4.5, fill: d.c, opacity: 0.85 }, g);
      });
      if (opt.title) {
        addTxt(g, x + 70, y + barH / 2 + 4.5, opt.title, { size: 12.5, weight: 700, fill: activePalette.ink2, mono: Boolean(opt.mono) });
      }
      if (opt.badge) {
        var bw = Math.max(58, estLabelW(opt.badge, 12) + 20);
        var bCol = opt.badgeColor || activePalette.accent;
        var bBg = opt.badgeBg || activePalette.accentSoft;
        elSvg('rect', { x: x + w - bw - 12, y: y + 7, width: bw, height: 20, rx: 10, fill: bBg }, g);
        addTxt(g, x + w - bw / 2 - 12, y + 21, opt.badge, { anchor: 'middle', size: 12, weight: 700, fill: bCol });
      }
      var sidebarW = opt.sidebarW || 0;
      if (sidebarW > 0) {
        elSvg('rect', { x: x + 1, y: y + barH, width: sidebarW, height: h - barH - 1, fill: activePalette.sidebarBg }, g);
        elSvg('line', { x1: x + sidebarW, y1: y + barH, x2: x + sidebarW, y2: y + h, stroke: border, 'stroke-width': 1 }, g);
      }
      if (tl) revealOnce(tl, g, at || 0.08, { dur: 0.42, dy: 8 });
      return {
        g: g,
        contentRect: { x: x + sidebarW + 14, y: y + barH + 14, w: w - sidebarW - 28, h: h - barH - 28 }
      };
    }

    // 5. 防撞通知卡片（内置左侧色条与安全间距圆点，几何保证绝不圆点撞字）
    function drawNotificationCard(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var tone = opt.tone || 'info';
      var isDark = activePalette.dark;
      var palette = {
        info:    { accent: activePalette.blue,  bg: isDark ? activePalette.card : '#ffffff', pill: activePalette.blueSoft,  text: activePalette.ink },
        success: { accent: activePalette.green, bg: isDark ? activePalette.card : '#f0fdf4', pill: activePalette.greenSoft, text: isDark ? activePalette.ink : '#14532d' },
        warn:    { accent: activePalette.amber, bg: isDark ? activePalette.card : '#fff7ed', pill: activePalette.amberSoft, text: isDark ? activePalette.ink : '#7c2d12' },
        error:   { accent: activePalette.red,   bg: isDark ? activePalette.card : '#fef2f2', pill: activePalette.redSoft,   text: isDark ? activePalette.ink : '#7f1d1d' }
      }[tone] || { accent: activePalette.blue, bg: activePalette.card, pill: activePalette.blueSoft, text: activePalette.ink };
      var g = elSvg('g', { 'data-ez-primitive': 'notification' }, svg);
      elSvg('rect', { x: x + 2, y: y + 4, width: w, height: h, rx: 10, fill: activePalette.shadow }, g);
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: opt.bg || palette.bg, stroke: palette.accent, 'stroke-opacity': 0.4, 'stroke-width': 1.3 }, g);
      elSvg('rect', { x: x, y: y, width: 5, height: h, rx: 2.5, fill: palette.accent }, g);
      // 固定左侧图标槽位 x+22，文字起点严格锁定 x+38，确保 11px 以上安全净距绝不撞字
      elSvg('circle', { cx: x + 21, cy: y + 23, r: 5, fill: palette.accent }, g);
      addTxt(g, x + 36, y + 27, opt.title || '系统通知', { size: 13.5, weight: 800, fill: palette.text });
      if (opt.meta) {
        addTxt(g, x + w - 12, y + 26, opt.meta, { anchor: 'end', size: 12, weight: 600, fill: activePalette.ink3, mono: true });
      }
      if (opt.body) {
        addTxt(g, x + 36, y + 48, opt.body, { size: 12.5, weight: 500, fill: activePalette.ink2 });
      }
      if (opt.action) {
        var aw = Math.max(64, opt.action.length * 11 + 20);
        elSvg('rect', { x: x + w - aw - 12, y: y + h - 30, width: aw, height: 22, rx: 6, fill: palette.accent }, g);
        addTxt(g, x + w - aw / 2 - 12, y + h - 15, opt.action, { anchor: 'middle', size: 12, weight: 700, fill: isDark ? '#0b1120' : '#ffffff' });
      }
      if (tl) revealOnce(tl, g, at || 0.1, { dur: 0.38, dy: 8 });
      return g;
    }

    // 6. 虚拟指针移动与点击涟漪动画
    function animatePointerClick(svg, fromX, fromY, toX, toY, tl, at, dur) {
      var t0 = at || 0, d = dur || 0.52;
      var g = elSvg('g', { opacity: 0, 'data-ez-primitive': 'pointer-click' }, svg);
      var ptr = elSvg('g', { transform: 'translate(' + fromX + ',' + fromY + ')' }, g);
      elSvg('path', {
        d: 'M 0 0 L 0 18 L 4.8 14 L 8.2 21 L 11 19.6 L 7.6 12.8 L 13.5 12.5 Z',
        fill: '#0f172a', stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-linejoin': 'round'
      }, ptr);
      var ripple = elSvg('circle', { cx: toX, cy: toY, r: 4, fill: 'none', stroke: '#2563eb', 'stroke-width': 2.2, opacity: 0 }, g);
      if (tl) {
        tl.to(g, { opacity: 1, duration: 0.14 }, t0);
        tl.to(ptr, { x: toX, y: toY, duration: d, ease: 'power2.inOut' }, t0 + 0.05);
        tl.set(ripple, { opacity: 0.9, attr: { r: 4 } }, t0 + d + 0.05);
        tl.to(ripple, { opacity: 0, attr: { r: 22 }, duration: 0.42, ease: 'power2.out' }, t0 + d + 0.06);
      } else {
        g.setAttribute('opacity', '1');
        ptr.setAttribute('transform', 'translate(' + toX + ',' + toY + ')');
      }
      return g;
    }

    // 7. 单源数据驱动进度条（条宽与百分比读数强制同源，永不图文打架）
    function drawProgressBar(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var fromPct = Math.max(0, Math.min(100, opt.fromPct != null ? opt.fromPct : 0));
      var toPct = Math.max(0, Math.min(100, opt.toPct != null ? opt.toPct : 75));
      var fracLen = function (n) { var p = String(n).split('.')[1]; return p ? p.length : 0; };
      var dec = opt.decimals != null ? opt.decimals : Math.min(2, Math.max(fracLen(fromPct), fracLen(toPct)));
      var fmtPct = function (v) { return (dec > 0 ? v.toFixed(dec) : String(Math.round(v))) + '%'; };
      var col = opt.color || activePalette.accent;
      var g = elSvg('g', { 'data-ez-primitive': 'progress-bar' }, svg);
      if (opt.label) addTxt(g, x, y - 8, opt.label, { size: 12.5, weight: 700, fill: activePalette.ink });
      var pctTxt = addTxt(g, x + w, y - 8, fmtPct(fromPct), { anchor: 'end', size: 12.5, weight: 800, fill: col, mono: true });
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: h / 2, fill: opt.track || activePalette.barBg }, g);
      var fill = elSvg('rect', { x: x, y: y, width: (w * fromPct / 100).toFixed(1), height: h, rx: h / 2, fill: col }, g);
      if (tl) {
        var st = { p: fromPct };
        tl.to(st, {
          p: toPct, duration: opt.dur || 0.72, ease: 'power2.out',
          onUpdate: function () {
            fill.setAttribute('width', ((w * st.p) / 100).toFixed(1));
            pctTxt.textContent = fmtPct(st.p);
          }
        }, at || 0.1);
      } else {
        fill.setAttribute('width', ((w * toPct) / 100).toFixed(1));
        pctTxt.textContent = fmtPct(toPct);
      }
      return { g: g, fill: fill, pctTxt: pctTxt };
    }

    // 8. 动态水平时间轴（自动上下错排防碰撞，支持按 step 过滤揭示 + 来源角标）
    function drawTimeline(rc, svg, x, y, w, milestones, opt, tl, at) {
      opt = opt || {};
      var items = Array.isArray(milestones) ? milestones : [];
      var g = elSvg('g', { 'data-ez-primitive': 'timeline' }, svg);
      var lineCol = opt.lineColor || activePalette.lineStrong;
      var axis = rc.line(x, y, x + w, y, { stroke: lineCol, strokeWidth: 2.2, roughness: 0.9 });
      g.appendChild(axis);
      if (tl) drawRough(tl, axis, at || 0.05, 0.5, 0.02);
      var n = Math.max(1, items.length);
      items.forEach(function (m, i) {
        var mx = n === 1 ? x + w / 2 : x + (w * i) / (n - 1);
        var above = (m.side ? m.side === 'top' : (i % 2 === 0));
        var col = m.color || activePalette.accent;
        var ng = elSvg('g', m.step ? { 'data-step': String(m.step) } : {}, g);
        var stemY = above ? (y - 34) : (y + 34);
        elSvg('line', { x1: mx, y1: y, x2: mx, y2: stemY, stroke: col, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }, ng);
        elSvg('circle', { cx: mx, cy: y, r: 7, fill: activePalette.paper, stroke: col, 'stroke-width': 2.6 }, ng);
        elSvg('circle', { cx: mx, cy: y, r: 2.8, fill: col }, ng);
        var dateY = above ? (y - 76) : (y + 52);
        var titleY = above ? (y - 56) : (y + 72);
        var subY = above ? (y - 38) : (y + 92);
        addTxt(ng, mx, dateY, m.date || '', { anchor: 'middle', size: 12.5, weight: 800, fill: col, mono: true });
        addTxt(ng, mx, titleY, m.title || '', { anchor: 'middle', size: 14, weight: 700, fill: activePalette.ink });
        if (m.sub) addTxt(ng, mx, subY, m.sub, { anchor: 'middle', size: 12, weight: 500, fill: activePalette.ink3 });
        if (!m.step && tl) revealOnce(tl, ng, (at || 0.08) + 0.12 + i * 0.12, { dur: 0.36, dy: above ? 6 : -6 });
      });
      if (opt.source) {
        addTxt(g, x + w, y + (opt.sourceOffsetY || 118), opt.source, { anchor: 'end', size: 12, weight: 500, fill: activePalette.ink3 });
      }
      return g;
    }

    // 9. 动态柱状对比图（带比例尺、动态生长与内置 示意/来源角标）
    function drawBarChart(rc, svg, x, y, w, h, bars, opt, tl, at) {
      opt = opt || {};
      var items = Array.isArray(bars) ? bars : [];
      var g = elSvg('g', { 'data-ez-primitive': 'bar-chart' }, svg);
      var maxV = opt.maxVal || Math.max(1, Math.max.apply(null, items.map(function (b) { return Number(b.value) || 0; })));
      var baseY = y + h - 30;
      var chartH = Math.max(40, h - 62);
      elSvg('line', { x1: x, y1: baseY, x2: x + w, y2: baseY, stroke: activePalette.lineStrong, 'stroke-width': 1.5 }, g);
      var count = Math.max(1, items.length);
      var slotW = w / count;
      var barW = Math.min(opt.barWidth || 56, slotW * 0.56);
      items.forEach(function (b, i) {
        var bx = x + i * slotW + (slotW - barW) / 2;
        var val = Math.max(0, Number(b.value) || 0);
        var bh = Math.max(4, (val / maxV) * chartH);
        var col = b.color || activePalette.accent;
        var rect = elSvg('rect', { x: bx, y: baseY - bh, width: barW, height: bh, rx: 6, fill: col, 'fill-opacity': 0.88 }, g);
        var valLbl = addTxt(g, bx + barW / 2, baseY - bh - 10, b.display || (val + (opt.unit || '')), { anchor: 'middle', size: 13.5, weight: 800, fill: b.textColor || activePalette.ink, mono: true });
        addTxt(g, bx + barW / 2, baseY + 20, b.label || '', { anchor: 'middle', size: 13, weight: 600, fill: activePalette.ink2 });
        if (tl) {
          gsap.set(rect, { attr: { y: baseY, height: 0 } });
          gsap.set(valLbl, { opacity: 0 });
          tl.to(rect, { attr: { y: baseY - bh, height: bh }, duration: 0.56, ease: 'power2.out' }, (at || 0.1) + i * 0.1);
          tl.to(valLbl, { opacity: 1, duration: 0.3 }, (at || 0.1) + i * 0.1 + 0.32);
        }
      });
      if (opt.badge) {
        addTxt(g, x + w, y + 12, opt.badge, { anchor: 'end', size: 12, weight: 600, fill: activePalette.ink3 });
      }
      return g;
    }

    // 10. 动态趋势折线图（多系列描线推进 + 关键点标注 + 内置 来源/示意角标）
    function drawLineChart(rc, svg, x, y, w, h, series, opt, tl, at) {
      opt = opt || {};
      var list = Array.isArray(series) ? series : [];
      var labels = Array.isArray(opt.xLabels) ? opt.xLabels : [];
      var g = elSvg('g', { 'data-ez-primitive': 'line-chart' }, svg);
      var padL = 44, padR = 18, padT = 30, padB = 34;
      var cw = Math.max(40, w - padL - padR), ch = Math.max(40, h - padT - padB);
      var ox = x + padL, oy = y + padT + ch;
      var allVals = [];
      list.forEach(function (s) { (s.values || []).forEach(function (v) { allVals.push(Number(v) || 0); }); });
      var minV = opt.minVal != null ? opt.minVal : 0;
      var maxV = opt.maxVal != null ? opt.maxVal : Math.max(1, Math.max.apply(null, allVals.length ? allVals : [100]));
      for (var gy = 0; gy <= 3; gy++) {
        var yy = oy - (ch * gy) / 3;
        elSvg('line', { x1: ox, y1: yy, x2: ox + cw, y2: yy, stroke: activePalette.line, 'stroke-width': 1, 'stroke-dasharray': gy === 0 ? 'none' : '4 4' }, g);
        var tickV = Math.round(minV + ((maxV - minV) * gy) / 3);
        addTxt(g, ox - 8, yy + 4, tickV + (opt.unit || ''), { anchor: 'end', size: 12, weight: 600, fill: activePalette.ink3, mono: true });
      }
      labels.forEach(function (lb, i) {
        var lx = labels.length <= 1 ? ox + cw / 2 : ox + (cw * i) / (labels.length - 1);
        addTxt(g, lx, oy + 20, lb, { anchor: 'middle', size: 12, weight: 600, fill: activePalette.ink3, mono: true });
      });
      var legX = ox;
      list.forEach(function (s, si) {
        var vals = s.values || [];
        if (!vals.length) return;
        var col = s.color || (si === 0 ? activePalette.accent : activePalette.accent2);
        var pts = vals.map(function (v, vi) {
          var px = vals.length <= 1 ? ox + cw / 2 : ox + (cw * vi) / (vals.length - 1);
          var py = oy - ((Number(v) - minV) / Math.max(1e-6, maxV - minV)) * ch;
          return [px, py, v];
        });
        var d = pts.map(function (p, pi) { return (pi === 0 ? 'M ' : 'L ') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
        var line = elSvg('path', { d: d, fill: 'none', stroke: col, 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
        if (tl) {
          var len = 300; try { len = Math.max(20, line.getTotalLength()); } catch (e) {}
          gsap.set(line, { strokeDasharray: len + 6, strokeDashoffset: len + 6 });
          tl.to(line, { strokeDashoffset: 0, duration: 0.72, ease: 'power2.out' }, (at || 0.1) + si * 0.2);
        }
        pts.forEach(function (p, pi) {
          var dot = elSvg('circle', { cx: p[0], cy: p[1], r: 4.2, fill: activePalette.paper, stroke: col, 'stroke-width': 2.2 }, g);
          if (tl) fadeIn(tl, dot, (at || 0.1) + si * 0.2 + (pi / Math.max(1, pts.length)) * 0.65, 0.2);
        });
        if (s.name) {
          // 统一排布在图表顶部无遮挡图例栏，绝不与相邻折线相撞
          var lg = elSvg('g', {}, g);
          elSvg('line', { x1: legX, y1: y + 10, x2: legX + 16, y2: y + 10, stroke: col, 'stroke-width': 3, 'stroke-linecap': 'round' }, lg);
          addTxt(lg, legX + 22, y + 14, s.name, { size: 12, weight: 700, fill: col });
          legX += Math.max(88, s.name.length * 13 + 38);
          if (tl) fadeIn(tl, lg, (at || 0.1) + si * 0.15, 0.26);
        }
      });
      if (opt.badge) addTxt(g, ox + cw, y + 14, opt.badge, { anchor: 'end', size: 12, weight: 600, fill: activePalette.ink3 });
      return g;
    }

    // 11. 大字 Kinetic 冲击指标（适用于广告与发布会抓眼）
    function drawHeroStat(svg, x, y, value, unit, label, opt, tl, at) {
      opt = opt || {};
      var g = elSvg('g', { 'data-ez-primitive': 'hero-stat' }, svg);
      var valSize = opt.size || 78;
      var col = opt.color || activePalette.ink;
      var accent = opt.underlineColor || opt.accent || activePalette.accent;
      var num = addTxt(g, x, y, String(value) + (unit || ''), { anchor: opt.anchor || 'middle', size: valSize, weight: 900, fill: col });
      var lbl = label ? addTxt(g, x, y + Math.round(valSize * 0.42) + 10, label, { anchor: opt.anchor || 'middle', size: opt.labelSize || 17, weight: 600, fill: opt.labelColor || activePalette.ink2 }) : null;
      var numericVal = parseFloat(value);
      if (tl) {
        gsap.set(g, { opacity: 0, y: 14 });
        tl.to(g, { opacity: 1, y: 0, duration: 0.44, ease: 'power3.out' }, at || 0.08);
        if (Number.isFinite(numericVal) && opt.countUp !== false) {
          var dec = (String(value).split('.')[1] || '').length;
          var obj = { v: 0 };
          tl.to(obj, {
            v: numericVal, duration: 0.65, ease: 'power2.out',
            onUpdate: function () { num.textContent = (dec ? obj.v.toFixed(dec) : Math.round(obj.v)) + (unit || ''); }
          }, (at || 0.08) + 0.04);
        }
        if (lbl) fadeIn(tl, lbl, (at || 0.08) + 0.24, 0.3);
      }
      if (opt.underline) {
        var uw = opt.underlineWidth || 120;
        var ul = elSvg('rect', { x: x - uw / 2, y: y + 16, width: uw, height: 4, rx: 2, fill: accent }, g);
        if (tl) { gsap.set(ul, { scaleX: 0, transformOrigin: 'center center' }); tl.to(ul, { scaleX: 1, duration: 0.36, ease: 'power2.out' }, (at || 0.08) + 0.18); }
      }
      return g;
    }

    // 12. 高可信硬件/设备仿真外框（自带 clipPath 屏幕组，墨水屏刷新/翻屏/擦除绝不穿模）
    function drawDeviceFrame(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var r = opt.radius != null ? opt.radius : 22;
      var bezel = opt.bezel != null ? opt.bezel : 14;
      var g = elSvg('g', { 'data-ez-primitive': 'device-frame' }, svg);
      var defs = svg.querySelector('defs') || elSvg('defs', {}, svg);
      var clipId = 'ez-dev-clip-' + (++clipSeq);
      var cp = elSvg('clipPath', { id: clipId }, defs);
      var sx = x + bezel, sy = y + bezel, sw = w - bezel * 2, sh = h - bezel * 2;
      elSvg('rect', { x: sx, y: sy, width: sw, height: sh, rx: Math.max(6, r - 6) }, cp);
      elSvg('rect', { x: x + 6, y: y + 10, width: w, height: h, rx: r, fill: 'rgba(15,23,42,0.12)' }, g);
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: r, fill: opt.bodyColor || '#1e293b', stroke: opt.borderColor || '#334155', 'stroke-width': 2 }, g);
      elSvg('rect', { x: sx, y: sy, width: sw, height: sh, rx: Math.max(6, r - 6), fill: opt.screenBg || '#f1f2ec', stroke: 'rgba(15,23,42,0.15)', 'stroke-width': 1 }, g);
      var screenGroup = elSvg('g', { 'clip-path': 'url(#' + clipId + ')' }, g);
      if (tl) revealOnce(tl, g, at || 0.08, { dur: 0.42, dy: 8 });
      return { g: g, screenGroup: screenGroup, clipId: clipId, screenRect: { x: sx, y: sy, w: sw, h: sh } };
    }

    // 13. 具象执行视角/上下文面板（展示模型眼前菜单、工具抽屉、服务目录的可见/折叠/常驻/拦截状态，返回每行锚点供连线与指针点击）
    function drawContextPanel(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var isDark = activePalette.dark;
      var toneMap = {
        info:    { col: activePalette.blue,  soft: activePalette.blueSoft },
        warn:    { col: activePalette.amber, soft: activePalette.amberSoft },
        error:   { col: activePalette.red,   soft: activePalette.redSoft },
        success: { col: activePalette.green, soft: activePalette.greenSoft }
      };
      var tm = toneMap[opt.tone || 'info'] || toneMap.info;
      var toneColor = opt.color || tm.col;
      var g = elSvg('g', { 'data-ez-primitive': 'context-panel' }, svg);
      var hdrH = 34;
      elSvg('rect', { x: x + 3, y: y + 6, width: w, height: h, rx: 12, fill: activePalette.shadow }, g);
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: 12, fill: opt.bg || activePalette.card, stroke: toneColor, 'stroke-opacity': 0.55, 'stroke-width': 1.6 }, g);
      elSvg('path', {
        d: 'M ' + (x + 12) + ' ' + y + ' H ' + (x + w - 12) + ' Q ' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 12) +
           ' V ' + (y + hdrH) + ' H ' + x + ' V ' + (y + 12) + ' Q ' + x + ' ' + y + ' ' + (x + 12) + ' ' + y + ' Z',
        fill: opt.headerBg || activePalette.barBg
      }, g);
      elSvg('line', { x1: x, y1: y + hdrH, x2: x + w, y2: y + hdrH, stroke: activePalette.line, 'stroke-width': 1 }, g);
      elSvg('circle', { cx: x + 16, cy: y + hdrH / 2, r: 4.5, fill: toneColor }, g);
      var badgeW = 0;
      if (opt.badge) {
        badgeW = Math.max(52, estLabelW(opt.badge, 12, { bold: true }) + 18);
        elSvg('rect', { x: x + w - badgeW - 10, y: y + 7, width: badgeW, height: 20, rx: 10, fill: opt.badgeBg || tm.soft }, g);
        addTxt(g, x + w - badgeW / 2 - 10, y + 21, opt.badge, { anchor: 'middle', size: 12, weight: 700, fill: opt.badgeColor || toneColor });
      }
      var maxTitleW = Math.max(60, w - 38 - (badgeW ? badgeW + 16 : 12));
      addTxt(g, x + 28, y + hdrH / 2 + 4.5, fitText(opt.title || 'Context View', maxTitleW, 13, { bold: true, mono: Boolean(opt.mono) }), { size: 13, weight: 800, fill: activePalette.ink, mono: Boolean(opt.mono) });
      var curY = y + hdrH + 10;
      var promptRect = null;
      if (opt.prompt) {
        var ph = 32;
        elSvg('rect', { x: x + 12, y: curY, width: w - 24, height: ph, rx: 8, fill: isDark ? activePalette.cardSoft : activePalette.blueSoft, stroke: activePalette.blue, 'stroke-opacity': 0.35, 'stroke-width': 1.1 }, g);
        addTxt(g, x + 22, curY + 20, fitText(opt.prompt, w - 44, 12.5, { bold: true }), { size: 12.5, weight: 700, fill: activePalette.ink });
        promptRect = { x: x + 12, y: curY, w: w - 24, h: ph, midY: curY + ph / 2 };
        curY += ph + 10;
      }
      var items = Array.isArray(opt.items) ? opt.items : [];
      var itemNodes = [], itemAnchors = [];
      var availH = Math.max(24, (y + h - 10) - curY);
      var gap = items.length > 4 ? 5 : 8;
      var rawRowH = items.length ? Math.floor((availH - gap * (items.length - 1)) / items.length) : 36;
      var rowH = Math.min(48, Math.max(16, rawRowH));
      var stateStyles = {
        active:  { stroke: activePalette.green, fill: isDark ? 'rgba(52,211,153,0.14)' : '#eefbf2', dot: activePalette.green, dash: 'none', op: 1 },
        pinned:  { stroke: activePalette.amber, fill: isDark ? 'rgba(251,191,36,0.16)' : '#fff7e6', dot: activePalette.amber, dash: 'none', op: 1 },
        hidden:  { stroke: activePalette.lineStrong, fill: isDark ? activePalette.paper2 : activePalette.paper, dot: activePalette.ink3, dash: '5 4', op: 0.72 },
        blocked: { stroke: activePalette.red, fill: isDark ? 'rgba(248,113,113,0.14)' : '#fef1ef', dot: activePalette.red, dash: '5 3', op: 0.94 },
        dim:     { stroke: activePalette.line, fill: activePalette.paper, dot: activePalette.ink3, dash: 'none', op: 0.45 },
        normal:  { stroke: activePalette.lineStrong, fill: activePalette.cardSoft, dot: activePalette.blue, dash: 'none', op: 1 }
      };
      items.forEach(function (it, idx) {
        var st = stateStyles[it.state || 'normal'] || stateStyles.normal;
        var iy = curY + idx * (rowH + gap);
        var ig = elSvg('g', Object.assign({ opacity: st.op }, it.step ? { 'data-step': String(it.step) } : {}), g);
        elSvg('rect', {
          x: x + 12, y: iy, width: w - 24, height: rowH, rx: 8,
          fill: st.fill, stroke: st.stroke, 'stroke-width': it.state === 'pinned' || it.state === 'active' ? 1.8 : 1.2,
          'stroke-dasharray': st.dash
        }, ig);
        var dotX = x + 26, dotY = iy + rowH / 2;
        if (it.state === 'blocked') {
          elSvg('path', { d: 'M ' + (dotX - 4) + ' ' + (dotY - 4) + ' L ' + (dotX + 4) + ' ' + (dotY + 4) + ' M ' + (dotX + 4) + ' ' + (dotY - 4) + ' L ' + (dotX - 4) + ' ' + (dotY + 4), stroke: st.dot, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, ig);
        } else if (it.state === 'hidden') {
          elSvg('circle', { cx: dotX, cy: dotY, r: 4.2, fill: 'none', stroke: st.dot, 'stroke-width': 1.6, 'stroke-dasharray': '2 2' }, ig);
        } else {
          elSvg('circle', { cx: dotX, cy: dotY, r: 4.5, fill: st.dot }, ig);
        }
        var tw = 0;
        if (it.tag) {
          tw = Math.max(44, estLabelW(it.tag, 11.5, { bold: true }) + 16);
          elSvg('rect', { x: x + w - 12 - tw - 8, y: iy + (rowH - 20) / 2, width: tw, height: 20, rx: 10, fill: it.tagBg || (isDark ? activePalette.barBg : '#ffffff'), stroke: st.stroke, 'stroke-opacity': 0.55, 'stroke-width': 1 }, ig);
          addTxt(ig, x + w - 12 - tw / 2 - 8, iy + rowH / 2 + 4, it.tag, { anchor: 'middle', size: 11.5, weight: 700, fill: it.tagColor || st.dot });
        }
        var maxTextW = Math.max(50, w - 58 - (tw ? tw + 14 : 8));
        var twoLine = Boolean(it.meta && rowH >= 38);
        var labelY = twoLine ? (iy + 17) : (iy + rowH / 2 + 4.2);
        var mainStr = (!twoLine && it.meta) ? ((it.label || '') + ' · ' + it.meta) : (it.label || '');
        addTxt(ig, x + 40, labelY, fitText(mainStr, maxTextW, 12.5, { bold: true, mono: Boolean(it.mono) }), { size: 12.5, weight: 700, fill: activePalette.ink, mono: Boolean(it.mono) });
        if (twoLine) {
          addTxt(ig, x + 40, iy + 34, fitText(it.meta, maxTextW, 11.8, { mono: Boolean(it.metaMono) }), { size: 11.8, weight: 500, fill: activePalette.ink3, mono: Boolean(it.metaMono) });
        }
        itemNodes.push(ig);
        itemAnchors.push({ leftX: x + 12, rightX: x + w - 12, midX: x + w / 2, midY: iy + rowH / 2, rect: { x: x + 12, y: iy, w: w - 24, h: rowH } });
      });
      if (tl) revealOnce(tl, g, at || 0.08, { dur: 0.42, dy: 8 });
      return { g: g, itemNodes: itemNodes, itemAnchors: itemAnchors, promptRect: promptRect };
    }

    // 14. 具象数据载荷/契约报文卡（用于直观对比 JSON Schema、any 参数、multipart 边界或鉴权票据）
    function drawPayloadCard(rc, svg, x, y, w, h, opt, tl, at) {
      opt = opt || {};
      var isDark = activePalette.dark;
      var toneCol = opt.color || (opt.tone === 'error' ? activePalette.red : (opt.tone === 'warn' ? activePalette.amber : (opt.tone === 'success' ? activePalette.green : activePalette.blue)));
      var g = elSvg('g', { 'data-ez-primitive': 'payload-card' }, svg);
      var hdrH = 30;
      elSvg('rect', { x: x + 2, y: y + 5, width: w, height: h, rx: 10, fill: activePalette.shadow }, g);
      elSvg('rect', { x: x, y: y, width: w, height: h, rx: 10, fill: opt.bg || activePalette.card, stroke: toneCol, 'stroke-width': 1.6 }, g);
      elSvg('path', {
        d: 'M ' + (x + 10) + ' ' + y + ' H ' + (x + w - 10) + ' Q ' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 10) +
           ' V ' + (y + hdrH) + ' H ' + x + ' V ' + (y + 10) + ' Q ' + x + ' ' + y + ' ' + (x + 10) + ' ' + y + ' Z',
        fill: toneCol, 'fill-opacity': isDark ? 0.24 : 0.12
      }, g);
      elSvg('line', { x1: x, y1: y + hdrH, x2: x + w, y2: y + hdrH, stroke: toneCol, 'stroke-opacity': 0.35, 'stroke-width': 1 }, g);
      var badgeW = 0;
      if (opt.badge) {
        badgeW = Math.max(46, estLabelW(opt.badge, 11.5, { bold: true }) + 16);
        elSvg('rect', { x: x + w - badgeW - 8, y: y + 5, width: badgeW, height: 20, rx: 10, fill: toneCol }, g);
        addTxt(g, x + w - badgeW / 2 - 8, y + 19, opt.badge, { anchor: 'middle', size: 11.5, weight: 700, fill: isDark ? '#0b1120' : '#ffffff' });
      }
      var maxHdrW = Math.max(60, w - 24 - (badgeW ? badgeW + 12 : 6));
      addTxt(g, x + 12, y + 19.5, fitText(opt.title || 'payload.json', maxHdrW, 12.2, { bold: true, mono: true }), { size: 12.2, weight: 800, fill: toneCol, mono: true });
      var rows = Array.isArray(opt.rows) ? opt.rows : [];
      var footerH = opt.footer ? 26 : 6;
      var bodyTop = y + hdrH + 8;
      var availH = Math.max(18, (y + h - footerH) - bodyTop);
      var rowGap = 4;
      var rawRowH = rows.length ? Math.floor((availH - rowGap * (rows.length - 1)) / rows.length) : 24;
      var rowH = Math.min(30, Math.max(15, rawRowH));
      var rowNodes = [], rowAnchors = [];
      rows.forEach(function (r, idx) {
        var ry = bodyTop + idx * (rowH + rowGap);
        var rg = elSvg('g', r.step ? { 'data-step': String(r.step) } : {}, g);
        var rBg = 'transparent', rValCol = activePalette.ink;
        if (r.state === 'ok') { rBg = isDark ? 'rgba(52,211,153,0.14)' : '#ecfdf3'; rValCol = activePalette.green; }
        else if (r.state === 'error') { rBg = isDark ? 'rgba(248,113,113,0.16)' : '#fef2f2'; rValCol = activePalette.red; }
        else if (r.state === 'warn' || r.state === 'highlight') { rBg = isDark ? 'rgba(251,191,36,0.16)' : '#fffbeb'; rValCol = activePalette.amber; }
        else if (r.state === 'dim') { rValCol = activePalette.ink3; }
        if (rBg !== 'transparent') {
          elSvg('rect', { x: x + 8, y: ry, width: w - 16, height: rowH, rx: 5, fill: rBg }, rg);
        }
        var tagW = r.tag ? (estLabelW(r.tag, 11.5, { bold: true }) + 12) : 0;
        var lineTxt = r.key ? (r.key + ': ') : '';
        var keyW = estLabelW(lineTxt, 12, { bold: true, mono: true });
        var maxValW = Math.max(36, w - 28 - keyW - tagW);
        var ty = ry + rowH / 2 + 4;
        if (lineTxt) addTxt(rg, x + 14, ty, lineTxt, { size: 12, weight: 700, fill: activePalette.ink2, mono: true });
        addTxt(rg, x + 14 + keyW, ty, fitText(String(r.value != null ? r.value : ''), maxValW, 12, { bold: Boolean(r.state && r.state !== 'dim'), mono: true }), { size: 12, weight: r.state && r.state !== 'dim' ? 700 : 500, fill: rValCol, mono: true });
        if (r.tag) {
          addTxt(rg, x + w - 12, ty, r.tag, { anchor: 'end', size: 11.5, weight: 700, fill: rValCol });
        }
        rowNodes.push(rg);
        rowAnchors.push({ leftX: x, rightX: x + w, midY: ry + rowH / 2 });
      });
      if (opt.footer) {
        elSvg('line', { x1: x + 10, y1: y + h - 24, x2: x + w - 10, y2: y + h - 24, stroke: activePalette.line, 'stroke-width': 1 }, g);
        addTxt(g, x + 12, y + h - 8, fitText(opt.footer, w - 24, 11.8), { size: 11.8, weight: 600, fill: toneCol });
      }
      if (tl) revealOnce(tl, g, at || 0.08, { dur: 0.38, dy: 6 });
      return { g: g, rowNodes: rowNodes, rowAnchors: rowAnchors };
    }

    // 15. 具象隔离边界/权限闸门/过滤墙（竖线或横线 + 状态徽章，表达阻断/放行/边界锁定）
    function drawGateBarrier(rc, svg, x, y, span, opt, tl, at) {
      opt = opt || {};
      var horiz = opt.orientation === 'horizontal';
      var status = opt.status || 'guard';
      var col = opt.color || (status === 'block' ? activePalette.red : (status === 'allow' ? activePalette.green : activePalette.amber));
      var g = elSvg('g', { 'data-ez-primitive': 'gate-barrier' }, svg);
      var x2 = horiz ? (x + span) : x;
      var y2 = horiz ? y : (y + span);
      var mx = (x + x2) / 2, my = (y + y2) / 2;
      var sym = opt.symbol || (status === 'block' ? '✕' : (status === 'allow' ? '✓' : '◈'));
      var badgeLabel = opt.label || '';
      var fullBadge = badgeLabel ? (sym + ' ' + badgeLabel) : sym;
      var rawPillW = badgeLabel ? Math.max(72, estLabelW(fullBadge, 12, { bold: true }) + 22) : 34;
      var pillW = horiz ? Math.min(rawPillW, Math.max(48, span - 36)) : rawPillW;
      var pillH = 26;
      var lineAttrs = {
        stroke: col, 'stroke-width': opt.strokeWidth || 2.8,
        'stroke-dasharray': opt.dashed === false ? 'none' : '8 6',
        'stroke-linecap': 'round'
      };
      // 在居中徽章处断开为两段，既利落又不穿过胶囊文字字心（短跨度自动保留 ≥16px 翼线）
      if (horiz) {
        var lxEnd = mx - pillW / 2 - 2;
        var rxStart = mx + pillW / 2 + 2;
        elSvg('line', Object.assign({ x1: Math.min(x, lxEnd - 16), y1: y, x2: lxEnd, y2: y }, lineAttrs), g);
        elSvg('line', Object.assign({ x1: rxStart, y1: y, x2: Math.max(x2, rxStart + 16), y2: y }, lineAttrs), g);
      } else {
        var tyEnd = my - pillH / 2 - 2;
        var byStart = my + pillH / 2 + 2;
        elSvg('line', Object.assign({ x1: x, y1: Math.min(y, tyEnd - 16), x2: x, y2: tyEnd }, lineAttrs), g);
        elSvg('line', Object.assign({ x1: x, y1: byStart, x2: x, y2: Math.max(y2, byStart + 16) }, lineAttrs), g);
      }
      elSvg('rect', { x: mx - pillW / 2, y: my - pillH / 2, width: pillW, height: pillH, rx: 13, fill: activePalette.card, stroke: col, 'stroke-width': 2 }, g);
      addTxt(g, mx, my + 4.5, fitText(fullBadge, pillW - 14, 12, { bold: true }), { anchor: 'middle', size: 12, weight: 800, fill: col });
      if (opt.sub) {
        var subY = horiz ? (my + 26) : (y2 + 18);
        addTxt(g, mx, subY, opt.sub, { anchor: 'middle', size: 11.8, weight: 600, fill: activePalette.ink2, halo: Boolean(opt.halo) });
      }
      if (tl) revealOnce(tl, g, at || 0.1, { dur: 0.38, dy: 4 });
      return { g: g, midX: mx, midY: my };
    }

    var helpers = {
      elSvg: elSvg, addTxt: addTxt, addWrappedTxt: addWrappedTxt,
      drawRough: drawRough, fadeIn: fadeIn, riseIn: riseIn,
      revealOnce: revealOnce, stepSwap: stepSwap, dimEl: dimEl,
      roughRect: roughRect, roughArrow: roughArrow,
      drawWave: drawWave, drawSlideRule: drawSlideRule, ensureHandFrame: ensureHandFrame,
      drawMidArrow: drawMidArrow, animateCounters: animateCounters,
      drawTerminalWindow: drawTerminalWindow, typeText: typeText, attachSpinner: attachSpinner,
      drawRiver: drawRiver, drawMountains: drawMountains, drawFlag: drawFlag, drawLocationPin: drawLocationPin,
      animatePacketFlow: animatePacketFlow, createAppendTrack: createAppendTrack, createBoundedQueue: createBoundedQueue,
      drawAppWindow: drawAppWindow, drawNotificationCard: drawNotificationCard,
      animatePointerClick: animatePointerClick, drawProgressBar: drawProgressBar,
      drawTimeline: drawTimeline, drawBarChart: drawBarChart, drawLineChart: drawLineChart,
      drawHeroStat: drawHeroStat, drawDeviceFrame: drawDeviceFrame,
      drawContextPanel: drawContextPanel, drawPayloadCard: drawPayloadCard, drawGateBarrier: drawGateBarrier,
      get palette() { return activePalette; },
      getPalette: function () { return activePalette; },
      setTheme: applyTheme,
      getTheme: function () { return themeName; },
      setSub: setSub, cueSub: cueSub, makeTl: makeTl
    };
    global.DeckHelpers = helpers;
    Object.keys(helpers).forEach(function (k) {
      if (k === 'palette') return;
      global[k] = helpers[k];
    });
    try {
      Object.defineProperty(global, 'palette', { configurable: true, get: function () { return activePalette; } });
    } catch (e) { global.palette = activePalette; }

    function resetSlide(idx) {
      killTimelines(); setSub('');
      var slide = slides[idx];
      slide.querySelectorAll('[data-step], [data-step-only]').forEach(function (el) { el.classList.remove('is-visible'); });
      slide.querySelectorAll('[data-ez-shown]').forEach(function (el) { el.removeAttribute('data-ez-shown'); });
      slide.querySelectorAll('svg[data-dyn-svg="1"]').forEach(function (s) { s.innerHTML = ''; });
      var tl = makeTl();
      slide.querySelectorAll('.ed-wave-svg').forEach(function (svg) {
        var rawWaveCol = svg.getAttribute('data-wave-color');
        var waveCol = (themeName !== 'default' && (!rawWaveCol || rawWaveCol === '#c45a3c')) ? activePalette.accent : (rawWaveCol || activePalette.accent);
        drawWave(svg, waveCol, parseInt(svg.getAttribute('data-wave-width') || '420', 10), tl);
      });
      drawSlideRule(slide, tl);
      slide.querySelectorAll('.r-card').forEach(function (c, i) { ensureHandFrame(c, tl, 0.08 + i * 0.035); });
    }

    function revealStepEls(idx, step) {
      slides[idx].querySelectorAll('[data-step]').forEach(function (el) {
        var st = parseInt(el.getAttribute('data-step'), 10) || 1;
        el.classList.toggle('is-visible', st <= step);
      });
      slides[idx].querySelectorAll('[data-step-only]').forEach(function (el) {
        var st = parseInt(el.getAttribute('data-step-only'), 10) || 1;
        el.classList.toggle('is-visible', st === step);
      });
    }
    function runStep(idx, step) {
      lastStepStartedAt = Date.now();
      revealStepEls(idx, step);
      var slide = slides[idx], tl = makeTl(), sid = slide.getAttribute('data-slide-id');
      var dict = global.SLIDE_ANIMATIONS || {};
      if (sid && typeof dict[sid] === 'function') dict[sid](slide, step, tl, helpers);
      // 再次同步可能由 SLIDE_ANIMATIONS 动态生成的 [data-step] / [data-step-only] 节点
      revealStepEls(idx, step);
    }
    function finishAnimations() {
      clearTimers();
      if (isPaused) setPaused(false);
      if (slides[curSlide]) revealStepEls(curSlide, curStep || getMaxStep(curSlide));
      runningTls.forEach(function (t) { try { t.progress(1); } catch (e) {} });
    }
    function isAutoSlide(idx) { return slides[idx].getAttribute('data-auto') === 'true'; }
    function getMaxStep(idx) { return parseInt(slides[idx].getAttribute('data-max-step') || '1', 10); }

    function getFiniteAnimRemainingMs(anim, parentScale) {
      if (!anim) return 0;
      try {
        if (typeof anim.repeat === 'function' && anim.repeat() === -1) return 0;
        if (typeof anim.paused === 'function' && anim.paused()) return 0;
        var pScale = (parentScale && parentScale > 0) ? parentScale : 1;
        var rawTs = typeof anim.timeScale === 'function' ? anim.timeScale() : 1;
        var isRev = rawTs < 0 || (typeof anim.reversed === 'function' && anim.reversed());
        var effScale = pScale * (Math.abs(rawTs) || 1);
        var td = typeof anim.totalDuration === 'function' ? anim.totalDuration() : 0;
        if (!Number.isFinite(td) || td > 60) {
          // 包含 repeat:-1 呼吸灯/脉冲子动画的 Timeline：逐层递归忽略无限与暂停子项，保留延迟偏移与父级倍速
          if (typeof anim.getChildren === 'function') {
            var curT = typeof anim.time === 'function' ? anim.time() : 0;
            var childMax = 0;
            anim.getChildren(false, true, true).forEach(function (c) {
              if (!c || (typeof c.repeat === 'function' && c.repeat() === -1)) return;
              if (typeof c.paused === 'function' && c.paused()) return;
              var st = typeof c.startTime === 'function' ? c.startTime() : 0;
              var delaySec = isRev ? 0 : Math.max(0, st - curT);
              var cTd = typeof c.totalDuration === 'function' ? c.totalDuration() : 0;
              var cFinite = Number.isFinite(cTd) && cTd <= 60;
              var innerRem = getFiniteAnimRemainingMs(c, effScale);
              var cr = (innerRem > 0 || (cFinite && delaySec > 0))
                ? (delaySec / effScale * 1000 + innerRem) : 0;
              if (cr > childMax) childMax = cr;
            });
            return childMax;
          }
          return 0;
        }
        var tt = typeof anim.totalTime === 'function' ? anim.totalTime() : 0;
        if (isRev) {
          if (!anim.isActive() && tt <= 0.001) return 0;
          return Math.max(0, tt / effScale * 1000);
        }
        if (!anim.isActive() && anim.progress() >= 0.999) return 0;
        return Math.max(0, (td - tt) / effScale * 1000);
      } catch (e) {
        return 0;
      }
    }

    function getActiveAnimationRemainingMs() {
      var maxRem = 0;
      runningTls.forEach(function (tl) {
        var rem = getFiniteAnimRemainingMs(tl, 1);
        if (rem > maxRem) maxRem = rem;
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

      var stepSubAttr = (slide.getAttribute('data-subtitle-step-' + curStep) || '').trim();
      var slideSubAttr = (curStep === 1 || getMaxStep(curSlide) === 1) ? (slide.getAttribute('data-subtitle') || '').trim() : '';
      var explicitSub = stepSubAttr || slideSubAttr || '';

      var stepAttr = (slide.getAttribute('data-narration-step-' + curStep) || '').trim();
      if (stepAttr) return { text: cleanNarration(stepAttr), subtitleText: explicitSub || cleanNarration(stepAttr), source: 'step-attr' };
      var maxS = getMaxStep(curSlide);
      if (curStep === 1 || curStep >= maxS) {
        var slideAttr = (slide.getAttribute('data-narration') || '').trim();
        if (slideAttr && (curStep === 1 || maxS === 1)) return { text: cleanNarration(slideAttr), subtitleText: explicitSub || cleanNarration(slideAttr), source: 'slide-attr' };
      }

      // 优先使用当前拍 cueSub 写入的字幕（无论视觉字幕开关是否开启，文本都在 #subCapsule 内）
      var subText = (subCapsule && subCapsule.classList.contains('has-text')) ? (subCapsule.textContent || '').trim() : '';
      if (subText && subText !== (opt.prevSubText || '')) {
        return { text: cleanNarration(subText), subtitleText: explicitSub || cleanNarration(subText), source: 'subtitle', rawSubText: subText };
      }

      // 若是第 1 拍且存在口播备注 data-note
      if (curStep === 1) {
        var noteAttr = (slide.getAttribute('data-note') || '').trim();
        if (noteAttr) return { text: cleanNarration(noteAttr), subtitleText: explicitSub || cleanNarration(noteAttr), source: 'note', rawSubText: subText };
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
      var cThemeStyle = clone.querySelector('#ez-theme-tokens');
      if (cThemeStyle) cThemeStyle.remove();
      var cRoot = clone.querySelector('#deckRoot');
      if (cRoot) {
        cRoot.classList.remove('is-editing', 'is-paused', 'is-recording', 'is-pseudo-fullscreen', 'fs-controls-visible', 'mobile-more-open');
        cRoot.classList.toggle('subtitles-on', subtitlesOn);
        cRoot.classList.toggle('chrome-none', chromeMode === 'none');
        cRoot.classList.toggle('chrome-minimal', chromeMode === 'minimal');
        if (themeName && themeName !== 'default') cRoot.setAttribute('data-theme', themeName);
        else cRoot.removeAttribute('data-theme');
      }
      var cFrame = clone.querySelector('#stageFrame');
      if (cFrame) { cFrame.style.width = ''; cFrame.style.height = ''; }
      var cMobSub = clone.querySelector('#mobileSubBar');
      if (cMobSub) { cMobSub.textContent = ''; cMobSub.classList.remove('has-text'); }
      clone.classList.remove('ez-fs-lock');
      var cBody = clone.querySelector('body');
      if (cBody) cBody.classList.remove('ez-fs-lock');
      clone.querySelectorAll('[contenteditable]').forEach(function (el) { el.removeAttribute('contenteditable'); el.removeAttribute('spellcheck'); });
      clone.querySelectorAll('.img-slot-selected').forEach(function (el) { el.classList.remove('img-slot-selected'); });
      clone.querySelectorAll('.r-card-svg').forEach(function (el) { el.remove(); });
      // 仅清空动态舞台 SVG 与标题装饰线，完整保留模型手写的静态内联 SVG
      clone.querySelectorAll('svg[data-dyn-svg="1"], .ed-wave-svg, .s-rule-svg').forEach(function (el) { el.innerHTML = ''; el.removeAttribute('data-dyn-svg'); });
      clone.querySelectorAll('[data-step], [data-step-only]').forEach(function (el) { el.classList.remove('is-visible'); });
      clone.querySelectorAll('[data-ez-shown]').forEach(function (el) { el.removeAttribute('data-ez-shown'); });
      clone.querySelectorAll('.slide').forEach(function (s, idx) { s.classList.toggle('active', idx === 0); });
      var cTocGrid = clone.querySelector('#tocGrid'); if (cTocGrid) cTocGrid.innerHTML = '';
      var cTocMask = clone.querySelector('#tocMask'); if (cTocMask) cTocMask.classList.remove('is-open');
      var cSub = clone.querySelector('#subCapsule'); if (cSub) { cSub.textContent = ''; cSub.classList.remove('has-text'); }

      var serialized = '<!DOCTYPE html>\n' + clone.outerHTML;
      var cfgRepl = '/*DECK_CONFIG_START*/\nwindow.__DECK_CONFIG__ = ' + JSON.stringify({
        style: style, theme: themeName, subtitles: subtitlesOn, speed: animSpeed, pace: paceMode, chrome: chromeMode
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

    var lastTouchSwipeAt = 0;
    var touchStartX = 0, touchStartY = 0, touchTracking = false;
    stageFrame.addEventListener('touchstart', function (e) {
      if (isEditing || (tocMask && tocMask.classList.contains('is-open'))) return;
      if (!e.touches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchTracking = true;
    }, { passive: true });
    stageFrame.addEventListener('touchend', function (e) {
      if (!touchTracking || isEditing || (tocMask && tocMask.classList.contains('is-open'))) return;
      touchTracking = false;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var dx = t.clientX - touchStartX;
      var dy = t.clientY - touchStartY;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        lastTouchSwipeAt = Date.now();
        if (dx < 0) nextStep();
        else prevStep();
      }
    }, { passive: true });

    stageCanvas.addEventListener('click', function (e) {
      if (isEditing) {
        var slot = e.target.closest(slotSelector);
        if (slot) selectImgSlot(slot);
        return;
      }
      if (tocMask && tocMask.classList.contains('is-open')) return;
      if (Date.now() - lastTouchSwipeAt < 380) return;
      if (e.target && e.target.closest && e.target.closest('button, a, input, textarea, [contenteditable], [data-deck-item], .qa-btn, .toc-mask, .edit-bar, .custom-img-remove')) return;
      try {
        var sel = window.getSelection && window.getSelection();
        if (sel && String(sel).trim().length > 0) return;
      } catch (err) {}
      var rect = stageFrame.getBoundingClientRect();
      if (rect.width > 0) {
        var relX = (e.clientX - rect.left) / rect.width;
        if (relX <= 0.25) prevStep();
        else nextStep();
      }
    });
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
    if (btnNotes) btnNotes.addEventListener('click', function () { notesBar.classList.toggle('is-open'); btnNotes.classList.toggle('active', notesBar.classList.contains('is-open')); if (isFullscreenActive()) scheduleHideFsControls(); });
    if (btnEdit) btnEdit.addEventListener('click', function () { toggleEditMode(); if (isFullscreenActive()) scheduleHideFsControls(); });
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
    if (btnMobileMore) {
      btnMobileMore.addEventListener('click', function () {
        var open = deckRoot.classList.toggle('mobile-more-open');
        btnMobileMore.classList.toggle('active', open);
        btnMobileMore.textContent = open ? '收起 ▴' : '⋯ 更多';
        if (isFullscreenActive()) wakeFsControls();
      });
    }
    if (btnMobileFull) {
      btnMobileFull.addEventListener('click', function () { toggleFullscreen(); });
    }
    if (btnFull) {
      btnFull.addEventListener('click', function () { toggleFullscreen(); });
      var onFsChange = function () {
        if (!getNativeFullscreenEl() && !deckRoot.classList.contains('is-pseudo-fullscreen')) {
          deckRoot.classList.remove('fs-controls-visible');
          clearTimeout(fsIdleTimer);
          fsIdleTimer = null;
        } else if (getNativeFullscreenEl()) {
          wakeFsControls();
        }
        syncFullscreenButton();
        setTimeout(resize, 60);
      };
      document.addEventListener('fullscreenchange', onFsChange);
      document.addEventListener('webkitfullscreenchange', onFsChange);
    }
    deckRoot.addEventListener('mousemove', function () { if (isFullscreenActive()) wakeFsControls(); }, { passive: true });
    deckRoot.addEventListener('touchstart', function () { if (isFullscreenActive()) wakeFsControls(); }, { passive: true });
    if (deckBar) {
      deckBar.addEventListener('mouseenter', function () { fsHoveringBar = true; if (isFullscreenActive()) { deckRoot.classList.add('fs-controls-visible'); clearTimeout(fsIdleTimer); } });
      deckBar.addEventListener('mouseleave', function () { fsHoveringBar = false; if (isFullscreenActive()) scheduleHideFsControls(); });
    }
    if (notesBar) {
      notesBar.addEventListener('mouseenter', function () { fsHoveringBar = true; if (isFullscreenActive()) { deckRoot.classList.add('fs-controls-visible'); clearTimeout(fsIdleTimer); } });
      notesBar.addEventListener('mouseleave', function () { fsHoveringBar = false; if (isFullscreenActive()) scheduleHideFsControls(); });
    }

    document.addEventListener('keydown', function (e) {
      var activeTag = document.activeElement && document.activeElement.tagName;
      var inEditable = isEditing && document.activeElement && (document.activeElement.isContentEditable || activeTag === 'INPUT' || activeTag === 'TEXTAREA');
      if (e.key === 'Escape') {
        if (isEditing) { toggleEditMode(false); return; }
        if (autoPlayOn) stopAutoPlay();
        if (tocMask && tocMask.classList.contains('is-open')) { tocMask.classList.remove('is-open'); return; }
        if (deckRoot.classList.contains('is-pseudo-fullscreen')) { exitPseudoFullscreen(); return; }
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
      setPace: setPace, setChrome: applyChrome,
      setTheme: applyTheme, getTheme: function () { return themeName; }, getPalette: function () { return activePalette; },
      getActiveAnimationRemainingMs: getActiveAnimationRemainingMs,
      getInteractiveItems: getInteractiveItems, selectInteractiveItem: selectInteractiveItem,
      getReadingMetrics: getReadingMetrics,
      getNarrationText: getNarrationText,
      showQa: showQa, toggleEditMode: toggleEditMode, exportEditedHtml: exportEditedHtml,
      enterFullscreen: enterFullscreen, exitFullscreen: exitFullscreen, toggleFullscreen: toggleFullscreen, isFullscreen: isFullscreenActive,
      getState: function () {
        var items = getInteractiveItems();
        return {
          style: style, theme: themeName, dark: Boolean(activePalette.dark), slide: curSlide, step: curStep,
          maxStep: getMaxStep(curSlide), auto: isAutoSlide(curSlide), total: slides.length,
          qaCount: qaData.length, interactiveCount: items.count, interactiveKind: items.kind,
          subtitles: subtitlesOn, speed: animSpeed, paused: isPaused, autoPlay: autoPlayOn, pace: paceMode, chrome: chromeMode,
          fullscreen: isFullscreenActive()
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
