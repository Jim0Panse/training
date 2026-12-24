// Plan fuer Turnierwochen: welche Workouts man trainiert, wenn in der Woche ein Turnier (oder ein wichtiges
// Spiel) ansteht. Er greift von selbst in jeder Woche, deren Termin als Turnierwoche eingetragen ist. Solange es
// ihn nicht gibt, gilt der normale Plan weiter.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { confirmSheet } from '../components/sheet.js';
import { dayRowHTML, slotHTML, unitHTML, openDaySheet } from '../components/plan-parts.js';
import { hasEventPlan, createEventPlan, removeEventPlan, daySlots, sportUnitsOn, planDays } from '../lib/plan.js';
import { WEEKDAYS, eventWords } from '../lib/sport.js';
import { on, esc } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';

export function render(root) {
  root.classList.add('has-topbar');
  const draw = () => {
    const normal = db.state.templates.some((t) => planDays(t).length);
    const W = eventWords(), weeks = esc(W.weeks), big = esc(W.big);
    root.innerHTML = `
      ${topbar({ title: W.weeks, back: '#/wochenplan' })}
      ${hasEventPlan() ? `
        <p class="plan-lead">${$t`Diese Workouts gelten in jeder ${esc(W.week)} statt deines normalen Plans.`}</p>
        <div class="list plan-week mt-12">${WEEKDAYS.map((_, i) => dayRowHTML(i, [...daySlots(i, 'event').map(slotHTML), ...sportUnitsOn(i).map((s) => unitHTML({ s }))])).join('')}</div>
        <p class="field-hint set-hint">${$t`Tippe auf einen Tag, um ihn zu ändern. Ob du bis zum ${big} erholt bist, siehst du im Wochenplan in der jeweiligen Woche.`}</p>
        <button class="btn btn-text danger mt-8" type="button" data-ep-del>${$t`${icon('trash')}Plan für ${weeks} löschen`}</button>`
      : `<div class="card empty bal-empty">${icon('trophy')}<strong>${$t`Eigener Plan für ${weeks}`}</strong>${$t`Lege fest, was du trainierst, wenn am Ende der Woche ein ${big} ansteht, zum Beispiel weniger Beine. In ${weeks} gilt dann von selbst dieser Plan.`}
          <div class="stack-sm mt-16">${normal ? '<button class="btn" type="button" data-ep="copy">' + $t('Normalen Plan anpassen') + '</button>' : ''}
            <button class="btn ${normal ? 'btn-secondary' : ''}" type="button" data-ep="empty">${$t('Leer beginnen')}</button></div></div>`}`;
  };
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  draw();
  const offs = [
    on(root, 'click', '[data-ep]', (e, b) => createEventPlan(b.dataset.ep === 'copy')),
    on(root, 'click', '[data-day]', (e, b) => openDaySheet(Number(b.dataset.day), { mode: 'event' })),
    on(root, 'click', '[data-ep-del]', async () => {
      const ok = await confirmSheet({ title: $t`Plan für ${eventWords().weeks} löschen?`, message: $t`In ${eventWords().weeks} gilt dann wieder dein normaler Plan. Deine Workouts und Termine bleiben.`, confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      undoBar($t('Plan gelöscht'), await removeEventPlan());
    }),
    db.subscribe(redraw),
  ];
  return () => offs.forEach((f) => f());
}
