// Blatt eines Tages im neuen Wochenplan (Teil von „Plan, Sport und Balance“, lib/trial.js). Es zeigt, was an diesem Tag war oder
// ansteht, und haelt alles bereit, was man damit tun kann: starten, in dieser Woche auf einen anderen Tag legen (mit der Angabe,
// wie gut er passt), leichter machen, auslassen, Antworten zum Sport, nachtragen. Was hier geaendert wird, gilt nur fuer diese
// Woche (lib/week-edit.js); „Plan für jeden …“ oeffnet das Blatt fuer alle Wochen (openDaySheet in plan-parts.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { openEventSheet } from './event-sheet.js';
import { openDaySheet } from './plan-parts.js';
import { bindSportCard } from './sport-card.js';
import { startLate } from './late-start.js';
import { itemRow } from './week-parts.js';
import { undoBar } from './undo.js';
import { realWeek, fitDays, bestDay } from '../lib/week.js';
import { slotKey, moveSlot, skipSlot, lightSlots } from '../lib/week-edit.js';
import { weekPlan } from '../lib/plan.js';
import { sports, sportId, sportById, sportOf, slotIntensity, slotMin, rateSport, INTENSITY, WEEKDAYS, weekdayIdx } from '../lib/sport.js';
import { startWorkout } from '../lib/workout.js';
import { pauseOn } from '../lib/streak.js';
import { dateKey, fromKey, startOfWeek, fmtDayMonth, fmtDateShort } from '../lib/format.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate, zoomNext } from '../router.js';
import { openLogSheet, openUnitSheet } from '../views/sport.js';

const exNames = (items) => (items || []).map((it) => (db.exercise(it.exerciseId) || {}).name).filter(Boolean).join(', ');
const btn = (attr, label, primary = false) => `<button class="btn btn-sm ${primary ? '' : 'btn-secondary'}" type="button" ${attr}>${label}</button>`;
const answer = (act, o, label, primary) => btn(`data-sport="${act}" data-date="${o.date}" data-start="${esc(o.start)}" data-min="${o.min}" data-slot="${esc(o.slot)}" data-of="${esc(o.of)}"`, label, primary);

/** date: der Tag. onEvent(termin): nach dem Eintragen eines Termins (die Ansicht springt in seine Woche) */
export function openDay(date, { onEvent = null } = {}) {
  const key = dateKey(date), start = startOfWeek(date), day = weekdayIdx(date);
  let moving = null; // slotKey des Workouts, dessen Tage gerade zur Wahl stehen
  let items = [];
  const s = openSheet({ title: `${WEEKDAYS[day]}, ${fmtDayMonth(date)}`, cls: 'plan-sheet day-sheet', onClose: () => offs.forEach((f) => f()) });
  const now = () => new Date();
  const current = () => start.getTime() === startOfWeek(now()).getTime();
  const top = (attr, x, ex = '') => `<button class="row" type="button" ${attr}><span class="grow">${itemRow(x)}${ex ? `<span class="dp-ex">${esc(ex)}</span>` : ''}</span>${icon('chevronRight', 'chev')}</button>`;

  // ---------- Krafttraining ----------
  const LEVEL = { good: $t('passt gut'), ok: $t('geht'), bad: $t('eher nicht') };
  const daysHTML = (x) => {
    const fits = current() ? fitDays(x.slot, now()) : WEEKDAYS.map((_, i) => ({ day: i, level: '', why: '' }));
    const best = current() ? bestDay(fits).day : -1;
    return `<div class="wp-fits">${fits.map((f) => `<button class="row wp-fit" type="button" data-to="${f.day}" ${f.day === x.slot.day ? 'aria-current="true" disabled' : ''}>
        <i class="wp-dot ${f.level}"></i><span class="grow row-title">${WEEKDAYS[f.day]}</span>
        <span class="row-value">${f.day === x.slot.day ? $t('jetzt geplant') : esc(f.why || (f.day === best ? $t('passt am besten') : LEVEL[f.level] || ''))}</span></button>`).join('')}</div>`;
  };
  const gymHTML = (x, i) => {
    if (x.state === 'running') return `<div class="list">${top('data-go="#/workout"', x)}</div>`;
    if (x.sess) return `<div class="list">${top(`data-go="#/verlauf/${esc(x.sess.id)}"`, x, exNames(x.sess.items))}</div>`;
    if (x.state === 'elsewhere') {
      const sess = realWeek(start, now()).days[x.on].items.find((y) => y.slot && slotKey(y.slot) === slotKey(x.slot));
      return `<div class="list">${top(`data-go="${sess ? `#/verlauf/${esc(sess.sess.id)}` : `#/workouts/${esc(x.t.id)}`}"`, x)}</div>`;
    }
    const head = top(`data-go="#/workouts/${esc(x.t.id)}"`, x, exNames(x.t.items));
    if (x.state === 'skipped') return `<div class="list">${head}<button class="row add-row" type="button" data-unskip="${i}">${icon('undo')}<span class="grow">${$t('Doch einplanen')}</span></button></div>`;
    const open = moving === slotKey(x.slot);
    // Passt heute eher nicht, bleibt der Knopf blass
    const now1 = current() && x.slot.day !== weekdayIdx(now()) ? fitDays(x.slot, now())[0] : null;
    const start1 = current() && !db.activeSession() ? `<button class="btn wp-start ${now1 && now1.level === 'bad' ? 'btn-secondary' : ''}" type="button" data-start="${esc(x.t.id)}">${icon('play')}${day === weekdayIdx(now()) ? $t('Starten') : x.state === 'missed' ? $t('Heute nachholen') : $t('Schon heute machen')}</button>` : '';
    return `<div class="list">${head}
        <button class="row" type="button" data-move="${i}" aria-expanded="${open}"><span class="wp-ic">${icon('calendar')}</span><span class="grow row-title">${$t('Auf einen anderen Tag legen')}</span>${icon(open ? 'chevronUp' : 'chevronDown', 'chev')}</button>
        ${open ? daysHTML(x) : ''}
        ${x.state === 'open' && !open ? `<div class="row"><span class="wp-ic">${icon('arrowDown')}</span><label class="grow" for="wp-light-${i}"><span class="row-title">${$t('Leichter machen')}</span><span class="row-sub">${$t('Ein Drittel weniger Sätze')}</span></label>
          <label class="switch"><input type="checkbox" id="wp-light-${i}" data-light="${i}" ${x.slot.light ? 'checked' : ''}><span></span></label></div>` : ''}
        ${open ? '' : `<button class="row" type="button" data-skip="${i}"><span class="wp-ic">${icon('skipNext')}</span><span class="grow"><span class="row-title">${$t('Diese Woche auslassen##Workout')}</span><span class="row-sub">${$t('Für die Streak fehlt es dann')}</span></span></button>`}
      </div>${start1}`;
  };

  // ---------- Sport ----------
  const sportHTML = (x) => {
    const u = x.unit, sp = x.sp, e = x.entry;
    const attr = u && u.event ? `data-event="${esc(u.event.id)}"` : u ? `data-unit="${esc(u.id)}"` : `data-go="#/sport"`;
    const o = { date: key, start: u ? u.start : e.start, min: u ? slotMin(u) : e.min, slot: u ? u.id : '', of: sportId(sp) };
    let acts = '';
    if (x.state === 'ask' || (x.state === 'missed' && u)) acts = `<div class="btn-row wp-acts">${answer('skip', o, $t('Nein'), false)}${answer('go', o, $t('Ja, war da'), true)}</div>`;
    else if (x.state === 'open' && key === dateKey(now())) acts = `<div class="btn-row wp-acts">${answer('skip', o, $t('Heute nicht'), false)}${answer('go', o, $t('Ich gehe hin'), true)}</div>`;
    else if (x.state === 'open') acts = `<div class="btn-row wp-acts">${answer('skip', o, $t('Fällt aus'), false)}</div>`;
    else if (x.state === 'skipped') acts = `<div class="btn-row wp-acts">${btn(`data-sport-undo="${esc(e.id)}"`, $t('Rückgängig'))}</div>`;
    else if (x.state === 'done') {
      const lv = e.effort || slotIntensity(u, sp);
      acts = `<div class="wp-effort"><span class="field-label">${$t('Wie anstrengend war es?')}</span>
          <div class="seg sm" role="tablist" aria-label="${$t('Wie anstrengend war es?')}">${INTENSITY.map(([v, l]) => `<button type="button" data-effort="${v}" data-entry="${esc(e.id)}" class="${v === lv ? 'on' : ''}" role="tab" aria-selected="${v === lv}">${l}</button>`).join('')}</div></div>
        <button class="row wp-del" type="button" data-sport-undo="${esc(e.id)}"><span class="wp-ic">${icon('undo')}</span><span class="grow row-title">${$t('Eintrag entfernen')}</span></button>`;
    }
    return `<div class="list">${top(attr, x)}${acts}</div>`;
  };

  const draw = () => {
    if (s.closed) return;
    const w = realWeek(start, now()), d = w.days[day], pause = pauseOn(key), isPast = d.past;
    items = d.items;
    const y = s.body.scrollTop;
    const add = [];
    if (isPast || d.today) {
      add.push(`<button class="row add-row" type="button" data-late>${icon('plus')}<span class="grow">${$t('Workout nachtragen')}</span></button>`);
      sports().filter((sp) => !items.some((x) => x.sp === sp && x.state !== 'missed')).forEach((sp) => add.push(`<button class="row add-row" type="button" data-log="${esc(sportId(sp))}">${icon('plus')}<span class="grow">${$t`${esc(sp.name)} nachtragen`}</span></button>`));
    }
    s.body.innerHTML = `
      ${items.length ? `<div class="stack">${items.map((x, i) => (x.kind === 'gym' ? gymHTML(x, i) : sportHTML(x))).join('')}</div>`
        : `<p class="dp-free">${isPast ? $t('An diesem Tag ist nichts eingetragen.') : $t('Frei. Für diesen Tag steht nichts im Wochenplan.')}</p>`}
      ${pause ? `<p class="field-hint mt-12">${$t`Pause bis ${fmtDateShort(fromKey(pause.to))}: Was hier steht, zählt nicht für deine Streak.`}</p>` : ''}
      ${add.length || !w.past ? `<div class="list mt-16">${add.join('')}${w.past ? '' : `<button class="row" type="button" data-edit><span class="wp-ic">${icon('repeat')}</span><span class="grow row-title">${$t`Plan für jeden ${WEEKDAYS[day]} ändern`}</span>${icon('chevronRight', 'chev')}</button>`}</div>` : ''}`;
    s.body.scrollTop = y;
  };
  const offs = [db.subscribe(draw), bindSportCard(s.body)];
  draw();

  s.body.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const D = b.dataset, x = items[D.move ?? D.skip ?? D.unskip ?? D.light];
    if (D.go) { s.close(); navigate(D.go); }
    else if (D.start) { const t = db.template(D.start); if (t) { s.close(); zoomNext('tpl-' + t.id); startWorkout(t); } }
    else if (D.move) { moving = moving === slotKey(x.slot) ? null : slotKey(x.slot); draw(); }
    else if (D.to) {
      const m = items.find((y) => y.slot && slotKey(y.slot) === moving), to = Number(D.to);
      if (!m) return;
      const undo = await moveSlot(start, m.slot, to);
      s.close();
      undoBar($t`${m.t.name}: diese Woche am ${WEEKDAYS[to]}`, undo);
    } else if (D.skip) { const undo = await skipSlot(start, x.slot); s.close(); undoBar($t`${x.t.name}: diese Woche ausgelassen`, undo); }
    else if (D.unskip) skipSlot(start, x.slot, false);
    else if (D.event) openEventSheet({ id: D.event, onSaved: onEvent });
    else if (D.unit) openUnitSheet(D.unit);
    else if (D.effort) rateSport(D.entry, D.effort);
    else if ('late' in D) { if (await startLate(date)) s.close(); }
    else if (D.log) openLogSheet(sportById(D.log), key);
    else if ('edit' in D) openDaySheet(day, { mode: weekPlan(start).mode, date, onEvent });
  });
  s.body.addEventListener('change', (e) => { const i = e.target.dataset.light; if (i != null) lightSlots(start, [items[i].slot], e.target.checked); });
}
