// Bausteine des Wochenplans, die mehrere Ansichten zeigen: Karte auf der Startseite, Blatt „Wochentage“
// einer Vorlage, Hinweise zu wenig Erholung und „nur eine Empfehlung“ (Wochenplan und Muskelbalance).

import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { planDays, workoutsOn, sportUnitsOn, hasPlan, weekDone, toggleDay, applyMove, nameList } from '../lib/plan.js';
import { sport, sportIcon, entryOn, weekdayIdx, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { startOfWeek, addDays, dateKey, fmtNum } from '../lib/format.js';
import { esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Was steht an einem Wochentag dieser Woche? -> { date, workouts: [{ t, done, on }], units: [{ s, done, skipped }] }; on: Tag, an dem es war */
export function planDay(day, now = new Date(), done = weekDone(now)) {
  const date = addDays(startOfWeek(now), day);
  const e = entryOn(dateKey(date));
  return {
    date,
    workouts: workoutsOn(day).map((t) => ({ t, done: done.has(`${t.id}|${day}`), on: done.get(`${t.id}|${day}`) })),
    units: sportUnitsOn(day).map((s) => ({ s, done: !!e && e.status === 'done', skipped: !!e && e.status === 'skipped' })),
  };
}

/** Kleines Kaestchen: Hantel bzw. Bild des Sports, erledigt gruener Haken */
export const boxHTML = (kind, done) => `<span class="pbox ${done ? 'done' : kind}" aria-hidden="true">${icon(done ? 'check' : kind === 'sport' ? sportIcon() : 'dumbbell')}</span>`;

// ---------- Startseite ----------
/** Die ganze Woche auf einen Blick; fuehrt zum Wochenplan */
export function planCard(now = new Date()) {
  const sp = sport();
  const planned = hasPlan();
  const done = weekDone(now);
  const today = weekdayIdx(now);
  let total = 0, ok = 0;
  const cells = WEEKDAYS_SHORT.map((l, i) => {
    const d = planDay(i, now, done);
    total += d.workouts.length;
    ok += d.workouts.filter((w) => w.done).length;
    const text = [...d.workouts.map((w) => `${w.t.name}${w.done ? ', erledigt' : ''}`), ...d.units.map((u) => `${sp.name}${u.done ? ', erledigt' : ''}`)].join(', ') || 'frei';
    return `<li class="pw-d ${i === today ? 'today' : ''} ${i < today ? 'past' : ''}">
        <span class="pw-l" aria-hidden="true">${l}</span>
        ${d.workouts.map((w) => boxHTML('gym', w.done)).join('')}${d.units.map((u) => boxHTML('sport', u.done)).join('')}
        ${d.workouts.length + d.units.length ? '' : '<span class="pw-free" aria-hidden="true"></span>'}
        <span class="sr-only">${WEEKDAYS[i]}: ${esc(text)}</span>
      </li>`;
  }).join('');
  const right = planned ? (ok ? `${ok} von ${total} Workouts` : `${total} ${total === 1 ? 'Workout' : 'Workouts'}`) : '';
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
  return parts.length ? `Schon im Plan: ${parts.join(', ')}.` : '';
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
export const adviceHTML = () => `<div class="info-note plan-advice">${icon('info')}<span><strong>Nur eine Empfehlung: Dein Körpergefühl geht vor.</strong> Die App kennt deine Sätze und Termine, aber nicht deinen Schlaf, deinen Stress oder deinen Muskelkater.</span></div>`;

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
  return `<button class="bal-act plan-move" type="button" data-plan-move>
      <span class="bal-act-ic">${icon(swap ? 'swap' : 'calendar')}</span>
      <span class="grow"><span class="bal-act-ex">${swap ? `${esc(mv.t.name)} und ${esc(mv.t2.name)} tauschen` : `${esc(mv.t.name)} auf ${WEEKDAYS[mv.to]} legen`}</span>
        <span class="bal-act-tpl">${swap ? `${esc(mv.t.name)} dann ${WEEKDAYS[mv.to]}, ${esc(mv.t2.name)} ${WEEKDAYS[mv.from]}` : `bisher ${WEEKDAYS[mv.from]}`}</span></span>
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
        : '<p class="bal-sugg-foot">Mit deinen Terminen lässt sich das kaum entzerren. Mach an diesen Tagen etwas weniger, wenn du noch müde bist.</p>'}
    </section>`;
}

/** Vorschlag uebernehmen (Knopf aus conflictsHTML) */
export async function takeMove(mv) {
  if (!mv) return;
  await applyMove(mv);
  toast('Wochenplan angepasst');
}
