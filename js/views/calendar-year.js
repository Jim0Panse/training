// Kalender, ganzes Jahr: 12 Monate als Punkte-Kalender (aus dem Verlauf angetippt), darueber die
// Summen des Jahres. Wischen oder Pfeile -> anderes Jahr. Tipp auf einen Trainingstag -> Workout.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { actionSheet } from '../components/sheet.js';
import { sessionsByDay, calendarData, monthHTML, legendHTML } from '../components/calendar.js';
import { sports, sportLabel, doneEntries } from '../lib/sport.js';
import { fmtDateShort, fmtTimeOf, fmtNum, fromKey } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { pager } from '../lib/pager.js';
import { openEventSheet } from '../components/event-sheet.js';
import { canReview } from '../lib/year-review.js';
import { openPauseInfo } from '../components/pause-sheet.js';

/** Fruehestes Jahr mit Daten (Workout oder Hauptsport), sonst das laufende */
function firstYear() {
  const now = new Date().getFullYear();
  const s = db.doneSessions()[0];
  let y = s ? new Date(s.startedAt).getFullYear() : now;
  const e = doneEntries(-Infinity, Infinity)[0];
  if (e) y = Math.min(y, fromKey(e.date).getFullYear());
  return Math.min(y, now);
}

export function render(root, params) {
  root.classList.add('has-topbar');
  const nowY = new Date().getFullYear();
  let year = Number(params.year) || nowY;
  year = Math.max(firstYear(), Math.min(nowY, year));

  const sums = (data) => {
    const p = `${year}-`;
    let workouts = 0, played = 0;
    const days = new Set(); // aktive Tage: mit Workout oder Hauptsport
    for (const [k, list] of data.byDay) if (k.startsWith(p)) { workouts += list.length; days.add(k); }
    for (const [k, names] of data.sportDays) if (k.startsWith(p)) { played += names.length; days.add(k); }
    return { workouts, days: days.size, played };
  };

  const navHTML = () => {
    const minY = firstYear();
    return `<button class="icon-btn plain" type="button" data-year="-1" ${year > minY ? '' : 'disabled'} aria-label="${$t('Jahr davor')}">${icon('chevronLeft')}</button>
      <div class="label"><strong>${year}</strong><span>${year === nowY ? $t('Dieses Jahr') : nowY - year === 1 ? $t('Letztes Jahr') : $t`vor ${nowY - year} Jahren`}</span></div>
      <button class="icon-btn plain" type="button" data-year="1" ${year < nowY ? '' : 'disabled'} aria-label="${$t('Jahr danach')}">${icon('chevronRight')}</button>`;
  };

  const bodyHTML = () => {
    const data = calendarData();
    const s = sums(data);
    const months = Array.from({ length: 12 }, (_, i) => new Date(year, i, 1));
    return `<div class="stat-row">
        <div class="card stat-mini"><div class="v">${s.workouts}</div><div class="l">${s.workouts === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}</div></div>
        <div class="card stat-mini"><div class="v">${s.days}</div><div class="l">${$t('aktive Tage')}</div></div>
        ${sports().length || s.played ? `<div class="card stat-mini"><div class="v">${s.played}</div><div class="l">${esc(sportLabel())}</div></div>`
          : `<div class="card stat-mini"><div class="v">${s.days ? fmtNum(s.workouts / Math.max(1, weeksIn(year)), 1) : '–'}</div><div class="l">${$t('pro Woche')}</div></div>`}
      </div>
      <section class="card cal-card year-card mt-12">
        <div class="cal-months year-months">${months.map((m) => monthHTML(m, data, { yearInTitle: true })).join('')}</div>
        ${legendHTML(data)}
      </section>
      ${canReview(year) ? `<a class="card cap-new mt-12" href="#/rueckblick/${year}"><span class="icon-disc sm">${icon('star')}</span><span class="grow"><strong>${$t`Dein Jahr ${year}`}</strong><small>${$t('Workouts, Stunden und deine größte Steigerung')}</small></span>${icon('chevronRight', 'chev')}</a>` : ''}`;
  };

  const draw = () => {
    root.innerHTML = `${topbar({ title: $t('Kalender'), back: '#/verlauf' })}
      <div class="week-nav year-nav">${navHTML()}</div>
      <div class="year-body" id="year-body">${bodyHTML()}</div>`;
  };
  const redraw = () => {
    root.querySelector('.year-nav').innerHTML = navHTML();
    root.querySelector('#year-body').innerHTML = bodyHTML();
  };

  draw();

  const canGo = (dir) => (dir > 0 ? year < nowY : year > firstYear());
  const pg = pager(root, {
    el: () => root.querySelector('#year-body'),
    canGo,
    go: (dir) => { year += dir; redraw(); },
    also: () => [root.querySelector('.year-nav .label')],
  });

  const offs = [
    on(root, 'click', '[data-year]', (e, b) => pg.slide(Number(b.dataset.year))),
    on(root, 'click', '[data-cup]', (e, b) => openEventSheet({ id: b.dataset.cup })),
    on(root, 'click', '[data-pause]', (e, b) => openPauseInfo(b.dataset.pause)),
    on(root, 'click', '[data-day]', async (e, b) => {
      const list = sessionsByDay().get(b.dataset.day) || [];
      if (!list.length) return;
      if (list.length === 1) { navigate('#/verlauf/' + list[0].id); return; }
      const id = await actionSheet({
        title: fmtDateShort(fromKey(b.dataset.day)),
        actions: list.map((s) => ({ label: `${s.name} ${fmtTimeOf(new Date(s.startedAt))}`, value: s.id, icon: 'dumbbell' })),
      });
      if (id) navigate('#/verlauf/' + id);
    }),
    db.subscribe(redraw),
  ];
  return () => { offs.forEach((f) => f()); pg.destroy(); };
}

/** Wochen eines Jahres bis heute (fuer den Schnitt pro Woche) */
function weeksIn(year) {
  const start = new Date(year, 0, 1);
  const end = year === new Date().getFullYear() ? new Date() : new Date(year + 1, 0, 1);
  return Math.max(1, (end - start) / (7 * 864e5));
}
