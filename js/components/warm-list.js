// Kurze Liste ohne Saetze: Aufwaermen und Mobility eines Workouts (views/template-edit.js) und die Uebungen einer Routine
// (views/routine-edit.js). Ein Eintrag ist eine Uebung aus der Datenbank oder ein eigener Name, den man direkt in die Zeile
// schreibt; beide koennen eine Notiz haben. Halten und ziehen sortiert (lib/hold-sort.js), „…“ zeigt die Ausfuehrung, macht
// einen Eintrag optional oder entfernt ihn. Die Liste gehoert der Ansicht und wird hier direkt geaendert.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { actionSheet } from './sheet.js';
import { pickExercises } from './exercise-picker.js';
import { openExercise } from './exercise-sheet.js';
import { undoBar } from './undo.js';
import { holdSort, glide } from '../lib/hold-sort.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { prefill } from '../views/exercise-edit.js';

// Die Felder fuer Name und Notiz wachsen mit dem Text: data-v haelt eine unsichtbare Kopie (css .warm-grow)
const grow = (cls, attr, value, max, hint, label, key) => `<span class="${cls} warm-grow" data-v="${esc(value)}"><textarea ${attr} rows="1" maxlength="${max}" autocomplete="off" enterkeyhint="${key}" placeholder="${hint}" aria-label="${label}">${esc(value)}</textarea></span>`;
const rowHTML = (it, i, notes) => {
  const ex = it.exerciseId ? db.exercise(it.exerciseId) : null;
  return `<div class="card warm-item" data-block="${i}">
      <div class="warm-top">
        ${it.exerciseId ? `<span class="warm-name">${esc(ex ? ex.name : $t('Unbekannte Übung'))}</span>`
          : grow('warm-name', `data-warm-name="${i}"`, it.name || '', 160, $t('Eigener Name'), $t('Eigener Name'), 'next')}
        ${it.optional ? `<span class="wu-tag">${$t('optional')}</span>` : ''}
        <button class="icon-btn plain sm" type="button" data-warm-more="${i}" aria-label="${$t('Optionen')}">${icon('more')}</button>
      </div>
      ${notes || it.note != null ? grow('warm-note', `data-warm-note="${i}"`, it.note || '', 120, notes ? $t('Notiz, z. B. 5 min') : $t('Notiz'), $t('Notiz'), 'done') : ''}
    </div>`;
};
/**
 * Liste mit den zwei Wegen, etwas hinzuzufuegen. key unterscheidet mehrere Listen auf einer Seite; notes: jede Zeile hat gleich ein
 * Feld fuer die Notiz, sonst nur auf Wunsch; top: Zeile, die fest darueber steht
 */
export const warmListHTML = (key, items, { notes = false, top = '' } = {}) => `<div class="warm-box" data-warm="${key}">
    ${top}
    ${items.length ? `<div class="warm-list">${items.map((it, i) => rowHTML(it, i, notes)).join('')}</div>` : ''}
    <div class="btn-row">
      <button class="btn btn-card warm-add" type="button" data-warm-add>${icon('plus')}${$t('Übung')}</button>
      <button class="btn btn-card warm-add" type="button" data-warm-free>${icon('pencil')}${$t('Eigener Name')}</button>
    </div>
  </div>`;

/**
 * items(): die Liste    draw(): Ansicht neu zeichnen    before(): vorher Eingaben sichern    first: Kategorien, die in der Auswahl
 * oben stehen    title: Titel der Auswahl    bottom(): untere Kante des sichtbaren Bereichs  -> Abmelden
 */
export function bindWarmList(root, key, { items, draw, before = () => {}, first, title, bottom }) {
  let undo = null;
  const at = `[data-warm="${key}"]`;
  const rows = () => [...root.querySelectorAll(`${at} .warm-item[data-block]`)];
  const focus = (sel) => { const f = root.querySelector(`${at} ${sel}`); if (f) { f.focus(); if (f.value) f.setSelectionRange(f.value.length, f.value.length); } };

  async function add() {
    before();
    const res = await pickExercises({ title, multi: true, first, free: true });
    const put = (id) => { if (!items().some((it) => it.exerciseId === id)) items().push({ exerciseId: id }); };
    res.ids.forEach(put);
    if (res.own) items().push({ name: res.own });
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = put;
      navigate('#/neue-uebung');
    } else if (res.ids.length || res.own) draw();
  }
  /** Leere Zeile zum Hineinschreiben (gleich im Tipp, sonst oeffnet iOS die Tastatur nicht); eine schon leere wird benutzt */
  function addFree() {
    before();
    let i = items().findIndex((it) => !it.exerciseId && !(it.name || '').trim());
    if (i < 0) { i = items().push({ name: '' }) - 1; draw(); }
    focus(`[data-warm-name="${i}"]`);
  }
  async function menu(i) {
    before();
    const it = items()[i], ex = it.exerciseId ? db.exercise(it.exerciseId) : null, name = ex ? ex.name : it.name || '';
    const v = await actionSheet({
      title: name,
      actions: [
        ...(ex ? [{ label: $t('Ausführung ansehen'), value: 'show', icon: 'info' }] : []),
        ...(root.querySelector(`${at} [data-warm-note="${i}"]`) ? [] : [{ label: $t('Notiz schreiben'), value: 'note', icon: 'note' }]),
        { label: it.optional ? $t('Nicht mehr optional') : $t('Als optional markieren'), value: 'optional', icon: 'check' },
        { label: $t('Entfernen'), value: 'remove', icon: 'trash', danger: true },
      ],
    });
    if (v === 'show') openExercise(ex);
    if (v === 'note') { it.note = ''; draw(); focus(`[data-warm-note="${i}"]`); }
    if (v === 'optional') { it.optional = !it.optional; draw(); }
    if (v === 'remove') {
      items().splice(i, 1);
      draw();
      if (name.trim()) undo = undoBar($t`${name} entfernt`, () => { before(); items().splice(Math.min(i, items().length), 0, it); draw(); });
    }
  }

  const offHold = holdSort(root, {
    scroller: () => document.scrollingElement,
    list: () => root.querySelector(`${at} .warm-list`),
    card: `${at} .warm-item[data-block]`,
    handle: `${at} .warm-item[data-block]`,
    bounds: () => { const h = root.querySelector('.topbar'); return { top: h ? h.getBoundingClientRect().bottom : 0, bottom: bottom() }; },
    onLift: () => { const a = document.activeElement; if (a && a.matches && a.matches('input, textarea')) a.blur(); before(); },
    onDrop: (order, el, changed) => {
      if (!changed) return;
      const tops = new Map(rows().map((c) => [c.dataset.block, c.getBoundingClientRect().top]));
      const list = items();
      list.splice(0, list.length, ...order.map((k) => list[Number(k)]));
      draw();
      glide(new Map(rows().map((c, k) => [c, tops.get(order[k])]).filter(([, top]) => top != null)));
    },
  });
  const offs = [
    on(root, 'click', `${at} [data-warm-add]`, add),
    on(root, 'click', `${at} [data-warm-free]`, addFree),
    on(root, 'click', `${at} [data-warm-more]`, (e, b) => menu(Number(b.dataset.warmMore))),
    on(root, 'input', `${at} .warm-grow textarea`, (e, f) => {
      if (f.value.includes('\n')) f.value = f.value.replace(/\n+/g, ' '); // eingefuegter Text
      f.parentElement.dataset.v = f.value;
      if (f.dataset.warmName) items()[Number(f.dataset.warmName)].name = f.value; else items()[Number(f.dataset.warmNote)].note = f.value;
    }),
    on(root, 'keydown', `${at} [data-warm-note]`, (e, f) => { if (e.key === 'Enter') { e.preventDefault(); f.blur(); } }),
    // „Weiter“ auf der Tastatur: gleich die naechste Zeile, aus einer leeren heraus ist die Liste fertig
    on(root, 'keydown', `${at} [data-warm-name]`, (e, f) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (f.value.trim()) addFree(); else f.blur();
    }),
  ];
  return () => { offs.forEach((f) => f()); offHold(); if (undo) undo.close(); };
}
