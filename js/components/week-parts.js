// Bausteine der neuen Woche (Teil von „Plan, Sport und Balance“, lib/trial.js): eine Einheit als Zeile, der Hinweis der Woche.
// Benutzt von views/week.js, components/day-sheet.js und components/today-card.js. Gerechnet wird in lib/week.js.

import { $t } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';
import { esc } from '../lib/dom.js';
import { undoBar } from './undo.js';
import { bits } from './plan-parts.js';
import { itemName } from '../lib/week.js';
import { sportIcon, entryStart, entryEnd, eventKind, WEEKDAYS_SHORT } from '../lib/sport.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { sessionDuration } from '../lib/stats.js';
import { fmtSpan, fmtTimeSpan, fmtDuration } from '../lib/format.js';

/** Kaestchen einer Einheit: gruen, wenn sie war; gestrichelt, wenn sie schon an einem anderen Tag war; grau, wenn sie ausfiel */
export function boxOf(x) {
  const sym = x.kind === 'gym' ? 'dumbbell' : x.kind === 'event' ? 'trophy' : sportIcon(x.sp);
  const cls = x.state === 'done' ? 'done' : x.state === 'elsewhere' ? 'ghost' : ['missed', 'skipped'].includes(x.state) ? 'off' : '';
  return `<span class="pbox ${x.kind} ${cls}" aria-hidden="true">${icon(x.state === 'elsewhere' ? 'check' : sym)}</span>`;
}

const STATE = { missed: $t('nicht gemacht'), skipped: $t('ausgelassen'), running: $t('läuft gerade') };
/** Was unter dem Namen steht: bei Gemachtem, wie es war, sonst, was ansteht */
export function subOf(x) {
  if (x.kind === 'gym') {
    if (x.state === 'done') return [fmtDuration(sessionDuration(x.sess)), x.from != null ? $t`geplant war ${WEEKDAYS_SHORT[x.from]}` : ''];
    if (x.state === 'elsewhere') return [$t`schon am ${WEEKDAYS_SHORT[x.on]} gemacht`];
    if (x.state !== 'open') return [STATE[x.state]];
    return [fmtEstimate(templateMinutes(x.t)), x.slot.light ? $t('diesmal leichter') : '', x.slot.home != null ? $t`von ${WEEKDAYS_SHORT[x.slot.home]} verlegt` : ''];
  }
  const name = itemName(x), what = x.kind === 'event' && x.unit ? eventKind(x.unit.event) : x.sp.name;
  const span = x.state === 'done' ? fmtTimeSpan(entryStart(x.entry), entryEnd(x.entry)) : x.unit ? fmtSpan(x.unit.start, x.unit.end) : '';
  if (x.state === 'skipped') return [$t('nicht dabei')];
  if (x.state === 'missed') return [$t('nicht eingetragen')];
  return [span, what === name ? '' : what, x.state === 'open' && x.unit ? (x.unit.place || '').trim() : ''];
}

/** Zeile einer Einheit; sub: eigene zweite Zeile statt der aus subOf() */
export function itemRow(x, { sub = null } = {}) {
  const ask = x.state === 'ask' ? `<span class="wp-ask">${$t('Warst du da?')}</span>\u2003` : '';
  return `<span class="plan-item wp-item is-${x.state}">${boxOf(x)}
      <span class="grow"><span class="row-title">${esc(itemName(x))}</span><span class="row-sub">${ask}${sub ?? bits(subOf(x))}</span>${x.state === 'done' ? `<span class="sr-only">${$t('erledigt')}</span>` : ''}</span></span>`;
}

// ---------- Hinweis der Woche ----------
/** Karte zu weekHint() aus lib/week.js. Die Ansicht faengt data-hint und data-hint-hide mit runHint() */
export const hintHTML = (h) => (h ? `<section class="card wp-hint">
      <div class="wp-hint-top"><span class="icon-disc sm">${icon(h.icon)}</span>
        <div class="grow"><strong>${esc(h.title)}</strong><p>${esc(h.text)}</p></div>
        <button class="icon-btn plain sm" type="button" data-hint-hide aria-label="${$t('Hinweis ausblenden')}">${icon('close')}</button></div>
      <div class="btn-row wp-hint-acts">${h.actions.map((a, i) => `<button class="btn btn-sm ${i || a.soft ? 'btn-secondary' : ''}" type="button" data-hint="${i}">${esc(a.label)}</button>`).join('')}</div>
    </section>` : '');
export async function runHint(h, i) {
  const a = h && h.actions[i];
  if (a) undoBar(a.done, await a.run());
}
export async function dropHint(h) {
  if (h) undoBar($t('Hinweis für diese Woche ausgeblendet'), await h.hide());
}
