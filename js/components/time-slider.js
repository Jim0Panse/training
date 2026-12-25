// Schieberegler fuer eine Dauer in Minuten (Einrichtung, „Wie lange soll ein Workout dauern?“): ein Strich je fuenf
// Minuten, links vom Wert leuchten sie, und unter dem Finger hebt sich eine Welle. Die Zahl darueber rollt mit.
// Ziehen und Tippen geht auf der ganzen Flaeche, mit der Tastatur per Pfeil, Bild auf/ab, Pos1 und Ende.
//
// timeSliderHTML(v) liefert das Bild, bindTimeSlider(root, set) haengt die Bedienung einmal an die Seite.

import { $t } from '../lib/i18n.js';
import { rollTo } from '../lib/roll.js';
import { clamp } from '../lib/dom.js';
import { PLAN_RANGE } from '../data/plans.js';

const [MIN, MAX] = PLAN_RANGE;
const STEP = 5;
const N = (MAX - MIN) / STEP + 1;

/** Hoehe eines Strichs in Prozent: Welle um den Wert, sonst flach */
const height = (i, at) => 30 + 70 * Math.exp(-(((i - at) / 2.6) ** 2));
const label = (v) => $t`${v} Minuten`;
/** Ein Satz dazu, was sich in der Zeit ausgeht */
const textOf = (v) => (v < 40 ? $t('Kurz und knackig: ein paar große Übungen, mehr nicht.')
  : v < 60 ? $t('Nur das Wichtigste, gut für volle Tage')
    : v < 75 ? $t('Für die meisten genau richtig')
      : v < 90 ? $t('Mehr Übungen und Sätze für einzelne Muskeln')
        : v < 120 ? $t('Viel Umfang, sinnvoll vor allem bei wenigen Tagen')
          : v < 150 ? $t('Für Geübte mit ein bis drei Workouts pro Woche')
            : $t('Viel Zeit mit langen Pausen. Mehr Übungen kommen kaum noch dazu.'));

export function timeSliderHTML(v) {
  const at = (v - MIN) / STEP;
  return `<div class="card ts">
      <div class="ts-num" aria-hidden="true"><span data-roll="ts">${v}</span><small>min</small></div>
      <div class="ts-bars" role="slider" tabindex="0" aria-label="${$t('Dauer eines Workouts')}" aria-valuemin="${MIN}" aria-valuemax="${MAX}" aria-valuenow="${v}" aria-valuetext="${label(v)}">
        ${Array.from({ length: N }, (_, i) => `<i class="${i <= at ? 'on' : ''}" style="--h:${height(i, at).toFixed(1)}%;--g:${(i / (N - 1) * 100).toFixed(0)}%"></i>`).join('')}</div>
      <div class="ts-ends" aria-hidden="true"><span>${MIN}</span><span>${MAX}</span></div>
      <p class="ts-text" aria-live="polite">${textOf(v)}</p>
    </div>`;
}

export function bindTimeSlider(root, set) {
  let drag = null;
  const bars = () => root.querySelector('.ts-bars');
  const show = (box, v) => {
    if (Number(box.getAttribute('aria-valuenow')) === v) return;
    const at = (v - MIN) / STEP;
    [...box.children].forEach((b, i) => { b.classList.toggle('on', i <= at); b.style.setProperty('--h', `${height(i, at).toFixed(1)}%`); });
    box.setAttribute('aria-valuenow', v);
    box.setAttribute('aria-valuetext', label(v));
    const card = box.closest('.ts'), num = card.querySelector('[data-roll]');
    rollTo(num, String(v), num.querySelector('.sr-only')?.textContent ?? num.textContent);
    const p = card.querySelector('.ts-text'), text = textOf(v);
    if (p.textContent !== text) p.textContent = text;
    set(v);
  };
  const at = (box, x) => {
    const r = box.getBoundingClientRect(), w = r.width / N;
    return clamp(Math.round((x - r.left - w / 2) / w), 0, N - 1) * STEP + MIN;
  };
  const down = (e) => {
    const box = e.target.closest('.ts-bars');
    if (!box || e.button > 0) return;
    drag = e.pointerId;
    try { box.setPointerCapture(drag); } catch (err) { /* geht auch ohne */ }
    box.classList.add('drag');
    show(box, at(box, e.clientX));
  };
  const move = (e) => { const box = bars(); if (box && e.pointerId === drag) show(box, at(box, e.clientX)); };
  const up = (e) => { if (e.pointerId !== drag) return; drag = null; const box = bars(); if (box) box.classList.remove('drag'); };
  const key = (e) => {
    const box = e.target.closest('.ts-bars');
    if (!box) return;
    const v = Number(box.getAttribute('aria-valuenow'));
    const to = { ArrowRight: v + STEP, ArrowUp: v + STEP, ArrowLeft: v - STEP, ArrowDown: v - STEP, PageUp: v + 30, PageDown: v - 30, Home: MIN, End: MAX }[e.key];
    if (to == null) return;
    e.preventDefault();
    show(box, clamp(to, MIN, MAX));
  };
  const list = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key]];
  list.forEach(([t, f]) => root.addEventListener(t, f));
  return () => list.forEach(([t, f]) => root.removeEventListener(t, f));
}
