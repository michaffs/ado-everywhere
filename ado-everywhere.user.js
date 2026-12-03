// ==UserScript==
// @name         Ado everywhere
// @namespace    https://github.com/michaffs/ado-everywhere
// @version      1.3.3
// @description  Ado colours on every website: detects light or dark pages, maps the background to #070a12 and text to #ebeef5.
// @author       michaffs
// @homepageURL  https://github.com/michaffs/ado-everywhere
// @updateURL    https://raw.githubusercontent.com/michaffs/ado-everywhere/dev/ado-everywhere.user.js
// @downloadURL  https://raw.githubusercontent.com/michaffs/ado-everywhere/dev/ado-everywhere.user.js
// @match        *://*/*
// @exclude      *://*.youtube.com/*
// @exclude      *://*.youtube-nocookie.com/*
// @exclude      *://youtu.be/*
// @run-at       document-start
// @inject-into  auto
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  const OFF = [];
  const FORCE_LIGHT = [];
  const FORCE_DARK = [];

  const root = document.documentElement;
  if (!root || root.tagName !== 'HTML') return;
  if (/^(image|video|audio)\//.test(document.contentType || '')) return;
  const host = location.hostname;
  const listed = list => list.some(h => host === h || host.endsWith('.' + h));
  if (listed(OFF)) return;

  const LO = [7, 10, 18];
  const HI = [235, 238, 245];
  const ACCENT = [8, 125, 163];
  const SELECT = [0, 105, 140];
  const KEY = '__ado';
  const SCALE = 0.893;
  const HUE = [[-0.574, 1.43, 0.144], [0.426, 0.43, 0.144], [0.426, 1.43, -0.856]];
  const hue = c => HUE.map(r => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]);
  const MEDIA = [
    'img', 'video', 'svg image',
    'iframe[src*="youtube"]', 'iframe[src*="vimeo.com"]', 'iframe[src*="twitch.tv"]',
    'iframe[src*="dailymotion.com"]', 'iframe[src*="spotify.com"]'
  ];

  let sheet = null;
  let element = null;
  try {
    sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  } catch (e) {
    sheet = null;
    element = document.createElement('style');
    element.id = 'ado-everywhere';
    root.appendChild(element);
  }
  const setCss = css => { if (sheet) sheet.replaceSync(css); else element.textContent = css; };
  const setDisabled = off => { if (sheet) sheet.disabled = off; else element.disabled = off; };

  const layers = ['ado-a', 'ado-b'].map(id => {
    const d = document.createElement('div');
    d.id = id;
    d.setAttribute('aria-hidden', 'true');
    return d;
  });
  const attach = () => layers.forEach(d => { if (d.parentNode !== root) root.appendChild(d); });
  attach();

  const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
  const LAYER = '#ado-a,#ado-b{all:initial !important;position:fixed !important;top:0 !important;left:0 !important;' +
    'width:100vw !important;height:100vh !important;pointer-events:none !important;z-index:2147483647 !important;display:block !important}';

  function marks(shift) {
    const flip = '{filter:hue-rotate(180deg) invert(1) !important}';
    const none = '{filter:none !important}';
    const media = ':is(' + MEDIA.join(',') + ')';
    let css = ':root [data-ado-keep]' + flip;
    for (let depth = 0; depth < 4; depth++) {
      if (depth === 0 && shift) continue;
      css += ':root' + ' [data-ado-keep]'.repeat(depth) + ' ' + media + ((depth + shift) % 2 ? none : flip);
    }
    return css;
  }

  function build(mode, bg, foreign) {
    let first, second, pre, rootCss, extra = '';
    if (mode === 'light') {
      const hlo = hue(LO.map(v => v / 255));
      const m = hlo.map(v => 1 - v);
      const offset = hlo.map(v => 1 - SCALE - v);
      first = ['screen', offset.map((v, i) => 255 * v / m[i])];
      second = ['multiply', m.map(v => 255 * v)];
      pre = c => { const h = hue(c.map(v => v / 255)); return h.map((v, i) => 255 * (1 - v - offset[i]) / SCALE); };
      rootCss = 'filter:invert(1) hue-rotate(180deg) !important;background-color:#fff !important;color-scheme:light !important;';
      extra = marks(0);
    } else {
      first = ['color-burn', bg.map(v => 255 - v)];
      second = ['screen', LO];
      pre = c => c.map((v, i) => bg[i] + (v - LO[i]) / (255 - LO[i]) * (255 - bg[i]));
      rootCss = 'background-color:' + hex(bg) + ' !important;';
      extra = marks(1);
      if (foreign) rootCss += 'filter:none !important;color-scheme:dark !important;';
    }
    if (foreign) extra = ':root :is(img,video,iframe,object,embed,svg image,[style*="background-image"],[style*="background:url"],[style*="background: url"]){filter:none !important}' + extra;
    return LAYER +
      '#ado-a{background:' + hex(first[1]) + ' !important;mix-blend-mode:' + first[0] + ' !important}' +
      '#ado-b{background:' + hex(second[1]) + ' !important;mix-blend-mode:' + second[0] + ' !important}' +
      ':root{' + rootCss + 'accent-color:' + hex(pre(ACCENT)) + ' !important;caret-color:' + hex(pre(ACCENT)) + ' !important;' +
      'scrollbar-color:' + hex(pre(ACCENT)) + ' ' + hex(pre(LO)) + ' !important}' + extra +
      '::selection{background-color:' + hex(pre(SELECT)) + ' !important;color:' + hex(pre(HI)) + ' !important}' +
      ':focus-visible{outline-color:' + hex(pre(ACCENT)) + ' !important}';
  }

  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function rgba(color) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return d[3] < 230 ? null : [d[0], d[1], d[2]];
  }
  const background = el => el ? rgba(getComputedStyle(el).backgroundColor) : null;
  const luminance = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

  const quick = s => {
    const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(s);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    if (!s || s === 'transparent' || s.indexOf('(') < 0) return null;
    const c = rgba(s);
    return c ? c.concat(1) : null;
  };
  function gradient(image) {
    if (!image || image.indexOf('gradient(') < 0 || image.indexOf('url(') >= 0) return null;
    const found = image.match(/rgba?\([^)]+\)/g);
    if (!found) return null;
    const colors = found.map(quick).filter(c => c && c[3] >= 0.9);
    if (!colors.length || colors.length < found.length) return null;
    const lights = colors.map(luminance);
    if (Math.max(...lights) - Math.min(...lights) > 0.3) return null;
    return [0, 1, 2].map(i => colors.reduce((sum, c) => sum + c[i], 0) / colors.length).concat(1);
  }
  const surface = cs => {
    const image = cs.backgroundImage;
    if (image && image.indexOf('url(') >= 0) return 'image';
    const c = quick(cs.backgroundColor);
    const g = gradient(image);
    if (g) return g;
    if (image && image !== 'none') return c && c[3] >= 0.9 ? 'image' : null;
    return c;
  };

  function visible(el) {
    for (; el && el !== root; el = el.parentElement) {
      const s = surface(getComputedStyle(el));
      if (s === 'image') return null;
      if (s && s[3] >= 0.9) return s.slice(0, 3);
    }
    const own = background(root);
    if (own) return own;
    const scheme = getComputedStyle(root).colorScheme || '';
    const darkCanvas = /dark/.test(scheme) && (!/light/.test(scheme) || matchMedia('(prefers-color-scheme: dark)').matches);
    return darkCanvas ? [18, 18, 18] : [255, 255, 255];
  }

  function floating(el) {
    for (; el && el !== root && el !== document.body; el = el.parentElement) {
      const position = getComputedStyle(el).position;
      if (position === 'fixed' || position === 'sticky') return true;
    }
    return false;
  }

  function warn() {
    try {
      if (Date.now() - Number(localStorage.getItem(KEY + '_warned') || 0) < 6 * 3600 * 1000) return;
      localStorage.setItem(KEY + '_warned', String(Date.now()));
    } catch (e) { return; }
    const note = document.createElement('div');
    note.id = 'ado-note';
    note.textContent = 'Ado: In Stylus sind noch "Ado hell" / "Ado dunkel" aktiv. Bitte dort ausschalten.';
    note.setAttribute('style', 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;' +
      'padding:12px 16px;border-radius:8px;background:#0b2530;color:#ebeef5;font:14px/1.4 system-ui,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.5);cursor:pointer');
    note.addEventListener('click', () => note.remove());
    root.appendChild(note);
    setTimeout(() => note.remove(), 12000);
  }

  let foreign = false;
  function measure() {
    setDisabled(true);
    const probe = document.querySelector('img');
    const svgFilter = el => !!el && /data:image\/svg/.test(getComputedStyle(el).filter);
    foreign = svgFilter(root) || svgFilter(probe);
    if (foreign) warn();
    const w = innerWidth, h = innerHeight;
    const hits = [];
    for (const x of [0.1, 0.5, 0.9]) for (const y of [0.15, 0.5, 0.9]) {
      const stack = document.elementsFromPoint(w * x, h * y);
      const c = visible(stack.find(el => !floating(el)) || root);
      if (c) hits.push(c);
    }
    setDisabled(false);
    if (!hits.length) hits.push(background(document.body) || background(root) || [255, 255, 255]);
    const dark = hits.filter(c => luminance(c) < 0.5);
    let mode = dark.length * 2 >= hits.length ? 'dark' : 'light';
    if (listed(FORCE_LIGHT)) mode = 'light';
    if (listed(FORCE_DARK)) mode = 'dark';
    let bg = [255, 255, 255];
    if (mode === 'dark') {
      const count = new Map();
      (dark.length ? dark : [[18, 18, 18]]).forEach(c => { const k = c.join(','); count.set(k, (count.get(k) || 0) + 1); });
      let best = 0;
      count.forEach((n, k) => {
        const c = k.split(',').map(Number);
        if (n > best || (n === best && luminance(c) < luminance(bg))) { best = n; bg = c; }
      });
    }
    return { mode, bg };
  }

  const hueOf = c => {
    const r = c[0], g = c[1], b = c[2], max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };

  let base = 'flipped';
  const region = el => {
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
      const v = p.getAttribute('data-ado-region');
      if (v) return v;
    }
    return base;
  };
  const setMark = (el, state, keep) => {
    if (state) el.setAttribute('data-ado-region', state); else el.removeAttribute('data-ado-region');
    if (keep) el.setAttribute('data-ado-keep', ''); else el.removeAttribute('data-ado-keep');
  };

  function mark() {
    if (!mode || !document.body) return;
    base = mode === 'light' ? 'flipped' : 'original';
    const area = innerWidth * innerHeight;
    const els = document.body.getElementsByTagName('*');
    for (let i = 0, n = Math.min(els.length, 8000); i < n; i++) {
      const el = els[i];
      const tag = el.localName;
      if (el.id === 'ado-a' || el.id === 'ado-b' || tag === 'script' || tag === 'style' || tag === 'img' || tag === 'video') continue;
      if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
        if (tag !== 'svg') continue;
        const parts = el.querySelectorAll('[fill],[stop-color]');
        const hues = new Set();
        for (let j = 0, m = Math.min(parts.length, 30); j < m; j++) {
          const v = parts[j].getAttribute('fill') || parts[j].getAttribute('stop-color');
          if (!v || v === 'none' || /^(currentcolor|url|inherit|transparent)/i.test(v)) continue;
          const c = rgba(v);
          if (!c || Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 60) continue;
          hues.add(Math.round(hueOf(c) / 40));
        }
        setMark(el, null, hues.size >= 2 && region(el) === 'flipped');
        continue;
      }
      if (el.shadowRoot) continue;
      const cs = getComputedStyle(el);
      if (!el.hasAttribute('data-ado-keep') && cs.filter.indexOf('invert') >= 0) {
        el.setAttribute('data-ado-region', region(el) === 'flipped' ? 'original' : 'flipped');
        continue;
      }
      const s = surface(cs);
      const hasImage = s === 'image';
      const c = hasImage ? null : s;
      const solid = c && c[3] >= 0.3;
      if (!solid && !hasImage) {
        if (el.hasAttribute('data-ado-region')) setMark(el, null, false);
        continue;
      }
      const r = el.getBoundingClientRect();
      const size = r.width * r.height;
      const around = region(el);
      let want = null;
      if (hasImage) {
        if (!(size > area * 0.5 && el.textContent.trim().length > 200) && (around === 'flipped' || base === 'flipped')) want = 'original';
      } else {
        const l = luminance(c);
        const big = size >= 40000 || r.width >= innerWidth * 0.5;
        if (l < 0.3 && (c[3] >= 0.9 ? big : l < 0.15 && big)) want = 'original';
        else if (l > 0.6 && c[3] >= 0.9 && around === 'original' && (base === 'flipped' || big)) want = 'flipped';
      }
      if (!want) { if (el.hasAttribute('data-ado-region')) setMark(el, null, false); continue; }
      setMark(el, want, want !== around);
    }
  }

  let mode = '';
  let current = '';
  function apply(state, remember) {
    const signature = state.mode + state.bg.join(',') + foreign;
    mode = state.mode;
    if (signature === current) return;
    current = signature;
    setCss(build(state.mode, state.bg, foreign));
    if (remember) {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }
  }

  try {
    const cached = JSON.parse(localStorage.getItem(KEY));
    if (cached && cached.bg && cached.bg.length === 3) apply(cached, false);
  } catch (e) {}

  let timer = 0;
  const update = () => { if (document.body) { attach(); apply(measure(), true); mark(); } };
  const soon = () => { clearTimeout(timer); timer = setTimeout(update, 250); };
  const ready = () => {
    update();
    const watch = { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-color-mode', 'data-bs-theme', 'theme', 'dark'] };
    const observer = new MutationObserver(soon);
    observer.observe(root, watch);
    observer.observe(document.body, watch);
    let marking = 0;
    new MutationObserver(() => { clearTimeout(marking); marking = setTimeout(update, 1000); })
      .observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
  addEventListener('load', () => { update(); setTimeout(update, 1500); setTimeout(update, 4000); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', soon);

  const VERSION = '1.3.3';
  function describe(el) {
    const cs = getComputedStyle(el);
    return {
      el: el.localName + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''),
      bg: cs.backgroundColor,
      image: cs.backgroundImage === 'none' ? '' : cs.backgroundImage.replace(/url\([^)]*\)/g, 'url()').slice(0, 80),
      filter: cs.filter === 'none' ? '' : cs.filter.slice(0, 50),
      position: cs.position,
      size: Math.round(el.offsetWidth) + 'x' + Math.round(el.offsetHeight),
      keep: el.hasAttribute('data-ado-keep'),
      region: el.getAttribute('data-ado-region') || '',
      shadow: !!el.shadowRoot || el.getRootNode() !== document
    };
  }
  function diagnose() {
    const w = innerWidth, h = innerHeight;
    const points = [];
    for (const y of [12, 40, h * 0.3, h * 0.6, h * 0.9]) for (const x of [0.05, 0.3, 0.6, 0.95]) {
      const chain = [];
      for (let el = document.elementFromPoint(w * x, y); el && el !== root && chain.length < 5; el = el.parentElement) {
        const d = describe(el);
        if (d.bg !== 'rgba(0, 0, 0, 0)' || d.image || d.filter || d.keep || d.region) chain.push(d);
      }
      points.push({ at: Math.round(w * x) + ',' + Math.round(y), chain });
    }
    const report = JSON.stringify({
      ado: VERSION, host, mode, current, foreign, window: w + 'x' + h,
      elements: document.getElementsByTagName('*').length,
      kept: document.querySelectorAll('[data-ado-keep]').length,
      root: describe(root), body: describe(document.body), points
    });
    const box = document.createElement('textarea');
    box.value = report;
    box.setAttribute('style', 'position:fixed;left:10px;top:10px;width:420px;height:120px;z-index:2147483647;');
    box.id = 'ado-report';
    root.appendChild(box);
    box.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) {}
    if (navigator.clipboard) navigator.clipboard.writeText(report).then(() => box.remove(), () => {});
    else if (copied) box.remove();
    setTimeout(() => box.remove(), 20000);
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey && e.altKey && e.shiftKey && e.code === 'KeyA') { e.preventDefault(); diagnose(); }
  }, true);
})();
