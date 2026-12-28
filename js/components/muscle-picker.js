// Muskeln am Koerper waehlen: 1× tippen Haupt, 2× Neben, 3× entfernen. In Erprobung („muscles“) sagt stattdessen ein
// Umschalter (modeSeg), was ein Tipp eintraegt, und nochmal tippen entfernt. Editor, Hauptsport und Vollbild teilen
// sich Umschalter und Regel (pickMuscle).
// openMusclePicker ist das Vollbild, mit dem Umschalter stehen dort Vorder- und Rueckseite nebeneinander; es arbeitet direkt auf dem Zustand des Aufrufers (state/pick).

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { figureSVG, applyClasses, legendSelect } from './body-map.js';
import { trial } from '../lib/trial.js';
import { MUSCLES, MUSCLE, MUSCLE_GROUPS } from '../data/muscles.js';
import { esc, on } from '../lib/dom.js';

const ORDER = MUSCLE_GROUPS.flatMap((g) => g.muscles);
/** Kurze Anleitung; card: unter der Ueberschrift einer Karte, wo sie umbrechen darf */
export const pickHint = (card = false) => (trial('muscles') ? $t('Tippen wählt, nochmal entfernt')
  : card ? $t('1× tippen Haupt\u20032×&nbsp;Neben\u20033×&nbsp;entfernen') : $t('1× tippen Haupt\u20032× Neben\u20033× entfernen'));
const MODES = [['pri', $t('Haupt'), $t('Hauptmuskel')], ['sec', $t('Neben'), $t('Nebenmuskel')]];
let mode = 'pri';

/** Kleiner Umschalter, zugleich die Legende der Farben; ohne ihn steht dort nichts. Er teilt sich die Zeile (.mp-bar) mit „Vorne/Hinten“ */
export const modeSeg = () => !trial('muscles') ? '' : `<div class="seg sm mp-mode" role="group" aria-label="${$t('Muskeln wählen als')}">${MODES.map(([k, l, name]) =>
  `<button type="button" data-mpmode="${k}" class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k}" aria-label="${name}"><i class="sw ${k}"></i>${l}</button>`).join('')}</div>`;

const setMode = (root, m) => {
  mode = m;
  root.querySelectorAll('[data-mpmode]').forEach((b) => { const now = b.dataset.mpmode === m; b.classList.toggle('on', now); b.setAttribute('aria-pressed', now); });
};
/** Umschalter einer Ansicht anschliessen; sie beginnt bei Hauptmuskel. -> abmelden */
export function bindMode(root) {
  setMode(root, 'pri');
  return on(root, 'click', '[data-mpmode]', (e, b) => setMode(root, b.dataset.mpmode));
}

/** Tipp auf einen Muskel -> { primary, secondary, status } */
export function pickMuscle({ primary = [], secondary = [] }, m) {
  const was = primary.includes(m) ? 'pri' : secondary.includes(m) ? 'sec' : '';
  const now = trial('muscles') ? (was === mode ? '' : mode) : { '': 'pri', pri: 'sec', sec: '' }[was];
  const rest = (list) => list.filter((x) => x !== m);
  return {
    primary: now === 'pri' ? [...rest(primary), m] : rest(primary),
    secondary: now === 'sec' ? [...rest(secondary), m] : rest(secondary),
    status: `${MUSCLE[m].name}: ${now === 'pri' ? $t('Hauptmuskel') : now === 'sec' ? $t('Nebenmuskel') : $t('entfernt')}`,
  };
}

/**
 * openMusclePicker({ state(m) -> 'pri' | 'sec' | '', pick(m) -> Statustext, view: 'front' | 'back' })
 * -> Promise, erfuellt beim Schliessen mit der zuletzt gezeigten (nebeneinander: zuletzt angetippten) Ansicht.
 * Jede Aenderung gilt sofort.
 */
export function openMusclePicker({ state, pick, view = 'front' }) {
  return new Promise((resolve) => {
    let cur = view === 'back' ? 'back' : 'front';
    const both = trial('muscles'); // vorne und hinten zugleich, ohne Umschalter dafuer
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
        ${both ? `<div class="mp-bar">${modeSeg()}</div>` : `<div class="seg sm mp-seg" role="tablist" aria-label="${$t('Ansicht')}">
          <button type="button" data-mpview="front" class="${cur === 'front' ? 'on' : ''}">${$t('Vorne')}</button>
          <button type="button" data-mpview="back" class="${cur === 'back' ? 'on' : ''}">${$t('Hinten')}</button>
        </div>`}
        <div class="mp-fig ${both ? 'both ' : ''}no-sheet-drag">${both ? `<div>${fig('front')}</div><div>${fig('back')}</div>` : fig(cur)}</div>
        <p class="mp-status" aria-live="polite">${pickHint()}</p>
        ${both ? '' : legendSelect()}
        <div class="chips mp-sel no-sheet-drag">${chosen()}</div>
      </div>`,
      onClose: () => { off(); resolve(cur); },
    });

    const root = s.el;
    const off = on(root, 'click', '[data-mpmode]', (e, b) => setMode(document, b.dataset.mpmode)); // die Seite darunter zieht mit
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
      if (both && t && t.dataset.muscle) cur = t.closest('.body-fig').dataset.view;
      if (t) refresh(pick(t.dataset.muscle || t.dataset.mpchip));
    });
  });
}
