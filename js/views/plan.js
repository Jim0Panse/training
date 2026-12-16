// Wochenplan: eine Woche von Montag bis Sonntag, Workouts mit festem Tag und die Trainingszeiten, Spiele und
// Turniere des Hauptsports zusammen; Pfeile oder Wischen fuehren in spaetere Wochen. Tipp auf einen Tag oeffnet
// sein Blatt zum Planen. Darunter Spiele und Turniere und die Bewertung: in normalen Wochen nach der
// Muskelbalance (lib/plan.js), vor einem Spiel oder Turnier die Frage, ob man bis dahin erholt ist.

import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML, legendBalance } from '../components/body-map.js';
import { findingHTML, stripHTML } from '../components/balance-parts.js';
import { boxHTML, bits, slotHTML, unitHTML, dayRowHTML, openDaySheet, conflictsHTML, adviceHTML, takeMove } from '../components/plan-parts.js';
import { openEventSheet } from '../components/event-sheet.js';
import { analyzePlan, analyzeWeek, weekPlan, planStatus, isOver, hasPlan, hasEventPlan, workoutsOn, nameList, PLAN_COUNT_LABEL } from '../lib/plan.js';
import { byNeed, topFindings } from '../lib/balance.js';
import { sport, sportEvents, eventTitle, eventEnd, weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { isoWeek, dateKey, fromKey, startOfWeek, addDays, dayDiff, fmtDateShort, fmtDayMonthShort } from '../lib/format.js';
import { pager } from '../lib/pager.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const MAX_WEEKS = 52; // so weit voraus laesst sich blaettern
let rememberedWeek = null;

// ---------- Woche ----------
/** Zeile ueber der Woche: „4 Workouts  2× Badminton  1 Tag frei“ */
function summaryText(wp) {
  const n = wp.slots.length;
  const units = wp.days.reduce((a, d) => a + d.units.filter((u) => !u.s.event).length, 0);
  const free = wp.days.filter((d) => !d.slots.length && !d.units.length).length;
  return [n ? `${n} ${n === 1 ? 'Workout' : 'Workouts'}` : 'Noch kein Workout', units ? `${units}× ${sport().name}` : '',
    free ? `${free} ${free === 1 ? 'Tag' : 'Tage'} frei` : 'Kein Tag frei'].filter(Boolean).join('\u2003');
}

const inWeeks = (week) => { const n = dayDiff(startOfWeek(new Date()), week) / 7; return n === 0 ? 'Diese Woche' : n === 1 ? 'Nächste Woche' : `In ${n} Wochen`; };

/** Turnierwoche: welcher Plan gilt, mit Weg zum Festlegen */
function eventWeekHTML(wp) {
  if (!wp.eventWeek) return '';
  const own = hasEventPlan();
  return `<a class="card card-tap plan-ev" href="#/wochenplan/turnier">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">Turnierwoche</span><span class="row-sub">${own ? 'Es gilt dein Plan für Turnierwochen.' : 'Noch gilt dein normaler Plan.'}</span></span>
      <span class="plan-take">${own ? 'Ändern' : 'Festlegen'}</span></a>`;
}

function weekHTML(wp, now) {
  return WEEKDAYS.map((_, i) => dayRowHTML(i, [...wp.days[i].slots.map(slotHTML), ...wp.days[i].units.map(unitHTML)],
    { date: wp.days[i].date, today: wp.current && i === weekdayIdx(now) })).join('');
}

// ---------- Spiele und Turniere ----------
function eventsHTML(now) {
  const list = sportEvents().filter((e) => eventEnd(e) >= dateKey(now));
  const rows = list.map((e) => `<button class="row" type="button" data-event="${esc(e.id)}">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">${esc(eventTitle(e))}</span><span class="row-sub">${bits([
    `${fmtDateShort(fromKey(e.date))}${e.days > 1 ? ` bis ${fmtDateShort(fromKey(eventEnd(e)))}` : ''}`, `${e.start}–${e.end} Uhr`, (e.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}</button>`).join('');
  const days = WEEKDAYS.filter((_, i) => workoutsOn(i, 'event').length);
  return `<div class="list">${rows}
      <button class="row add-row" type="button" data-event-add>${icon('plus')}<span class="grow">Spiel oder Turnier eintragen</span></button>
      <a class="row" href="#/wochenplan/turnier"><span class="grow"><span class="row-title">Plan für Turnierwochen</span><span class="row-sub">${
  !hasEventPlan() ? 'Noch nicht festgelegt' : days.length ? `Workouts am ${nameList(days, 7)}` : 'Ohne Workouts'}</span></span>${icon('chevronRight', 'chev')}</a>
    </div>`;
}

// ---------- Bewertung ----------
function ratingHTML(res) {
  if (!res.enough) {
    return `<div class="card empty bal-empty">${icon('balance')}<strong>Noch keine Workouts im Plan</strong>Tippe oben auf einen Tag und wähle ein Workout. Dann siehst du hier, ob dein Plan Muskeln vernachlässigt oder überlastet.</div>`;
  }
  const ms = res.muscles.slice().sort((a, b) => (isOver(a) ? 1 : 0) - (isOver(b) ? 1 : 0) || byNeed(a, b));
  const finds = topFindings({ ...res, muscles: res.muscles.filter((m) => !isOver(m)) }, 4);
  const classes = Object.fromEntries(res.muscles.map((m) => [m.id, `b-${planStatus(m)}`]));
  const conf = conflictsHTML(res);
  return `<a class="card card-tap bal-card" href="#/muskelbalance/plan" data-zoom="balance">
      <div class="bal-head">
        <span class="icon-disc">${icon('balance')}</span>
        <span class="grow"><span class="card-title">${esc(res.verdict.title)}</span><span class="card-sub">Muskelbalance deines Plans</span></span>
        ${icon('chevronRight', 'chev')}
      </div>
      ${stripHTML(ms, { statusOf: planStatus, labels: PLAN_COUNT_LABEL })}
      ${finds.length ? `<ul class="bal-find">${finds.map(findingHTML).join('')}</ul>` : '<p class="bal-wait">Kein Muskel kommt zu kurz.</p>'}
    </a>
    <div class="mt-12">${adviceHTML()}</div>
    ${conf ? `<h3 class="plan-h3">Zu wenig Erholung</h3>${conf}` : ''}
    <section class="card body-card bal-fig mt-12">
      ${bodyMapHTML({ classes, cls: 'tappable', hit: true })}
      <div class="mt-12">${legendBalance({ plan: true })}</div>
      <p class="st-hint">Muskel antippen für Details</p>
    </section>
    <p class="st-foot">Gezählt werden die geplanten Sätze deiner Kraftübungen${res.sportCounts ? ` und ${esc(sport().name)}` : ''} in einer ${res.weeks > 1 ? 'typischen Woche, bei Workouts im Wechsel im Schnitt' : 'Woche'}. „Überlastet“ heißt: kommt noch müde wieder dran oder liegt über dem Zielbereich.</p>`;
}

/** Woche mit Spiel oder Turnier: Ist man bis dahin erholt? */
function freshHTML(wk) {
  const names = nameList([...new Set(wk.events.map((s) => ((s.event.name || '').trim() ? `„${s.name}“` : `zum ${s.name}`)))], 3);
  const tired = [...new Set(wk.tired.flatMap((c) => c.muscles.map((m) => m.name)))];
  const conf = conflictsHTML({ conflicts: wk.conflicts, move: null, hint: 'Lege das Workout auf einen anderen Tag oder lass ein paar Sätze weg, wenn du noch müde bist.' });
  return `<section class="card plan-fresh">
      <span class="pbox ${tired.length ? 'warn' : 'done'}" aria-hidden="true">${icon(tired.length ? 'warn' : 'check')}</span>
      <span class="grow"><span class="card-title">${tired.length ? 'Vielleicht noch nicht erholt' : 'Rechtzeitig erholt'}</span>
        <span class="card-sub">${tired.length ? `Bis ${esc(names)} könnten noch müde sein: ${esc(nameList(tired))}` : `Nach Plan sind deine Muskeln bis ${esc(names)} erholt.`}</span></span>
    </section>
    <div class="mt-12">${adviceHTML()}</div>
    ${conf ? `<h3 class="plan-h3">Zu wenig Erholung</h3>${conf}` : ''}
    <a class="btn btn-text mt-8" href="#/muskelbalance/plan">Muskelbalance des normalen Plans${icon('chevronRight')}</a>`;
}

// ---------- Seite ----------
export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  let res = null;
  let dayKey = dateKey(new Date());
  const thisWeek = () => startOfWeek(new Date());
  let week = isBack && rememberedWeek && rememberedWeek >= thisWeek() ? rememberedWeek : thisWeek();
  const canGo = (dir) => (dir < 0 ? week > thisWeek() : week < addDays(thisWeek(), 7 * MAX_WEEKS));

  const draw = () => {
    const now = new Date();
    if (week < thisWeek()) week = thisWeek();
    rememberedWeek = week;
    const wp = weekPlan(week, now);
    const wk = wp.events.length ? analyzeWeek(wp, now) : null;
    const fresh = wk && wk.events.length;
    res = fresh ? null : analyzePlan();
    root.innerHTML = `
      ${topbar({ title: 'Wochenplan', back: '#/start' })}
      <div class="week-nav">
        <button class="icon-btn" data-week="-1" ${canGo(-1) ? '' : 'disabled'} aria-label="Vorherige Woche">${icon('chevronLeft')}</button>
        <div class="label"><strong>${inWeeks(week)}</strong><span>KW ${isoWeek(week).week}\u2003${fmtDayMonthShort(week)} – ${fmtDayMonthShort(addDays(week, 6))}</span></div>
        <button class="icon-btn" data-week="1" ${canGo(1) ? '' : 'disabled'} aria-label="Nächste Woche">${icon('chevronRight')}</button>
      </div>
      ${eventWeekHTML(wp)}
      <div class="list plan-week">${weekHTML(wp, now)}</div>
      <p class="st-period plan-sum">${esc(summaryText(wp))}</p>
      <p class="field-hint set-hint">${hasPlan() ? 'Tippe auf einen Tag, um ihn zu planen. ' + (wp.mode === 'event' ? 'Die Workouts gelten dann in jeder Turnierwoche.' : 'Workouts und Trainingszeiten gelten jede Woche.') : 'Tippe auf einen Tag und wähle, was du dann trainierst. Der Plan gilt jede Woche.'}</p>
      <h2 class="section-title">Spiele und Turniere</h2>
      ${eventsHTML(now)}
      <h2 class="section-title">${fresh ? 'Erholung bis zum Termin' : 'Bewertung'}</h2>
      ${fresh ? freshHTML(wk) : ratingHTML(res)}`;
  };
  // Nur die Seite selbst neu zeichnen, die Scrollposition bleibt
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  /** Nach dem Eintragen die Woche des Termins zeigen */
  const showEvent = (e) => { const w = startOfWeek(fromKey(e.date)); if (w >= thisWeek() && w.getTime() !== week.getTime()) { week = w; draw(); window.scrollTo(0, 0); } };

  draw();
  const pg = pager(root, {
    el: () => root.querySelector('.plan-week'),
    canGo,
    go: (dir) => { week = addDays(week, 7 * dir); redraw(); },
    also: () => [root.querySelector('.week-nav .label')],
  });
  // Neuer Tag, waehrend die Seite offen ist: „heute“ zieht mit
  const clock = setInterval(() => { if (dateKey(new Date()) !== dayKey) { dayKey = dateKey(new Date()); redraw(); } }, 30000);
  const offs = [
    on(root, 'click', '[data-week]', (e, b) => pg.slide(Number(b.dataset.week))),
    on(root, 'click', '[data-day]', (e, b) => {
      const day = Number(b.dataset.day);
      openDaySheet(day, { mode: weekPlan(week).mode, date: addDays(week, day), onEvent: showEvent });
    }),
    on(root, 'click', '[data-event]', (e, b) => openEventSheet({ id: b.dataset.event, onSaved: showEvent })),
    on(root, 'click', '[data-event-add]', () => {
      if (!sport()) { toast('Wähle zuerst deinen Hauptsport'); navigate('#/sport'); return; }
      openEventSheet({ date: dateKey(addDays(week, 5)), onSaved: showEvent }); // meist am Samstag
    }),
    on(root, 'click', '[data-plan-move]', () => takeMove(res && res.move)),
    on(root, 'click', '[data-muscle]', (e, b) => navigate('#/muskel/' + b.dataset.muscle)),
    db.subscribe(redraw),
  ];
  return () => { clearInterval(clock); pg.destroy(); offs.forEach((f) => f()); };
}
