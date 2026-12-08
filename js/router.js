// Hash-Router (#/start, #/verlauf/…) – funktioniert auf GitHub Pages ohne Server-Konfiguration.
//
// Verlauf wie in einer iOS-App: Die vier Tabs sind Wurzeln ohne Vorgaenger. Ein Tab-Wechsel geht
// zur Wurzel des Stapels zurueck und ersetzt sie, daher kann man nicht zwischen den Tabs wischen.
// Alles, was man auf einer Seite antippt, kommt obendrauf; die Wisch-Geste von iOS (und der
// Zurueck-Pfeil) fuehrt dorthin zurueck. Jeder Eintrag traegt { app, idx, gen, depth }:
// idx zeigt beim Wischen die Richtung, gen den Stapel (neu bei jedem Tab-Wechsel), depth die Hoehe
// ueber der Wurzel. Wischt man in einen Eintrag eines anderen Stapels, federt es zurueck.
// Interne Links (<a href="#/…">) fuehrt der Router selbst (pushState), damit er jede Navigation kennt.
//
// Eintraege, die nicht zum Stapel gehoeren (frueherer Tab, Verlauf einer alten App-Version: 1.8.1
// legte jeden Tab-Wechsel als neuen Eintrag an, und die bleiben bis zum Schliessen der App), werden
// beim Hinwischen nicht gezeichnet, es federt sofort zurueck. Liegen solche Eintraege vor einer
// Wurzel, springt die App einmal still an den Anfang des Verlaufs (Navigation API); danach ist dort
// nichts mehr zum Zurueckwischen. Der angezeigte Eintrag steht ausserdem im Sitzungsspeicher: Fuehrt
// Wischen doch einmal in ein anderes Dokument (die Seite laedt neu), erkennt sie daran, wohin sie gehoert.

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
let bouncing = false;    // Wischen in einen Eintrag eines anderen Stapels wird zurueckgenommen
let reloading = false;   // Update: erst zur Wurzel zurueck, dann neu laden
let healing = false;     // still an den Anfang des Verlaufs gesprungen ({ y: Scroll-Stelle })
let shownAbs = -1;       // Position des angezeigten Eintrags im Verlauf (Navigation API), sonst -1
let knownLength = 0;     // history.length beim letzten Zeichnen
let lastNav = null;      // letztes navigate-Ereignis der Navigation API: { type: 'push' | 'traverse' | …, t }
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

// ---------- Gedaechtnis ueber Dokumentgrenzen (Sitzungsspeicher, bis die App ganz geschlossen wird) ----------
const NAV_KEY = 'training-nav';       // zuletzt angezeigter Eintrag, dazu ggf. heal/pending
const BOUNCE_KEY = 'training-bounce'; // wann zuletzt zurueckgefedert wurde (gegen Ping-Pong)
const HEAL_KEY = 'training-heal';     // wann zuletzt an den Anfang gesprungen wurde
const recent = (t, ms) => typeof t === 'number' && Math.abs(Date.now() - t) < ms;
function store(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* privat-Modus */ } }
function load(key) { try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; } }
function drop(key) { try { sessionStorage.removeItem(key); } catch (e) { /* egal */ } }

/** Position im Verlauf ueber die Navigation API (Safari 26.2+); ohne sie -1. */
function navIndex() {
  const n = window.navigation;
  const i = n && n.currentEntry ? n.currentEntry.index : -1;
  return typeof i === 'number' && i >= 0 ? i : -1;
}

/** Angezeigten Eintrag merken: Position (Richtung beim Zurueckfedern) und Sitzungsspeicher (neu geladene Seite) */
function saveNav(extra) {
  if (!cur) return;
  shownAbs = navIndex();
  knownLength = history.length;
  store(NAV_KEY, { ...cur, hash: currentHash(), abs: shownAbs, t: Date.now(), ...extra });
}

/** Kam diese Seite durch Zurueck/Vorwaerts zustande (Wischen in einen Eintrag eines anderen Dokuments)? */
function arrivedByHistory() {
  try {
    const e = performance.getEntriesByType('navigation')[0];
    if (e) return e.type === 'back_forward';
  } catch (err) { /* aelterer Browser */ }
  return !!(performance.navigation && performance.navigation.type === 2);
}

/** Gehoert der Eintrag zum Stapel des zuletzt gezeigten (dieselbe Seite, darunter bis zur Wurzel, darueber)? */
const belongs = (s, last) => !!s && s.gen === last.gen && s.idx >= last.idx - last.depth;

/** Diesen Eintrag als neue Wurzel mit dieser Seite uebernehmen */
function adopt(hash, s) {
  cur = { app: APP, idx: s ? s.idx : cur ? cur.idx : 0, gen: ++genSeq, depth: 0 };
  history.replaceState(cur, '', hash);
}

/** Die angezeigte Seite als Wurzel in den aktuellen Eintrag schreiben, ohne neu zu zeichnen */
function keepShown(s) {
  adopt(shownHash, s);
  saveNav();
}

/**
 * Vor dem ersten Zeichnen, nur fuer neu geladene Seiten: Ist die Seite durch Wischen in einen
 * Eintrag eines anderen Dokuments entstanden, der nicht dazugehoert, geht es sofort zurueck, ohne
 * etwas zu zeichnen. Das Versprechen wird erfuellt, sobald die App hier starten soll.
 */
export function settleHistory() {
  const s = ours(history.state);
  const last = load(NAV_KEY);
  cur = s;
  if (last && arrivedByHistory()) {
    if (recent(last.t, 8000) && (last.heal || last.pending)) {
      adopt(last.heal || last.pending, s); // Sprung an den Anfang bzw. Tab-Wechsel ging ueber eine Dokumentgrenze
    } else if (!belongs(s, last)) {
      const delta = () => {
        const i = navIndex();
        if (i >= 0 && last.abs >= 0) return last.abs - i;
        return s && s.idx > last.idx ? -1 : 1; // ohne Navigation API: meist liegen solche Eintraege davor
      };
      if (delta() && !recent(load(BOUNCE_KEY), 4000)) return leave(delta, last);
      adopt(last.hash, s); // zurueck geht nicht: dann wenigstens die Seite, auf der man war
    }
  } else if (s && s.depth === 0) {
    // Start oder Neuladen auf einer Wurzel: neuer Stapel, damit kein alter Eintrag als zugehoerig gilt
    // (1.8.2 hat Eintraege alter Versionen mit dem gerade aktiven Stapel gestempelt)
    cur = { ...s, gen: ++genSeq };
  }
  drop(BOUNCE_KEY);
  return Promise.resolve();
}

/**
 * Die frisch geladene Seite per history.go wieder verlassen. Taucht sie aus dem Zurueck-Cache wieder
 * auf, gleich noch einmal; passiert nichts (kein Eintrag dort), startet die App eben doch hier.
 */
function leave(delta, last) {
  return new Promise((resolve) => {
    let timer = 0;
    let settled = false;
    const go = () => {
      const d = delta();
      if (!d) { done(); return; } // go(0) wuerde neu laden
      store(BOUNCE_KEY, Date.now());
      history.go(d);
      clearTimeout(timer);
      timer = setTimeout(done, 2500);
    };
    const onShow = (e) => {
      if (!e.persisted || settled) return;
      if (recent(load(BOUNCE_KEY), 4000)) done(); else go();
    };
    const onHide = () => clearTimeout(timer);
    function done() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('popstate', done);
      drop(BOUNCE_KEY);
      const s = ours(history.state);
      if (s && belongs(s, last)) cur = s; // im selben Dokument zurueckgekommen: dort weiter
      else adopt(last.hash, s);
      resolve();
    }
    window.addEventListener('pageshow', onShow);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('popstate', done);
    go();
  });
}

/**
 * Liegen vor dieser Wurzel noch fremde Eintraege (etwa von 1.8.1, die jeden Tab-Wechsel als neuen
 * Eintrag anlegte), still an den Anfang des Verlaufs springen und die angezeigte Seite dort eintragen.
 * Danach ist auf den Tab-Seiten nichts mehr zum Zurueckwischen da. Braucht die Navigation API.
 */
function healSoon() {
  const hash = shownHash;
  setTimeout(() => { // eine Wisch-Geste von iOS erst ausklingen lassen
    const i = navIndex();
    if (i <= 0 || cur.depth !== 0 || shownHash !== hash || healing || pendingTab || bouncing || reloading
      || recent(load(HEAL_KEY), 60000)) return;
    const j = firstOwnEntry(i);
    if (j >= i) return;
    store(HEAL_KEY, Date.now());
    healing = { y: window.scrollY, to: j };
    saveNav({ heal: hash }); // geht der Sprung doch ueber eine Dokumentgrenze, zeigt die neue Seite diese
    history.go(j - i);
    setTimeout(() => { // kein popstate gekommen: angekommen trotzdem eintragen, sonst einfach weiter
      if (!healing) return;
      if (navIndex() === healing.to) finishHeal(); else { healing = false; saveNav(); }
    }, 3000);
  }, 500);
}

/** Fruehester Eintrag dieser App (gleicher Ordner), der ohne Luecke vor Position i liegt */
function firstOwnEntry(i) {
  const dir = (url) => { try { return new URL(url).pathname.replace(/[^/]*$/, ''); } catch (e) { return null; } };
  const list = window.navigation.entries();
  const here = dir(location.href);
  let j = i;
  while (j > 0 && list[j - 1] && list[j - 1].url && dir(list[j - 1].url) === here) j--;
  return j;
}

/** Am Anfang des Verlaufs angekommen: die angezeigte Seite dort eintragen, Scroll-Stelle halten */
function finishHeal() {
  const { y } = healing;
  healing = false;
  keepShown(ours(history.state));
  requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); });
}

/** Fuer Updates: an der Wurzel des Stapels neu laden, damit davor nichts vom alten Dokument liegt. */
export function reloadAtRoot() {
  if (!cur || cur.depth === 0) { location.reload(); return; }
  reloading = true;
  history.go(-cur.depth);
  setTimeout(() => location.reload(), 3000); // kam kein popstate: dann eben hier
}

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
  if (pendingTab) { pendingTab = hash; saveNav({ pending: hash }); return; }
  pendingTab = hash;
  if (cur.depth > 0) {
    saveNav({ pending: hash }); // liegt die Wurzel in einem anderen Dokument, macht die neue Seite weiter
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
  const navType = lastNav && performance.now() - lastNav.t < 1000 ? lastNav.type : null;
  lastNav = null;
  if (reloading) { location.reload(); return; } // Update: an der Wurzel angekommen
  if (healing) { finishHeal(); return; } // still an den Anfang gesprungen
  if (pendingTab) { finishTab(); return; }
  if (bouncing) {
    bouncing = false;
    if (s && s.idx === cur.idx && s.gen === cur.gen) return; // zurueckgefedert, die Seite steht noch
    keepShown(s); // anderswo gelandet: die angezeigte Seite hier eintragen
    return;
  }
  if (s && s.idx === cur.idx && s.gen === cur.gen && currentHash() === shownHash) return;
  if (s && s.gen === cur.gen && s.idx >= cur.idx - cur.depth) { // im eigenen Stapel zurueck oder vor
    const dir = s.idx < cur.idx ? 'back' : 'forward';
    cur = s;
    render({ dir });
    return;
  }
  const isNew = navType ? navType === 'push' || navType === 'replace' : history.length !== knownLength;
  if (!s && isNew) { // neuer Eintrag ohne Router (Adresse von Hand geaendert): wie eine Wurzel
    cur = { app: APP, idx: cur.idx + 1, gen: cur.gen, depth: 0 };
    history.replaceState(cur, '');
    render({ dir: 'push' });
    return;
  }
  // In einen Eintrag gewischt, der nicht zum Stapel gehoert (frueherer Tab, alte App-Version):
  // nichts zeichnen, sofort zurueck. Die Navigation API kennt die Richtung, sonst wird geschaetzt.
  const i = navIndex();
  const d = i >= 0 && shownAbs >= 0 ? shownAbs - i : s && s.idx > cur.idx ? -1 : 1;
  if (!d) { keepShown(s); return; }
  const bounce = bouncing = {};
  history.go(d);
  setTimeout(() => { // kam nirgends an (kein Eintrag dort): die angezeigte Seite hier eintragen
    if (bouncing === bounce) { bouncing = false; keepShown(ours(history.state)); }
  }, 1500);
}

/** Aktuelle Ansicht neu zeichnen (z. B. nach Datenimport). */
export function rerender() { render({ keepScroll: true }); }

export function startRouter(el) {
  viewEl = el;
  if (!cur) cur = ours(history.state) || { app: APP, idx: 0, gen: ++genSeq, depth: 0 };
  history.replaceState(cur, '');
  window.addEventListener('popstate', onPop);
  const nav = window.navigation;
  if (nav) {
    nav.addEventListener('navigate', (e) => {
      lastNav = { type: e.navigationType, t: performance.now() };
      // Den stillen Sprung an den Anfang ohne Scrollen und Fokuswechsel ausfuehren
      if (healing && e.navigationType === 'traverse' && e.canIntercept) {
        try { e.intercept({ scroll: 'manual', focusReset: 'manual' }); } catch (err) { /* egal */ }
      }
    });
  }
  // Zur Sicherheit: falls ein Browser nur hashchange meldet
  window.addEventListener('hashchange', () => {
    if (!pendingTab && !bouncing && !reloading && !healing && currentHash() !== shownHash) onPop();
  });
  // Aus dem Zurueck-Cache wieder aufgetaucht: Gedaechtnis auffrischen
  window.addEventListener('pageshow', (e) => { if (e.persisted) { drop(BOUNCE_KEY); saveNav(); } });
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
  saveNav();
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
  if (cur.depth === 0) healSoon();
}
