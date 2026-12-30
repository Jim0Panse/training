// Blatt zu „Weniger Zeit heute?“ (lib/shorten.js): Dauer waehlen, darunter steht gleich, was wegfaellt. Der Knopf startet.

import { $t } from '../lib/i18n.js';
import { shortRange, shortPreview, shorten } from '../lib/shorten.js';
import { fmtEstimate } from '../lib/estimate.js';
import { startWorkout } from '../lib/workout.js';
import { timeSliderHTML, bindTimeSlider } from './time-slider.js';
import { openSheet } from './sheet.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function openShort(t, { replace = false } = {}) {
  const r = shortRange(t);
  if (!r) { toast($t('Dieses Workout ist schon kurz')); return; }
  const o = {
    id: 'short', min: r.min, max: r.max, step: 5, bar: Math.max(1, Math.round((r.max - r.min) / 30)), unit: 'min', cls: 'sm',
    name: $t('So viel Zeit habe ich'), label: (v) => $t`${v} Minuten`, text: (v) => $t`${fmtEstimate(shortPreview(t, v).min)} statt ${fmtEstimate(r.full)}`,
  };
  let min = Math.min(r.max, Math.max(r.min, Math.round((r.full * 0.7) / 5) * 5)), busy = false;
  const cuts = () => {
    const p = shortPreview(t, min), gone = p.rows.filter((x) => !x.to), less = p.rows.filter((x) => x.to);
    return `${gone.length ? `<div class="short-l"><span>${$t('Entfällt')}</span><p>${esc(gone.map((x) => x.name).join(', '))}</p></div>` : ''}
      ${less.length ? `<div class="short-l"><span>${$t('Weniger Sätze')}</span><p>${less.map((x) => `<span class="nowrap">${esc(x.name)} ${x.from} → ${x.to}</span>`).join(', ')}</p></div>` : ''}`;
  };
  const s = openSheet({
    title: $t('Weniger Zeit heute?'),
    body: `${timeSliderHTML(min, o)}<div class="card short-cuts mt-16" aria-live="polite">${cuts()}</div>
      <p class="field-hint mt-8">${$t('Zuerst entfällt, was andere Übungen mittrainieren. Das Aufwärmen bleibt, deine Vorlage ändert sich nicht.')}</p>
      <button class="btn mt-16" type="button" data-short-go>${$t`${icon('play')}Starten`}</button>`,
    onClose: () => off(),
  });
  const off = bindTimeSlider(s.body, (v) => { min = v; s.body.querySelector('.short-cuts').innerHTML = cuts(); }, o);
  on(s.body, 'click', '[data-short-go]', () => {
    if (busy) return;
    busy = true;
    s.close();
    startWorkout(t, { replace, edit: (x) => shorten(x, min) });
  });
}
