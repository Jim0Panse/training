// Filter der Uebungen: der Knopf mit der Anzahl und das Blatt dahinter. Gleich auf der Seite „Übungen“ und in der Auswahl
// „Übung hinzufügen“ (components/exercise-picker.js). Der Stand (ui) gehoert dem, der ihn benutzt, und passt so in
// filterExercises() (lib/exercise-search.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { MUSCLE_GROUPS } from '../data/muscles.js';
import { CATEGORIES, EQUIPMENT } from '../data/exercises.js';
import { trainedIds } from '../lib/exercise-search.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const noFilters = () => ({ groups: [], cats: [], equip: [], fav: false, done: false, archived: false });
export const filterCount = (ui) => ui.groups.length + ui.cats.length + ui.equip.length + [ui.fav, ui.done, ui.archived].filter(Boolean).length;

/** „Favoriten, Brust, Kurzhantel“ */
export function filterSummary(ui) {
  return [ui.fav ? $t('Favoriten') : '', ui.done ? $t('Schon gemacht') : '',
    ...ui.groups.map((id) => MUSCLE_GROUPS.find((g) => g.id === id)?.name), ...ui.cats.map((id) => CATEGORIES[id]), ...ui.equip.map((id) => EQUIPMENT[id]),
    ui.archived ? $t('mit archivierten') : ''].filter(Boolean).join(', ');
}
/** Gibt es etwas unter „Favoriten“ und „Schon gemacht“? Sonst fehlt der Filter */
export const hasFav = () => db.state.exercises.some((e) => e.fav);
export const hasDone = () => { const t = trainedIds(); return db.state.exercises.some((e) => !e.archived && t.has(e.id)); };

export function filterBtnHTML(ui) {
  const n = filterCount(ui);
  return `<button class="icon-btn filter-btn ${n ? 'on' : ''}" type="button" data-filter aria-label="${$t('Filter')}${n ? $t` (${n} aktiv)` : ''}">${icon('sliders')}${n ? `<span class="badge">${n}</span>` : ''}</button>`;
}

/** Filter-Blatt: Aenderungen wirken sofort auf die Liste dahinter. archive: auch „Archivierte anzeigen“ anbieten */
export function openFilters(ui, onChange, { archive = false } = {}) {
  const chips = (kind, list) => list.map(([id, name]) => `<button class="chip ${ui[kind].includes(id) ? 'on' : ''}" type="button" data-kind="${kind}" data-id="${id}" aria-pressed="${ui[kind].includes(id)}">${esc(name)}</button>`).join('');
  const body = () => {
    const archivedCount = archive ? db.state.exercises.filter((e) => e.archived).length : 0;
    const only = [hasFav() || ui.fav ? ['fav', $t('Favoriten'), 'star'] : null, hasDone() || ui.done ? ['done', $t('Schon gemacht')] : null].filter(Boolean);
    return `
      ${only.length ? `<div class="chips">${only.map(([k, l, sym]) => `<button class="chip ${ui[k] ? 'on' : ''}" type="button" data-only="${k}" aria-pressed="${ui[k]}">${sym ? icon(sym) : ''}${l}</button>`).join('')}</div>` : ''}
      <div class="field-label ${only.length ? 'mt-16' : ''}">${$t('Muskelgruppe')}</div>
      <div class="chips mt-8">${chips('groups', MUSCLE_GROUPS.map((g) => [g.id, g.name]))}</div>
      <div class="field-label mt-16">${$t('Kategorie')}</div>
      <div class="chips mt-8">${chips('cats', Object.entries(CATEGORIES))}</div>
      <div class="field-label mt-16">${$t('Equipment')}</div>
      <div class="chips mt-8">${chips('equip', Object.entries(EQUIPMENT))}</div>
      ${archivedCount ? `<div class="set-line">
        <label class="grow" for="f-archived"><span class="row-title">${$t('Archivierte anzeigen')}</span><span class="row-sub">${archivedCount} ${archivedCount === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl')}</span></label>
        <label class="switch"><input type="checkbox" id="f-archived" ${ui.archived ? 'checked' : ''}><span></span></label>
      </div>` : ''}
      <div class="btn-row mt-24">
        <button class="btn btn-secondary" type="button" data-f-reset ${filterCount(ui) ? '' : 'disabled'}>${$t('Zurücksetzen')}</button>
        <button class="btn" type="button" data-f-done>${$t('Fertig')}</button>
      </div>`;
  };
  const s = openSheet({ title: $t('Filter'), body: body() });
  const changed = () => { s.body.innerHTML = body(); onChange(); };
  s.body.addEventListener('click', (e) => {
    const c = e.target.closest('[data-kind]');
    if (c) {
      const { kind, id } = c.dataset;
      ui[kind] = ui[kind].includes(id) ? ui[kind].filter((x) => x !== id) : [...ui[kind], id];
      changed(); return;
    }
    const o = e.target.closest('[data-only]');
    if (o) { ui[o.dataset.only] = !ui[o.dataset.only]; changed(); return; }
    if (e.target.closest('[data-f-reset]')) { Object.assign(ui, noFilters()); changed(); return; }
    if (e.target.closest('[data-f-done]')) s.close();
  });
  s.body.addEventListener('change', (e) => {
    if (e.target.id === 'f-archived') { ui.archived = e.target.checked; changed(); }
  });
}
