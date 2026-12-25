// „Übung tauschen“ im laufenden Workout: Blatt mit allen Uebungen, die dieselben Muskeln trainieren
// (lib/substitutes.js), dazu die Suche ueber alle Uebungen. Zuerst stehen nur fuenf da: die passendsten, die man schon
// gemacht hat, und wenn das weniger sind, noch andere dazu. „Weitere Vorschläge“ zeigt alle: die gleichwertigen, dann
// die aehnlichen und zuletzt, was am selben Geraet gemacht wird (hilft nicht, wenn es besetzt ist).
// Ein Tipp oeffnet erst die Vorschau mit Animation und Ausfuehrung, gewechselt wird mit dem Knopf darin.
// pickSwap({ ex, current, back, skip, keep }) -> Promise<{ id } | { create: string } | null>
//   ex: Uebung, die ersetzt werden soll    current: Uebung, die gerade im Workout steht (sonst ex)
//   back: true -> ex steht als geplante Uebung ganz oben    skip: IDs, die schon im Workout stehen
//   keep: true -> abgehakte Saetze bleiben bei current stehen, die Vorschau sagt es

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { exerciseFigure } from './exercise-figure.js';
import { bodyMapHTML } from './body-map.js';
import { EQUIPMENT } from '../data/exercises.js';
import { muscleName } from '../data/muscles.js';
import { substitutes, EQUAL } from '../lib/substitutes.js';
import { filterExercises, exerciseMeta } from '../lib/exercise-search.js';
import { lastPerformance, setLabel } from '../lib/stats.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const FIRST = 5; // so viele Vorschlaege stehen zuerst da

const lastText = (e) => {
  const last = lastPerformance(e.id);
  return last && last.work.length ? $t`zuletzt ${setLabel(last.work[0], e)}##Satz` : '';
};

/** Vorschau: So geht die Uebung. onTake laeuft beim Tipp auf den Knopf. */
function preview(ex, note, onTake) {
  const figure = exerciseFigure(ex.id, { howto: true });
  const last = lastText(ex);
  const secondary = ex.secondary.filter((m) => !ex.primary.includes(m));
  const classes = Object.fromEntries([...secondary.map((m) => [m, 'sec']), ...ex.primary.map((m) => [m, 'pri'])]);
  const s = openSheet({
    title: ex.name,
    full: true,
    cls: 'picker-sheet swap-preview',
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
      <div class="picker-foot"><button class="btn" data-take>${$t`${icon('swap')}Zu dieser Übung wechseln`}</button></div>`,
    onClose: () => { if (figure) figure.destroy(); },
  });
  if (figure) s.body.querySelector('[data-figure]').replaceWith(figure.node);
  on(s.body, 'click', '[data-take]', () => { onTake(); s.close(); });
}

export function pickSwap({ ex, current = ex, back = false, skip = new Set(), keep = false }) {
  return new Promise((resolve) => {
    const hits = substitutes(ex, { skip, busy: [ex.id, current.id] });
    const ui = { q: '', kind: null, more: false, all: !hits.length };
    const lasts = new Map(); // je Uebung einmal nachsehen, die Suche zeichnet bei jedem Buchstaben neu
    const lastOf = (e) => { if (!lasts.has(e.id)) lasts.set(e.id, lastText(e)); return lasts.get(e.id); };

    const row = (e) => `<button class="row" data-pick="${esc(e.id)}">
        <span class="grow"><span class="row-title ellipsis">${esc(e.name)}</span><span class="row-sub ellipsis">${esc(exerciseMeta(e))}</span>${lastOf(e) ? `<span class="swap-last">${esc(lastOf(e))}</span>` : ''}</span>
        ${icon('chevronRight', 'chev')}
      </button>`;
    const section = (title, list) => (list.length ? `<h3 class="section-title">${title}</h3><div class="list">${list.map((x) => row(x.ex)).join('')}</div>` : '');
    const fits = (e) => !ui.kind || e.equipment === ui.kind;

    const found = () => {
      const q = ui.q.trim();
      const list = filterExercises({ q }).filter((e) => e.id !== current.id && fits(e));
      return `${list.length ? `<div class="list">${list.map(row).join('')}</div>` : `<div class="empty">${$t('Keine Übung gefunden.')}</div>`}
        <div class="list mt-12"><button class="row pick-create" data-create>${icon('plus')}<span class="grow">${q ? $t`„${esc(q)}“ als neue Übung anlegen` : $t('Neue Übung anlegen')}</span></button></div>`;
    };
    const suggested = () => {
      const list = hits.filter((x) => fits(x.ex));
      const free = list.filter((x) => !x.same);
      const known = free.filter((x) => x.used).slice(0, FIRST);
      const others = free.filter((x) => !x.used).slice(0, FIRST - known.length);
      const short = !ui.more && known.length + others.length > 0;
      const rest = list.length - known.length - others.length;
      return `<p class="swap-for">${$t`Ersatz für ${esc(ex.name)}`}<span>${esc(ex.primary.map(muscleName).join(', '))}</span></p>
        ${back ? `<div class="list"><button class="row swap-back" data-pick="${esc(ex.id)}">${icon('undo')}<span class="grow"><span class="row-title ellipsis">${esc(ex.name)}</span><span class="row-sub">${$t('Zurück zur geplanten Übung')}</span></span></button></div>` : ''}
        ${short ? section($t('Schon gemacht'), known) + section($t('Noch nie gemacht'), others)
          : section($t('Gleichwertig'), free.filter((x) => x.score >= EQUAL))
            + section($t('Ähnlich'), free.filter((x) => x.score < EQUAL))
            + section($t('Am selben Gerät'), list.filter((x) => x.same))}
        ${list.length ? '' : `<div class="empty">${$t('Keine passende Übung gefunden.')}</div>`}
        <div class="list mt-16">${short && rest > 0 ? `<button class="row pick-create" data-more>${icon('chevronDown')}<span class="grow">${$t('Weitere Vorschläge')}</span><span class="row-value">${rest}</span></button>` : ''}<button class="row pick-create" data-all>${icon('search')}<span class="grow">${$t('Alle Übungen anzeigen')}</span></button></div>`;
    };
    const rows = () => (ui.q.trim() || ui.all ? found() : suggested());
    const chips = () => `<button class="chip ${ui.kind ? '' : 'on'}" data-kind="" aria-pressed="${!ui.kind}">${$t('Alle##Muskeln')}</button>${Object.keys(EQUIPMENT).map((k) => `<button class="chip ${ui.kind === k ? 'on' : ''}" data-kind="${k}" aria-pressed="${ui.kind === k}">${esc(EQUIPMENT[k])}</button>`).join('')}`;

    const s = openSheet({
      title: $t('Übung tauschen'),
      full: true,
      cls: 'picker-sheet',
      body: `<div class="picker-top">
          <label class="search">${icon('search')}<input class="input" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${$t('Übung suchen')}" aria-label="${$t('Übung suchen')}"></label>
          <div class="chips-scroll picker-chips">${chips()}</div>
        </div>
        <div class="picker-list">${rows()}</div>`,
      onClose: (r) => resolve(r || null),
    });
    const input = s.body.querySelector('input');
    const refresh = () => { s.body.querySelector('.picker-list').innerHTML = rows(); s.body.scrollTop = 0; };

    on(s.body, 'input', 'input', () => { ui.q = input.value; refresh(); });
    on(s.body, 'keydown', 'input', (e) => { if (e.key === 'Enter') input.blur(); });
    on(s.body, 'click', '[data-kind]', (e, b) => {
      const k = b.dataset.kind || null;
      ui.kind = ui.kind === k ? null : k;
      const box = s.body.querySelector('.picker-chips'), x = box.scrollLeft;
      box.innerHTML = chips();
      box.scrollLeft = x;
      refresh();
    });
    on(s.body, 'click', '[data-more]', () => { ui.more = true; refresh(); });
    on(s.body, 'click', '[data-all]', () => { ui.all = true; refresh(); });
    on(s.body, 'click', '[data-pick]', (e, b) => {
      const pick = db.exercise(b.dataset.pick);
      if (!pick) return;
      input.blur();
      preview(pick, keep ? $t`Deine abgehakten Sätze bleiben bei „${current.name}“.` : '', () => s.close({ id: pick.id }));
    });
    on(s.body, 'click', '[data-create]', () => s.close({ create: ui.q.trim() }));
  });
}
