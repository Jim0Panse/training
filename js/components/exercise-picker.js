// Uebungsauswahl als Bottom-Sheet: Suche und Schnellfilter (mehrere zugleich), Mehrfach- oder Einzelauswahl.
// In Erprobung: „stretch“ zeigt Dehnuebungen erst, wenn man sie sucht oder ihren Filter antippt; „quick“ ergaenzt „Schon
// gemacht“ und „Eigene“ und stellt die Schnellfilter (quickChips) auch auf die Seite „Übungen“ (views/exercises.js).
// pickExercises({ title, multi, confirmLabel }) -> Promise<{ ids: string[], create: string|null }>

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { MUSCLE_GROUPS } from '../data/muscles.js';
import { CATEGORIES } from '../data/exercises.js';
import * as db from '../db.js';
import { filterExercises, exerciseMeta, trainedIds } from '../lib/exercise-search.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { trial, rowArrow } from '../lib/trial.js';

/** Schnellfilter ueber der Liste: alles, schon gemacht, Favoriten, eigene, Muskelgruppen, dazu Dehnen (stretch) */
export function quickChips(ui, { stretch = false } = {}) {
  const chip = (key, label, on, sym = '') => `<button class="chip ${on ? 'on' : ''}" type="button" data-quick="${key}" aria-pressed="${!!on}">${sym ? icon(sym) : ''}${label}</button>`;
  const some = db.state.exercises.filter((e) => !e.archived), more = trial('quick'), trained = more ? trainedIds() : null;
  const st = ui.cats.includes('stretching');
  return [
    chip('', $t('Alle##Muskeln'), ![...ui.groups, ...ui.cats, ...(ui.equip || [])].length && !ui.fav && !ui.done && !ui.own),
    more && (ui.done || some.some((e) => trained.has(e.id))) ? chip('done', $t('Schon gemacht'), ui.done) : '',
    ui.fav || some.some((e) => e.fav) ? chip('fav', $t('Favoriten'), ui.fav, 'star') : '',
    more && (ui.own || some.some((e) => !e.builtIn)) ? chip('own', $t('Eigene'), ui.own) : '',
    ...MUSCLE_GROUPS.map((g) => chip(`g-${g.id}`, esc(g.name), ui.groups.includes(g.id))),
    stretch ? chip('stretch', CATEGORIES.stretching, st) : '',
  ].join('');
}
/** Tipp auf einen Schnellfilter in ui uebernehmen */
export function quickToggle(ui, key) {
  const flip = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  if (!key) Object.assign(ui, { groups: [], cats: [], equip: [], fav: false, done: false, own: false });
  else if (key === 'stretch') ui.cats = flip(ui.cats, 'stretching');
  else if (key.startsWith('g-')) ui.groups = flip(ui.groups, key.slice(2));
  else ui[key] = !ui[key];
}

export function pickExercises({ title = $t('Übung hinzufügen'), multi = true, confirmLabel = $t('Hinzufügen') } = {}) {
  return new Promise((resolve) => {
    const ui = { q: '', groups: [], cats: [], fav: false, done: false, own: false };
    const picked = [];
    let result = { ids: [], create: null };

    const rows = () => {
      const list = filterExercises({ ...ui, noStretch: trial('stretch') && !ui.q.trim() && !ui.cats.length });
      const create = `<button class="row pick-create" data-create>${icon('plus')}<span class="grow">${ui.q.trim() ? $t`„${esc(ui.q.trim())}“ als neue Übung anlegen` : $t('Neue Übung anlegen')}</span></button>`;
      if (!list.length) return `<div class="empty">${$t('Keine Übung gefunden.')}</div><div class="list">${create}</div>`;
      return `<div class="list">${list.map((ex) => {
        const n = picked.indexOf(ex.id);
        return `<button class="row pick-row ${n >= 0 ? 'sel' : ''}" data-pick="${esc(ex.id)}" aria-pressed="${n >= 0}">
          <span class="grow"><span class="row-title ellipsis">${esc(ex.name)}</span><span class="row-sub ellipsis">${esc(exerciseMeta(ex))}</span></span>
          ${multi ? `<span class="pick-check">${n >= 0 ? (picked.length > 1 ? n + 1 : icon('check')) : ''}</span>` : rowArrow()}
        </button>`;
      }).join('')}</div><div class="list mt-12">${create}</div>`;
    };
    const chips = () => quickChips(ui, { stretch: trial('stretch') });
    const footer = () => `${icon('plus')}${esc(confirmLabel)}${picked.length ? ` (${picked.length})` : ''}`;

    const s = openSheet({
      title,
      full: true,
      cls: 'picker-sheet',
      body: `<div class="picker-top">
          <label class="search">${icon('search')}<input class="input" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${$t('Übung suchen')}" aria-label="${$t('Übung suchen')}"></label>
          <div class="chips-scroll picker-chips">${chips()}</div>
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
    on(body, 'click', '[data-quick]', (e, b) => {
      quickToggle(ui, b.dataset.quick);
      body.querySelector('.picker-chips').innerHTML = chips();
      listEl.scrollTop = 0;
      refresh();
    });
    on(body, 'click', '[data-pick]', (e, b) => {
      const id = b.dataset.pick;
      if (!multi) { result = { ids: [id], create: null }; s.close(); return; }
      const i = picked.indexOf(id);
      if (i >= 0) picked.splice(i, 1); else picked.push(id);
      refresh();
    });
    on(body, 'click', '[data-done]', () => { result = { ids: [...picked], create: null }; s.close(); });
    on(body, 'click', '[data-create]', () => { result = { ids: [...picked], create: ui.q.trim() }; s.close(); });
  });
}
