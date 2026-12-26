// Leiste „Rückgängig“: erscheint nach jedem Loeschen fuer einige Sekunden unten auf dem Bildschirm.
// Sie gehoert zu keiner Ansicht und bleibt darum ueber Seitenwechsel und Sheets hinweg stehen.
// Das naechste Loeschen ersetzt sie: Zurueckholen laesst sich immer nur das letzte.
// Stoert sie, wischt man sie nach unten weg; das Geloeschte bleibt dann geloescht.

import { $t } from '../lib/i18n.js';
import { el, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const SHOW_MS = 7000;
const DRAG = 6;      // ab so vielen px ist es ein Wischen, kein Tippen
const AWAY = 26;     // so weit nach unten gezogen verschwindet sie beim Loslassen
const FLICK = 0.35;  // oder so schnell (px/ms)
let current = null;

/** Nach unten wegwischen: Die Leiste folgt dem Finger, nach oben gibt sie nur gebremst nach. */
function swipeAway(bar, { hold, resume, away }) {
  let g = null; // { pid, y0, x0, y, t, v, on }
  let swallow = false;
  bar.addEventListener('pointerdown', (e) => {
    if (g || e.button > 0) return;
    swallow = false;
    g = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, y: 0, t: performance.now(), v: 0, on: false };
    hold();
  });
  bar.addEventListener('pointermove', (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const dy = e.clientY - g.y0;
    if (!g.on) {
      if (Math.abs(dy) < DRAG || Math.abs(dy) < Math.abs(e.clientX - g.x0)) return;
      g.on = true;
      bar.classList.add('dragging');
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    }
    const y = dy > 0 ? dy : 12 * Math.tanh(dy / 40);
    const now = performance.now(), dt = now - g.t;
    if (dt > 0) g.v = 0.6 * ((y - g.y) / dt) + 0.4 * g.v;
    g.t = now;
    g.y = y;
    bar.style.transform = `translateY(${y}px)`;
    bar.style.opacity = String(Math.max(0.35, 1 - Math.max(0, y) / 130));
  });
  const end = (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const s = g;
    g = null;
    if (!s.on) { resume(); return; }
    swallow = true; // dieses Loslassen ist kein Tipp auf „Rueckgaengig“
    setTimeout(() => { swallow = false; }, 60);
    bar.classList.remove('dragging');
    const v = performance.now() - s.t > 80 ? 0 : s.v; // vor dem Loslassen stehen geblieben
    if (e.type === 'pointerup' && (s.y > AWAY || (v > FLICK && s.y > DRAG))) {
      bar.style.transform = `translateY(${Math.round(Math.max(s.y + 60, 110))}px)`;
      bar.style.opacity = '0';
      away();
    } else {
      bar.style.transform = '';
      bar.style.opacity = '';
      resume();
    }
  };
  bar.addEventListener('pointerup', end);
  bar.addEventListener('pointercancel', end);
  bar.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
}

/**
 * undoBar(text, undo) -> { close() }
 * text: was geloescht wurde („Satz 2 gelöscht“).
 * undo: stellt es wieder her (darf async sein); false = ging nicht mehr, hat sich selbst gemeldet.
 * done: Meldung danach.
 * Gilt das Zurueckholen nur in einer Ansicht (Entwurf, laufendes Workout), ruft sie beim Verlassen close().
 */
export function undoBar(text, undo, { ms = SHOW_MS, done = $t('Wiederhergestellt') } = {}) {
  if (current) current.close();
  const bar = el(`<div class="undo-bar" role="status">
    <span class="undo-text">${esc(text)}</span>
    <button class="undo-btn" type="button">${icon('undo')}${$t('Rückgängig')}</button>
  </div>`);
  document.body.append(bar);
  void bar.offsetWidth; // Ausgangslage festhalten, damit sie hereingleitet
  bar.classList.add('show');

  let timer = null, closed = false;
  const api = {
    close() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      if (current === api) current = null;
      bar.classList.remove('show');
      setTimeout(() => bar.remove(), 300);
    },
  };
  const wait = () => { clearTimeout(timer); if (!closed) timer = setTimeout(api.close, ms); };
  wait();
  swipeAway(bar, { hold: () => clearTimeout(timer), resume: wait, away: api.close });
  bar.querySelector('.undo-btn').addEventListener('click', async () => {
    if (closed) return;
    api.close();
    const a = document.activeElement; // offene Eingabe erst abschliessen, die Ansicht zeichnet gleich neu
    if (a && a.matches && a.matches('input, textarea')) a.blur();
    try {
      if (await undo() !== false) toast(done);
    } catch (err) {
      console.error(err);
      toast($t('Wiederherstellen hat nicht geklappt'));
    }
  });
  current = api;
  return api;
}
