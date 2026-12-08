// Hash-Router (#/start, #/verlauf/…) – funktioniert auf GitHub Pages ohne Server-Konfiguration.

import { setActiveTab } from './components/tabbar.js';

const routes = [];
const navStack = [];            // besuchte Hashes (fuer Zurueck + Scroll-Position)
const scrollMemory = new Map();
let viewEl = null;
let current = null;
let token = 0;
let replacing = false;
let lastPath = null;

// Zoom-Uebergang: diese Ansichten gehen aus ihrem Knopf auf (data-zoom="…") und schrumpfen beim
// Zurueck-Pfeil wieder hinein. Nur wenn genau diese Knoepfe getippt wurden: Die Wisch-Geste von
// iOS zeigt schon ihre eigene Animation, und ueber die Tableiste wird einfach umgeschaltet.
// Ueber View Transitions (Safari 18+); ohne sie oder bei „Bewegung reduzieren“ kein Zoom.
const ZOOM = { '/einstellungen': 'einstellungen' };
let intent = null; // { mode: 'open' | 'close', key, t } – vom Klick gesetzt, beim naechsten Zeichnen verbraucht
const zoomBtn = (key) => document.querySelector(`[data-zoom="${key}"]`);
function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
}
function zoomCSS(mode, { x, y }) {
  const w = window.innerWidth, h = window.innerHeight;
  const big = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 4; // bis in die fernste Ecke
  const at = `at ${x}px ${y}px`;
  const base = `::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal;transform-origin:${x}px ${y}px}`;
  if (mode === 'open') {
    return `${base}
::view-transition-old(root){animation:zoom-dim 460ms ease both}
::view-transition-new(root){animation:zoom-open 460ms cubic-bezier(.45,0,.2,1) both}
@keyframes zoom-open{from{clip-path:circle(20px ${at});transform:scale(.9)}to{clip-path:circle(${big}px ${at});transform:none}}
@keyframes zoom-dim{to{filter:brightness(.8)}}`;
  }
  return `${base}
::view-transition-old(root){z-index:1;animation:zoom-close 380ms cubic-bezier(.4,0,.2,1) both}
::view-transition-new(root){animation:zoom-undim 380ms ease both}
@keyframes zoom-close{from{clip-path:circle(${big}px ${at})}75%{opacity:1}to{clip-path:circle(20px ${at});transform:scale(.9);opacity:0}}
@keyframes zoom-undim{from{filter:brightness(.8)}}`;
}
/** Neue Ansicht zeichnen und dabei aus dem Knopf auf- bzw. in ihn zuruecklaufen lassen */
function zoomTo(mode, origin, opts) {
  const style = document.createElement('style');
  let vt = null;
  vt = document.startViewTransition(async () => {
    await draw(opts);
    const p = mode === 'open' ? origin : (zoomBtn(origin) && centerOf(zoomBtn(origin)));
    if (p) { style.textContent = zoomCSS(mode, p); document.head.appendChild(style); } else vt.skipTransition();
  });
  vt.ready.catch(() => {}); // uebersprungen: kein Fehler in der Konsole
  vt.finished.catch(() => {}).finally(() => style.remove());
}

export function defineRoutes(list) {
  list.forEach((r) => {
    const keys = [];
    const re = new RegExp('^' + r.pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ ...r, re, keys });
  });
}

function match(path) {
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) {
      const params = {};
      r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { route: r, params };
    }
  }
  return null;
}

export const currentHash = () => location.hash || '#/start';

export function navigate(hash, { replace = false } = {}) {
  if (!hash.startsWith('#')) hash = '#' + hash;
  if (hash === location.hash) { render(); return; }
  if (replace) { replacing = true; location.replace(hash); } else location.hash = hash;
}

export function goBack(fallback = '#/start') {
  if (navStack.length > 1) history.back();
  else navigate(fallback, { replace: true });
}

/** Aktuelle Ansicht neu zeichnen (z. B. nach Datenimport). */
export function rerender() { render({ keepScroll: true }); }

export function startRouter(el) {
  viewEl = el;
  window.addEventListener('hashchange', () => render());
  // Zurueck-Knoepfe ueberall: <button data-back="#/fallback">. Zahnrad und Zurueck-Pfeil merken
  // sich ausserdem, dass der Zoom laufen soll (siehe ZOOM oben).
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-back]');
    if (b) {
      e.preventDefault();
      if (ZOOM[lastPath]) intent = { mode: 'close', key: ZOOM[lastPath], t: performance.now() };
      goBack(b.dataset.back || '#/start');
      return;
    }
    const z = e.target.closest('[data-zoom]');
    if (z) intent = { mode: 'open', key: z.dataset.zoom, t: performance.now() };
  });
  render();
}

function render(opts = {}) {
  const path = currentHash().slice(1) || '/start';
  const from = lastPath;
  lastPath = path;
  if (opts.keepScroll) return draw(opts); // nur neu zeichnen: kein Uebergang, Klick-Absicht bleibt
  const want = intent && performance.now() - intent.t < 1500 ? intent : null;
  intent = null;
  const animate = want && document.startViewTransition && from && from !== path
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const btn = animate && want.mode === 'open' && ZOOM[path] === want.key && zoomBtn(want.key);
  if (btn) return zoomTo('open', centerOf(btn), opts);
  if (animate && want.mode === 'close' && ZOOM[from] === want.key) return zoomTo('close', want.key, opts);
  return draw(opts);
}

async function draw({ keepScroll = false } = {}) {
  const hash = currentHash();
  const path = hash.slice(1) || '/start';

  let isBack = false;
  if (replacing) {
    replacing = false;
    if (navStack.length) navStack[navStack.length - 1] = hash; else navStack.push(hash);
  } else if (navStack.length > 1 && navStack[navStack.length - 2] === hash) {
    navStack.pop();
    isBack = true;
  } else if (navStack[navStack.length - 1] !== hash) {
    navStack.push(hash);
  }

  const prevScroll = window.scrollY;
  if (current) scrollMemory.set(current.hash, prevScroll);

  const m = match(path) || match('/start');
  try { current && current.cleanup && current.cleanup(); } catch (e) { console.error(e); }
  current = null;

  const my = ++token;
  viewEl.className = 'view';
  viewEl.replaceChildren();
  document.body.classList.toggle('no-tabbar', m.route.tabbar === false);
  if (m.route.tab) setActiveTab(m.route.tab);

  let cleanup = null;
  try {
    cleanup = await m.route.view.render(viewEl, m.params, { isBack });
  } catch (e) {
    console.error(e);
    viewEl.innerHTML = `<div class="placeholder">Diese Ansicht konnte nicht geladen werden.<br><small>${String(e && e.message || e)}</small></div>`;
  }
  if (my !== token) { if (typeof cleanup === 'function') cleanup(); return; }
  current = { hash, cleanup: typeof cleanup === 'function' ? cleanup : null };

  const y = keepScroll ? prevScroll : isBack ? (scrollMemory.get(hash) || 0) : 0;
  window.scrollTo(0, y);
}
