// Schieberegler: Workout-Laenge in der Einrichtung (MINUTES), Pausenzeit (REST) in den Einstellungen, dazu flach mit Name
// und Wert in einer Zeile (line) der Farbschein (GLOW) und die Lautstaerke des Pausensignals (VOLUME).
// Links vom Wert leuchten die Striche, und unter dem Finger hebt sich eine Welle. Die Zahl darueber rollt mit.
// Ziehen und Tippen geht auf der ganzen Flaeche, mit der Tastatur per Pfeil, Bild auf/ab, Pos1 und Ende. Beginnt der
// Finger auf den Strichen zu scrollen, bleibt der Wert, wie er ist.
//
// timeSliderHTML(v, o) liefert das Bild, bindTimeSlider(root, set, o) haengt die Bedienung einmal an die Seite.
// o: min, max, step (Schritt des Werts), bar (ein Strich steht fuer so viel), unit, name, label(v), text(v), cls ('card' = eigene Karte, 'sm' = klein in einer Karte,
// 'line' = flach), num(v) (Text statt der Zahl, z. B. eine Uhrzeit), mark ([Wert, Name]: Markierung unter den Strichen, ein Tipp darauf stellt den Wert ein). Stehen mehrere auf einer Seite, braucht jeder eine id.

import { $t } from '../lib/i18n.js';
import { rollOn } from '../lib/roll.js';
import { clamp } from '../lib/dom.js';
import { PLAN_RANGE } from '../data/plans.js';
import { PCT } from '../lib/format.js';
import { DEFAULT_GLOW } from '../lib/look.js';

export const MINUTES = {
  min: PLAN_RANGE[0], max: PLAN_RANGE[1], step: 5, bar: 5, unit: 'min', cls: 'card',
  name: $t('Dauer eines Workouts'),
  label: (v) => $t`${v} Minuten`,
  /** Ein Satz dazu, was sich in der Zeit ausgeht */
  text: (v) => (v < 40 ? $t('Kurz und knackig: ein paar große Übungen, mehr nicht.')
    : v < 60 ? $t('Nur das Wichtigste, gut für volle Tage')
      : v < 75 ? $t('Für die meisten genau richtig')
        : v < 90 ? $t('Mehr Übungen und Sätze für einzelne Muskeln')
          : v < 120 ? $t('Viel Umfang, sinnvoll vor allem bei wenigen Tagen')
            : v < 150 ? $t('Für Geübte mit ein bis drei Workouts pro Woche')
              : $t('Viel Zeit mit langen Pausen. Mehr Übungen kommen kaum noch dazu.')),
};
export const REST = {
  min: 0, max: 300, step: 5, bar: 10, unit: 's', cls: 'sm',
  name: $t('Pausenzeit'),
  label: (v) => (v ? $t`${v} Sekunden` : $t('Ohne Ton')),
  text: (v) => (!v ? $t('Ohne Ton. Die Stoppuhr zählt trotzdem.')
    : v < 45 ? $t('Kurz, für Zirkel und Ausdauer')
      : v < 90 ? $t('Gut für leichte Übungen und viele Wiederholungen')
        : v < 150 ? $t('Gut für Muskelaufbau')
          : v < 240 ? $t('Gut für schwere Grundübungen')
            : $t('Viel Erholung, für maximale Kraft')),
};

/** Prozentwert von 0 bis 100 in einer Zeile */
const percent = (id, name) => ({ id, name, min: 0, max: 100, step: 5, bar: 2.5, unit: '%', cls: 'line', label: (v) => `${v}${PCT}` });
export const GLOW = { ...percent('glow', $t('Farbschein')), mark: [DEFAULT_GLOW, $t('Normal##Farbschein')] };
export const VOLUME = percent('volume', $t('Lautstärke'));

const bars = (o) => (o.max - o.min) / o.bar + 1;
/** Hoehe eines Strichs in Prozent: Welle um den Wert, sonst flach */
const height = (i, at) => 30 + 70 * Math.exp(-(((i - at) / 2.6) ** 2));

export function timeSliderHTML(v, o = MINUTES) {
  const at = (v - o.min) / o.bar, n = bars(o);
  const line = o.cls === 'line', num = `<div class="ts-num" aria-hidden="true"><span data-num>${o.num ? o.num(v) : v}</span><small>${o.unit}</small></div>`;
  return `<div class="ts ${o.cls}">
      ${line ? `<div class="ts-head"><span class="row-title">${o.name}</span>${num}</div>` : num}
      <div class="ts-bars" data-ts="${o.id || ''}" role="slider" tabindex="0" aria-label="${o.name}" aria-valuemin="${o.min}" aria-valuemax="${o.max}" aria-valuenow="${v}" aria-valuetext="${o.label(v)}">
        ${Array.from({ length: n }, (_, i) => `<i class="${i <= at ? 'on' : ''}" style="--h:${height(i, at).toFixed(1)}%;--g:${(i / (n - 1) * 100).toFixed(0)}%"></i>`).join('')}</div>
      ${o.mark ? `<div class="ts-marks"><button class="ts-mark ${v === o.mark[0] ? 'on' : ''}" type="button" data-ts-mark="${o.id}" style="left:${(((o.mark[0] - o.min) / o.bar + 0.5) / n * 100).toFixed(2)}%">${o.mark[1]}</button></div>` : ''}
      ${line ? '' : `<div class="ts-ends" aria-hidden="true"><span>${o.min}</span><span>${o.max}</span></div>
      <p class="ts-text" aria-live="polite">${o.text(v)}</p>`}
    </div>`;
}

const SLOP = 4; // px zur Seite, ab denen ein Finger zieht statt scrollt

export function bindTimeSlider(root, set, o = MINUTES) {
  let drag = null; // { id, x, live }
  const show = (box, v) => {
    if (Number(box.getAttribute('aria-valuenow')) === v) return;
    const at = (v - o.min) / o.bar;
    [...box.children].forEach((b, i) => { b.classList.toggle('on', i <= at); b.style.setProperty('--h', `${height(i, at).toFixed(1)}%`); });
    box.setAttribute('aria-valuenow', v);
    box.setAttribute('aria-valuetext', o.label(v));
    const card = box.closest('.ts');
    rollOn(card.querySelector('[data-num]'), o.num ? o.num(v) : v);
    if (o.mark) card.querySelector('.ts-mark').classList.toggle('on', v === o.mark[0]);
    const p = card.querySelector('.ts-text'), text = p && o.text(v);
    if (p && p.textContent !== text) p.textContent = text;
    set(v);
  };
  const at = (box, x) => {
    const r = box.getBoundingClientRect(), w = r.width / bars(o);
    return clamp(Math.round((x - r.left - w / 2) / w * o.bar / o.step) * o.step + o.min, o.min, o.max);
  };
  const mine = (e) => e.target.closest(`.ts-bars[data-ts="${o.id || ''}"]`);
  const grab = (box) => { drag.live = true; box.classList.add('drag'); };
  const down = (e) => {
    const box = mine(e);
    if (!box || e.button > 0) return;
    drag = { id: e.pointerId, box, x: e.clientX, live: false };
    try { box.setPointerCapture(drag.id); } catch (err) { /* geht auch ohne */ }
    if (e.pointerType !== 'touch') { grab(box); show(box, at(box, e.clientX)); }
  };
  const move = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.live && Math.abs(e.clientX - drag.x) > SLOP) grab(drag.box);
    if (drag.live) show(drag.box, at(drag.box, e.clientX));
  };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { box, live } = drag;
    drag = null;
    box.classList.remove('drag');
    if (!live && e.type === 'pointerup') show(box, at(box, e.clientX)); // nur getippt
  };
  const key = (e) => {
    const box = mine(e);
    if (!box) return;
    const v = Number(box.getAttribute('aria-valuenow'));
    const to = { ArrowRight: v + o.step, ArrowUp: v + o.step, ArrowLeft: v - o.step, ArrowDown: v - o.step, PageUp: v + 30, PageDown: v - 30, Home: o.min, End: o.max }[e.key];
    if (to == null) return;
    e.preventDefault();
    show(box, clamp(to, o.min, o.max));
  };
  const mark = (e) => {
    const b = o.mark && e.target.closest(`[data-ts-mark="${o.id}"]`);
    if (b) show(b.closest('.ts').querySelector('.ts-bars'), o.mark[0]);
  };
  const list = [['click', mark], ['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['keydown', key]];
  list.forEach(([t, f]) => root.addEventListener(t, f));
  return () => list.forEach(([t, f]) => root.removeEventListener(t, f));
}
