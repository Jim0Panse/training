// Bausteine des Wochenplans, die mehrere Ansichten zeigen: Zeilen der Tage und das Blatt eines Tages (Woche und
// Plan fuer Turnierwochen), Blatt „Wochentage“ einer Vorlage, Hinweise zu wenig
// Erholung und „nur eine Empfehlung“ (Wochenplan und Muskelbalance).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { openEventSheet, pickSport } from './event-sheet.js';
import { planDays, workoutsOn, sportUnitsOn, isAlt, setAlt, hasEventPlan, weekPlan, toggleDay, applyMove, slotName, nameList } from '../lib/plan.js';
import { sports, sportOf, sportLabel, sportIcon, eventsOn, eventTitle, eventKind, eventWords, sportEvents, eventEnd, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { templateKind, KIND_LABEL } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { pauseOn, weekGoal } from '../lib/streak.js';
import { startLate, openLate } from './late-start.js';
import { trial } from '../lib/trial.js';
import { sessionDuration } from '../lib/stats.js';
import { listText } from '../lib/i18n.js';
import { addDays, dateKey, fromKey, dayDiff, startOfWeek, isoWeek, fmtNum, fmtDayMonth, fmtDateShort, fmtDM, fmtSpan, fmtDuration } from '../lib/format.js';
import { esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { openSlotSheet, openUnitSheet } from '../views/sport.js';

/** Kleines Kaestchen: Hantel, Bild des Sports oder Pokal (Spiel, Turnier); erledigt wird es samt Bild gruen */
export const boxHTML = (kind, done) => `<span class="pbox ${kind} ${done ? 'done' : ''}" aria-hidden="true">${icon(kind === 'sport' ? sportIcon() : kind === 'event' ? 'trophy' : 'dumbbell')}</span>`;
const unitKind = (s) => (s.event ? 'event' : 'sport');

/** Angaben nebeneinander, die nur zwischeneinander umbrechen */
export const bits = (list) => list.filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
const kindText = (t) => [KIND_LABEL[templateKind(t)], fmtEstimate(templateMinutes(t))];

// ---------- Zeilen der Tage ----------
/** state: Stand fuer Vorleser („erledigt“, „nicht dabei“). Zu sehen ist er nur am Kaestchen: gruen oder nicht */
function itemHTML(kind, title, sub, done = false, state = done ? $t('erledigt') : '') {
  return `<span class="plan-item">${boxHTML(kind, done)}
      <span class="grow"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}${state ? `<span class="sr-only">${state}</span>` : ''}</span></span>`;
}

/** Ein Workout im Plan; s.t: das Workout, das in dieser Woche dran ist (ohne bestimmte Woche fehlt es, dann steht der ganze Wechsel da) */
export function slotHTML(s) {
  if (!s.t) return itemHTML('gym', slotName(s.ts), s.alt ? $t('im Wechsel') : bits(kindText(s.ts[0])));
  const other = s.done && s.on != null && s.on !== s.day; // an einem anderen Tag gemacht: „Mo erledigt“
  return itemHTML('gym', s.t.name, bits(kindText(s.t)), s.done, other ? $t`${WEEKDAYS_SHORT[s.on]} erledigt` : undefined);
}

/** Training, Spiel oder Turnier */
export function unitHTML({ s, done, skipped }) {
  const name = (s.name || '').trim(), sp = sportOf(s) || {};
  const what = !name ? '' : s.event ? (name === eventKind(s.event) ? '' : eventKind(s.event)) : sp.name;
  return itemHTML(unitKind(s), name || sp.name, bits([fmtSpan(s.start, s.end), what, (s.place || '').trim()]), done, skipped ? $t('nicht dabei') : undefined);
}

/** Zeile eines Tages; date: Tag im Monat (fehlt im Plan fuer Turnierwochen) */
export const dayRowHTML = (i, items, { date = null, today = false } = {}) => `<button class="row plan-day ${today ? 'today' : ''}" type="button" data-day="${i}">
      <span class="plan-date ${date ? '' : 'solo'}"><small>${WEEKDAYS_SHORT[i]}</small>${date ? `<strong>${date.getDate()}</strong>` : ''}</span>
      <span class="plan-items">${items.join('') || '<span class="plan-free">' + $t('Frei##Tag') + '</span>'}</span>
      ${icon('chevronRight', 'chev')}
    </button>`;

// ---------- Blatt eines Tages, zum Ansehen ----------
/**
 * Was steht an diesem Tag der laufenden Woche an? Workouts mit ihren Uebungen, Training des Hauptsports, Spiele und
 * Turniere. Offene Workouts fuehren zu ihrer Seite, erledigte in den Verlauf; „Tag bearbeiten“ oeffnet openDaySheet().
 */
export function openDayPlan(day, now = new Date()) {
  const week = startOfWeek(now), date = addDays(week, day), key = dateKey(date), past = key < dateKey(now);
  const s = openSheet({ title: `${WEEKDAYS[day]}, ${fmtDayMonth(date)}`, cls: 'plan-sheet', onClose: () => off() });
  const row = (attr, html, ex = '') => `<button class="row" type="button" ${attr}><span class="grow">${html}${ex ? `<span class="dp-ex">${esc(ex)}</span>` : ''}</span>${icon('chevronRight', 'chev')}</button>`;
  const exNames = (items) => (items || []).map((it) => (db.exercise(it.exerciseId) || {}).name).filter(Boolean).join(', ');
  const doneOn = (d) => db.doneSessions().filter((x) => dateKey(new Date(x.startedAt)) === dateKey(d));
  const draw = () => {
    if (s.closed) return;
    const wp = weekPlan(now, now), d = wp.days[day], pause = pauseOn(key);
    // Ohne feste Tage (nur ein Ziel je Woche) steht da, was man an dem Tag gemacht hat
    const gym = weekGoal() ? doneOn(date).map((x) => row(`data-sess="${esc(x.id)}"`, itemHTML('gym', x.name, esc(fmtDuration(sessionDuration(x))), true), exNames(x.items)))
      : d.slots.map((x) => {
        const sess = x.done && doneOn(addDays(week, x.on ?? day)).find((y) => y.templateId === x.t.id);
        return row(sess ? `data-sess="${esc(sess.id)}"` : `data-tpl="${esc(x.t.id)}"`, slotHTML(x), exNames(sess ? sess.items : x.t.items));
      });
    const units = d.units.map((u) => row(u.s.event ? `data-event="${esc(u.s.event.id)}"` : `data-unit="${esc(u.s.id)}"`, unitHTML(u)));
    const rows = [...gym, ...units];
    const late = trial('late') && past && !doneOn(date).length && !pause; // in Erprobung
    s.body.innerHTML = `
      ${rows.length ? `<div class="list">${rows.join('')}</div>` : `<p class="dp-free">${weekGoal() ? $t('Kein Workout an diesem Tag.') : $t('Frei. Für diesen Tag steht nichts im Wochenplan.')}</p>`}
      ${pause ? `<p class="field-hint mt-12">${$t`Pause bis ${fmtDateShort(fromKey(pause.to))}: Was hier steht, zählt nicht für deine Streak.`}</p>` : ''}
      ${late ? `<button class="btn btn-secondary mt-16" type="button" data-late>${icon('plus')}${$t('Workout nachtragen')}</button>` : ''}
      <button class="btn btn-secondary ${late ? 'mt-8' : 'mt-16'}" type="button" data-edit>${$t`${icon('pencil')}Tag bearbeiten`}</button>`;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { tpl, sess, event, unit } = b.dataset;
    if (tpl) { s.close(); navigate(`#/workouts/${tpl}`); }
    else if (sess) { s.close(); navigate(`#/verlauf/${sess}`); }
    else if (event) openEventSheet({ id: event });
    else if (unit) openUnitSheet(unit);
    else if (b.hasAttribute('data-late')) {
      // Steht fuer den Tag genau ein Workout im Plan, ist es das; sonst fragt ein Blatt
      const open = weekGoal() ? [] : weekPlan(now, now).days[day].slots.filter((x) => !x.done);
      s.close();
      if (open.length === 1) openLate(open[0].t, date); else startLate(date);
    } else if (b.hasAttribute('data-edit')) openDaySheet(day, { mode: weekPlan(now, now).mode, date });
  });
}

// ---------- Blatt eines Tages, zum Aendern ----------
const weekLabel = (start, inSentence = false) => { const n = dayDiff(startOfWeek(new Date()), start); return n === 0 ? $t('Diese Woche') : n === 7 ? (inSentence ? $t('nächste Woche##klein') : $t('Nächste Woche')) : $t`KW ${isoWeek(start).week}`; };

/** Wer ist bei einem Wechsel dran? „Diese Woche: Lower B, nächste Woche: Lower A.“ */
function turnText(day, date) {
  const parts = [];
  if (date) {
    const a = weekPlan(date), b = weekPlan(addDays(date, 7));
    [a, b].forEach((w, i) => {
      const s = w.days[day].slots[0];
      if (s && s.alt && w.mode === a.mode) parts.push(`${weekLabel(w.start, i > 0)}: ${s.t.name}`);
    });
  }
  return `${parts.length ? `${parts.join(', ')}. ` : ''}${$t('Dran ist immer das, was du am längsten nicht gemacht hast.')}`;
}

/**
 * Workouts eines Tages an- und abwaehlen (gilt sofort), bei mehreren: im Wechsel oder alle. Mit date (Tag
 * einer bestimmten Woche) dazu Trainingszeiten, Spiele und Turniere; onEvent(termin) nach dem Eintragen.
 */
export function openDaySheet(day, { mode = 'normal', date = null, onEvent = null } = {}) {
  const s = openSheet({ title: date ? `${WEEKDAYS[day]}, ${fmtDayMonth(date)}` : WEEKDAYS[day], cls: 'plan-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const all = sports();
    const on = workoutsOn(day, mode), alt = isAlt(day, mode);
    const rows = db.state.templates.map((t) => {
      const isOn = on.includes(t);
      const other = planDays(t, mode).filter((d) => d !== day).map((d) => WEEKDAYS_SHORT[d]);
      return `<button class="row pick-row" type="button" data-pick="${esc(t.id)}" aria-pressed="${isOn}">
          <span class="pick-dot ${isOn ? 'on' : ''}">${isOn ? icon('check') : ''}</span>
          <span class="grow"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${bits([...kindText(t), other.length ? (isOn ? $t`auch ${other.join(', ')}` : $t`am ${other.join(', ')}##Tage`) : ''])}</span></span>
        </button>`;
    }).join('');
    const seg = (v, label) => `<button type="button" data-alt="${v ? 1 : 0}" class="${alt === v ? 'on' : ''}" role="tab" aria-selected="${alt === v}">${label}</button>`;
    const evs = date ? eventsOn(dateKey(date)) : [];
    const units = all.length && date ? [
      ...evs.map((e) => `<button class="row" type="button" data-event="${esc(e.id)}">${boxHTML('event', false)}
          <span class="grow"><span class="row-title">${esc(eventTitle(e))}</span><span class="row-sub">${bits([fmtSpan(e.start, e.end), (e.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`),
      ...sportUnitsOn(day).map((u) => `<button class="row" type="button" data-unit="${esc(u.id)}">${boxHTML('sport', false)}
          <span class="grow"><span class="row-title">${esc((u.name || '').trim() || sportOf(u).name)}</span><span class="row-sub">${bits([fmtSpan(u.start, u.end), evs.some((e) => sportOf(e) === sportOf(u)) ? $t`entfällt am ${fmtDM(date)}` : (u.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`),
    ].join('') : '';
    const y = s.body.scrollTop;
    s.body.innerHTML = `
      <p class="sk-label">${mode === 'event' ? $t`Workouts in jeder ${esc(eventWords().week)}` : $t('Workouts jede Woche')}</p>
      <div class="list">${rows || `<button class="row add-row" type="button" data-new>${icon('plus')}<span class="grow">${$t('Neues Workout anlegen')}</span></button>`}</div>
      ${on.length > 1 ? `<div class="plan-alt">
        <div class="seg" role="tablist" aria-label="${$t('Mehrere Workouts an einem Tag')}">${seg(true, $t('Im Wechsel'))}${seg(false, on.length === 2 ? $t('Beide') : $t('Alle##Workouts'))}</div>
        <p class="field-hint mt-8">${alt ? esc(turnText(day, date)) : on.length === 2 ? $t('An diesem Tag stehen beide Workouts an.') : $t`An diesem Tag stehen alle ${on.length} Workouts an.`}</p></div>` : ''}
      ${all.length && date ? `<p class="sk-label">${esc(sportLabel())}</p>
        <div class="list">${units}<button class="row add-row" type="button" data-unit-add>${icon('plus')}<span class="grow">${$t('Trainingszeit hinzufügen')}</span></button>
          <button class="row add-row" type="button" data-event-add>${icon('trophy')}<span class="grow">${esc(eventWords().add)}</span></button></div>` : ''}
      <button class="btn mt-16" type="button" data-ok>${$t('Fertig')}</button>`;
    s.body.scrollTop = y;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', async (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-pick]')) toggleDay(t('[data-pick]').dataset.pick, day, mode);
    else if (t('[data-alt]')) setAlt(day, t('[data-alt]').dataset.alt === '1', mode);
    else if (t('[data-event]')) openEventSheet({ id: t('[data-event]').dataset.event, onSaved: onEvent });
    else if (t('[data-event-add]')) { const sportId = await pickSport(); if (sportId) openEventSheet({ sportId, date: dateKey(date), onSaved: onEvent }); }
    else if (t('[data-unit]')) openUnitSheet(t('[data-unit]').dataset.unit);
    else if (t('[data-unit-add]')) { const sportId = await pickSport(); if (sportId) openSlotSheet({ sportId, day }); }
    else if (t('[data-new]')) { s.close(); navigate('#/vorlage/neu'); }
    else if (t('[data-ok]')) s.close();
  });
}

// ---------- Blatt „Wochentage“ einer Vorlage ----------
export const dayChipsHTML = (days, attr) => `<div class="day-chips">${WEEKDAYS_SHORT.map((l, i) => `<button type="button" class="chip ${days.includes(i) ? 'on' : ''}" data-${attr}="${i}" aria-pressed="${days.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>`;

/** Was an den Tagen sonst schon steht: „Di Badminton, Do Upper B“ */
export function busyText(exceptId = null) {
  const parts = WEEKDAYS_SHORT.map((l, i) => {
    const names = [...workoutsOn(i).filter((t) => t.id !== exceptId).map((t) => t.name), ...new Set(sportUnitsOn(i).map((u) => sportOf(u).name))];
    return names.length ? `${l}\u00a0${listText(names)}` : '';
  }).filter(Boolean);
  return parts.length ? $t`Schon im Plan: ${parts.join(', ')}. Teilen sich zwei Workouts einen Tag, wechseln sie sich Woche für Woche ab.` : '';
}

/** Feste Wochentage eines Workouts waehlen; jeder Tipp gilt sofort */
export function openDaysSheet(id) {
  const t = db.template(id);
  if (!t) return;
  const s = openSheet({
    title: $t('Wochentage'),
    body: `<p class="row-sub">${$t`An welchen Tagen machst du „${esc(t.name)}“?`}</p>
      <div class="mt-12" id="dy-chips">${dayChipsHTML(planDays(t), 'dy')}</div>
      <p class="field-hint mt-12">${esc(busyText(id))}</p>
      <button class="btn mt-16" type="button" data-dy-ok>${$t('Fertig')}</button>`,
  });
  s.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-dy]');
    if (b) {
      const now = !b.classList.contains('on');
      b.classList.toggle('on', now);
      b.setAttribute('aria-pressed', now);
      await toggleDay(id, Number(b.dataset.dy));
    } else if (e.target.closest('[data-dy-ok]')) s.close();
  });
}

// ---------- Bewertung ----------
/** Deutlich machen: Die Rechnung ist nur eine Empfehlung */
export const adviceHTML = () => `<div class="info-note plan-advice">${icon('info')}<span><strong>${$t('Die Wochenplananalyse ist nur eine Empfehlung: Dein Körpergefühl geht vor.')}</strong></span></div>`;

const early = (h) => (h <= 36 ? $t`ca. ${h} h zu früh` : $t`ca. ${fmtNum(h / 24, 1)} Tage zu früh`);

function conflictHTML(c) {
  const before = c.from.map(({ e }) => `${e.name} (${WEEKDAYS_SHORT[e.day]})`);
  return `<li class="plan-c">
      <div class="plan-c-head">${boxHTML(c.to.kind, false)}
        <span class="grow"><span class="plan-c-name">${esc(c.to.name)}</span><span class="plan-c-day">${WEEKDAYS[c.to.day]}</span></span>
        <span class="plan-c-early">${early(c.earlyH)}</span></div>
      <p class="plan-c-t"><b>${$t('Noch müde:')}</b> ${esc(nameList(c.muscles.map((m) => m.name)))}</p>
      <p class="plan-c-t"><b>${$t('Davor:')}</b> ${esc(nameList(before, 3))}</p>
    </li>`;
}

function moveHTML(mv) {
  const swap = mv.type === 'swap';
  const a = esc(slotName(mv.a.ts)), b = swap ? esc(slotName(mv.b.ts)) : '';
  return `<button class="bal-act plan-move" type="button" data-plan-move>
      <span class="bal-act-ic">${icon(swap ? 'swap' : 'calendar')}</span>
      <span class="grow"><span class="bal-act-ex">${swap ? $t`${a} und ${b} tauschen` : $t`${a} auf ${WEEKDAYS[mv.to]} legen`}</span>
        <span class="bal-act-tpl">${swap ? $t`${a} dann ${WEEKDAYS[mv.to]}, ${b} ${WEEKDAYS[mv.from]}` : $t`bisher ${WEEKDAYS[mv.from]}`}</span></span>
      <span class="bal-act-sets plan-take">${$t('Übernehmen')}</span>
    </button>`;
}

/** „Zu wenig Erholung“: welche Einheiten auf muede Muskeln treffen, dazu ein Vorschlag */
export function conflictsHTML(res, max = 3) {
  if (!res.conflicts.length) return '';
  const more = res.conflicts.length - max;
  return `<section class="card plan-conf">
      <ul>${res.conflicts.slice(0, max).map(conflictHTML).join('')}</ul>
      ${more > 0 ? `<p class="bal-sugg-foot">${more === 1 ? $t('Dazu eine weitere Einheit mit kurzer Erholung.') : $t`Dazu ${more} weitere Einheiten mit kurzer Erholung.`}</p>` : ''}
      ${res.move ? `<p class="plan-c-lead">${$t('Das gibt deinen Muskeln mehr Zeit:')}</p>${moveHTML(res.move)}`
        : res.hint ? `<p class="bal-sugg-foot">${esc(res.hint)}</p>`
        : '<p class="bal-sugg-foot">' + $t('Mit deinen Terminen lässt sich das kaum entzerren. Mach an diesen Tagen etwas weniger, wenn du noch müde bist.') + '</p>'}
    </section>`;
}

/** Vorschlag uebernehmen (Knopf aus conflictsHTML) */
export async function takeMove(mv) {
  if (!mv) return;
  await applyMove(mv);
  toast($t('Wochenplan angepasst'));
}

// ---------- Spiele und Turniere ----------
/** Kommende Termine des Hauptsports mit „Turnier eintragen“ und dem Plan fuer Turnierwochen (Wochenplan und
 *  Hauptsport). Die Ansicht faengt data-event und data-event-add selbst. */
export function eventsListHTML(now = new Date(), sp = null) {
  const W = eventWords(sp);
  const list = sportEvents(sp).filter((e) => eventEnd(e) >= dateKey(now));
  const rows = list.map((e) => `<button class="row" type="button" data-event="${esc(e.id)}">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">${esc(eventTitle(e))}</span><span class="row-sub">${bits([
    e.days > 1 ? $t`${fmtDateShort(fromKey(e.date))} bis ${fmtDateShort(fromKey(eventEnd(e)))}` : fmtDateShort(fromKey(e.date)), fmtSpan(e.start, e.end), (e.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`).join('');
  return `<div class="list">${rows}
      <button class="row add-row" type="button" data-event-add>${icon('plus')}<span class="grow">${esc(W.add)}</span></button>
      <a class="row" href="#/wochenplan/turnier"><span class="grow"><span class="row-title">${$t`Plan für ${esc(W.weeks)}`}</span>${
  hasEventPlan() ? '' : `<span class="row-sub">${$t('Noch nicht festgelegt')}</span>`}</span>${icon('chevronRight', 'chev')}</a>
    </div>`;
}
