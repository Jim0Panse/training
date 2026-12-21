// Bausteine des Wochenplans, die mehrere Ansichten zeigen: Zeilen der Tage und das Blatt eines Tages (Woche und
// Plan fuer Turnierwochen), Karte auf der Startseite, Blatt „Wochentage“ einer Vorlage, Hinweise zu wenig
// Erholung und „nur eine Empfehlung“ (Wochenplan und Muskelbalance).

import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { openEventSheet } from './event-sheet.js';
import { planDays, workoutsOn, sportUnitsOn, isAlt, setAlt, hasPlan, hasEventPlan, weekPlan, toggleDay, applyMove, slotName, nameList } from '../lib/plan.js';
import { sport, sportIcon, weekdayIdx, eventsOn, eventTitle, eventKind, eventWords, sportEvents, eventEnd, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { templateKind, KIND_LABEL } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { addDays, dateKey, fromKey, dayDiff, startOfWeek, isoWeek, fmtNum, fmtDayMonth, fmtDateShort } from '../lib/format.js';
import { esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { openSlotSheet, openUnitSheet } from '../views/sport.js';

/** Kleines Kaestchen: Hantel, Bild des Sports oder Pokal (Spiel, Turnier), erledigt gruener Haken */
export const boxHTML = (kind, done) => `<span class="pbox ${done ? 'done' : kind}" aria-hidden="true">${icon(done ? 'check' : kind === 'sport' ? sportIcon() : kind === 'event' ? 'trophy' : 'dumbbell')}</span>`;
const unitKind = (s) => (s.event ? 'event' : 'sport');

/** Angaben nebeneinander, die nur zwischeneinander umbrechen */
export const bits = (list) => list.filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
const kindText = (t) => [KIND_LABEL[templateKind(t)], fmtEstimate(templateMinutes(t))];

// ---------- Zeilen der Tage ----------
function itemHTML(kind, title, sub, done = false, on = null) {
  return `<span class="plan-item">${boxHTML(kind, done)}
      <span class="grow"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>
      ${done ? `<span class="plan-ok">${on == null ? '' : `${WEEKDAYS_SHORT[on]} `}erledigt</span>` : ''}</span>`;
}

/** Ein Workout im Plan; s.t: das Workout, das dran ist (fehlt es, steht der ganze Wechsel da) */
export function slotHTML(s) {
  if (!s.t) return itemHTML('gym', slotName(s.ts), s.alt ? 'im Wechsel' : bits(kindText(s.ts[0])));
  const others = s.ts.filter((t) => t !== s.t);
  const sub = others.length ? bits([fmtEstimate(templateMinutes(s.t)), `im Wechsel mit ${others.length > 2 ? `${others.length} anderen` : others.map((t) => t.name).join(' und ')}`]) : bits(kindText(s.t));
  return itemHTML('gym', s.t.name, sub, s.done, s.on === s.day ? null : s.on); // an einem anderen Tag gemacht: „Mo erledigt“
}

/** Training, Spiel oder Turnier */
export function unitHTML({ s, done, skipped }) {
  const name = (s.name || '').trim();
  const what = !name ? '' : s.event ? (name === eventKind(s.event) ? '' : eventKind(s.event)) : sport().name;
  return itemHTML(unitKind(s), name || sport().name, bits([`${s.start}–${s.end} Uhr`, what, (s.place || '').trim(), skipped ? 'nicht dabei' : '']), done);
}

/** Zeile eines Tages; date: Tag im Monat (fehlt im Plan fuer Turnierwochen) */
export const dayRowHTML = (i, items, { date = null, today = false } = {}) => `<button class="row plan-day ${today ? 'today' : ''}" type="button" data-day="${i}">
      <span class="plan-date ${date ? '' : 'solo'}"><small>${WEEKDAYS_SHORT[i]}</small>${date ? `<strong>${date.getDate()}</strong>` : ''}</span>
      <span class="plan-items">${items.join('') || '<span class="plan-free">Frei</span>'}</span>
      ${icon('chevronRight', 'chev')}
    </button>`;

// ---------- Blatt eines Tages ----------
const weekLabel = (start) => { const n = dayDiff(startOfWeek(new Date()), start); return n === 0 ? 'Diese Woche' : n === 7 ? 'Nächste Woche' : `KW ${isoWeek(start).week}`; };

/** Wer ist bei einem Wechsel dran? „Diese Woche: Lower B, nächste Woche: Lower A.“ */
function turnText(day, date) {
  const parts = [];
  if (date) {
    const a = weekPlan(date), b = weekPlan(addDays(date, 7));
    [a, b].forEach((w, i) => {
      const s = w.days[day].slots[0];
      if (s && s.alt && w.mode === a.mode) parts.push(`${i ? weekLabel(w.start).replace('Nächste', 'nächste') : weekLabel(w.start)}: ${s.t.name}`);
    });
  }
  return `${parts.length ? `${parts.join(', ')}. ` : ''}Dran ist immer das, was du am längsten nicht gemacht hast.`;
}

/**
 * Workouts eines Tages an- und abwaehlen (gilt sofort), bei mehreren: im Wechsel oder alle. Mit date (Tag
 * einer bestimmten Woche) dazu Trainingszeiten, Spiele und Turniere; onEvent(termin) nach dem Eintragen.
 */
export function openDaySheet(day, { mode = 'normal', date = null, onEvent = null } = {}) {
  const s = openSheet({ title: date ? `${WEEKDAYS[day]}, ${fmtDayMonth(date)}` : WEEKDAYS[day], cls: 'plan-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const sp = sport();
    const on = workoutsOn(day, mode), alt = isAlt(day, mode);
    const rows = db.state.templates.map((t) => {
      const isOn = on.includes(t);
      const other = planDays(t, mode).filter((d) => d !== day).map((d) => WEEKDAYS_SHORT[d]);
      return `<button class="row pick-row" type="button" data-pick="${esc(t.id)}" aria-pressed="${isOn}">
          <span class="pick-dot ${isOn ? 'on' : ''}">${isOn ? icon('check') : ''}</span>
          <span class="grow"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${bits([...kindText(t), other.length ? `${isOn ? 'auch' : 'am'} ${other.join(', ')}` : ''])}</span></span>
        </button>`;
    }).join('');
    const seg = (v, label) => `<button type="button" data-alt="${v ? 1 : 0}" class="${alt === v ? 'on' : ''}" role="tab" aria-selected="${alt === v}">${label}</button>`;
    const evs = date ? eventsOn(dateKey(date)) : [];
    const units = sp && date ? [
      ...evs.map((e) => `<button class="row" type="button" data-event="${esc(e.id)}">${boxHTML('event', false)}
          <span class="grow"><span class="row-title">${esc(eventTitle(e))}</span><span class="row-sub">${bits([`${e.start}–${e.end} Uhr`, (e.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`),
      ...sportUnitsOn(day).map((u) => `<button class="row" type="button" data-unit="${esc(u.id)}">${boxHTML('sport', false)}
          <span class="grow"><span class="row-title">${esc((u.name || '').trim() || sp.name)}</span><span class="row-sub">${bits([`${u.start}–${u.end} Uhr`, evs.length ? `entfällt am ${date.getDate()}.${date.getMonth() + 1}.` : (u.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`),
    ].join('') : '';
    const y = s.body.scrollTop;
    s.body.innerHTML = `
      <p class="sk-label">${mode === 'event' ? `Workouts in jeder ${esc(eventWords().week)}` : 'Workouts jede Woche'}</p>
      <div class="list">${rows || `<button class="row add-row" type="button" data-new>${icon('plus')}<span class="grow">Neues Workout anlegen</span></button>`}</div>
      ${on.length > 1 ? `<div class="plan-alt">
        <div class="seg" role="tablist" aria-label="Mehrere Workouts an einem Tag">${seg(true, 'Im Wechsel')}${seg(false, on.length === 2 ? 'Beide' : 'Alle')}</div>
        <p class="field-hint mt-8">${alt ? esc(turnText(day, date)) : `An diesem Tag ${on.length === 2 ? 'stehen beide Workouts' : `stehen alle ${on.length} Workouts`} an.`}</p></div>` : ''}
      ${sp && date ? `<p class="sk-label">${esc(sp.name)}</p>
        <div class="list">${units}<button class="row add-row" type="button" data-unit-add>${icon('plus')}<span class="grow">Trainingszeit hinzufügen</span></button>
          <button class="row add-row" type="button" data-event-add>${icon('trophy')}<span class="grow">${esc(eventWords().add)}</span></button></div>` : ''}
      <button class="btn mt-16" type="button" data-ok>Fertig</button>`;
    s.body.scrollTop = y;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-pick]')) toggleDay(t('[data-pick]').dataset.pick, day, mode);
    else if (t('[data-alt]')) setAlt(day, t('[data-alt]').dataset.alt === '1', mode);
    else if (t('[data-event]')) openEventSheet({ id: t('[data-event]').dataset.event, onSaved: onEvent });
    else if (t('[data-event-add]')) openEventSheet({ date: dateKey(date), onSaved: onEvent });
    else if (t('[data-unit]')) openUnitSheet(t('[data-unit]').dataset.unit);
    else if (t('[data-unit-add]')) openSlotSheet({ day });
    else if (t('[data-new]')) { s.close(); navigate('#/vorlage/neu'); }
    else if (t('[data-ok]')) s.close();
  });
}

// ---------- Startseite ----------
/** Die ganze Woche auf einen Blick; fuehrt zum Wochenplan */
export function planCard(now = new Date()) {
  const sp = sport();
  const planned = hasPlan();
  const wp = weekPlan(now, now);
  const today = weekdayIdx(now);
  const total = wp.slots.length, ok = wp.slots.filter((s) => s.done).length;
  const cells = WEEKDAYS_SHORT.map((l, i) => {
    const d = wp.days[i];
    const text = [...d.slots.map((s) => `${s.t.name}${s.done ? ', erledigt' : ''}`), ...d.units.map((u) => `${u.s.event ? eventTitle(u.s.event) : sp.name}${u.done ? ', erledigt' : ''}`)].join(', ') || 'frei';
    return `<li class="pw-d ${i === today ? 'today' : ''} ${i < today ? 'past' : ''}">
        <span class="pw-l" aria-hidden="true">${l}</span>
        ${d.slots.map((s) => boxHTML('gym', s.done)).join('')}${d.units.map((u) => boxHTML(unitKind(u.s), u.done)).join('')}
        ${d.slots.length + d.units.length ? '' : '<span class="pw-free" aria-hidden="true"></span>'}
        <span class="sr-only">${WEEKDAYS[i]}: ${esc(text)}</span>
      </li>`;
  }).join('');
  const count = !planned || !total ? '' : wp.eventWeek ? `${ok} von ${total}` : ok ? `${ok} von ${total} Workouts` : `${total} ${total === 1 ? 'Workout' : 'Workouts'}`;
  const right = [wp.eventWeek ? eventWords().week : '', count].filter(Boolean).join('\u2003');
  return `<a class="card card-tap plan-card" href="#/wochenplan" data-zoom="wochenplan">
      <span class="plan-card-head">${icon('calendar')}<span class="grow">Wochenplan</span>${right ? `<small>${right}</small>` : ''}${icon('chevronRight', 'chev')}</span>
      ${planned || cells.includes('pbox') ? `<ul class="pw">${cells}</ul>` : ''}
      ${planned ? '' : '<span class="plan-card-hint">Gib deinen Workouts feste Tage, dann zeigt der Startknopf, was heute dran ist.</span>'}
    </a>`;
}

// ---------- Blatt „Wochentage“ einer Vorlage ----------
export const dayChipsHTML = (days, attr) => `<div class="day-chips">${WEEKDAYS_SHORT.map((l, i) => `<button type="button" class="chip ${days.includes(i) ? 'on' : ''}" data-${attr}="${i}" aria-pressed="${days.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>`;

/** Was an den Tagen sonst schon steht: „Di Badminton, Do Upper B“ */
export function busyText(exceptId = null) {
  const sp = sport();
  const parts = WEEKDAYS_SHORT.map((l, i) => {
    const names = [...workoutsOn(i).filter((t) => t.id !== exceptId).map((t) => t.name), ...(sportUnitsOn(i).length ? [sp.name] : [])];
    return names.length ? `${l}\u00a0${names.join(' und ')}` : '';
  }).filter(Boolean);
  return parts.length ? `Schon im Plan: ${parts.join(', ')}. Teilen sich zwei Workouts einen Tag, wechseln sie sich Woche für Woche ab.` : '';
}

/** Feste Wochentage eines Workouts waehlen; jeder Tipp gilt sofort */
export function openDaysSheet(id) {
  const t = db.template(id);
  if (!t) return;
  const s = openSheet({
    title: 'Wochentage',
    body: `<p class="row-sub">An welchen Tagen machst du „${esc(t.name)}“?</p>
      <div class="mt-12" id="dy-chips">${dayChipsHTML(planDays(t), 'dy')}</div>
      <p class="field-hint mt-12">${esc(busyText(id))}</p>
      <button class="btn mt-16" type="button" data-dy-ok>Fertig</button>`,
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
export const adviceHTML = () => `<div class="info-note plan-advice">${icon('info')}<span><strong>Nur eine Empfehlung: Dein Körpergefühl geht vor.</strong></span></div>`;

const early = (h) => (h <= 36 ? `ca. ${h} h zu früh` : `ca. ${fmtNum(h / 24, 1)} Tage zu früh`);

function conflictHTML(c) {
  const before = c.from.map(({ e }) => `${e.name} (${WEEKDAYS_SHORT[e.day]})`);
  return `<li class="plan-c">
      <div class="plan-c-head">${boxHTML(c.to.kind, false)}
        <span class="grow"><span class="plan-c-name">${esc(c.to.name)}</span><span class="plan-c-day">${WEEKDAYS[c.to.day]}</span></span>
        <span class="plan-c-early">${early(c.earlyH)}</span></div>
      <p class="plan-c-t"><b>Noch müde:</b> ${esc(nameList(c.muscles.map((m) => m.name)))}</p>
      <p class="plan-c-t"><b>Davor:</b> ${esc(nameList(before, 3))}</p>
    </li>`;
}

function moveHTML(mv) {
  const swap = mv.type === 'swap';
  const a = esc(slotName(mv.a.ts)), b = swap ? esc(slotName(mv.b.ts)) : '';
  return `<button class="bal-act plan-move" type="button" data-plan-move>
      <span class="bal-act-ic">${icon(swap ? 'swap' : 'calendar')}</span>
      <span class="grow"><span class="bal-act-ex">${swap ? `${a} und ${b} tauschen` : `${a} auf ${WEEKDAYS[mv.to]} legen`}</span>
        <span class="bal-act-tpl">${swap ? `${a} dann ${WEEKDAYS[mv.to]}, ${b} ${WEEKDAYS[mv.from]}` : `bisher ${WEEKDAYS[mv.from]}`}</span></span>
      <span class="bal-act-sets plan-take">Übernehmen</span>
    </button>`;
}

/** „Zu wenig Erholung“: welche Einheiten auf muede Muskeln treffen, dazu ein Vorschlag */
export function conflictsHTML(res, max = 3) {
  if (!res.conflicts.length) return '';
  const more = res.conflicts.length - max;
  return `<section class="card plan-conf">
      <ul>${res.conflicts.slice(0, max).map(conflictHTML).join('')}</ul>
      ${more > 0 ? `<p class="bal-sugg-foot">Dazu ${more === 1 ? 'eine weitere Einheit' : `${more} weitere Einheiten`} mit kurzer Erholung.</p>` : ''}
      ${res.move ? `<p class="plan-c-lead">Das gibt deinen Muskeln mehr Zeit:</p>${moveHTML(res.move)}`
        : res.hint ? `<p class="bal-sugg-foot">${esc(res.hint)}</p>`
        : '<p class="bal-sugg-foot">Mit deinen Terminen lässt sich das kaum entzerren. Mach an diesen Tagen etwas weniger, wenn du noch müde bist.</p>'}
    </section>`;
}

/** Vorschlag uebernehmen (Knopf aus conflictsHTML) */
export async function takeMove(mv) {
  if (!mv) return;
  await applyMove(mv);
  toast('Wochenplan angepasst');
}

// ---------- Spiele und Turniere ----------
/** Kommende Termine des Hauptsports mit „Turnier eintragen“ und dem Plan fuer Turnierwochen (Wochenplan und
 *  Hauptsport). Die Ansicht faengt data-event und data-event-add selbst. */
export function eventsListHTML(now = new Date()) {
  const W = eventWords();
  const list = sportEvents().filter((e) => eventEnd(e) >= dateKey(now));
  const rows = list.map((e) => `<button class="row" type="button" data-event="${esc(e.id)}">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">${esc(eventTitle(e))}</span><span class="row-sub">${bits([
    `${fmtDateShort(fromKey(e.date))}${e.days > 1 ? ` bis ${fmtDateShort(fromKey(eventEnd(e)))}` : ''}`, `${e.start}–${e.end} Uhr`, (e.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`).join('');
  const days = WEEKDAYS.filter((_, i) => workoutsOn(i, 'event').length);
  return `<div class="list">${rows}
      <button class="row add-row" type="button" data-event-add>${icon('plus')}<span class="grow">${esc(W.add)}</span></button>
      <a class="row" href="#/wochenplan/turnier"><span class="grow"><span class="row-title">Plan für ${esc(W.weeks)}</span><span class="row-sub">${
  !hasEventPlan() ? 'Noch nicht festgelegt' : days.length ? `Workouts am ${nameList(days, 7)}` : 'Ohne Workouts'}</span></span>${icon('chevronRight', 'chev')}</a>
    </div>`;
}
