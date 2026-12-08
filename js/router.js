// Hash-Router (#/start, #/verlauf/…) – funktioniert auf GitHub Pages ohne Server-Konfiguration.
//
// Verlauf wie in einer iOS-App: Die vier Tabs sind Wurzeln ohne Vorgaenger. Ein Tab-Wechsel geht
// zur Wurzel des Stapels zurueck und ersetzt sie, daher kann man nicht zwischen den Tabs wischen.
// Alles, was man auf einer Seite antippt, kommt obendrauf; die Wisch-Geste von iOS (und der
// Zurueck-Pfeil) fuehrt dorthin zurueck. Jeder Eintrag traegt { app, idx, gen, depth }:
// idx zeigt beim Wischen die Richtung, gen den Stapel (neu bei jedem Tab-Wechsel), depth die Hoehe
// ueber der Wurzel. Wischt man vorwaerts in einen Eintrag eines frueheren Stapels, federt es zurueck.
// Interne Links (<a href="#/…">) fuehrt der Router selbst (pushState), damit er jede Navigation kennt.

import { setActiveTab, TABS } from './components/tabbar.js';

const APP = 'training';
const ROOTS = new Set(TABS.map((t) => t.href)); // Tab-Wurzeln
const routes = [];
const scrollMemory = new Map();
let viewEl = null;
let current = null;
let token = 0;
let lastPath = null;
let cur = null;          // Zustand des angezeigten Eintrags
let shownHash = null;    // zuletzt gezeichneter Hash
let pendingTab = null;   // Tab-Wechsel wartet auf die Rueckkehr zur Wurzel
let bouncing = false;    // Vorwaerts-Wischen in einen veralteten Eintrag wird zurueckgenommen
let genSeq = Date.now();
let navCount = 0, navAtClick = 0; // hat ein Klick-Handler schon selbst navigiert?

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
const ours = (s) => (s && s.app === APP ? s : null);

/** Navigieren: Tab-Wurzeln ersetzen den Stapel, alles andere kommt obendrauf (oder ersetzt die Seite). */
export function navigate(hash, { replace = false } = {}) {
  if (!hash.startsWith('#')) hash = '#' + hash;
  if (hash === location.hash) { render(); return; }
  navCount++;
  if (ROOTS.has(hash)) switchTab(hash);
  else if (replace) {
    cur = { ...cur };
    history.replaceState(cur, '', hash);
    render({ dir: 'replace' });
  } else {
    cur = { app: APP, idx: cur.idx + 1, gen: cur.gen, depth: cur.depth + 1 };
    history.pushState(cur, '', hash);
    render({ dir: 'push' });
  }
}

/** Eine Seite zurueck; ganz unten im Stapel stattdessen zur Ausweich-Seite. */
export function goBack(fallback = '#/start') {
  if (cur.depth > 0) { navCount++; history.back(); }
  else navigate(fallback, { replace: true });
}

function switchTab(hash) {
  if (pendingTab) { pendingTab = hash; return; }
  pendingTab = hash;
  if (cur.depth > 0) {
    history.go(-cur.depth); // erst zur Wurzel, dann dort ersetzen (onPop)
    setTimeout(() => { if (pendingTab) finishTab(); }, 1500); // kam kein popstate: hier ersetzen
  } else finishTab();
}

function finishTab() {
  const hash = pendingTab;
  pendingTab = null;
  const s = ours(history.state);
  cur = { app: APP, idx: s ? s.idx : cur.idx, gen: ++genSeq, depth: 0 };
  history.replaceState(cur, '', hash);
  render({ dir: 'tab' });
}

/** Wischen, Zurueck/Vorwaerts des Browsers, history.back()/go() */
function onPop() {
  const s = ours(history.state);
  if (pendingTab) { finishTab(); return; }
  if (bouncing) {
    bouncing = false;
    if (s && s.idx === cur.idx && s.gen === cur.gen) return; // zurueckgefedert, die Seite steht noch
  }
  if (s && s.idx === cur.idx && s.gen === cur.gen && currentHash() === shownHash) return;
  if (s && s.idx > cur.idx && s.gen !== cur.gen) { // vorwaerts in einen alten Stapel: zuruecknehmen
    bouncing = true;
    history.go(cur.idx - s.idx);
    return;
  }
  if (!s) { // fremder Eintrag (Adresse von Hand geaendert, Verlauf einer alten App-Version): wie eine Wurzel
    cur = { app: APP, idx: cur.idx + 1, gen: cur.gen, depth: 0 };
    history.replaceState(cur, '');
    render({ dir: 'push' });
    return;
  }
  const dir = s.idx < cur.idx ? 'back' : 'forward';
  cur = s;
  render({ dir });
}

/** Aktuelle Ansicht neu zeichnen (z. B. nach Datenimport). */
export function rerender() { render({ keepScroll: true }); }

export function startRouter(el) {
  viewEl = el;
  cur = ours(history.state) || { app: APP, idx: 0, gen: ++genSeq, depth: 0 };
  history.replaceState(cur, '');
  window.addEventListener('popstate', onPop);
  // Zur Sicherheit: falls ein Browser nur hashchange meldet
  window.addEventListener('hashchange', () => { if (!pendingTab && !bouncing && currentHash() !== shownHash) onPop(); });
  document.addEventListener('click', () => { navAtClick = navCount; }, true);
  document.addEventListener('click', (e) => {
    // Zurueck-Knoepfe ueberall: <button data-back="#/fallback">. Der Zurueck-Pfeil merkt sich
    // ausserdem, dass der Zoom laufen soll (siehe ZOOM oben), ebenso das Zahnrad.
    const b = e.target.closest('[data-back]');
    if (b) {
      e.preventDefault();
      if (ZOOM[lastPath]) intent = { mode: 'close', key: ZOOM[lastPath], t: performance.now() };
      goBack(b.dataset.back || '#/start');
      return;
    }
    const a = e.target.closest('a[href^="#/"]');
    if (!a || e.defaultPrevented || navCount !== navAtClick || a.target
      || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (a.dataset.zoom) intent = { mode: 'open', key: a.dataset.zoom, t: performance.now() };
    navigate(a.getAttribute('href'));
  });
  render();
}

function render(opts = {}) {
  const path = currentHash().slice(1) || '/start';
  shownHash = currentHash();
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

async function draw({ keepScroll = false, dir = '' } = {}) {
  const hash = currentHash();
  const path = hash.slice(1) || '/start';
  // Zurueck/vorwaerts gewischt: Seite wie verlassen; Tab-Wechsel: Tab an der alten Stelle
  const isBack = dir === 'back' || dir === 'forward';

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

  const y = keepScroll ? prevScroll : (isBack || dir === 'tab') ? (scrollMemory.get(hash) || 0) : 0;
  window.scrollTo(0, y);
}
