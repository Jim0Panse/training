// Wochenplan: eine Woche von Montag bis Sonntag, Workouts mit festem Tag und die Trainingszeiten, Spiele und
// Turniere des Hauptsports zusammen; Pfeile oder Wischen fuehren in spaetere Wochen. Tipp auf einen Tag oeffnet
// sein Blatt zum Planen. Darunter eine Zeile zu allen Workouts (views/workouts.js), die Spiele oder Turniere
// (Wort je nach Sport, nur mit Hauptsport) und, sobald ein Workout eingeplant ist, die Bewertung: in normalen Wochen nach der
// Muskelbalance (lib/plan.js), vor einem Spiel oder Turnier die Frage, ob man bis dahin erholt ist.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML, legendBalance } from '../components/body-map.js';
import { findingHTML, stripHTML } from '../components/balance-parts.js';
import { boxHTML, bits, eventsListHTML, slotHTML, unitHTML, dayRowHTML, openDaySheet, conflictsHTML, adviceHTML, takeMove } from '../components/plan-parts.js';
import { openEventSheet, pickSport } from '../components/event-sheet.js';
import { analyzePlan, analyzeWeek, weekPlan, planStatus, isOver, hasPlan, hasEventPlan, workoutsOn, nameList } from '../lib/plan.js';
import { byNeed, topFindings } from '../lib/balance.js';
import { sport, sports, sportOf, sportLabel, countBySport, sportEvents, eventTitle, eventEnd, eventWords, weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { dateKey, fromKey, startOfWeek, addDays, dayDiff, fmtDateShort, fmtDayMonthShort } from '../lib/format.js';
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
  const units = countBySport(wp.days.flatMap((d) => d.units.map((u) => u.s).filter((s) => !s.event)));
  const free = wp.days.filter((d) => !d.slots.length && !d.units.length).length;
  return [n ? `${n} ${n === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}` : $t('Noch kein Workout'), ...units,
    !free ? $t('Kein Tag frei') : free === 1 ? $t('1 Tag frei') : $t`${free} Tage frei`].filter(Boolean).join('\u2003');
}

const inWeeks = (week) => { const n = dayDiff(startOfWeek(new Date()), week) / 7; return n === 0 ? $t('Diese Woche') : n === 1 ? $t('Nächste Woche') : $t`In ${n} Wochen`; };

/** Turnierwoche: welcher Plan gilt, mit Weg zum Festlegen */
function eventWeekHTML(wp) {
  if (!wp.eventWeek) return '';
  const own = hasEventPlan();
  const W = eventWords();
  return `<a class="card card-tap plan-ev" href="#/wochenplan/turnier">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">${esc(W.week)}</span><span class="row-sub">${own ? $t`Es gilt dein Plan für ${esc(W.weeks)}.` : $t('Noch gilt dein normaler Plan.')}</span></span>
      <span class="plan-take">${own ? $t('Ändern') : $t('Festlegen')}</span></a>`;
}

function weekHTML(wp, now) {
  return WEEKDAYS.map((_, i) => dayRowHTML(i, [...wp.days[i].slots.map(slotHTML), ...wp.days[i].units.map(unitHTML)],
    { date: wp.days[i].date, today: wp.current && i === weekdayIdx(now) })).join('');
}

// ---------- Workouts ----------
/** Eine Zeile zu allen Workouts: was es gibt, ansehen und bearbeiten (views/workouts.js) */
function libraryHTML() {
  const list = db.state.templates;
  const names = list.slice(0, 3).map((t) => t.name);
  const sub = !list.length ? $t('Noch keine angelegt')
    : list.length <= 3 ? names.join(', ') : list.length === 4 ? $t`${names.join(', ')} und 1 weiteres` : $t`${names.join(', ')} und ${list.length - 3} weitere`;
  return `<div class="list plan-lib"><a class="row" href="#/workouts" data-zoom="workouts">${boxHTML('gym', false)}
      <span class="grow"><span class="row-title">${$t('Deine Workouts')}</span><span class="row-sub">${esc(sub)}</span></span>
      ${list.length ? `<span class="row-value">${list.length}</span>` : ''}${icon('chevronRight', 'chev')}</a></div>`;
}

// ---------- Bewertung ----------
function ratingHTML(res) {
  const ms = res.muscles.slice().sort((a, b) => (isOver(a) ? 1 : 0) - (isOver(b) ? 1 : 0) || byNeed(a, b));
  const finds = topFindings({ ...res, muscles: res.muscles.filter((m) => !isOver(m)) }, 4);
  const classes = Object.fromEntries(res.muscles.map((m) => [m.id, `b-${planStatus(m)}`]));
  const conf = conflictsHTML(res);
  return `<a class="card card-tap bal-card" href="#/muskelbalance/plan" data-zoom="balance">
      <div class="bal-head">
        <span class="grow"><span class="card-title">${esc(res.verdict.title)}</span><span class="card-sub">${$t('Muskelbalance deines Plans')}</span></span>
        ${icon('chevronRight', 'chev')}
      </div>
      ${stripHTML(ms, { statusOf: planStatus })}
      ${finds.length ? `<ul class="bal-find">${finds.map(findingHTML).join('')}</ul>` : '<p class="bal-wait">' + $t('Kein Muskel kommt zu kurz.') + '</p>'}
    </a>
    <div class="mt-12">${adviceHTML()}</div>
    ${conf ? `<h3 class="plan-h3">${$t('Zu wenig Erholung')}</h3>${conf}` : ''}
    <section class="card body-card bal-fig mt-12">
      ${bodyMapHTML({ classes, cls: 'tappable', hit: true })}
      <div class="mt-12">${legendBalance()}</div>
      <p class="st-hint">${$t('Muskel antippen für Details')}</p>
    </section>
    <p class="st-foot">${$t`Gezählt werden die geplanten Sätze deiner Kraftübungen${res.units.length ? $t` und ${esc(sportLabel(sports().filter((sp) => res.units.some((u) => sportOf(u) === sp))))}` : ''} in einer ${res.weeks > 1 ? $t('typischen Woche, bei Workouts im Wechsel im Schnitt') : $t('Woche##Fließtext')}. „Überlastet“ heißt: kommt noch müde wieder dran oder bekommt sehr viele Sätze (ab 20 pro Woche, kleine Muskeln ab 12).`}</p>`;
}

/** Woche mit Spiel oder Turnier: Ist man bis dahin erholt? */
function freshHTML(wk, rated) {
  const names = nameList([...new Set(wk.events.map((s) => ((s.event.name || '').trim() ? `„${s.name}“` : $t`zum ${s.name}`)))], 3);
  const tired = [...new Set(wk.tired.flatMap((c) => c.muscles.map((m) => m.name)))];
  const conf = conflictsHTML({ conflicts: wk.conflicts, move: null, hint: $t('Lege das Workout auf einen anderen Tag oder lass ein paar Sätze weg, wenn du noch müde bist.') });
  return `<section class="card plan-fresh">
      <span class="pbox ${tired.length ? 'warn' : 'done'}" aria-hidden="true">${icon(tired.length ? 'warn' : 'check')}</span>
      <span class="grow"><span class="card-title">${tired.length ? $t('Vielleicht noch nicht erholt') : $t('Rechtzeitig erholt')}</span>
        <span class="card-sub">${tired.length ? $t`Bis ${esc(names)} könnten noch müde sein: ${esc(nameList(tired))}` : $t`Nach Plan sind deine Muskeln bis ${esc(names)} erholt.`}</span></span>
    </section>
    <div class="mt-12">${adviceHTML()}</div>
    ${conf ? `<h3 class="plan-h3">${$t('Zu wenig Erholung')}</h3>${conf}` : ''}
    ${rated ? `<a class="btn btn-text mt-8" href="#/muskelbalance/plan">${$t`Muskelbalance des normalen Plans${icon('chevronRight')}`}</a>` : ''}`;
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
    res = analyzePlan();
    // Ohne eingeplantes Workout gibt es nichts zu bewerten
    const rating = fresh
      ? (res.enough || wp.slots.length || wk.tired.length ? `<h2 class="section-title">${$t('Erholung bis zum Termin')}</h2>${freshHTML(wk, res.enough)}` : '')
      : (res.enough ? `<h2 class="section-title">${$t('Bewertung')}</h2>${ratingHTML(res)}` : '');
    root.innerHTML = `
      ${topbar({ title: $t('Wochenplan'), back: '#/start' })}
      <div class="week-nav">
        <button class="icon-btn" data-week="-1" ${canGo(-1) ? '' : 'disabled'} aria-label="${$t('Vorherige Woche')}">${icon('chevronLeft')}</button>
        <div class="label"><strong>${inWeeks(week)}</strong><span>${fmtDayMonthShort(week)} – ${fmtDayMonthShort(addDays(week, 6))}</span></div>
        <button class="icon-btn" data-week="1" ${canGo(1) ? '' : 'disabled'} aria-label="${$t('Nächste Woche')}">${icon('chevronRight')}</button>
      </div>
      ${eventWeekHTML(wp)}
      <div class="list plan-week">${weekHTML(wp, now)}</div>
      <p class="st-period plan-sum">${esc(summaryText(wp))}</p>
      ${hasPlan() ? '' : '<p class="field-hint set-hint">' + $t('Tippe auf einen Tag und wähle, was du dann trainierst. Der Plan gilt jede Woche.') + '</p>'}
      ${libraryHTML()}
      ${sport() ? `<h2 class="section-title">${esc(eventWords().title)}</h2>${eventsListHTML(now)}` : ''}
      ${rating}`;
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
    on(root, 'click', '[data-event-add]', async () => {
      if (!sport()) { toast($t('Wähle zuerst deinen Hauptsport')); navigate('#/sport'); return; }
      const sportId = await pickSport();
      if (sportId) openEventSheet({ sportId, date: dateKey(addDays(week, 5)), onSaved: showEvent }); // meist am Samstag
    }),
    on(root, 'click', '[data-plan-move]', () => takeMove(res && res.move)),
    on(root, 'click', '[data-muscle]', (e, b) => navigate('#/muskel/' + b.dataset.muscle)),
    db.subscribe(redraw),
  ];
  return () => { clearInterval(clock); pg.destroy(); offs.forEach((f) => f()); };
}
