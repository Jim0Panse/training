// Kurze Liste von Uebungen ohne Saetze: die Aufwaermuebungen eines Workouts (views/template-edit.js) und die Uebungen einer
// Mobility-Routine (views/routine-edit.js). Halten und ziehen sortiert (lib/hold-sort.js), „…“ zeigt die Ausfuehrung, macht
// eine Uebung optional oder entfernt sie. Die Liste gehoert der Ansicht und wird hier direkt geaendert.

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

const rowHTML = (it, i) => {
  const ex = db.exercise(it.exerciseId);
  return `<div class="card warm-item" data-block="${i}">
      <span class="warm-name">${esc(ex ? ex.name : $t('Unbekannte Übung'))}</span>
      ${it.optional ? `<span class="wu-tag">${$t('optional')}</span>` : ''}
      <button class="icon-btn plain sm" type="button" data-warm-more="${i}" aria-label="${$t('Optionen')}">${icon('more')}</button>
    </div>`;
};
/** Liste und Knopf; gehoeren in ein Element mit data-warm-box */
export const warmListHTML = (items, label) => `${items.length ? `<div class="warm-list">${items.map(rowHTML).join('')}</div>` : ''}
  <button class="btn btn-card warm-add" type="button" data-warm-add>${icon('plus')}${label}</button>`;

/**
 * items(): die Liste    draw(): Ansicht neu zeichnen    before(): vorher Eingaben sichern    first: Kategorien, die in der Auswahl
 * oben stehen    title: Titel der Auswahl    bottom(): untere Kante des sichtbaren Bereichs  -> Abmelden
 */
export function bindWarmList(root, { items, draw, before = () => {}, first, title, bottom }) {
  let undo = null;
  const rows = () => [...root.querySelectorAll('.warm-list > .warm-item')];

  async function add() {
    before();
    const res = await pickExercises({ title, multi: true, first });
    const put = (id) => { if (!items().some((it) => it.exerciseId === id)) items().push({ exerciseId: id }); };
    res.ids.forEach(put);
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = put;
      navigate('#/neue-uebung');
    } else if (res.ids.length) draw();
  }
  async function menu(i) {
    before();
    const it = items()[i], ex = db.exercise(it.exerciseId);
    const v = await actionSheet({
      title: ex ? ex.name : '',
      actions: [
        ...(ex ? [{ label: $t('Ausführung ansehen'), value: 'show', icon: 'info' }] : []),
        { label: it.optional ? $t('Nicht mehr optional') : $t('Als optional markieren'), value: 'optional', icon: 'check' },
        { label: $t('Entfernen'), value: 'remove', icon: 'trash', danger: true },
      ],
    });
    if (v === 'show') openExercise(ex);
    if (v === 'optional') { it.optional = !it.optional; draw(); }
    if (v === 'remove') {
      items().splice(i, 1);
      draw();
      undo = undoBar($t`${ex ? ex.name : $t('Übung')} entfernt`, () => { before(); items().splice(Math.min(i, items().length), 0, it); draw(); });
    }
  }

  const offHold = holdSort(root, {
    scroller: () => document.scrollingElement,
    list: () => root.querySelector('.warm-list'),
    card: '.warm-item',
    handle: '.warm-item',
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
    on(root, 'click', '[data-warm-add]', add),
    on(root, 'click', '[data-warm-more]', (e, b) => menu(Number(b.dataset.warmMore))),
  ];
  return () => { offs.forEach((f) => f()); offHold(); if (undo) undo.close(); };
}
