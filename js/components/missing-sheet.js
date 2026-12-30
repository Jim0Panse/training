// „Was fehlt noch?“ (in Erprobung, lib/trial.js): Zeile in der Kachel „Muskeln“ und ihr Blatt. Gegen Ende der Woche nennt
// die Zeile die Muskeln gleich beim Namen (Wunsch des Nutzers), vorher fuehrt sie nur ins Blatt.

import { $t } from '../lib/i18n.js';
import { weekGaps } from '../lib/next-step.js';
import { openSheet } from './sheet.js';
import { nameList } from '../lib/plan.js';
import { weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { fmtNum } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { balanceOn } from '../lib/trial.js';

const FRIDAY = 4;
const MANY = 6; // mehr Namen helfen nicht mehr

export function missingRowHTML(now = new Date()) {
  const g = weekGaps(now), late = !g.rest.length || weekdayIdx(now) >= FRIDAY;
  const names = nameList(g.short.map((m) => m.name), 3);
  const text = !late ? $t('Was fehlt diese Woche noch?') : g.short.length > MANY ? $t`Diese Woche fehlen noch ${g.short.length} Muskeln` : g.short.length ? $t`Diese Woche fehlt noch: ${esc(names)}` : $t('Diese Woche kommt kein Muskel zu kurz');
  return `<button class="miss-row" type="button" data-missing><span class="grow">${text}</span>${icon('chevronRight')}</button>`;
}

const rowHTML = (m, by) => `<button class="row miss-m" type="button" data-go="#/muskel/${esc(m.id)}">
    <span class="grow"><span class="row-title">${esc(m.name)}</span>${by && m.by.length ? `<span class="row-sub">${m.by.map((s) => `${WEEKDAYS[s.day]}: ${esc(s.t.name)}`).join('\u2003')}</span>` : ''}</span>
    <span class="row-value"><strong>${m.after > m.sets ? `${fmtNum(m.sets, 1)} → ${fmtNum(m.after, 1)}` : fmtNum(m.sets, 1)}</strong><small>${$t`von mind. ${m.min}`}</small></span></button>`;
const group = (title, list, by) => (list.length ? `<h3 class="plan-h3">${title}</h3><div class="list">${list.map((m) => rowHTML(m, by)).join('')}</div>` : '');

export function openMissing() {
  const suggest = balanceOn();
  const g = weekGaps(), one = g.rest.length === 1 ? g.rest[0] : null, by = !one;
  const s = openSheet({
    title: $t('Was fehlt noch?'),
    body: `<p class="field-hint">${one ? $t`Sätze dieser Woche je Muskel, mit dem, was „${esc(one.t.name)}“ am ${WEEKDAYS[one.day]} noch bringt.` : g.rest.length ? $t('Sätze dieser Woche je Muskel, mit dem, was deine geplanten Workouts bis Sonntag noch bringen.') : $t('Sätze dieser Woche je Muskel. Bis Sonntag ist kein Workout mehr geplant.')}</p>
      ${g.late.length ? `<div class="list mt-12">${g.late.map((x) => `<button class="row" type="button" data-go="#/workouts/${esc(x.s.t.id)}"><span class="pbox">${icon('dumbbell')}</span><span class="grow"><span class="row-title">${$t`„${esc(x.s.t.name)}“ nachholen`}</span><span class="row-sub">${x.helps.length === 1 ? $t`Hilft: ${esc(x.helps[0].name)}` : $t`Hilft ${x.helps.length} Muskeln`}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}</div>` : ''}
      ${group($t('Bleibt zu kurz'), g.short, by)}${group($t('Bringt dein Plan noch'), g.coming, by)}
      ${g.fine.length ? `<h3 class="plan-h3">${$t('Schon genug')}</h3><p class="miss-fine">${esc(g.fine.map((m) => m.name).join(', '))}</p>` : ''}
      <button class="btn btn-secondary mt-16" type="button" data-go="${suggest && g.short.length ? '#/muskelbalance/plan' : '#/wochenplan'}">${suggest && g.short.length ? $t('Passende Übungen vorschlagen') : $t('Zum Wochenplan')}</button>`,
  });
  on(s.body, 'click', '[data-go]', (e, b) => { s.close(); navigate(b.dataset.go); });
}
