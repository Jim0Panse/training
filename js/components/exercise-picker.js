// Uebungsauswahl als Bottom-Sheet: Suche, alle Filter hinter dem Knopf oben rechts (components/exercise-filter.js),
// Mehrfach- oder Einzelauswahl.
// In Erprobung: „stretch“ zeigt Dehnuebungen erst, wenn man sie sucht oder nach einer Kategorie filtert.
// first: Kategorien, die ohne Suche und Filter in einer eigenen Gruppe oben stehen (Aufwaermen, Mobility-Routine).
// free: Der gesuchte Text laesst sich auch als eigener Name nehmen, ohne eine Uebung anzulegen (own).
// pickExercises({ title, multi, confirmLabel, first, free }) -> Promise<{ ids: string[], create: string|null, own?: string }>

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { noFilters, filterCount, filterSummary, filterBtnHTML, openFilters } from './exercise-filter.js';
import { filterExercises, exerciseMeta } from '../lib/exercise-search.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { trial } from '../lib/trial.js';
import { CATEGORIES } from '../data/exercises.js';

export function pickExercises({ title = $t('Übung hinzufügen'), multi = true, confirmLabel = $t('Hinzufügen'), first = null, free = false } = {}) {
  return new Promise((resolve) => {
    const ui = { q: '', ...noFilters() };
    const picked = [];
    let result = { ids: [], create: null };

    const rows = () => {
      const list = filterExercises({ ...ui, noStretch: trial('stretch') && !first && !ui.q.trim() && !ui.cats.length });
      const own = free && ui.q.trim() ? `<button class="row pick-create" data-own>${icon('pencil')}<span class="grow">${$t`„${esc(ui.q.trim())}“ als eigenen Namen nehmen`}</span></button>` : '';
      const create = `${own}<button class="row pick-create" data-create>${icon('plus')}<span class="grow">${ui.q.trim() ? $t`„${esc(ui.q.trim())}“ als neue Übung anlegen` : $t('Neue Übung anlegen')}</span></button>`;
      const n = filterCount(ui);
      const active = n ? `<p class="list-count">${esc(filterSummary(ui))}<button class="link-btn inline" type="button" data-reset>${$t('Filter löschen')}</button></p>` : '';
      if (!list.length) return `${active}<div class="empty">${$t('Keine Übung gefunden.')}</div><div class="list">${create}</div>`;
      const row = (ex) => {
        const n = picked.indexOf(ex.id);
        return `<button class="row pick-row ${n >= 0 ? 'sel' : ''}" data-pick="${esc(ex.id)}" aria-pressed="${n >= 0}">
          <span class="grow"><span class="row-title ellipsis">${esc(ex.name)}</span><span class="row-sub ellipsis">${esc(exerciseMeta(ex))}</span></span>
          ${multi ? `<span class="pick-check">${n >= 0 ? (picked.length > 1 ? n + 1 : icon('check')) : ''}</span>` : icon('chevronRight', 'chev')}
        </button>`;
      };
      const group = (l) => `<div class="list">${l.map(row).join('')}</div>`;
      const top = first && !ui.q.trim() && !n ? list.filter((ex) => first.includes(ex.category)) : [];
      const lists = top.length ? `<h3 class="section-title">${first.map((c) => CATEGORIES[c]).join(', ')}</h3>${group(top)}<h3 class="section-title">${$t('Weitere Übungen')}</h3>${group(list.filter((ex) => !top.includes(ex)))}` : group(list);
      return `${active}${lists}<div class="list mt-12">${create}</div>`;
    };
    const footer = () => `${icon('plus')}${esc(confirmLabel)}${picked.length ? ` (${picked.length})` : ''}`;

    const s = openSheet({
      title,
      full: true,
      cls: 'picker-sheet',
      headRight: `<span class="contents" data-filter-box>${filterBtnHTML(ui)}</span>`,
      body: `<div class="picker-top">
          <label class="search">${icon('search')}<input class="input" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${$t('Übung suchen')}" aria-label="${$t('Übung suchen')}"></label>
        </div>
        <div class="picker-list">${rows()}</div>
        ${multi ? `<div class="picker-foot"><button class="btn" data-done disabled>${footer()}</button></div>` : ''}`,
      onClose: () => resolve(result),
    });
    const body = s.body;
    const input = body.querySelector('input');
    const listEl = body.querySelector('.picker-list');
    const doneBtn = body.querySelector('[data-done]');
    const refresh = () => {
      listEl.innerHTML = rows();
      if (doneBtn) { doneBtn.innerHTML = footer(); doneBtn.disabled = !picked.length; }
    };

    on(body, 'input', 'input', () => { ui.q = input.value; refresh(); });
    on(body, 'keydown', 'input', (e) => { if (e.key === 'Enter') input.blur(); });
    const filtered = () => {
      s.el.querySelector('[data-filter-box]').innerHTML = filterBtnHTML(ui);
      body.scrollTop = 0;
      refresh();
    };
    on(s.el, 'click', '[data-filter]', () => { input.blur(); openFilters(ui, filtered); });
    on(body, 'click', '[data-reset]', () => { Object.assign(ui, noFilters()); filtered(); });
    on(body, 'click', '[data-pick]', (e, b) => {
      const id = b.dataset.pick;
      if (!multi) { result = { ids: [id], create: null }; s.close(); return; }
      const i = picked.indexOf(id);
      if (i >= 0) picked.splice(i, 1); else picked.push(id);
      refresh();
    });
    on(body, 'click', '[data-done]', () => { result = { ids: [...picked], create: null }; s.close(); });
    on(body, 'click', '[data-own]', () => { result = { ids: [...picked], create: null, own: ui.q.trim() }; s.close(); });
    on(body, 'click', '[data-create]', () => { result = { ids: [...picked], create: ui.q.trim() }; s.close(); });
  });
}
