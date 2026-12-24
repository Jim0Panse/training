// „Gerät besetzt“: Blatt mit allen Uebungen, die dieselben Muskeln trainieren (lib/substitutes.js).
// Oben die gleichwertigen, darunter die aehnlichen; die Chips grenzen auf freies Equipment ein. Ein Tipp waehlt.
// pickSubstitute({ ex, current, back, skip }) -> Promise<{ id } | { search: true } | null>
//   ex: Uebung, die ersetzt werden soll    current: Uebung, die gerade im Workout steht (sonst ex)
//   back: true -> ex steht als „Wieder frei“ ganz oben    skip: IDs, die schon im Workout stehen

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { EQUIPMENT } from '../data/exercises.js';
import { muscleName } from '../data/muscles.js';
import { substitutes, EQUAL } from '../lib/substitutes.js';
import { exerciseMeta } from '../lib/exercise-search.js';
import { lastPerformance, setLabel } from '../lib/stats.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function pickSubstitute({ ex, current = ex, back = false, skip = new Set() }) {
  return new Promise((resolve) => {
    const all = substitutes(ex, { skip, busy: [ex.id, current.id] });
    const count = {};
    all.forEach(({ ex: e }) => { count[e.equipment] = (count[e.equipment] || 0) + 1; });
    const kinds = Object.keys(EQUIPMENT).filter((k) => count[k]);
    let kind = null;

    const row = ({ ex: e }) => {
      const last = lastPerformance(e.id);
      return `<button class="row" data-pick="${esc(e.id)}">
        <span class="grow"><span class="row-title ellipsis">${esc(e.name)}</span><span class="row-sub ellipsis">${esc(exerciseMeta(e))}</span>${last && last.work.length ? `<span class="busy-last">${$t`zuletzt ${esc(setLabel(last.work[0], e))}##Satz`}</span>` : ''}</span>
        ${icon('chevronRight', 'chev')}
      </button>`;
    };
    const section = (title, list) => (list.length ? `<h3 class="section-title">${title}</h3><div class="list">${list.map(row).join('')}</div>` : '');
    const rows = () => {
      const list = all.filter(({ ex: e }) => !kind || e.equipment === kind);
      return `${back ? `<div class="list mt-8"><button class="row busy-back" data-pick="${esc(ex.id)}">${icon('undo')}<span class="grow"><span class="row-title ellipsis">${esc(ex.name)}</span><span class="row-sub">${$t('Wieder frei')}</span></span></button></div>` : ''}
        ${section($t('Gleichwertig'), list.filter((x) => x.score >= EQUAL))}
        ${section($t('Ähnlich'), list.filter((x) => x.score < EQUAL))}
        ${list.length ? '' : `<div class="empty">${$t('Keine passende Übung gefunden.')}</div>`}
        <div class="list mt-16"><button class="row pick-create" data-search>${icon('search')}<span class="grow">${$t('Andere Übung suchen')}</span></button></div>`;
    };
    const chips = () => `<button class="chip ${kind ? '' : 'on'}" data-kind="" aria-pressed="${!kind}">${$t('Alle##Muskeln')}</button>${kinds.map((k) => `<button class="chip ${kind === k ? 'on' : ''}" data-kind="${k}" aria-pressed="${kind === k}">${esc(EQUIPMENT[k])}</button>`).join('')}`;

    const s = openSheet({
      title: $t('Gerät besetzt'),
      full: true,
      cls: 'picker-sheet',
      body: `<div class="picker-top">
          <p class="busy-for">${$t`Ersatz für ${esc(ex.name)}`}<span>${esc(ex.primary.map(muscleName).join(', '))}</span></p>
          ${kinds.length > 1 ? `<div class="chips-scroll picker-chips">${chips()}</div>` : ''}
        </div>
        <div class="picker-list">${rows()}</div>`,
      onClose: (r) => resolve(r || null),
    });
    on(s.body, 'click', '[data-kind]', (e, b) => {
      kind = b.dataset.kind || null;
      s.body.querySelector('.picker-chips').innerHTML = chips();
      s.body.querySelector('.picker-list').innerHTML = rows();
      s.body.scrollTop = 0;
    });
    on(s.body, 'click', '[data-pick]', (e, b) => s.close({ id: b.dataset.pick }));
    on(s.body, 'click', '[data-search]', () => s.close({ search: true }));
  });
}
