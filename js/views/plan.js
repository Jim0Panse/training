// Wochenplan: die ganze Woche von Montag bis Sonntag, Workouts mit festem Tag und die Trainingszeiten des
// Hauptsports zusammen. Tipp auf einen Tag oeffnet sein Blatt zum Planen. Darunter die Bewertung nach
// der Muskelbalance (lib/plan.js): welche Muskeln der Plan vernachlaessigt oder ueberlastet.

import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet } from '../components/sheet.js';
import { bodyMapHTML, legendBalance } from '../components/body-map.js';
import { findingHTML, stripHTML } from '../components/balance-parts.js';
import { planDay, boxHTML, conflictsHTML, adviceHTML, takeMove } from '../components/plan-parts.js';
import { analyzePlan, planDays, planStatus, isOver, hasPlan, sportUnitsOn, toggleDay, weekDone, PLAN_COUNT_LABEL } from '../lib/plan.js';
import { byNeed, topFindings } from '../lib/balance.js';
import { sport, sportIcon, weekdayIdx, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { templateKind, KIND_LABEL } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { isoWeek, dateKey } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { openSlotSheet, openUnitSheet } from './sport.js';

const bits = (list) => list.filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
const workoutSub = (t) => bits([KIND_LABEL[templateKind(t)], fmtEstimate(templateMinutes(t))]);

/** Zeile unter der Kopfleiste: „KW 51  4 Workouts  2× Badminton  1 Tag frei“ */
function summaryText(res) {
  const sp = sport();
  return [`KW ${isoWeek(new Date()).week}`, res.workouts ? `${res.workouts} ${res.workouts === 1 ? 'Workout' : 'Workouts'}` : 'Noch kein Workout', res.units ? `${res.units}× ${sp.name}` : '',
    res.freeDays ? `${res.freeDays} ${res.freeDays === 1 ? 'Tag' : 'Tage'} frei` : 'Kein Tag frei'].filter(Boolean).join('\u2003');
}

// ---------- Woche ----------
function itemHTML(kind, title, sub, done, on = null) {
  return `<span class="plan-item">${boxHTML(kind, done)}
      <span class="grow"><span class="row-title">${esc(title)}</span><span class="row-sub">${sub}</span></span>
      ${done ? `<span class="plan-ok">${on == null ? '' : `${WEEKDAYS_SHORT[on]} `}erledigt</span>` : ''}</span>`;
}

function dayHTML(i, now, done) {
  const sp = sport();
  const d = planDay(i, now, done);
  const items = [
    ...d.workouts.map((w) => itemHTML('gym', w.t.name, workoutSub(w.t), w.done, w.on === i ? null : w.on)), // an einem anderen Tag gemacht: „Mo erledigt“
    ...d.units.map(({ s, done: ok, skipped }) => itemHTML('sport', (s.name || '').trim() || sp.name,
      bits([`${s.start}–${s.end} Uhr`, (s.name || '').trim() ? sp.name : '', (s.place || '').trim(), skipped ? 'nicht dabei' : '']), ok)),
  ];
  const today = i === weekdayIdx(now);
  return `<button class="row plan-day ${today ? 'today' : ''}" type="button" data-day="${i}">
      <span class="plan-date"><small>${WEEKDAYS_SHORT[i]}</small><strong>${d.date.getDate()}</strong></span>
      <span class="plan-items">${items.join('') || '<span class="plan-free">Frei</span>'}</span>
      ${icon('chevronRight', 'chev')}
    </button>`;
}

function weekHTML(now) {
  const done = weekDone(now);
  return `<div class="list plan-week">${WEEKDAYS.map((_, i) => dayHTML(i, now, done)).join('')}</div>`;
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
    <p class="st-foot">Gezählt werden die geplanten Sätze deiner Kraftübungen${res.sportCounts ? ` und ${esc(sport().name)}` : ''} in einer Woche. „Überlastet“ heißt: kommt noch müde wieder dran oder liegt über dem Zielbereich.</p>`;
}

// ---------- Blatt eines Tages ----------
/** Workouts an- und abwaehlen (gilt sofort), Trainingszeiten des Hauptsports oeffnen oder hinzufuegen */
function openDaySheet(day) {
  const s = openSheet({ title: WEEKDAYS[day], cls: 'plan-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const sp = sport();
    const rows = db.state.templates.map((t) => {
      const days = planDays(t);
      const isOn = days.includes(day);
      const other = days.filter((d) => d !== day).map((d) => WEEKDAYS_SHORT[d]);
      return `<button class="row pick-row" type="button" data-pick="${esc(t.id)}" aria-pressed="${isOn}">
          <span class="pick-dot ${isOn ? 'on' : ''}">${isOn ? icon('check') : ''}</span>
          <span class="grow"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${workoutSub(t)}${other.length ? `\u2003<span class="nowrap">${isOn ? 'auch' : 'am'} ${other.join(', ')}</span>` : ''}</span></span>
        </button>`;
    }).join('');
    const units = sp ? sportUnitsOn(day).map((u) => `<button class="row" type="button" data-unit="${esc(u.id)}">
          <span class="pbox sport">${icon(sportIcon(sp))}</span>
          <span class="grow"><span class="row-title">${esc((u.name || '').trim() || sp.name)}</span><span class="row-sub">${bits([`${u.start}–${u.end} Uhr`, (u.place || '').trim()])}</span></span>${icon('chevronRight', 'chev')}
        </button>`).join('') : '';
    const y = s.body.scrollTop;
    s.body.innerHTML = `
      <p class="sk-label">Workouts</p>
      <div class="list">${rows || `<button class="row add-row" type="button" data-new>${icon('plus')}<span class="grow">Neues Workout anlegen</span></button>`}</div>
      ${sp ? `<p class="sk-label">${esc(sp.name)}</p>
        <div class="list">${units}<button class="row add-row" type="button" data-unit-add>${icon('plus')}<span class="grow">Trainingszeit hinzufügen</span></button></div>` : ''}
      <button class="btn mt-16" type="button" data-ok>Fertig</button>`;
    s.body.scrollTop = y;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-pick]')) toggleDay(t('[data-pick]').dataset.pick, day);
    else if (t('[data-unit]')) openUnitSheet(t('[data-unit]').dataset.unit);
    else if (t('[data-unit-add]')) openSlotSheet({ day });
    else if (t('[data-new]')) { s.close(); navigate('#/vorlage/neu'); }
    else if (t('[data-ok]')) s.close();
  });
}

// ---------- Seite ----------
export function render(root) {
  root.classList.add('has-topbar');
  let res = null;
  let dayKey = dateKey(new Date());

  const draw = () => {
    const now = new Date();
    res = analyzePlan();
    root.innerHTML = `
      ${topbar({ title: 'Wochenplan', back: '#/start' })}
      <p class="st-period">${esc(summaryText(res))}</p>
      <div class="mt-12">${weekHTML(now)}</div>
      <p class="field-hint set-hint">${hasPlan() ? 'Tippe auf einen Tag, um ihn zu planen. Der Haken zeigt, was du diese Woche schon gemacht hast.' : 'Tippe auf einen Tag und wähle, was du dann trainierst. Der Plan gilt jede Woche.'}</p>
      <h2 class="section-title">Bewertung</h2>
      ${ratingHTML(res)}`;
  };
  // Nur die Seite selbst neu zeichnen, die Scrollposition bleibt
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };

  draw();
  // Neuer Tag, waehrend die Seite offen ist: „heute“ zieht mit
  const clock = setInterval(() => { if (dateKey(new Date()) !== dayKey) { dayKey = dateKey(new Date()); redraw(); } }, 30000);
  const offs = [
    on(root, 'click', '[data-day]', (e, b) => openDaySheet(Number(b.dataset.day))),
    on(root, 'click', '[data-plan-move]', () => takeMove(res.move)),
    on(root, 'click', '[data-muscle]', (e, b) => navigate('#/muskel/' + b.dataset.muscle)),
    db.subscribe(redraw),
  ];
  return () => { clearInterval(clock); offs.forEach((f) => f()); };
}
