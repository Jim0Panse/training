// Blatt „So geht die Übung“: Animation mit offener Ausfuehrung, ohne Animation die Muskelfigur, dazu die eigene Notiz.
// Im laufenden Workout oeffnet es der Tipp auf den Namen einer Uebung, beim Tauschen ist es die Vorschau
// (components/swap-sheet.js).
//
// openExercise(ex, { note, take }): note = Hinweis oben; take = { label, run } setzt einen Knopf darunter.

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { exerciseFigure } from './exercise-figure.js';
import { bodyMapHTML } from './body-map.js';
import { muscleName } from '../data/muscles.js';
import { exerciseMeta } from '../lib/exercise-search.js';
import { lastPerformance, setLabel } from '../lib/stats.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** „zuletzt 80 kg × 8“ oder leer */
export const lastText = (e) => {
  const last = lastPerformance(e.id);
  return last && last.work.length ? $t`zuletzt ${setLabel(last.work[0], e)}##Satz` : '';
};

export function openExercise(ex, { note = '', take = null } = {}) {
  const figure = exerciseFigure(ex.id, { howto: true });
  const last = lastText(ex);
  const secondary = ex.secondary.filter((m) => !ex.primary.includes(m));
  const classes = Object.fromEntries([...secondary.map((m) => [m, 'sec']), ...ex.primary.map((m) => [m, 'pri'])]);
  const s = openSheet({
    title: ex.name,
    full: !!(figure || take),
    cls: `swap-preview ${take ? 'picker-sheet' : ''}`,
    body: `<p class="swap-meta">${esc(exerciseMeta(ex))}${last ? `<span class="swap-last">${esc(last)}</span>` : ''}</p>
      ${note ? `<div class="info-note mb-12 swap-note">${icon('info')}<span>${esc(note)}</span></div>` : ''}
      ${figure ? '<div data-figure></div>' : `<section class="card ex-muscles">
        <div class="ex-fig">${bodyMapHTML({ classes, cls: 'small', labels: false })}</div>
        <div class="ex-muscle-text">
          <div class="field-label">${$t('Hauptmuskeln')}</div><div class="mt-2">${esc(ex.primary.map(muscleName).join(', ')) || '–'}</div>
          <div class="field-label mt-12">${$t('Nebenmuskeln')}</div><div class="mt-2">${esc(secondary.map(muscleName).join(', ')) || '–'}</div>
        </div>
      </section>`}
      ${ex.note ? `<div class="info-note mt-12">${icon('note')}<span>${esc(ex.note)}</span></div>` : ''}
      ${take ? `<div class="picker-foot"><button class="btn" data-take>${take.label}</button></div>` : ''}`,
    onClose: () => { if (figure) figure.destroy(); },
  });
  if (figure) s.body.querySelector('[data-figure]').replaceWith(figure.node);
  if (take) on(s.body, 'click', '[data-take]', () => { take.run(); s.close(); });
  return s;
}
