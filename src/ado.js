// ==UserScript==
// @name         Ado everywhere
// @namespace    https://github.com/michaffs/ado-everywhere
// @version      2.0.0
// @description  Ado colours on every website: rewrites the colours of each page to background #070a12 and text #ebeef5. Images stay untouched.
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
// @grant        GM_xmlhttpRequest
// @connect      *
// ==/UserScript==

/* global GM_xmlhttpRequest */
(() => {
  /* @@DARKREADER@@ */

  const VERSION = '2.0.0';
  const OFF = [];

  const THEME = {
    brightness: 100,
    contrast: 100,
    sepia: 0,
    darkSchemeBackgroundColor: '#070a12',
    darkSchemeTextColor: '#ebeef5',
    selectionColor: '#00698c',
    scrollbarColor: '#087da3'
  };
  const FIXES = {
    css: ':root{accent-color:#087da3 !important;caret-color:#087da3 !important}' +
      ':focus-visible{outline-color:#087da3 !important}'
  };

  const root = document.documentElement;
  if (!root || root.tagName !== 'HTML') return;
  if (/^(image|video|audio)\//.test(document.contentType || '')) return;
  const host = location.hostname;
  if (OFF.some(h => host === h || host.endsWith('.' + h))) return;

  function crossOrigin(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        responseType: 'blob',
        onload: r => resolve(new Response(r.response, {
          status: r.status >= 200 && r.status < 600 ? r.status : 200,
          headers: { 'Content-Type': (r.response && r.response.type) || 'text/plain' }
        })),
        onerror: () => reject(new Error('request failed')),
        ontimeout: () => reject(new Error('request timed out'))
      });
    });
  }
  const hasGm = typeof GM_xmlhttpRequest === 'function';
  DarkReader.setFetchMethod(url => {
    let same = false;
    try { same = new URL(url, location.href).origin === location.origin; } catch (e) {}
    if (same || !hasGm) return fetch(url);
    return fetch(url).then(r => { if (!r.ok) throw new Error('status ' + r.status); return r; }).catch(() => crossOrigin(url));
  });

  let started = false;
  function start() {
    if (started) return;
    started = true;
    DarkReader.enable(THEME, FIXES);
  }
  if (document.head) start();
  else {
    const wait = new MutationObserver(() => { if (document.head) { wait.disconnect(); start(); } });
    wait.observe(root, { childList: true });
    document.addEventListener('DOMContentLoaded', () => { wait.disconnect(); start(); });
  }

  const KEY = '__ado';
  const guard = document.createElement('style');
  guard.id = 'ado-guard';
  function checkForeign() {
    const svgFilter = el => !!el && /data:image\/svg/.test(getComputedStyle(el).filter);
    if (!svgFilter(root) && !svgFilter(document.querySelector('img'))) return false;
    guard.textContent = ':root,:root :is(img,video,iframe,object,embed,svg image,[style*="background-image"],' +
      '[style*="background:url"],[style*="background: url"]){filter:none !important}';
    if (!guard.parentNode) root.appendChild(guard);
    try {
      if (Date.now() - Number(localStorage.getItem(KEY + '_warned') || 0) < 6 * 3600 * 1000) return true;
      localStorage.setItem(KEY + '_warned', String(Date.now()));
    } catch (e) { return true; }
    const note = document.createElement('div');
    note.textContent = 'Ado: In Stylus ist noch ein alter Ado-Style aktiv. Bitte dort ausschalten.';
    note.setAttribute('style', 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:340px;' +
      'padding:12px 16px;border-radius:8px;background:#0b2530;color:#ebeef5;font:14px/1.4 system-ui,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.5);cursor:pointer');
    note.addEventListener('click', () => note.remove());
    root.appendChild(note);
    setTimeout(() => note.remove(), 12000);
    return true;
  }
  let foreign = false;
  addEventListener('load', () => { foreign = checkForeign(); });

  function describe(el) {
    const cs = getComputedStyle(el);
    return {
      el: el.localName + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''),
      bg: cs.backgroundColor,
      color: cs.color,
      image: cs.backgroundImage === 'none' ? '' : cs.backgroundImage.replace(/url\([^)]*\)/g, 'url()').slice(0, 80),
      filter: cs.filter === 'none' ? '' : cs.filter.slice(0, 50),
      size: Math.round(el.offsetWidth) + 'x' + Math.round(el.offsetHeight),
      shadow: !!el.shadowRoot || el.getRootNode() !== document
    };
  }
  function diagnose() {
    const w = innerWidth, h = innerHeight;
    const points = [];
    for (const y of [12, 40, h * 0.3, h * 0.6, h * 0.9]) for (const x of [0.05, 0.3, 0.6, 0.95]) {
      const chain = [];
      for (let el = document.elementFromPoint(w * x, y); el && el !== root && chain.length < 4; el = el.parentElement) {
        const d = describe(el);
        if (d.bg !== 'rgba(0, 0, 0, 0)' || d.image || d.filter) chain.push(d);
      }
      points.push({ at: Math.round(w * x) + ',' + Math.round(y), chain });
    }
    const sheets = Array.from(document.styleSheets);
    const report = JSON.stringify({
      ado: VERSION, host, enabled: DarkReader.isEnabled(), gm: hasGm, foreign, window: w + 'x' + h,
      elements: document.getElementsByTagName('*').length,
      sheets: sheets.length,
      generated: document.querySelectorAll('.darkreader').length,
      unreadable: sheets.filter(s => { try { return !s.cssRules; } catch (e) { return true; } }).map(s => (s.href || '').split('?')[0].slice(0, 90)),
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
