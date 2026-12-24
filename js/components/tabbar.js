// Tab-Leiste unten: Start, Verlauf, Statistik, Uebungen (schwebendes Glas mit Linse unter dem aktiven Tab)
//
// Wie die Segment-Umschalter (seg.js): Drueckt man auf den aktiven Tab, wachsen Tab und Linse, solange
// man drueckt. Zieht man dabei zur Seite, folgt die Linse dem Finger; beim Loslassen rastet sie im
// naechsten Tab ein und oeffnet ihn. Wechselt der Tab, dehnt sich die Linse unterwegs wie ein Tropfen
// (app.css, lens-stretch). Die Beruehrung auf dem aktiven Tab gehoert der Leiste: Das Zurueckwischen
// vom Rand (router.js) beginnt dort nicht.

import { $t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';
import { navigate } from '../router.js';

export const TABS = [
  { id: 'start', label: $t('Start##Tab'), href: '#/start', icon: 'grid' },
  { id: 'verlauf', label: $t('Verlauf'), href: '#/verlauf', icon: 'calendar' },
  { id: 'statistik', label: $t('Statistik'), href: '#/statistik', icon: 'chart' },
  { id: 'uebungen', label: $t('Übungen'), href: '#/uebungen', icon: 'dumbbell' },
];

const MIN_PRESS = 160; // so lange bleibt der Tab mindestens gross, auch bei einem schnellen Tipp
const DRAG = 6;        // ab so vielen px zur Seite folgt die Linse dem Finger
const stretch = (v) => 12 * Math.tanh(v / 30); // ueber die Enden hinaus nur gebremst

export function renderTabbar(nav) {
  nav.style.setProperty('--tab-n', TABS.length);
  nav.innerHTML = TABS.map((t) =>
    `<a class="tab" href="${t.href}" data-tab="${t.id}" aria-label="${t.label}">${icon(t.icon)}<span>${t.label}</span></a>`).join('');
  // Test-Design „Glut“: runder Play-Knopf mittig am oberen Rand der Leiste, die dort rund ausgespart ist (CSS
  // blendet ihn sonst aus). Er liegt neben der Leiste, nicht in ihr: Sonst schnitte die Maske der Aussparung ihn
  // mit ab. Er fuehrt zur Auswahl, in der das heutige Workout oben steht; laeuft schon eines, direkt dorthin.
  nav.insertAdjacentHTML('afterend', `<a class="tab-play" href="#/workout-auswahl" data-zoom="workout-auswahl" aria-label="${$t('Workout starten')}">${icon('play')}</a>`);
  nav.nextElementSibling.addEventListener('click', (e) => {
    if (!db.activeSession()) return;
    e.preventDefault(); e.stopPropagation();
    navigate('#/workout');
  });
  const tabs = [...nav.querySelectorAll('.tab')];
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
  if (i >= 0 && prev !== '' && +prev !== i && bar.classList.contains('ready') && !bar.classList.contains('dragging')) {
    bar.classList.remove('moving');
    void bar.offsetWidth; // Animation neu starten
    bar.classList.add('moving');
    clearTimeout(bar._mv);
    bar._mv = setTimeout(() => bar.classList.remove('moving'), 600);
  }
  if (i >= 0) { bar.style.setProperty('--tab-i', i); bar.style.setProperty('--tab-past', i >= TABS.length / 2 ? 1 : 0); }
  if (!bar.classList.contains('ready')) requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('ready')));
}
