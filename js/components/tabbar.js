// Tab-Leiste unten: Start, Verlauf, Statistik, Uebungen (schwebendes Glas mit Linse unter dem aktiven Tab)
//
// Wie die Segment-Umschalter (seg.js): Drueckt man auf den aktiven Tab, wachsen Tab und Linse, solange
// man drueckt. Zieht man dabei zur Seite, folgt die Linse dem Finger; beim Loslassen rastet sie im
// naechsten Tab ein und oeffnet ihn. Wechselt der Tab, dehnt sich die Linse unterwegs wie ein Tropfen
// (app.css, lens-stretch). Die Beruehrung auf dem aktiven Tab gehoert der Leiste: Das Zurueckwischen
// vom Rand (router.js) beginnt dort nicht.
//
// Ein Doppeltipp auf „Uebungen“ oeffnet von jeder Seite aus die Uebungssuche (bindDoubleTap).
//
// Drueckt man auf einen Knopf der Leiste, wachsen Leiste und Play-Knopf gemeinsam ein Stueck, solange man drueckt (bindBig,
// body.tabbar-big in app.css).
//
// Scrollt man nach unten, wird die Leiste samt Play-Knopf klein und verliert ihre Beschriftung; nach oben gescrollt
// oder beruehrt ist sie wieder gross (bindShrink, body.tabbar-small in app.css).
//
// Der Play-Knopf fuehrt mit einem Tipp zur Auswahl. Haelt man ihn gedrueckt (ein Ring laeuft um), startet sofort das
// Workout, das laut Wochenplan heute dran ist; steht heute nichts an, geht es zur Auswahl.

import { $t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';
import { navigate, zoomNext, finishMove } from '../router.js';
import { todayPlan } from '../lib/plan.js';
import { startWorkout } from '../lib/workout.js';
import { toast } from '../lib/dom.js';
import { trial } from '../lib/trial.js';
import { setPlanPart } from '../lib/plan-area.js';

export const TABS = [
  { id: 'start', label: $t('Start##Tab'), href: '#/start', icon: 'grid' },
  { id: 'verlauf', label: $t('Verlauf'), href: '#/verlauf', icon: 'calendar' },
  { id: 'statistik', label: $t('Statistik'), href: '#/statistik', icon: 'chart' },
  { id: 'uebungen', label: $t('Übungen'), href: '#/uebungen', icon: 'dumbbell' },
];

const MIN_PRESS = 160; // so lange bleibt der Tab mindestens gross, auch bei einem schnellen Tipp
const DRAG = 6;        // ab so vielen px zur Seite folgt die Linse dem Finger
const DOUBLE_MS = 450; // zwei Tipps in dieser Zeit sind ein Doppeltipp
const HOLD_MS = 520;   // so lange haelt man den Play-Knopf bis zum Sofortstart
const SHRINK = 24;     // so viele px nach unten gescrollt: Leiste klein
const GROW = 14;       // so viele px nach oben: wieder gross
const stretch = (v) => 12 * Math.tanh(v / 30); // ueber die Enden hinaus nur gebremst

// ---------- Klein beim Scrollen ----------
let turn = 0;       // Scrollstand, von dem aus gezaehlt wird: gross der hoechste, klein der tiefste Punkt seit dem Wechsel
let byHand = false; // seit dem Zeichnen der Seite selbst gescrollt? Spruenge der App verkleinern die Leiste nicht
let aimed = null;   // Tab oder Play-Knopf, den die Beruehrung der kleinen Leiste traf

const isSmall = () => document.body.classList.contains('tabbar-small');
/** Scrollstand ohne das Nachfedern von iOS an beiden Enden, das sonst wie Scrollen in die Gegenrichtung aussieht */
const scrollPos = () => Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
function setSmall(small) {
  turn = scrollPos();
  document.body.classList.toggle('tabbar-small', small);
}
/** Neue Seite: Die Leiste ist gross, bis man selbst nach unten scrollt */
export function growTabbar() { byHand = false; setSmall(false); }

function bindShrink(nav, play) {
  const hand = () => { byHand = true; };
  ['touchmove', 'wheel', 'keydown'].forEach((t) => window.addEventListener(t, hand, { passive: true }));
  window.addEventListener('scroll', () => {
    const y = scrollPos();
    if (isSmall()) {
      turn = Math.max(turn, y);
      if (turn - y > GROW || y <= 0) setSmall(false);
    } else {
      turn = Math.min(turn, y);
      if (byHand && y - turn > SHRINK && !document.querySelector('.guide')) setSmall(true);
    }
  }, { passive: true });

  // Beruehrt waechst sie sofort. Dabei wandern die Tabs unter dem Finger weg, darum gilt der, den er getroffen hat
  let x0 = 0, y0 = 0;
  window.addEventListener('pointerdown', (e) => {
    aimed = null;
    if (!isSmall() || !(nav.contains(e.target) || play.contains(e.target))) return;
    aimed = e.target.closest('.tab, .tab-play');
    x0 = e.clientX; y0 = e.clientY;
    setSmall(false);
  }, true);
  window.addEventListener('pointermove', (e) => { if (aimed && Math.hypot(e.clientX - x0, e.clientY - y0) > 14) aimed = null; });
  document.addEventListener('click', (e) => {
    const a = aimed;
    if (!e.isTrusted || !a) return;
    aimed = null;
    if (e.defaultPrevented || a.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    a.click();
  }, true);
  [nav, play].forEach((n) => n.addEventListener('focusin', () => { if (isSmall()) setSmall(false); }));
}

// ---------- Gross beim Druecken ----------
function bindBig(nav, play) {
  let at = 0, timer = null;
  const big = (is) => document.body.classList.toggle('tabbar-big', is);
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !e.isPrimary || !(nav.contains(e.target) || play.contains(e.target)) || document.querySelector('.guide')) return;
    clearTimeout(timer);
    at = performance.now();
    big(true);
  }, true);
  const up = () => {
    if (!at) return;
    timer = setTimeout(() => big(false), Math.max(0, MIN_PRESS - (performance.now() - at)));
    at = 0;
  };
  ['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, up, true));
}

/** Play-Knopf gehalten: das heutige Workout, ein laufendes geht vor */
function startToday() {
  if (db.activeSession()) { navigate('#/workout'); return; }
  const { open, items } = todayPlan();
  zoomNext('workout-auswahl'); // die Seite geht aus dem Knopf auf
  if (open) { startWorkout(open); return; }
  navigate('#/workout-auswahl');
  toast(items.length ? $t('Für heute ist schon alles erledigt') : $t('Heute steht kein Workout im Plan'));
}

function bindPlay(btn) {
  let hold = null; // { pid, x, y, timer }
  let until = 0;   // bis dahin loest das Loslassen nach dem Halten nichts mehr aus, auch nicht auf der neuen Seite
  const cancel = () => { if (hold) clearTimeout(hold.timer); hold = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', (e) => {
    until = 0;
    if (e.button > 0 || !e.isPrimary || document.querySelector('.guide')) return; // im Rundgang wird nur getippt
    hold = {
      pid: e.pointerId, x: e.clientX, y: e.clientY,
      timer: setTimeout(() => {
        cancel();
        until = Infinity;
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { /* egal */ }
        startToday();
      }, HOLD_MS),
    };
    btn.classList.add('holding');
  });
  window.addEventListener('pointermove', (e) => { if (hold && e.pointerId === hold.pid && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 14) cancel(); });
  const up = () => { cancel(); if (until) until = Date.now() + 400; };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  btn.addEventListener('touchend', (e) => { if (until && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || Date.now() > until) return;
    until = 0;
    e.preventDefault(); e.stopPropagation();
  }, true);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('dragstart', (e) => e.preventDefault());
}

const searchField = () => document.querySelector('#view .xd-head .search input');
/** Uebungssuche oeffnen, auch wenn ihre Seite noch gar nicht gezeichnet ist. iOS zeigt die Tastatur nur, wenn der Fokus
 *  im Tipp selbst gesetzt wird: Fehlt das Feld noch, nimmt ein unsichtbares ihn an und gibt ihn weiter. */
function openExerciseSearch() {
  const area = trial('plan');
  if (area) setPlanPart('uebungen');
  const at = area ? '#/plan' : '#/uebungen';
  if (location.hash !== at || !searchField()) navigate(at, { still: true });
  finishMove();
  const go = (inp) => { window.scrollTo(0, 0); inp.focus({ preventScroll: true }); inp.select(); };
  if (searchField()) { go(searchField()); return; }
  const stand = document.createElement('input');
  stand.className = 'focus-stand';
  stand.setAttribute('aria-hidden', 'true');
  document.body.append(stand);
  stand.focus({ preventScroll: true });
  const until = performance.now() + 1500;
  const wait = setInterval(() => {
    const inp = searchField();
    if (!inp && performance.now() < until) return;
    clearInterval(wait);
    if (inp) go(inp);
    stand.remove();
  }, 16);
}

/** Doppeltipp auf „Uebungen“. Der erste Tipp wechselt die Seite, und waehrend des Wechsels liegt sein Bild ueber der
 *  Leiste: Der zweite Tipp trifft dann nicht den Tab, sondern die Seite als Ganzes. Darum zaehlt hier, wo der Finger
 *  liegt, und die Zeit der Beruehrung selbst, nicht die ihrer Bearbeitung (das Zeichnen kann sie aufhalten). */
function bindDoubleTap(tab) {
  let last = -1e9, at = null, down = null, touched = -1e9;
  const hit = (e, x, y) => {
    if (document.querySelector('.guide, .sheet-wrap') || document.body.classList.contains('no-tabbar')) return false;
    // Auf der kleinen Leiste getroffen: Sie waechst schon, der Finger liegt vielleicht nicht mehr ueber dem Tab
    if (aimed === tab) return true;
    if (e.timeStamp - last <= DOUBLE_MS && Math.hypot(x - at.x, y - at.y) < 24 && (e.target === document.documentElement || tab.parentNode.contains(e.target))) return true;
    if (e.target !== document.documentElement && !tab.contains(e.target)) return false;
    const r = tab.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const tap = (e, x, y) => {
    if (!hit(e, x, y)) { last = -1e9; return; }
    if (e.timeStamp - last > DOUBLE_MS) { last = e.timeStamp; at = { x, y }; return; }
    last = -1e9;
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    openExerciseSearch();
  };
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; down = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; }, { capture: true, passive: true });
  document.addEventListener('touchend', (e) => {
    touched = e.timeStamp;
    const t = e.changedTouches[0];
    if (down && Math.hypot(t.clientX - down.x, t.clientY - down.y) < 14) tap(e, t.clientX, t.clientY);
    down = null;
  }, { capture: true, passive: false });
  // Mit der Maus; der Klick nach einer Beruehrung ist schon gezaehlt
  document.addEventListener('click', (e) => { if (e.timeStamp - touched > 800 && e.detail) tap(e, e.clientX, e.clientY); }, true);
}

export function renderTabbar(nav) {
  nav.style.setProperty('--tab-n', TABS.length);
  nav.innerHTML = TABS.map((t) =>
    `<a class="tab" href="${t.href}" data-tab="${t.id}" aria-label="${t.label}">${icon(t.icon)}<span>${t.label}</span></a>`).join('');
  // Test-Design „Glut“: runder Play-Knopf mittig am oberen Rand der Leiste, die dort rund ausgespart ist (CSS
  // blendet ihn sonst aus). Er liegt neben der Leiste, nicht in ihr: Sonst schnitte die Maske der Aussparung ihn
  // mit ab. Er fuehrt zur Auswahl, in der das heutige Workout oben steht; laeuft schon eines, direkt dorthin.
  nav.insertAdjacentHTML('afterend', `<a class="tab-play" href="#/workout-auswahl" data-zoom="workout-auswahl" aria-label="${$t('Workout starten')}">${icon('play')}<svg class="tp-ring" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="34" pathLength="1"/></svg></a>`);
  applyTabs();
  bindPlay(nav.nextElementSibling);
  nav.nextElementSibling.addEventListener('click', (e) => {
    if (!db.activeSession()) return;
    e.preventDefault(); e.stopPropagation();
    navigate('#/workout');
  });
  bindShrink(nav, nav.nextElementSibling);
  bindBig(nav, nav.nextElementSibling);
  const tabs = [...nav.querySelectorAll('.tab')];
  bindDoubleTap(tabs[TABS.findIndex((t) => t.id === 'uebungen')]);
  nav.addEventListener('click', (e) => {
    const a = e.target.closest('.tab');
    if (!a) return;
    // Erneutes Tippen auf den aktiven Tab: nach oben scrollen
    if (location.hash === a.getAttribute('href')) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  let drag = null; // { pid, x0, y0, i, w, kx, x, on, at, a }
  let releaseTimer = null;
  // Im Test-Design „Glut“ liegt zwischen den beiden Tab-Paaren eine Luecke fuer den Play-Knopf (--tab-gap)
  const gap = () => parseFloat(getComputedStyle(nav).getPropertyValue('--tab-gap')) || 0;
  const lensW = () => (nav.clientWidth - 10 - gap()) / TABS.length; // 5 px Innenabstand links und rechts
  const pos = (i, w) => i * w + (i >= TABS.length / 2 ? gap() : 0);
  const nearest = (x, w) => TABS.reduce((b, t, i) => (Math.abs(pos(i, w) - x) < Math.abs(pos(b, w) - x) ? i : b), 0);

  const clearOver = () => tabs.forEach((t) => t.classList.remove('over'));
  const release = (at) => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      nav.classList.remove('pressing');
      tabs.forEach((t) => t.classList.remove('pressing'));
    }, Math.max(0, MIN_PRESS - (performance.now() - at)));
  };

  nav.addEventListener('pointerdown', (e) => {
    const a = e.target.closest('.tab');
    if (!a || !a.classList.contains('on') || e.button > 0 || drag || !e.isPrimary) return;
    clearTimeout(releaseTimer);
    const i = tabs.indexOf(a);
    const w = lensW();
    drag = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, i, w, kx: pos(i, w), x: pos(i, w), on: false, at: performance.now(), a };
    nav.classList.add('pressing');
    a.classList.add('pressing');
  });

  nav.addEventListener('pointermove', (e) => {
    const d = drag;
    if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.on) {
      if (Math.abs(dx) < DRAG || Math.abs(dx) < Math.abs(dy)) return;
      d.on = true;
      nav.classList.add('dragging');
      try { nav.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    }
    const max = pos(TABS.length - 1, d.w);
    let x = d.kx + dx;
    if (x < 0) x = -stretch(-x);
    else if (x > max) x = max + stretch(x - max);
    d.x = x;
    nav.style.setProperty('--lens-x', `${x}px`);
    const over = nearest(x, d.w);
    tabs.forEach((t, j) => t.classList.toggle('over', j === over));
  });

  const end = (e, cancel) => {
    const d = drag;
    if (!d || e.pointerId !== d.pid) return;
    drag = null;
    if (!d.on) { release(d.at); return; }
    const j = cancel ? d.i : nearest(d.x, d.w);
    // Erst das Ziel setzen (noch beim Ziehen: ohne Tropfen-Dehnung), dann gleitet die Linse von der
    // losgelassenen Stelle dorthin (Uebergang in app.css)
    if (j !== d.i) setActiveTab(TABS[j].id);
    nav.classList.remove('dragging');
    clearOver();
    release(0);
    if (j !== d.i) tabs[j].click(); // oeffnet den Tab ueber den Router
    // Der echte Klick nach dem Loslassen soll nichts mehr ausloesen
    const stop = (ev) => { if (ev.isTrusted && nav.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } };
    document.addEventListener('click', stop, true);
    setTimeout(() => document.removeEventListener('click', stop, true), 400);
  };
  nav.addEventListener('pointerup', (e) => end(e, false));
  nav.addEventListener('pointercancel', (e) => end(e, true));
  nav.addEventListener('pointerleave', (e) => { if (drag && !drag.on && e.pointerId === drag.pid) { const d = drag; drag = null; release(d.at); } });

  // Beruehrung auf dem aktiven Tab nicht ans Zurueckwischen weitergeben; beim Ziehen nicht scrollen
  const claim = (e) => { if (e.target.closest && e.target.closest('.tab.on')) e.stopPropagation(); };
  document.addEventListener('touchstart', claim, { capture: true, passive: true });
  document.addEventListener('mousedown', claim, true);
  document.addEventListener('touchmove', (e) => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
}

/** Wischen zwischen den Hauptmenues (router.js): Die Linse steht bei k (1,5 = zwischen dem zweiten und dritten Tab); null = losgelassen,
 *  dann gleitet sie unter den aktiven Tab */
let track = null; // { tabs, at: Lage je Tab }
export function lensAt(k) {
  const bar = document.getElementById('tabbar');
  if (k == null) {
    if (!track) return;
    track.tabs.forEach((t) => t.classList.remove('over'));
    bar.classList.remove('swiping');
    track = null;
    return;
  }
  if (!track) {
    const gap = parseFloat(getComputedStyle(bar).getPropertyValue('--tab-gap')) || 0, w = (bar.clientWidth - 10 - gap) / TABS.length;
    track = { tabs: [...bar.querySelectorAll('.tab')], at: TABS.map((t, i) => i * w + (i >= TABS.length / 2 ? gap : 0)) };
    bar.classList.add('swiping');
  }
  const i = Math.min(track.at.length - 2, Math.floor(k)), over = Math.round(k);
  bar.style.setProperty('--lens-x', `${(track.at[i] + (track.at[i + 1] - track.at[i]) * (k - i)).toFixed(1)}px`);
  track.tabs.forEach((t, j) => t.classList.toggle('over', j === over));
}

/** Vierter Tab: „Uebungen“ oder, in Erprobung, der Bereich „Plan“ */
export function applyTabs() {
  const a = document.querySelector('.tab[data-tab="uebungen"]'), area = trial('plan');
  if (a.getAttribute('href') === (area ? '#/plan' : '#/uebungen') && a.querySelector('span')) return;
  const name = area ? $t('Plan##Bereich') : $t('Übungen');
  a.setAttribute('href', area ? '#/plan' : '#/uebungen');
  a.setAttribute('aria-label', name);
  a.innerHTML = `${icon(area ? 'list' : 'dumbbell')}<span>${name}</span>`;
}

export function setActiveTab(id) {
  document.querySelectorAll('.tab').forEach((t) => {
    const on = t.dataset.tab === id;
    t.classList.toggle('on', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  // Glas-Linse unter den aktiven Tab schieben; beim ersten Mal ohne Gleiten
  const bar = document.querySelector('.tabbar');
  const i = TABS.findIndex((t) => t.id === id);
  if (!bar) return;
  bar.classList.toggle('has-active', i >= 0);
  // Wechselt der Tab, dehnt sich die Linse unterwegs wie ein Tropfen (app.css, lens-stretch).
  // Nicht nach dem Ziehen: Dort hat der Finger die Linse schon bewegt.
  const prev = bar.style.getPropertyValue('--tab-i');
  if (i >= 0 && prev !== '' && +prev !== i && bar.classList.contains('ready') && !bar.classList.contains('dragging') && !track) {
    bar.classList.remove('moving');
    void bar.offsetWidth; // Animation neu starten
    bar.classList.add('moving');
    clearTimeout(bar._mv);
    bar._mv = setTimeout(() => bar.classList.remove('moving'), 600);
  }
  if (i >= 0) { bar.style.setProperty('--tab-i', i); bar.style.setProperty('--tab-past', i >= TABS.length / 2 ? 1 : 0); }
  if (!bar.classList.contains('ready')) requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('ready')));
}
