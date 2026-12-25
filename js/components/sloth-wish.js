// Gruesse des Faultiers: Es taucht kurz unten auf dem Bildschirm auf und wuenscht etwas Passendes.
// - Pause eingetragen (pause-sheet.js): „Gute Besserung!“, „Gute Erholung!“ oder „Viel Erfolg!“ bei Dienstreisen
// - Tag eines Spiels oder Turniers (Start, views/home.js): „Viel Erfolg heute!“, einmal je Termin und Tag
// Die Karte liegt ausserhalb der Ansichten, faengt keine Tipps ausser den eigenen ab und geht nach ein paar
// Sekunden, beim Antippen und beim Seitenwechsel.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from './sloth.js';
import { pressSloth, readySloth } from './sloth-motion.js';
import { el, esc } from '../lib/dom.js';
import { dateKey } from '../lib/format.js';
import { eventsOn, eventTitle } from '../lib/sport.js';
import { pauseOn } from '../lib/streak.js';

const SHOW_MS = 5200;
const WISHES = {
  krank: { pose: 'sit', wear: 'sick', title: $t('Gute Besserung!'), text: $t('Ruh dich aus. Deine Streak wartet so lange auf dich.') },
  urlaub: { pose: 'sit', wear: 'summer', title: $t('Gute Erholung!'), text: $t('Genieß die freie Zeit. Mit Abhängen kenne ich mich aus.') },
  reise: { pose: 'sit', wear: 'trip', title: $t('Viel Erfolg auf der Reise!'), text: $t('Komm gut an. Um deine Streak musst du dir keine Sorgen machen.') },
};
let current = null;

function show({ pose, wear = '', title, text }, note = '') {
  if (current) current();
  const box = el(`<div class="wish" role="status"><div class="wish-card">
      <span class="wish-sloth wish-${pose}" aria-hidden="true">${sloth(pose, { wear })}</span>
      <strong>${esc(title)}</strong><p>${esc(text)}</p>${note ? `<small>${esc(note)}</small>` : ''}</div></div>`);
  document.body.append(box);
  const s = box.querySelector('.sloth');
  s.removeAttribute('data-sloth'); // hier spricht schon die Karte
  s.removeAttribute('tabindex');
  if (pose === 'lift') { readySloth(s); setTimeout(() => pressSloth(s), 550); }
  if (pose === 'sit') setTimeout(() => s.classList.add('speaking'), 500); // richtet sich auf und laechelt
  box.getBoundingClientRect(); // Ausgangslage, damit es heraufkommt
  box.classList.add('show');
  let timer = 0;
  const close = () => {
    if (current !== close) return;
    current = null;
    clearTimeout(timer);
    window.removeEventListener('hashchange', close);
    box.classList.remove('show');
    setTimeout(() => box.remove(), 420);
  };
  current = close;
  timer = setTimeout(close, SHOW_MS);
  box.querySelector('.wish-card').addEventListener('click', close);
  window.addEventListener('hashchange', close);
}

/** Gruss zur Pause; why: 'krank' | 'urlaub' | 'reise', note: kleine Zeile darunter */
export function slothWish(why, note = '') { show(WISHES[why] || WISHES.urlaub, note); }

const SEEN = db.localKey('training-event-wish');
/** Heute ein Spiel oder Turnier, noch nicht vorbei und noch nicht gegruesst? Dann „Viel Erfolg“. -> true, wenn gezeigt */
export function wishForEvent(now = new Date()) {
  const key = dateKey(now);
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const pause = pauseOn(key);
  const ev = pause && pause.why === 'krank' ? null : eventsOn(key).find((e) => !e.end || e.end > hm || e.end < e.start);
  if (!ev || document.querySelector('.guide, .sheet, .splash')) return false;
  const id = `${key} ${ev.id}`;
  try {
    if (localStorage.getItem(SEEN) === id) return false;
    localStorage.setItem(SEEN, id);
  } catch (e) { return false; }
  show({ pose: 'lift', title: $t('Viel Erfolg heute!'), text: $t`${eventTitle(ev)} steht an. Ich drücke dir alle sechs Krallen.` });
  return true;
}
