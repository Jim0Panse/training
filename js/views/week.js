// Der neue Wochenplan (Teil von „Plan, Sport und Balance“, lib/trial.js): Krafttraining und Sport in einer Woche, und zwar so, wie sie
// wirklich war. Gemachtes steht an dem Tag, an dem es war; was dort geplant war, bleibt als Schatten stehen. Vergangene Wochen
// lassen sich ansehen, spaetere planen. Darunter hoechstens ein Vorschlag fuer diese Woche und die Pruefung des Plans mit
// drei Zeilen: Erholung, Sport und Muskelbalance. Ein Tipp auf einen Tag oeffnet components/day-sheet.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet } from '../components/sheet.js';
import { openDay } from '../components/day-sheet.js';
import { itemRow, hintHTML, runHint, dropHint } from '../components/week-parts.js';
import { bits, boxHTML, newPlanRow, conflictsHTML, adviceHTML, takeMove } from '../components/plan-parts.js';
import { openEventSheet, pickSport } from '../components/event-sheet.js';
import { sportHref } from '../components/sport-card.js';
import { realWeek, weekHint, itemName } from '../lib/week.js';
import { planCheck } from '../lib/coach.js';
import { hasPlan, hasEventPlan } from '../lib/plan.js';
import { weekGoal } from '../lib/streak.js';
import { sport, sports, sportIcon, sportOf, sportEvents, eventTitle, eventEnd, eventWords, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { startWorkout } from '../lib/workout.js';
import { dateKey, fromKey, startOfWeek, addDays, dayDiff, fmtDateShort, fmtDayMonth, fmtDayMonthShort, fmtSpan } from '../lib/format.js';
import { pager } from '../lib/pager.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { zoomNext } from '../router.js';

const MAX_WEEKS = 52; // so weit voraus laesst sich blaettern
let remembered = null;

const weekName = (week) => { const n = dayDiff(startOfWeek(new Date()), week) / 7; return n === 0 ? $t('Diese Woche') : n === 1 ? $t('Nächste Woche') : n === -1 ? $t('Letzte Woche') : n > 0 ? $t`In ${n} Wochen` : $t`Vor ${-n} Wochen`; };

// ---------- Tage ----------
function dayHTML(d, w) {
  const go = w.current && d.today && !db.activeSession() ? d.items.find((x) => x.kind === 'gym' && x.state === 'open') : null;
  const label = `${WEEKDAYS[d.day]}, ${fmtDayMonth(d.date)}: ${d.items.map(itemName).join(', ') || $t('Frei##Tag')}`;
  return `<div class="row plan-day wp-day ${d.today ? 'today' : ''} ${d.past ? 'past' : ''}">
      <button class="stretch-link" type="button" data-open-day="${d.day}" aria-label="${esc(label)}"></button>
      <span class="plan-date"><small>${WEEKDAYS_SHORT[d.day]}</small><strong>${d.date.getDate()}</strong></span>
      <span class="plan-items">${d.items.map((x) => itemRow(x)).join('') || `<span class="plan-free">${d.past ? '–' : $t('Frei##Tag')}</span>`}</span>
      ${go ? `<button class="wp-play" type="button" data-start="${esc(go.t.id)}" aria-label="${$t`„${esc(go.t.name)}“ starten`}">${icon('play')}</button>` : icon('chevronRight', 'chev')}
    </div>`;
}

/** Turnierwoche: welcher Plan gilt, mit Weg zum Festlegen */
function eventWeekHTML(w) {
  if (!w.eventWeek || w.past) return '';
  const own = hasEventPlan(), W = eventWords();
  return `<a class="card card-tap plan-ev" href="#/wochenplan/turnier">${boxHTML('event', false)}
      <span class="grow"><span class="row-title">${esc(W.week)}</span><span class="row-sub">${own ? $t`Es gilt dein Plan für ${esc(W.weeks)}.` : $t('Noch gilt dein normaler Plan.')}</span></span>
      <span class="plan-take">${own ? $t('Ändern') : $t('Festlegen')}</span></a>`;
}

// ---------- Plan im Check ----------
const LEVEL = { ok: 'done', mild: 'warn', strong: 'warn' };
const checkRow = (tag, attr, sym, level, title, text) => `<${tag} class="row" ${attr}><span class="pbox ${LEVEL[level] || ''}" aria-hidden="true">${icon(sym)}</span>
    <span class="grow"><span class="row-title">${title}</span><span class="row-sub">${text}</span></span>${icon('chevronRight', 'chev')}</${tag}>`;
function checkHTML(c) {
  if (!c) return '';
  const sp = sport();
  return `<h2 class="section-title">${$t('Dein Plan im Check')}</h2>
    <div class="list wp-check">
      ${checkRow('button', 'type="button" data-recovery', 'heart', c.recovery.level, $t('Erholung'), c.recovery.text)}
      ${c.sport ? checkRow('a', `href="${sportHref(sp)}" data-zoom="sport"`, sportIcon(sp), c.sport.level, $t`Kraft für ${esc(sp.name)}`, c.sport.text)
        : sp ? '' : checkRow('a', 'href="#/sport"', 'sport', '', $t('Hauptsport'), $t('Trag ihn ein, dann passt dein Plan dazu'))}
      ${checkRow('a', 'href="#/muskelbalance/plan" data-zoom="balance"', 'body', c.balance.level, $t('Muskelbalance'), c.balance.text)}
    </div>`;
}
function openRecovery(res) {
  const s = openSheet({ title: $t('Erholung'), cls: 'plan-sheet', body: `${conflictsHTML(res, 5) || `<div class="card empty small"><strong>${$t('Genug Abstand')}</strong>${$t('Nach deinem Plan ist jeder Muskel erholt, bevor er wieder dran ist.')}</div>`}<div class="mt-12">${adviceHTML()}</div>` });
  s.body.addEventListener('click', (e) => { if (e.target.closest('[data-plan-move]')) { s.close(); takeMove(res.move); } });
}

// ---------- Alles andere ----------
function moreHTML(now) {
  const n = db.state.templates.length, ev = sport() ? sportEvents().find((e) => eventEnd(e) >= dateKey(now)) : null;
  return `<div class="list wp-more mt-24"><a class="row" href="#/workouts" data-zoom="workouts">${boxHTML('gym', false)}<span class="grow row-title">${$t('Deine Workouts')}</span><span class="row-value">${n || ''}</span>${icon('chevronRight', 'chev')}</a>${newPlanRow()}
      ${ev ? `<button class="row" type="button" data-event="${esc(ev.id)}"><span class="pbox event" aria-hidden="true">${icon('trophy')}</span><span class="grow"><span class="row-title">${esc(eventTitle(ev))}</span><span class="row-sub">${bits([fmtDateShort(fromKey(ev.date)), fmtSpan(ev.start, ev.end), sports().length > 1 ? sportOf(ev).name : ''])}</span></span>${icon('chevronRight', 'chev')}</button>` : ''}
      ${sport() ? `<button class="row add-row" type="button" data-event-add>${icon('plus')}<span class="grow">${esc(eventWords().add)}</span></button>` : ''}</div>`;
}

// ---------- Seite ----------
export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  const thisWeek = () => startOfWeek(new Date());
  const firstWeek = () => { const s = db.doneSessions()[0], e = db.state.settings.sportLog || []; const t = [s && new Date(s.startedAt), e[0] && fromKey(e[0].date)].filter(Boolean).sort((a, b) => a - b)[0]; return startOfWeek(t || new Date()); };
  let week = isBack && remembered ? remembered : thisWeek();
  let hint = null, check = null;
  const canGo = (dir) => (dir < 0 ? week > firstWeek() : week < addDays(thisWeek(), 7 * MAX_WEEKS));

  const draw = () => {
    const now = new Date(), w = realWeek(week, now);
    remembered = week;
    hint = w.current ? weekHint(now) : null;
    check = w.past ? null : planCheck(now);
    root.innerHTML = `
      ${topbar({ title: $t('Wochenplan'), back: '#/start' })}
      <div class="week-nav">
        <button class="icon-btn" data-week="-1" ${canGo(-1) ? '' : 'disabled'} aria-label="${$t('Vorherige Woche')}">${icon('chevronLeft')}</button>
        <div class="label"><strong>${weekName(week)}</strong><span>${fmtDayMonthShort(week)} – ${fmtDayMonthShort(addDays(week, 6))}</span></div>
        <button class="icon-btn" data-week="1" ${canGo(1) ? '' : 'disabled'} aria-label="${$t('Nächste Woche')}">${icon('chevronRight')}</button>
      </div>
      ${eventWeekHTML(w)}
      <div class="list plan-week wp-week ${w.past ? 'over' : ''}">${w.days.map((d) => dayHTML(d, w)).join('')}</div>
      ${hint ? `<div class="mt-12">${hintHTML(hint)}</div>` : ''}
      ${hasPlan() || weekGoal() || w.past ? '' : `<p class="field-hint set-hint">${$t('Tippe auf einen Tag und wähle, was du dann trainierst. Der Plan gilt jede Woche.')}</p>`}
      ${w.current ? checkHTML(check) : ''}
      ${w.past ? '' : moreHTML(now)}`;
  };
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  /** Nach dem Eintragen die Woche des Termins zeigen */
  const showEvent = (e) => { const w = startOfWeek(fromKey(e.date)); if (w.getTime() !== week.getTime()) { week = w; draw(); window.scrollTo(0, 0); } };

  draw();
  const pg = pager(root, {
    el: () => root.querySelector('.plan-week'),
    canGo,
    go: (dir) => { week = addDays(week, 7 * dir); redraw(); },
    also: () => [root.querySelector('.week-nav .label')],
  });
  // Der Hinweis und „Warst du da?“ haengen an der Uhr: jede Minute nachsehen, bei einem neuen Tag zieht „heute“ mit
  const stateNow = () => { const now = new Date(); return dateKey(now) + realWeek(week, now).days.map((d) => d.items.map((x) => x.state).join()).join('|'); };
  let seen = stateNow();
  const clock = setInterval(() => { const next = stateNow(); if (next !== seen) { seen = next; redraw(); } }, 60000);
  const offs = [
    on(root, 'click', '[data-week]', (e, b) => pg.slide(Number(b.dataset.week))),
    on(root, 'click', '[data-open-day]', (e, b) => openDay(addDays(week, Number(b.dataset.openDay)), { onEvent: showEvent })),
    on(root, 'click', '[data-start]', (e, b) => { const t = db.template(b.dataset.start); if (!t || b.disabled) return; b.disabled = true; zoomNext('tpl-' + t.id); startWorkout(t); }),
    on(root, 'click', '[data-hint]', (e, b) => runHint(hint, Number(b.dataset.hint))),
    on(root, 'click', '[data-hint-hide]', () => dropHint(hint)),
    on(root, 'click', '[data-recovery]', () => check && openRecovery(check.check.res)),
    on(root, 'click', '[data-event]', (e, b) => openEventSheet({ id: b.dataset.event, onSaved: showEvent })),
    on(root, 'click', '[data-event-add]', async () => {
      const sportId = await pickSport();
      if (sportId) openEventSheet({ sportId, date: dateKey(addDays(week, 5)), onSaved: showEvent }); // meist am Samstag
    }),
    db.subscribe(redraw),
  ];
  return () => { clearInterval(clock); pg.destroy(); offs.forEach((f) => f()); };
}
