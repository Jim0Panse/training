// Mobility-Routine anlegen (#/routine/neu) oder bearbeiten (#/routine/:id): Name, Notiz und die Uebungen, aus der Datenbank oder
// mit eigenem Namen (components/warm-list.js). Der Weg hierher fuehrt ueber „Workout bearbeiten“; eine neue Routine ist dort danach gewaehlt.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { confirmSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { warmListHTML, bindWarmList } from '../components/warm-list.js';
import { routine, saveRoutine, removeRoutine, editable, tidy } from '../lib/routines.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { goBack } from '../router.js';

/** Rueckmeldung an die Ansicht, die eine neue Routine haben will */
export const routineDone = { onSaved: null };

const BACK = '#/workout-auswahl';
let draft = null; // bleibt erhalten, waehrend man zwischendurch eine neue Uebung anlegt

export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  const isNew = params.id === 'neu';
  const existing = isNew ? null : routine(params.id);
  if (!isNew && !existing) {
    root.innerHTML = `<header class="topbar"><button class="icon-btn" data-back="${BACK}" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button><h1 class="topbar-title">${$t('Mobility-Routine')}</h1><span></span></header>
      <div class="empty"><strong>${$t('Routine nicht gefunden')}</strong></div>`;
    return;
  }
  if (!(isBack && draft && draft.key === params.id)) {
    const r = existing ? { ...existing, items: tidy(editable(existing.items)) } : { id: uid(), name: '', note: '', items: [] };
    draft = { key: params.id, r, original: JSON.stringify(r), showErrors: false, onSaved: routineDone.onSaved };
  }
  routineDone.onSaved = null;
  const D = draft, r = D.r;
  const read = () => { ['name', 'note'].forEach((k) => { const n = root.querySelector(`input[name="${k}"]`); if (n) r[k] = n.value; }); };
  const isDirty = () => { read(); return JSON.stringify({ ...r, items: tidy(r.items) }) !== D.original; };

  const draw = () => {
    const nameErr = D.showErrors && !r.name.trim();
    root.innerHTML = `
      <header class="topbar">
        <button class="icon-btn" data-cancel aria-label="${$t('Abbrechen')}">${icon('chevronLeft')}</button>
        <h1 class="topbar-title">${isNew ? $t('Neue Mobility-Routine') : $t('Routine bearbeiten')}</h1><span></span>
      </header>
      <div class="stack">
        <label class="field">
          <span class="field-label">${$t('Name')}</span>
          <input class="input ${nameErr ? 'invalid' : ''}" name="name" type="text" autocomplete="off" enterkeyhint="done" maxlength="40" value="${esc(r.name)}" placeholder="${$t('z. B. Hüfte und Schultern')}">
          ${nameErr ? `<span class="field-error">${$t('Bitte gib einen Namen ein.')}</span>` : ''}
        </label>
        <label class="field">
          <span class="field-label">${$t('Notiz (optional)')}</span>
          <input class="input" name="note" type="text" autocomplete="off" enterkeyhint="done" maxlength="40" value="${esc(r.note || '')}" placeholder="${$t('z. B. ohne Schuhe')}">
        </label>
      </div>
      <h2 class="section-title">${$t('Übungen')} <span class="count">${r.items.length || ''}</span></h2>
      ${warmListHTML('routine', r.items)}
      ${existing ? `<button class="btn btn-text danger mt-12" type="button" data-delete>${icon('trash')}${$t('Routine löschen')}</button>` : ''}
      <div class="sticky-actions"><button class="btn" type="button" data-save>${$t`${icon('check')}Speichern`}</button></div>`;
  };

  async function save() {
    read();
    if (!r.name.trim() || !tidy(r.items).length) {
      D.showErrors = true;
      draw();
      if (!r.name.trim()) root.querySelector('input[name="name"]').focus();
      else toast($t('Füge mindestens eine Übung hinzu'));
      return;
    }
    r.name = r.name.trim().replace(/\s+/g, ' ');
    r.note = (r.note || '').trim();
    r.items = tidy(r.items);
    await saveRoutine(r);
    if (D.onSaved) D.onSaved(r.id);
    draft = null;
    toast($t('Gespeichert'));
    goBack(BACK);
  }
  async function remove() {
    const n = db.state.templates.filter((t) => t.mobility === existing.id).length;
    const ok = await confirmSheet({
      title: $t`„${existing.name}“ löschen?`, confirm: $t('Löschen'), danger: true,
      message: n ? n === 1 ? $t('Ein Workout benutzt sie. Dort entfällt sie beim Aufwärmen.') : $t`${n} Workouts benutzen sie. Dort entfällt sie beim Aufwärmen.` : '',
    });
    if (!ok) return;
    const putBack = await removeRoutine(existing.id);
    draft = null;
    goBack(BACK);
    undoBar($t`„${existing.name}“ gelöscht`, putBack);
  }

  draw();
  const offs = [
    bindWarmList(root, 'routine', {
      items: () => r.items, draw, before: read, first: ['stretching'], title: $t('Übungen hinzufügen'),
      bottom: () => { const a = root.querySelector('.sticky-actions'); return a ? a.getBoundingClientRect().top + 14 : window.innerHeight; },
    }),
    on(root, 'input', 'input[name]', read),
    on(root, 'keydown', 'input', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }),
    on(root, 'click', '[data-save]', save),
    on(root, 'click', '[data-delete]', remove),
    on(root, 'click', '[data-cancel]', async () => {
      if (isDirty() && !(await confirmSheet({ title: $t('Änderungen verwerfen?'), confirm: $t('Verwerfen'), cancel: $t('Weiter bearbeiten'), danger: true }))) return;
      draft = null;
      goBack(BACK);
    }),
  ];
  return () => offs.forEach((f) => f());
}
