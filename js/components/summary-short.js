// Bausteine der kuerzeren Zusammenfassung (in Erprobung, lib/trial.js „summary“): ein grosser Rekord und je weiterer Uebung
// eine Zeile, der Stand der Woche und was beim naechsten Mal dran ist.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { streak } from '../lib/streak.js';
import { todayPlan } from '../lib/plan.js';
import { raiseHint } from '../lib/stats.js';
import { weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { dateKey, startOfWeek, fmtDayMonthShort, fmtKg, wu } from '../lib/format.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

// Der wichtigste Rekord zuerst: Mehr Gewicht heisst fast immer auch neues e1RM und Volumen (wie in views/session-detail.js)
const TOP = ['weight', 'reps', 'km', 'seconds', 'e1rm', 'volume'];

/** Je Uebung der wichtigste Rekord; vorn der mit dem groessten Sprung */
function topRecords(list) {
  const by = new Map();
  [...list].sort((a, b) => TOP.indexOf(a.type) - TOP.indexOf(b.type)).forEach((r) => { if (!by.has(r.exerciseId)) by.set(r.exerciseId, r); });
  const gain = (r) => (r.prev > 0 ? r.value / r.prev : 1);
  return [...by.values()].sort((a, b) => TOP.indexOf(a.type) - TOP.indexOf(b.type) || gain(b) - gain(a));
}

/** value(r, ex), prev(r, ex), label: Texte aus views/summary.js */
export function recordsShortHTML(list, { value, prev, label }) {
  const [first, ...rest] = topRecords(list);
  if (!first) return '';
  const ex = db.exercise(first.exerciseId);
  return `<h2 class="section-title sum-in" style="--i:2">${rest.length ? $t('Neue Rekorde') : $t('Neuer Rekord')}</h2>
    <a class="card rec-big rec-row sum-in" style="--i:2" href="#/uebung/${esc(first.exerciseId)}/diagramm"><span class="icon-disc gold">${icon('trophy')}</span>
      <span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span><span class="rec-big-v">${esc(value(first, ex))}</span>
        <span class="row-sub">${esc([label[first.type], prev(first, ex)].filter(Boolean).join('\u2003'))}</span></span></a>
    ${rest.length ? `<div class="list mt-12 sum-in" style="--i:2">${rest.map((r) => {
      const e = db.exercise(r.exerciseId);
      return `<a class="row" href="#/uebung/${esc(r.exerciseId)}/diagramm"><span class="grow row-title">${esc(e ? e.name : '–')}</span><span class="row-value"><strong>${esc(value(r, e))}</strong></span></a>`;
    }).join('')}</div>` : ''}`;
}

/** Stand der Woche; nur fuer ein Workout aus dieser Woche und nur mit Wochenplan oder Wochenziel */
export function weekLineHTML(s, now = new Date()) {
  const st = streak(now), w = st.week;
  if (!st.on || !w.target || dateKey(startOfWeek(new Date(s.startedAt))) !== dateKey(startOfWeek(now))) return '';
  const p = todayPlan(now), next = p.open ? { t: p.open, inDays: 0 } : p.next;
  const day = !next ? '' : next.inDays === 0 ? $t('heute') : next.inDays === 1 ? $t('morgen') : next.inDays < 7 ? WEEKDAYS[weekdayIdx(next.date)] : fmtDayMonthShort(next.date);
  return `<div class="list mt-12 sum-in" style="--i:1"><a class="row" href="#/wochenplan"><span class="pbox ${w.ok ? 'done' : ''}">${icon(w.ok ? 'check' : 'calendar')}</span>
    <span class="grow"><span class="row-title">${w.ok ? $t('Woche geschafft') : $t`${w.done} von ${w.target} Workouts diese Woche`}</span>
      ${next ? `<span class="row-sub">${$t`Als Nächstes: ${esc(next.t.name)}, ${esc(day)}`}</span>` : ''}</span>${icon('chevronRight', 'chev')}</a></div>`;
}

/** Wo beim naechsten Mal mehr Gewicht dran ist; dieselbe Regel wie die Empfehlung im Workout */
export function nextTimeHTML(s) {
  const seen = new Set();
  const rows = s.items.filter((it) => !seen.has(it.exerciseId) && seen.add(it.exerciseId))
    .map((it) => ({ ex: db.exercise(it.exerciseId), h: raiseHint(it.exerciseId, it.target ? it.target.repsMax ?? it.target.repsMin : null) })).filter((x) => x.ex && x.h);
  if (!rows.length) return '';
  return `<h2 class="section-title sum-in" style="--i:3">${$t('Beim nächsten Mal mehr Gewicht')}</h2>
    <div class="list sum-in" style="--i:3">${rows.map(({ ex, h }) => `<a class="row" href="#/uebung/${esc(ex.id)}"><span class="grow row-title">${esc(ex.name)}</span>
      ${h.kg > 0 ? `<span class="row-value"><strong>${esc(fmtKg(h.kg))} ${wu()}</strong><small>${$t('geschafft')}</small></span>` : ''}</a>`).join('')}</div>`;
}
