// Muskeln am Koerper waehlen: 1× tippen Haupt, 2× Neben, 3× entfernen. Editor, Hauptsport und Vollbild teilen sich die
// Regel (pickMuscle). openMusclePicker ist das Vollbild; es arbeitet direkt auf dem Zustand des Aufrufers (state/pick).

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { figureSVG, applyClasses, legendSelect } from './body-map.js';
import { MUSCLES, MUSCLE, MUSCLE_GROUPS } from '../data/muscles.js';
import { esc } from '../lib/dom.js';

const ORDER = MUSCLE_GROUPS.flatMap((g) => g.muscles);
/** Kurze Anleitung; card: unter der Ueberschrift einer Karte, wo sie umbrechen darf */
export const pickHint = (card = false) => (card ? $t('1× tippen Haupt\u20032×&nbsp;Neben\u20033×&nbsp;entfernen') : $t('1× tippen Haupt\u20032× Neben\u20033× entfernen'));

/** Tipp auf einen Muskel -> { primary, secondary, status } */
export function pickMuscle({ primary = [], secondary = [] }, m) {
  const was = primary.includes(m) ? 'pri' : secondary.includes(m) ? 'sec' : '';
  const now = { '': 'pri', pri: 'sec', sec: '' }[was];
  const rest = (list) => list.filter((x) => x !== m);
  return {
    primary: now === 'pri' ? [...rest(primary), m] : rest(primary),
    secondary: now === 'sec' ? [...rest(secondary), m] : rest(secondary),
    status: `${MUSCLE[m].name}: ${now === 'pri' ? $t('Hauptmuskel') : now === 'sec' ? $t('Nebenmuskel') : $t('entfernt')}`,
  };
}

/**
 * openMusclePicker({ state(m) -> 'pri' | 'sec' | '', pick(m) -> Statustext, view: 'front' | 'back' })
 * -> Promise, erfuellt beim Schliessen mit der zuletzt gezeigten Ansicht.
 * Jede Aenderung gilt sofort.
 */
export function openMusclePicker({ state, pick, view = 'front' }) {
  return new Promise((resolve) => {
    let cur = view === 'back' ? 'back' : 'front';
    const fig = (v) => figureSVG(v, classes(), { hit: true });
    const classes = () => Object.fromEntries(MUSCLES.map((m) => [m.id, state(m.id)]));
    const chosen = () => {
      const sel = ORDER.filter((m) => state(m));
      if (!sel.length) return '<span class="mp-empty">' + $t('Noch kein Muskel gewählt') + '</span>';
      return sel.map((m) => {
        const s = state(m);
        return `<button type="button" class="chip m-chip ${s}" data-mpchip="${m}">${esc(MUSCLE[m].name)}<small>${s === 'pri' ? $t('Haupt') : $t('Neben')}</small></button>`;
      }).join('');
    };

    const s = openSheet({
      title: $t('Muskeln wählen'),
      full: true,
      cls: 'mp-sheet',
      headRight: '<button type="button" class="btn btn-sm" data-mpdone>' + $t('Fertig') + '</button>',
      body: `<div class="mp">
        <div class="seg sm mp-seg" role="tablist" aria-label="${$t('Ansicht')}">
          <button type="button" data-mpview="front" class="${cur === 'front' ? 'on' : ''}">${$t('Vorne')}</button>
          <button type="button" data-mpview="back" class="${cur === 'back' ? 'on' : ''}">${$t('Hinten')}</button>
        </div>
        <div class="mp-fig no-sheet-drag">${fig(cur)}</div>
        <p class="mp-status" aria-live="polite">${pickHint()}</p>
        ${legendSelect()}
        <div class="chips mp-sel no-sheet-drag">${chosen()}</div>
      </div>`,
      onClose: () => resolve(cur),
    });

    const root = s.el;
    const refresh = (status) => {
      applyClasses(root.querySelector('.mp-fig'), classes());
      root.querySelector('.mp-sel').innerHTML = chosen();
      if (status) root.querySelector('.mp-status').textContent = status;
    };
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-mpdone]')) { s.close(); return; }
      const v = e.target.closest('[data-mpview]');
      if (v) {
        if (v.dataset.mpview === cur) return;
        cur = v.dataset.mpview;
        root.querySelectorAll('[data-mpview]').forEach((b) => b.classList.toggle('on', b === v));
        root.querySelector('.mp-fig').innerHTML = fig(cur);
        return;
      }
      const t = e.target.closest('.mp-fig [data-muscle], [data-mpchip]');
      if (t) refresh(pick(t.dataset.muscle || t.dataset.mpchip));
    });
  });
}
