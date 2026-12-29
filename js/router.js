// Hash-Router (#/start, #/verlauf/…) – funktioniert auf GitHub Pages ohne Server-Konfiguration.
//
// Navigation wie in einer nativen Tab-App, ganz ohne Browser-Verlauf:
// - Die App legt nie Verlaufseintraege an. Jeder Seitenwechsel ersetzt den einen Eintrag
//   (history.replaceState), damit ein Neuladen die Seite behaelt. Ohne Eintraege bietet iOS sein
//   eigenes Wischen gar nicht erst an: weder zurueck aus einem Hauptmenue noch vorwaerts in eine
//   verlassene Seite. (Eintraege lassen sich nicht loeschen – daran scheiterten 1.8.2 bis 1.8.4.)
// - Die besuchten Seiten liegen im eigenen Stapel `stack`. Unten liegt ein Hauptmenue (Route mit
//   `root: true`). Ein Tab-Wechsel ersetzt den ganzen Stapel; alles andere kommt oben drauf.
// - Zurueck geht es per Pfeil (data-back), goBack() oder Wischen vom linken Rand. Das Wischen
//   macht die App selbst (siehe „Zurueckwischen“ unten). Darunter zeigt es einen Abzug der vorigen
//   Seite: eine DOM-Kopie, die beim Verlassen der Seite entsteht.
// - Interne Links <a href="#/…"> faengt der Router ab. Nie location.hash setzen.

import { $t } from './lib/i18n.js';
import { setActiveTab, growTabbar, lensAt } from './components/tabbar.js';
import { swaySloths } from './components/sloth-motion.js';
import * as db from './db.js';

const routes = [];
let stack = [];                 // [{ hash, scroll, snap }] – unten das Hauptmenue, oben die gezeigte Seite
let viewEl = null;
let current = null;             // gezeigte Seite: { hash, route, visit, off: Aufraeumen }
let token = 0;
let visits = 0;
let lastPath = null;
let visit = { id: 0, back: false }; // gezeigte Seite: Nummer des Aufrufs, und ob man zu ihr zurueckgekehrt ist
const STORE = 'training-stack'; // sessionStorage: Stapel ueber ein Neuladen (z. B. Update) retten
const SNAPS = 6;                // so viele Abzuege bleiben hoechstens im Speicher

// Seitenwechsel (View Transitions, Safari 18+; ohne sie oder bei „Bewegung reduzieren“ ohne Bewegung):
// - Kachel oder Knopf mit data-zoom="…": Die neue Seite geht aus der Kachel auf, und der Zurueck-Pfeil
//   laesst sie wieder in die Kachel schrumpfen (die Seite merkt sich im Stapel, aus welcher Kachel sie
//   kam). Runde Knoepfe (Zahnrad) oeffnen als Kreis, Kacheln aus ihrer eigenen Form. Gibt es die
//   Kachel auf der vorigen Seite nicht mehr, schiebt sich die Seite stattdessen zurueck.
// - Sonst Unterseite: schiebt sich von rechts herein wie unter iOS, die vorige Seite weicht etwas nach
//   links und dunkelt ab (dasselbe Bild wie beim Zurueckwischen); zurueck genau umgekehrt.
// - Tab-Wechsel: die Seiten blenden mit einem kurzen Zug zur Seite des neuen Tabs ueber.
// - Nach dem Zurueckwischen keine zweite Bewegung: die Geste hat die Seite schon bewegt.
// Tableiste und Statusleisten-Abdeckung haben eigene Namen und bleiben stehen (app.css).
// Der Zoom-Knopf muss ein Link sein: Die Zoom-Absicht entsteht im Klick-Handler unten, und ein eigener
// Handler der Ansicht liefe vorher. data-zoom darf auch an einer Karte um den Link stehen: Die
// Muskelkarte auf Start waechst als Ganzes ins Menue Muskeln, getippt wird ihre Figur. Oeffnet eine
// Ansicht die Seite selbst (z. B. eine Vorlagenkarte startet das Workout), ruft sie vorher zoomNext().
// Fliegende Teile: Die Bilder in [data-zoom-hero="…"] (<figure> > <svg>, auf beiden Seiten gleich
// viele, in derselben Reihenfolge) fliegen beim Zoom von ihrem alten an ihren neuen Platz, waehrend die
// Seite um sie herum aus der Karte aufgeht. So wachsen die Figuren der Muskelkarte in die grossen auf
// „Muskeln“ hinein; ihre Beschriftungen bleiben auf der Seite.
let intent = null; // { mode: 'open' | 'close', key, href, t } – vom Klick gesetzt, beim naechsten Zeichnen verbraucht
let quiet = false;  // naechster Seitenwechsel ohne Bewegung (nach dem Zurueckwischen)
const TAB_ORDER = ['start', 'verlauf', 'statistik', 'uebungen'];
// Die Hauptmenues, die neben dem Bild bereitliegen (data-peek), zaehlen nicht
const zoomBtn = (key) => document.querySelector(`[data-zoom="${key}"]:not([data-peek] *)`);
const heroesOf = (key) => [...document.querySelectorAll(`[data-zoom-hero="${key}"]:not([data-peek] *) figure > svg`)];
/**
 * Nur waehrend des Uebergangs tragen die fliegenden Teile einen Namen (zoom-hero-0, -1, …), und immer
 * nur eine Liste zugleich: Wer neu benennt, nimmt den vorigen die Namen ab. So stoert ein Zoom, der
 * abgebrochen wird, weil gleich der naechste beginnt (schnell zurueck und wieder hinein), diesen nicht.
 */
let named = [];
function nameHeroes(list) {
  named.forEach((el) => { el.style.viewTransitionName = ''; });
  named = list;
  list.forEach((el, i) => { el.style.viewTransitionName = `zoom-hero-${i}`; });
}
/** Lage und Form des Knopfs: Mitte, Kanten, Eckenradius */
function boxOf(el) {
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2),
    top: r.top, right: r.right, bottom: r.bottom, left: r.left,
    round: r.width < r.height * 1.5 && r.width <= 64, // kleiner runder Knopf; Karten sind eckig
    radius: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
  };
}
function zoomCSS(mode, box, heroes = []) {
  const w = window.innerWidth, h = window.innerHeight;
  const { x, y } = box;
  // Klein = der Knopf, gross = der ganze Bildschirm
  let small, big;
  if (box.round) {
    const far = Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y))) + 4; // bis in die fernste Ecke
    small = `circle(20px at ${x}px ${y}px)`;
    big = `circle(${far}px at ${x}px ${y}px)`;
  } else {
    const px = (v) => `${Math.round(v)}px`;
    small = `inset(${px(box.top)} ${px(w - box.right)} ${px(h - box.bottom)} ${px(box.left)} round ${px(box.radius)})`;
    big = 'inset(0px 0px 0px 0px round 0px)';
  }
  if (heroes.length) return heroCSS(mode, small, big, heroes);
  const base = `::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal;transform-origin:${x}px ${y}px}`;
  if (mode === 'open') {
    // Aus einem breiten Knopf blendet die Seite am Anfang kurz ein, damit der Knopf nicht hart umspringt
    const fade = box.round ? '' : 'opacity:0';
    return `${base}
::view-transition-old(root){animation:zoom-dim 460ms ease both}
::view-transition-new(root){animation:zoom-open 460ms cubic-bezier(.45,0,.2,1) both}
@keyframes zoom-open{from{clip-path:${small};transform:scale(.9);${fade}}20%{opacity:1}to{clip-path:${big};transform:none;opacity:1}}
@keyframes zoom-dim{to{filter:brightness(.8)}}`;
  }
  return `${base}
::view-transition-old(root){z-index:1;animation:zoom-close 380ms cubic-bezier(.4,0,.2,1) both}
::view-transition-new(root){animation:zoom-undim 380ms ease both}
@keyframes zoom-close{from{clip-path:${big}}75%{opacity:1}to{clip-path:${small};transform:scale(.9);opacity:0}}
@keyframes zoom-undim{from{filter:brightness(.8)}}`;
}
/**
 * Mit fliegenden Teilen: Die Seite geht aus der Karte auf (bzw. schrumpft in sie zurueck), ihr Inhalt
 * bleibt dabei stehen; nur die Teile fliegen und wachsen bzw. schrumpfen an ihren Platz. Ihre Abzuege
 * werden nach der Hoehe skaliert und mittig gesetzt: Die Figuren fuellen ihre Kaesten der Hoehe nach,
 * auch wenn die Kaesten verschieden breit sind, und liegen so die ganze Zeit genau uebereinander.
 * Unter der Tableiste wird nichts gezeichnet: Dort liegen sie sonst ueber dem Glas statt darunter.
 * Der Schnitt laeuft mit derselben Kurve wie der Flug, steht also fest an der Oberkante der Leiste.
 */
function heroCSS(mode, small, big, heroes) {
  const open = mode === 'open';
  const dur = open ? 520 : 440;
  const ease = open ? 'cubic-bezier(.2,.8,.25,1)' : 'cubic-bezier(.4,0,.2,1)';
  const bar = document.querySelector('.tabbar');
  const barTop = bar && !document.body.classList.contains('no-tabbar') ? bar.getBoundingClientRect().top : null;
  const css = ['::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal}'];
  heroes.forEach(({ from, to }, i) => {
    const n = `zoom-hero-${i}`;
    css.push(`::view-transition-group(${n}){animation-duration:${dur}ms;animation-timing-function:${ease}}`,
      `::view-transition-old(${n}),::view-transition-new(${n}){inset-inline-start:50%;inline-size:auto;block-size:100%;transform:translateX(-50%)}`);
    if (barTop !== null) {
      const cut = (r) => `inset(-40px -40px ${Math.round(r.bottom - barTop)}px -40px)`;
      css.push(`::view-transition-image-pair(${n}){animation:${n}-cut ${dur}ms ${ease} both}`,
        `@keyframes ${n}-cut{from{clip-path:${cut(from)}}to{clip-path:${cut(to)}}}`);
    }
  });
  if (open) {
    css.push(`::view-transition-old(root){animation:zoom-dim ${dur}ms ease both}`,
      `::view-transition-new(root){animation:zoom-grow ${dur}ms ${ease} both}`,
      `@keyframes zoom-grow{from{clip-path:${small};opacity:0}30%{opacity:1}to{clip-path:${big};opacity:1}}`,
      '@keyframes zoom-dim{to{filter:brightness(.85)}}');
  } else {
    // Die alte Seite loest sich schon unterwegs auf: Ihr Inhalt gehoert nicht in die Karte, nur die
    // Figuren landen dort
    css.push(`::view-transition-old(root){z-index:1;animation:zoom-shrink ${dur}ms ${ease} both}`,
      `::view-transition-new(root){animation:zoom-undim ${dur}ms ease both}`,
      `@keyframes zoom-shrink{from{clip-path:${big}}25%{opacity:1}65%{opacity:0}to{clip-path:${small};opacity:0}}`,
      '@keyframes zoom-undim{from{filter:brightness(.85)}}');
  }
  return css.join('\n');
}

/** Neue Ansicht zeichnen und dabei aus dem Knopf auf- bzw. in ihn zuruecklaufen lassen */
function zoomTo(mode, key, opts, box = null) {
  const style = document.createElement('style');
  // Fliegende Teile der alten Seite benennen, bevor ihr Abzug entsteht; ihre Lage fuer den Schnitt
  const before = heroesOf(key);
  const from = before.map((el) => el.getBoundingClientRect());
  nameHeroes(before);
  let after = [];
  let vt = null;
  vt = document.startViewTransition(async () => {
    nameHeroes([]);
    await draw(opts);
    const p = box || (zoomBtn(key) && boxOf(zoomBtn(key)));
    if (!p) { vt.skipTransition(); return; }
    after = heroesOf(key);
    if (after.length !== from.length) after = [];
    nameHeroes(after);
    style.textContent = zoomCSS(mode, p, after.map((el, i) => ({ from: from[i], to: el.getBoundingClientRect() })));
    document.head.appendChild(style);
  });
  vt.ready.catch(() => {}); // uebersprungen: kein Fehler in der Konsole
  vt.finished.catch(() => {}).finally(() => {
    style.remove();
    if (named === after) nameHeroes([]); // hat ein neuerer Zoom schon benannt, gehoeren die Namen ihm
  });
}

/** Bewegung fuer Schieben (push/back) und Tab-Wechsel (tab, dir = Richtung des neuen Tabs) */
function slideCSS(kind, dir = 1) {
  const pair = '::view-transition-old(root),::view-transition-new(root){mix-blend-mode:normal}';
  if (kind === 'push') {
    return `${pair}
::view-transition-old(root){animation:vt-push-old 420ms cubic-bezier(.2,.8,.2,1) both}
::view-transition-new(root){animation:vt-push-new 420ms cubic-bezier(.2,.8,.2,1) both}
@keyframes vt-push-old{to{transform:translateX(-30%);filter:brightness(.9)}}
@keyframes vt-push-new{from{transform:translateX(100%)}}`;
  }
  if (kind === 'back') {
    return `${pair}
::view-transition-old(root){z-index:1;animation:vt-back-old 380ms cubic-bezier(.3,.7,.2,1) both}
::view-transition-new(root){animation:vt-back-new 380ms cubic-bezier(.3,.7,.2,1) both}
@keyframes vt-back-old{to{transform:translateX(100%)}}
@keyframes vt-back-new{from{transform:translateX(-30%);filter:brightness(.9)}}`;
  }
  // Tab-Wechsel und Ersetzen: ueberblenden, die neue Seite kommt mit einem kurzen Zug
  const dx = kind === 'tab' ? 26 * dir : 0;
  return `::view-transition-old(root){animation:vt-fade-old 200ms cubic-bezier(.4,0,1,1) both}
::view-transition-new(root){animation:vt-fade-new 420ms cubic-bezier(.2,.8,.2,1) both}
@keyframes vt-fade-old{to{opacity:0;transform:translateX(${-dx * 0.6}px) scale(.99)}}
@keyframes vt-fade-new{from{opacity:0;transform:translateX(${dx}px) translateY(${dx ? 0 : 10}px)}}`;
}

let vtStyle = null;
let moving = null; // laufender Seitenwechsel
/** Laufenden Seitenwechsel sofort zu Ende bringen: Solange er laeuft, liegt sein Bild ueber der Seite */
export function finishMove() { if (moving) moving.skipTransition(); }
/** Neue Ansicht zeichnen und dabei mit der gegebenen Bewegung wechseln */
function transit(css, opts) {
  if (vtStyle) vtStyle.remove();
  const style = document.createElement('style');
  vtStyle = style;
  style.textContent = css;
  document.head.appendChild(style);
  const vt = document.startViewTransition(() => draw(opts));
  vt.ready.catch(() => {});
  moving = vt;
  vt.finished.catch(() => {}).finally(() => { style.remove(); if (vtStyle === style) vtStyle = null; if (moving === vt) moving = null; });
  return vt.updateCallbackDone.catch(() => {});
}

/** tab einer Route: Name oder Funktion, die ihn liefert (app.js, Bereich „Plan“) */
const tabOf = (path) => { const m = match(path); return m && m.route.tab ? TAB_ORDER.indexOf(m.route.tab) : -1; };

/**
 * Fuer Ansichten, die selbst navigieren: Die naechste Seite soll aus dem Element mit data-zoom="key"
 * aufgehen. Vor navigate() aufrufen.
 */
export function zoomNext(key) { intent = { mode: 'open', key, href: null, t: performance.now() }; }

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
const pathOf = (hash) => hash.slice(1) || '/start';
const isRoot = (hash) => { const m = match(pathOf(hash)); return !!(m && m.route.root); };
const top = () => stack[stack.length - 1];
const entry = (hash) => ({ hash, scroll: 0, snap: null });

/** Zu einer Seite gehen. Hauptmenues ersetzen den Stapel, alles andere kommt oben drauf.
 *  back: mit der Bewegung von „Zurueck“ (z. B. Zusammenfassung -> wieder geoeffnetes Workout).
 *  still: ohne Bewegung (Rundgang, components/tour.js). */
export function navigate(hash, { replace = false, back = false, still = false } = {}) {
  if (!hash.startsWith('#')) hash = '#' + hash;
  if (still) quiet = true;
  return go(hash, isRoot(hash) ? 'root' : replace ? 'replace' : 'push', back);
}

/** Eine Seite zurueck. shrink: Kam die Seite aus einer Kachel (Zoom), schrumpft sie wieder hinein. */
export function goBack(fallback = '#/start', { shrink = false } = {}) {
  const t = top();
  if (shrink && t && t.zoom && stack.length > 1) intent = { mode: 'close', key: t.zoom, t: performance.now() };
  if (stack.length > 1) return go(stack[stack.length - 2].hash, 'back');
  return navigate(fallback, { replace: true });
}

/** Eine Seite unter der aktuellen aus dem Stapel nehmen, weil es sie nicht mehr gibt: Zurueck ueberspringt sie. */
export function forgetPage(hash) {
  const t = top();
  stack = stack.filter((e) => e === t || e.hash !== hash);
  save();
}

/** Fuer jeden Abzug einer Seite im Stapel fn(element): z. B. um die Koerperfigur darin zu tauschen. */
export function eachSnapshot(fn) { stack.forEach((e) => { if (e.snap) fn(e.snap.el); }); }
/** Die gezeigte Seite: { id: Nummer des Aufrufs, back: zu ihr zurueckgekehrt } (fuer Bewegungen nur beim ersten Oeffnen) */
export const pageVisit = () => visit;

/** Aktuelle Ansicht neu zeichnen (z. B. nach Datenimport). */
export function rerender() { render({ keepScroll: true }); }

function go(hash, mode, back = false) {
  if (settling) settling.end();
  if (gesture && gesture.on) { if (gesture.tabs) restTabs(); else resetSwipe(gesture); }
  gesture = null;
  dropPages();
  const t = top();
  if (t && t.hash === hash && hash === currentHash()) return render(); // dieselbe Seite: neu zeichnen
  if (t) t.scroll = window.scrollY;
  if (mode === 'root') {
    // Tab der gerade offenen Seite erneut angetippt: zurueck zu seiner Wurzel, mit ihrer Scrollposition
    if (stack.length > 1 && stack[0].hash === hash) { stack = [stack[0]]; mode = 'back'; } else stack = [entry(hash)];
  } else if (mode === 'back') {
    stack.pop();
  } else if (mode === 'replace' && t) {
    stack[stack.length - 1] = entry(hash);
  } else {
    if (t) t.snap = snapshot();
    stack.push(entry(hash));
    stack.slice(0, -SNAPS - 1).forEach((e) => { e.snap = null; });
  }
  history.replaceState(null, '', hash); // kein neuer Verlaufseintrag
  save();
  return render({ isBack: mode === 'back', mode, back });
}

function save() {
  try { sessionStorage.setItem(STORE, JSON.stringify(stack.map(({ hash, scroll, zoom }) => ({ hash, scroll, zoom })))); } catch (e) { /* egal */ }
}

function restore() {
  // Eine Seite, die es nicht mehr gibt (z. B. nach einem Update): von vorn auf Start
  if (!match(pathOf(currentHash()))) history.replaceState(null, '', '#/start');
  const hash = currentHash();
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(STORE)); } catch (e) { /* egal */ }
  const ok = Array.isArray(saved) && saved.length && saved.every((e) => e && typeof e.hash === 'string' && match(pathOf(e.hash)))
    && saved[saved.length - 1].hash === hash;
  stack = ok ? saved.map((e) => ({ hash: e.hash, scroll: +e.scroll || 0, snap: null, zoom: typeof e.zoom === 'string' ? e.zoom : undefined })) : [entry(hash)];
}

/**
 * Seitenwechsel von aussen: Verlaufseintraege einer aelteren App-Version (bis die App einmal ganz
 * geschlossen war) oder ein von Hand geaenderter Hash im Desktop-Browser. Wie ein Antippen behandeln.
 */
function onOutside() {
  const hash = currentHash();
  const t = top();
  if (t && t.hash === hash) return;
  if (isRoot(hash)) stack = [entry(hash)];
  else {
    if (t) { t.scroll = window.scrollY; t.snap = snapshot(); }
    stack.push(entry(hash));
  }
  save();
  render();
}

export function startRouter(el) {
  viewEl = el;
  restore();
  window.addEventListener('popstate', onOutside);
  window.addEventListener('hashchange', onOutside);
  document.addEventListener('click', (e) => {
    // Zurueck-Knoepfe ueberall: <button data-back="#/fallback">
    const b = e.target.closest('[data-back]');
    if (b) {
      e.preventDefault();
      goBack(b.dataset.back || '#/start', { shrink: true });
      return;
    }
    // Interne Links selbst oeffnen, sonst entstuende ein Verlaufseintrag
    const a = e.target.closest('a[href^="#/"]');
    const z = e.target.closest('[data-zoom]');
    if (z && a) intent = { mode: 'open', key: z.dataset.zoom, href: a.getAttribute('href'), t: performance.now() };
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(a.getAttribute('href'));
  });
  initSwipe();
  initTabs();
  return render();
}

function render(opts = {}) {
  const path = pathOf(currentHash());
  const from = lastPath;
  lastPath = path;
  if (opts.keepScroll) return draw(opts); // nur neu zeichnen: kein Uebergang, Klick-Absicht bleibt
  const want = intent && performance.now() - intent.t < 1500 ? intent : null;
  intent = null;
  const still = quiet;
  quiet = false;
  const animate = !still && document.startViewTransition && from && from !== path
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!animate) return draw(opts);
  const btn = want && want.mode === 'open' && (want.href == null || want.href === currentHash()) && zoomBtn(want.key);
  if (btn) {
    if (opts.mode === 'push') { top().zoom = want.key; save(); }
    return zoomTo('open', want.key, opts, boxOf(btn));
  }
  if (want && want.mode === 'close' && opts.mode === 'back' && hasTile(want.key)) return zoomTo('close', want.key, opts);
  const kind = opts.mode === 'push' ? 'push' : opts.mode === 'back' || opts.back ? 'back' : opts.mode === 'root' ? 'tab' : 'fade';
  const a = tabOf(from), b = tabOf(path);
  return transit(slideCSS(kind, b >= 0 && a >= 0 && b < a ? -1 : 1), opts);
}

/** Hat die Seite, zu der es zurueckgeht, die Kachel noch? (Abzug von beim Verlassen; ohne Abzug: ja) */
function hasTile(key) {
  const s = top() && top().snap;
  return !s || !!s.el.querySelector(`[data-zoom="${key}"]`);
}

async function draw({ keepScroll = false, isBack = false } = {}) {
  const hash = currentHash();
  const path = pathOf(hash);
  const prevScroll = window.scrollY;

  const m = match(path) || match('/start');
  try { if (current && current.off) current.off(); } catch (e) { console.error(e); }
  current = null;
  dropPages();

  const my = ++token;
  viewEl.className = 'view';
  viewEl.replaceChildren();
  document.body.classList.toggle('no-tabbar', m.route.tabbar === false);
  if (m.route.tab) setActiveTab(m.route.tab);

  visit = { id: ++visits, back: !!isBack };
  let cleanup = null;
  try {
    cleanup = await m.route.view.render(viewEl, m.params, { isBack });
  } catch (e) {
    console.error(e);
    viewEl.innerHTML = `<div class="placeholder">${$t('Diese Ansicht konnte nicht geladen werden.')}<br><small>${String(e && e.message || e)}</small></div>`;
  }
  if (my !== token) { if (typeof cleanup === 'function') cleanup(); return; }
  current = { hash, route: m.route, visit, off: typeof cleanup === 'function' ? cleanup : null };

  const t = top();
  const y = keepScroll ? prevScroll : isBack && t ? t.scroll : 0;
  window.scrollTo(0, y);
  growTabbar(); // jede Seite beginnt mit der grossen Leiste
  preparePages();
}

// ---------- Zurueckwischen vom linken Rand ----------
// Wie unter iOS: Die Seite folgt dem Finger nach rechts, darunter gleitet die vorige Seite (ihr
// Abzug) leicht versetzt und abgedunkelt herein. Weit genug oder schnell genug losgelassen geht es
// zurueck, sonst schnappt die Seite wieder ein. Nur wenn es eine vorige Seite im Stapel gibt, also
// nie auf einem Hauptmenue. Mit der Maus geht es auch, damit man es am Computer ausprobieren kann.

const EDGE = 24;      // so breit ist der Startstreifen am linken Rand (px)
const SHIFT = 0.3;    // so weit liegt die vorige Seite zu Beginn nach links versetzt (Anteil der Breite)
const SHADE = 0.14;   // so stark ist sie zu Beginn abgedunkelt
let gesture = null;   // { kind, x0, y0, x, t, v, on, w, ghost, shade, snap }
let busy = false;     // Abschluss-Animation laeuft
let swallowClick = false;

/** Abzug der gezeigten Seite fuer das Wischen: DOM-Kopie samt Scrollpositionen */
function snapshot() {
  const el = viewEl.cloneNode(true);
  el.removeAttribute('id');
  // Einmalige Bewegungen (Diagramm zeichnet sich, Kachel fuellt sich, Muskeln atmen) spielen im Abzug nicht
  // noch einmal: Solche Elemente nennen ihre Klassen dafuer in data-once
  el.querySelectorAll('[data-once]').forEach((n) => { n.classList.remove(...n.dataset.once.split(' ')); n.removeAttribute('data-once'); });
  // Leinwaende (3D-Uebungsfigur) kopiert cloneNode leer. Auf „abzug“ zeichnet die Figur sofort neu, danach ist ihr Bild lesbar
  const copies = el.querySelectorAll('canvas');
  viewEl.querySelectorAll('canvas').forEach((c, i) => {
    c.dispatchEvent(new Event('abzug'));
    try { copies[i].getContext('2d').drawImage(c, 0, 0); } catch (e) { /* dann bleibt die Flaeche leer */ }
  });
  const offs = [];
  viewEl.querySelectorAll('*').forEach((n, i) => { if (n.scrollTop || n.scrollLeft) offs.push([i, n.scrollTop, n.scrollLeft]); });
  const bar = document.getElementById('tabbar');
  const withBar = bar && !document.body.classList.contains('no-tabbar');
  let barCopy = null;
  if (withBar) {
    barCopy = bar.cloneNode(true);
    barCopy.removeAttribute('id');
    barCopy.style.display = 'flex'; // sonst blendet body.no-tabbar auch die Kopie aus
  }
  return { el, y: window.scrollY, offs, bar: barCopy };
}

const canSwipe = () => stack.length > 1 && !busy && !document.querySelector('.sheet-wrap, .lifted, .guide');

function swipeStart(x, y, kind, target) {
  if (gesture) return;
  if (settling && (gesture = catchTabs(x, y, kind))) return;
  if (x <= EDGE && canSwipe()) gesture = { kind, x0: x, y0: y, x, t: performance.now(), v: 0, on: false };
  else gesture = tabsStart(x, y, kind, target);
}

function swipeMove(x, y, e) {
  const g = gesture;
  if (!g) return;
  if (g.tabs) { tabsMove(g, x, y, e); return; }
  const dx = x - g.x0, dy = y - g.y0;
  if (!g.on) {
    if (dx < -10 || (Math.abs(dy) > 10 && Math.abs(dy) > dx)) { gesture = null; return; } // Scrollen
    if (dx < 10 || dx < Math.abs(dy) * 1.2) return;
    if (!canSwipe()) { gesture = null; return; }
    engage(g);
  }
  if (e.cancelable) e.preventDefault();
  const now = performance.now(), dt = now - g.t;
  if (dt > 0) g.v = 0.6 * ((x - g.x) / dt) + 0.4 * g.v; // px/ms, geglaettet
  g.x = x; g.t = now;
  paint(g, Math.max(0, dx));
}

function swipeEnd(cancel = false) {
  const g = gesture;
  gesture = null;
  if (!g || !g.on) return;
  // Hat der Finger die Seite nur angehalten, loest er dort nichts aus
  if (g.kind === 'mouse' || g.held) { swallowClick = true; setTimeout(() => { swallowClick = false; }, g.kind === 'mouse' ? 0 : 350); }
  if (g.tabs) { tabsEnd(g, cancel); return; }
  const dx = g.x - g.x0;
  finish(g, !cancel && (g.v > 0.35 || (dx > g.w * 0.4 && g.v > -0.2)));
}

/** Geste greift: vorige Seite unterlegen, gezeigte Seite zum Verschieben vorbereiten */
function engage(g) {
  g.on = true;
  g.w = window.innerWidth;
  const ghost = document.createElement('div');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.inert = true;
  Object.assign(ghost.style, { position: 'fixed', inset: '0', zIndex: '0', overflow: 'hidden', pointerEvents: 'none', background: 'var(--bg)', willChange: 'transform' });
  const s = stack[stack.length - 2].snap;
  if (s) {
    // Eigener Scrollbereich auf der alten Position: So kleben auch im Abzug die Kopfleisten oben
    const page = document.createElement('div');
    Object.assign(page.style, { position: 'absolute', inset: '0', zIndex: '0', overflow: 'hidden' });
    page.append(s.el);
    ghost.append(page);
    // Hatte die vorige Seite die Tableiste und die gezeigte nicht, gehoert die Leiste zum Abzug
    if (s.bar && document.body.classList.contains('no-tabbar')) ghost.append(s.bar);
  }
  const shade = document.createElement('div');
  Object.assign(shade.style, { position: 'absolute', inset: '0', background: '#000' });
  ghost.append(shade);
  document.body.append(ghost);
  if (s) {
    s.el.parentElement.scrollTop = s.y;
    const all = s.el.querySelectorAll('*');
    s.offs.forEach(([i, top, left]) => { const n = all[i]; if (n) { n.scrollTop = top; n.scrollLeft = left; } });
  }
  // Die Seite deckt den Abzug ab. min-height: Im Workout ist alles fest positioniert und haengt
  // waehrend des Verschiebens an der Seite statt am Bildschirm.
  Object.assign(viewEl.style, { position: 'relative', zIndex: '1', background: 'var(--bg)', minHeight: '100dvh', boxShadow: '-6px 0 24px rgb(0 0 0 / .22)', willChange: 'transform' });
  Object.assign(g, { ghost, shade, snap: s });
  paint(g, 0);
}

function paint(g, dx) {
  const p = Math.min(1, dx / g.w);
  viewEl.style.transform = `translate3d(${dx}px,0,0)`;
  g.ghost.style.transform = `translate3d(${-SHIFT * g.w * (1 - p)}px,0,0)`;
  g.shade.style.opacity = String(SHADE * (1 - p));
}

function finish(g, done) {
  busy = true;
  const ms = done ? 260 : 220;
  const tr = `transform ${ms}ms cubic-bezier(.2,.8,.3,1), opacity ${ms}ms cubic-bezier(.2,.8,.3,1)`;
  [viewEl, g.ghost, g.shade].forEach((n) => { n.style.transition = tr; });
  paint(g, done ? g.w : 0);
  setTimeout(async () => {
    try {
      // Neue Seite zeichnen, solange die alte noch rechts ausserhalb liegt und der Abzug alles zeigt
      if (done) { quiet = true; await goBack(); stack[stack.length - 1].snap = null; }
    } finally {
      resetSwipe(g);
      busy = false;
    }
  }, ms + 20);
}

function resetSwipe(g) {
  if (g.ghost) g.ghost.remove();
  ['transform', 'transition', 'position', 'zIndex', 'background', 'minHeight', 'boxShadow', 'willChange'].forEach((k) => { viewEl.style[k] = ''; });
}

// ---------- Zwischen den Hauptmenues wischen ----------
// Auf einem Hauptmenue schiebt der Finger die Seite zur Seite, und daneben kommt gleich das Nachbarmenue mit herein, in der
// Reihenfolge der Tableiste. Es ist kein Abzug, sondern schon die echte Seite, und beim Loslassen wird sie zur gezeigten
// (adopt). Die Linse der Leiste geht mit, und die Faultiere schwingen (sloth-motion.js).
//
// Damit nichts ruckelt, wird waehrend der Bewegung nichts gezeichnet: Die anderen Hauptmenues entstehen schon vorher, eines nach
// dem anderen, sobald die Seite ruhig steht (preparePages), und liegen fertig neben dem Bild (pages, data-peek). Auch die
// verlassene Seite bleibt dort liegen. Jede andere Navigation und jede Aenderung der Daten raeumt sie weg, danach entstehen sie
// neu. Was eine Seite nur einmal zeigt (views/home.js), wartet auf ihr Ereignis „shown“.
// Der Finger darf eine Seite, die noch ausgleitet, sofort wieder greifen (catchTabs), so geht es zuegig durch mehrere Menues.
//
// Was selbst zur Seite gewischt wird, geht vor (KEEP, may): Umschalter, Regler, Diagramme, der Kalender, solange es dort noch Monate gibt,
// und in Listen das Loeschen nach links.
const KEEP = '.seg, .ts-bars, .chips-scroll, .chart, .plan-week, .sorting, #backup-banner, input, textarea, select, canvas';
const PARKED = 'translate3d(200vw,0,0)'; // weit genug weg, dass der Sprung ins Bild kein Faultier schwingen laesst
const pages = new Map(); // hash -> { el, hash, route, visit, off, gone }
let settling = null;     // Ausgleiten nach dem Loslassen: { at(): Lage der Zielseite, end(): sofort zu Ende }
let prepTimer = null;
let touchedAt = 0;       // letzte Beruehrung oder letztes Scrollen

const tabsOn = () => stack.length === 1 && !!current && isRoot(current.hash);
const tabHrefs = () => [...document.querySelectorAll('#tabbar .tab')].map((a) => a.getAttribute('href'));
const tabAt = () => TAB_ORDER.indexOf(current.route.tab);
const covered = () => !!document.querySelector('.sheet-wrap, .lifted, .guide, .sorting, .splash');

/** Ein Hauptmenue neben dem Bild zeichnen */
function makePage(hash) {
  const m = match(pathOf(hash));
  if (!m) return null;
  const el = document.createElement('main');
  el.className = 'view';
  const p = { el, hash, route: m.route, visit: { id: ++visits, back: false }, off: null, gone: false };
  layAside(el);
  viewEl.after(el);
  pages.set(hash, p);
  const was = visit;
  visit = p.visit; // Diagramme zeichnen sich je Seitenaufruf einmal
  try {
    Promise.resolve(m.route.view.render(el, m.params, { isBack: false })).then((off) => { if (typeof off === 'function') { if (p.gone) off(); else p.off = off; } }, console.error);
  } catch (e) { console.error(e); }
  visit = was;
  return p;
}
function layAside(el) {
  el.dataset.peek = ''; // liegt daneben, ihr Scrollstand ist 0 (views/exercises.js)
  el.inert = true;
  Object.assign(el.style, { position: 'fixed', inset: '0', overflow: 'hidden', willChange: 'transform', transition: '', transform: PARKED });
}
function dropPages() {
  clearTimeout(prepTimer);
  pages.forEach((p) => { p.gone = true; try { if (p.off) p.off(); } catch (e) { console.error(e); } p.el.remove(); });
  pages.clear();
}
/** Die anderen Hauptmenues nacheinander zeichnen, das naechste zuerst, und nur, solange niemand etwas tut */
function preparePages(ms = 450) {
  clearTimeout(prepTimer);
  if (!tabsOn()) return;
  prepTimer = setTimeout(() => {
    if (!tabsOn() || document.hidden) return;
    if (gesture || busy || moving || covered() || performance.now() - touchedAt < 350) { preparePages(400); return; }
    const i = tabAt(), hrefs = tabHrefs();
    const next = hrefs.map((h, j) => [h, Math.abs(j - i)]).filter(([h, far]) => far && !pages.has(h)).sort((a, b) => a[1] - b[1])[0];
    if (!next) return;
    makePage(next[0]);
    preparePages(160);
  }, ms);
}

function tabsStart(x, y, kind, target) {
  if (busy || !tabsOn() || !(target instanceof Element) || !viewEl.contains(target) || target.closest(KEEP)) return null;
  if (covered() || document.querySelector('.sw-on') || (document.activeElement && document.activeElement.matches('input, textarea'))) return null;
  const i = tabAt();
  if (i < 0) return null;
  // Schluessel wie die Richtung: 1 = naechstes Menue (Finger nach links), -1 = voriges
  const may = { 1: !target.closest('.sw-row'), '-1': true };
  const cal = target.closest('#cal');
  if (cal) [1, -1].forEach((d) => { if (cal.querySelector(`[data-cal="${-d}"]:not([disabled])`)) may[d] = false; });
  return { tabs: true, kind, x0: x, y0: y, x, t: performance.now(), v: 0, on: false, base: 0, i, hrefs: tabHrefs(), may, near: {} };
}
/** Der Finger greift eine Seite, die noch ausgleitet: Sie haelt an und folgt ihm von dort aus */
function catchTabs(x, y, kind) {
  const at = settling.at();
  settling.end();
  if (Math.abs(at) < 3 || !tabsOn()) return null;
  const g = { tabs: true, kind, x0: x, y0: y, x, t: performance.now(), v: 0, base: at, held: true, i: tabAt(), hrefs: tabHrefs(), may: { 1: true, '-1': true }, near: {} };
  engageTabs(g, at < 0 ? 1 : -1);
  moveTabs(g, x);
  return g;
}

/** Nachbarmenue in Richtung d, an die gezeigte Seite gelegt; null = dort ist keines */
function pageAt(g, d) {
  if (d in g.near) return g.near[d];
  const hash = g.may[d] && g.hrefs[g.i + d];
  const p = hash ? pages.get(hash) || makePage(hash) : null;
  if (p) p.el.style.transform = `translate3d(${d * g.w}px,0,0)`;
  return (g.near[d] = p);
}
function engageTabs(g, d) {
  g.on = true;
  g.w = window.innerWidth;
  g.first = d;
  clearTimeout(prepTimer);
  document.body.classList.add('tabs-moving');
  viewEl.style.willChange = 'transform';
  pageAt(g, d);
}
/** Alles liegt wieder: die gezeigte Seite in der Mitte, die anderen daneben */
function restTabs() {
  ['transform', 'transition', 'willChange'].forEach((k) => { viewEl.style[k] = ''; });
  pages.forEach((p) => { p.el.style.transition = ''; p.el.style.transform = PARKED; });
  document.body.classList.remove('tabs-moving');
  lensAt(null);
}

function tabsMove(g, x, y, e) {
  if (!g.on) {
    const dx = x - g.x0, dy = y - g.y0, d = dx < 0 ? 1 : -1;
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { gesture = null; return; } // Scrollen
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    if (!g.may[d] || busy || !tabsOn() || covered()) { gesture = null; return; }
    g.x0 = g.x = x; // von hier an ohne Sprung
    engageTabs(g, d);
  }
  if (e.cancelable) e.preventDefault();
  const now = performance.now(), dt = now - g.t;
  if (dt > 0) g.v = 0.6 * ((x - g.x) / dt) + 0.4 * g.v;
  g.x = x; g.t = now;
  if (Math.abs(x - g.x0) > 6) g.held = false;
  moveTabs(g, x);
}
function moveTabs(g, x) {
  const way = g.base + x - g.x0, d = way === 0 ? g.first : way < 0 ? 1 : -1;
  tabsPaint(g, pageAt(g, d) ? Math.max(-g.w, Math.min(g.w, way)) : 46 * Math.tanh(way / 150)); // am Ende nur gebremst
  swaySloths();
}
function tabsPaint(g, dx) {
  viewEl.style.transform = `translate3d(${dx}px,0,0)`;
  [1, -1].forEach((d) => { if (g.near[d]) g.near[d].el.style.transform = `translate3d(${dx + d * g.w}px,0,0)`; });
  g.dx = dx;
  if (!g.free) lensAt(Math.max(0, Math.min(g.hrefs.length - 1, g.i - dx / g.w)));
}
function tabsEnd(g, cancel) {
  const d = g.dx < 0 ? 1 : -1, p = g.near[d], v = performance.now() - g.t > 80 ? 0 : -g.v * d; // v > 0: noch auf dem Weg dorthin
  const done = !cancel && !!p && (v > 0.35 || (Math.abs(g.dx) > g.w * (g.base ? 0.5 : 0.33) && v > -0.2));
  const left = Math.max(1, done ? g.w - Math.abs(g.dx) : Math.abs(g.dx)), speed = Math.max(0, done ? v : -v);
  // Die Seite laeuft mit dem Tempo des Fingers weiter und bremst dann: Die Kurve beginnt so steil, wie er zuletzt war
  const ms = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.round(Math.max(230, Math.min(400, 1.5 * left / Math.max(0.9, speed))));
  const steep = Math.max(1.2, Math.min(4, speed * ms / left));
  busy = true;
  g.free = true; // ab hier gleitet die Linse selbst
  if (done) setActiveTab(p.route.tab);
  lensAt(null);
  const goal = done ? p.el : viewEl;
  [viewEl, ...Object.values(g.near).filter(Boolean).map((x) => x.el)].forEach((n) => { n.style.transition = `transform ${ms}ms cubic-bezier(.22,${(0.22 * steep).toFixed(3)},.3,1)`; });
  tabsPaint(g, done ? -d * g.w : 0);
  swaySloths(ms);
  const s = {
    at: () => new DOMMatrixReadOnly(getComputedStyle(goal).transform).m41,
    end: () => {
      if (settling !== s) return;
      settling = null;
      clearTimeout(timer);
      busy = false;
      if (done) adopt(p); else { restTabs(); preparePages(); }
    },
  };
  settling = s;
  const timer = setTimeout(s.end, ms + 20);
}
/** Das Nachbarmenue ist jetzt die gezeigte Seite, wie nach einem Tipp auf seinen Tab; die verlassene bleibt daneben liegen */
function adopt(p) {
  const old = { ...current, el: viewEl, gone: false };
  const { id } = old.el;
  old.el.removeAttribute('id');
  pages.delete(p.hash);
  pages.set(old.hash, old);
  viewEl = p.el;
  viewEl.id = id;
  delete viewEl.dataset.peek;
  viewEl.inert = false;
  ['position', 'inset', 'overflow'].forEach((k) => { viewEl.style[k] = ''; });
  visit = p.visit;
  current = p;
  layAside(old.el);
  restTabs();
  stack = [entry(p.hash)];
  lastPath = pathOf(p.hash);
  history.replaceState(null, '', p.hash);
  save();
  window.scrollTo(0, 0);
  growTabbar();
  viewEl.dispatchEvent(new Event('shown'));
  preparePages(900); // die Faultiere wackeln noch
}

function initTabs() {
  const touched = () => { touchedAt = performance.now(); };
  ['touchstart', 'touchend', 'mousedown', 'scroll'].forEach((t) => window.addEventListener(t, touched, { passive: true, capture: true }));
  // Neue Daten: Die gezeigte Seite zeichnet sich gleich neu, die daneben erst wieder, wenn Ruhe ist
  db.subscribe(() => { if (pages.size && !busy && !(gesture && gesture.on)) { dropPages(); preparePages(); } });
  // Im Hintergrund brauchen sie nur Speicher, und danach koennte es ein anderer Tag sein
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (!busy && !gesture) dropPages(); } else preparePages();
  });
}

function initSwipe() {
  // Touch: touchmove nicht passiv, sonst kann iOS das Scrollen nicht stoppen
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) { if (gesture) swipeEnd(true); return; }
    swipeStart(e.touches[0].clientX, e.touches[0].clientY, 'touch', e.target);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (gesture && gesture.kind === 'touch') swipeMove(e.touches[0].clientX, e.touches[0].clientY, e);
  }, { passive: false });
  document.addEventListener('touchend', () => { if (gesture && gesture.kind === 'touch') swipeEnd(); });
  document.addEventListener('touchcancel', () => { if (gesture && gesture.kind === 'touch') swipeEnd(true); });
  // Maus (Computer)
  document.addEventListener('mousedown', (e) => { if (e.button === 0) swipeStart(e.clientX, e.clientY, 'mouse', e.target); });
  document.addEventListener('mousemove', (e) => { if (gesture && gesture.kind === 'mouse') swipeMove(e.clientX, e.clientY, e); });
  document.addEventListener('mouseup', () => { if (gesture && gesture.kind === 'mouse') swipeEnd(); });
  // Nach einem Wischen mit der Maus keinen Klick ausloesen
  document.addEventListener('click', (e) => { if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopPropagation(); } }, true);
}
