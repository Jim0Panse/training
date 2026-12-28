// Verlauf: Punkte-Kalender (3 Monate nebeneinander, wischen -> fruehere Monate; antippen -> ganzes
// Jahr) und Liste aller Workouts (neueste oben). Tipp -> Workout-Detail, nach links wischen loescht.
// Das Plus oben traegt ein vergessenes Workout nach (components/late-start.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { pageHead } from '../components/header.js';
import { actionSheet } from '../components/sheet.js';
import { sloth } from '../components/sloth.js';
import { sessionsByDay, calendarData, monthHTML, legendHTML } from '../components/calendar.js';
import { sessionVolume, sessionWorkSets, sessionDuration, bestMarks } from '../lib/stats.js';
import { trial } from '../lib/trial.js';
import { startLate } from '../components/late-start.js';
import { runningIcon, runningText } from '../lib/workout.js';
import { fmtDuration, fmtVolume, fmtMonthShort, fmtMonthYear, fmtDateShort, fmtTimeOf, fmtClock, fromKey, addMonths, startOfMonth } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { swipeRows, delButton } from '../lib/swipe.js';
import { undoBar } from '../components/undo.js';
import { openEventSheet } from '../components/event-sheet.js';
import { openPauseInfo } from '../components/pause-sheet.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const WEEKDAY = [$t('So##Tag'), $t('Mo##Tag'), $t('Di##Tag'), $t('Mi##Tag'), $t('Do##Tag'), $t('Fr##Tag'), $t('Sa##Tag')];
const PR = 'pr';
let filter = ''; // '' = alle, PR oder „=Name“; bleibt beim Zurueckkehren erhalten
let offset = 0; // Monate zurueck – bleibt beim Zurueckkehren aus dem Detail erhalten

function calendarHTML() {
  const now = new Date();
  const data = calendarData();
  const last = addMonths(startOfMonth(now), -offset);
  const months = [addMonths(last, -2), addMonths(last, -1), last];
  const first = db.doneSessions()[0];
  const canBack = first ? startOfMonth(new Date(first.startedAt)) < months[0] : false;
  const range = `${fmtMonthShort(months[0])} – ${fmtMonthShort(months[2])} ${months[2].getFullYear()}`;
  // Die ganze Karte ist ein Link aufs Jahr (unter den Knoepfen); Tage und Pfeile bleiben eigene Knoepfe
  return `<a class="stretch-link" href="#/kalender/${months[2].getFullYear()}" aria-label="${$t`Ganzes Jahr ${months[2].getFullYear()} ansehen`}"></a>
    <div class="cal-head">
      <button class="icon-btn plain sm" type="button" data-cal="1" ${canBack ? '' : 'disabled'} aria-label="${$t('Frühere Monate')}">${icon('chevronLeft')}</button>
      <span class="cal-range">${esc(range)}${icon('chevronRight')}</span>
      <button class="icon-btn plain sm" type="button" data-cal="-1" ${offset > 0 ? '' : 'disabled'} aria-label="${$t('Spätere Monate')}">${icon('chevronRight')}</button>
    </div>
    <div class="cal-months">${months.map((m) => monthHTML(m, data)).join('')}</div>
    ${legendHTML(data)}`;
}

function rowHTML(s, best = null) {
  const d = new Date(s.startedAt);
  const vol = sessionVolume(s);
  const sets = sessionWorkSets(s);
  return `<div class="sw-row" data-id="${esc(s.id)}">${delButton()}<a class="row hist-row" href="#/verlauf/${esc(s.id)}">
    <span class="hist-date"><strong>${d.getDate()}</strong><small>${WEEKDAY[d.getDay()]}</small></span>
    <span class="grow"><span class="row-title">${esc(s.name)}</span>
      <span class="row-sub">${esc(fmtDuration(sessionDuration(s)))}</span></span>
    ${best ? `<span class="hist-pr" role="img" aria-label="${best === 1 ? $t('Hält 1 deiner Bestwerte') : $t`Hält ${best} deiner Bestwerte`}">${icon('trophy')}</span>` : ''}
    <span class="row-value"><strong>${vol > 0 ? esc(fmtVolume(vol)) : '–'}</strong><small>${sets} ${sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}</small></span>${icon('chevronRight', 'chev')}
  </a></div>`;
}

/** Workout loeschen, mit „Rückgängig“ (hier und auf seiner Seite) */
export async function dropSession(id) {
  const old = db.session(id);
  if (!old) return;
  await db.deleteSession(id);
  undoBar($t('Workout gelöscht'), () => db.putSession(old));
}

/**
 * Welche Workouts halten einen heutigen Bestwert? Map(sessionId -> Anzahl). Nicht jeder damalige Bestwert: Wer staendig
 * steigert, haette sonst an fast jedem Workout einen Pokal.
 */
function holders() {
  const by = new Map(), out = new Map();
  for (const [sid, ids] of bestMarks()) ids.forEach((id) => by.set(id, sid));
  by.forEach((sid) => out.set(sid, (out.get(sid) || 0) + 1));
  return out;
}

/** In Erprobung („history“): alle, nur mit einem heutigen Bestwert oder ein bestimmtes Workout; die Namen nach Haeufigkeit */
function filterHTML(done, marks) {
  const n = new Map();
  done.forEach((s) => n.set(s.name, (n.get(s.name) || 0) + 1));
  const names = [...n].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([x]) => x);
  if (filter && filter !== PR && !names.includes(filter.slice(1))) filter = '';
  if (filter === PR && !marks.size) filter = '';
  if (names.length < 2 && !marks.size) return '';
  const chip = (key, label, sym = '') => `<button class="chip ${filter === key ? 'on' : ''}" type="button" data-filter="${esc(key)}" aria-pressed="${filter === key}">${sym ? icon(sym) : ''}${esc(label)}</button>`;
  return `<div class="chips-scroll hist-chips">${chip('', $t('Alle##Workouts'))}${marks.size ? chip(PR, $t('Mit Bestwert'), 'trophy') : ''}${names.length > 1 ? names.map((x) => chip(`=${x}`, x)).join('') : ''}</div>`;
}

function listHTML() {
  const all = [...db.doneSessions()].reverse(), on = trial('history') && all.length > 0;
  const marks = on ? holders() : null, head = on ? filterHTML(all, marks) : '';
  const done = !on || !filter ? all : all.filter((s) => (filter === PR ? marks.has(s.id) : s.name === filter.slice(1)));
  if (!done.length) {
    return `<div class="card empty mt-12">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Noch keine Workouts')}</strong>${$t('Abgeschlossene Workouts erscheinen hier mit Dauer, Sätzen und Volumen.')}
      <a class="btn mt-16" href="#/workout-auswahl">${$t`${icon('play')}Workout starten`}</a></div>`;
  }
  let out = head, cur = '', rows = [];
  const flush = () => {
    if (!rows.length) return;
    out += `<section class="hist-month"><h2 class="section-title">${esc(cur)} <span class="count">${rows.length}</span></h2><div class="list">${rows.join('')}</div></section>`;
    rows = [];
  };
  for (const s of done) {
    const m = fmtMonthYear(new Date(s.startedAt));
    if (m !== cur) { flush(); cur = m; }
    rows.push(rowHTML(s, marks && marks.get(s.id)));
  }
  flush();
  return out;
}

export function render(root) {
  const draw = () => {
    const done = db.doneSessions();
    const active = db.activeSession();
    // Kleines Faultier oben rechts auf dem Kalender. Nicht bei laufendem Workout (es saesse auf dem
    // Banner) und nicht ohne Workouts (dann schlaeft es schon in der leeren Liste darunter).
    root.innerHTML = `
      ${pageHead({ title: $t('Verlauf'), subtitle: done.length ? $t`${done.length} ${done.length === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')} insgesamt` : '',
        actions: `<button class="icon-btn" type="button" data-late aria-label="${$t('Workout nachtragen')}">${icon('plus')}</button>` })}
      ${active ? `<a class="banner mb-12" href="#/workout" data-zoom="workout">${icon(runningIcon(active))}<span class="grow">${runningText(active)}\u2003<span class="num" id="hist-clock">${fmtClock(sessionDuration(active))}</span><span class="banner-sub">${esc(active.name)}</span></span><span class="banner-action">${$t('Fortsetzen')}</span></a>` : ''}
      <div class="cal-wrap">
        <section class="card cal-card" id="cal" data-zoom="kalender">${calendarHTML()}</section>
        ${done.length && !active ? sloth('sit', { cls: 'sloth-cal' }) : ''}
      </div>
      <div id="hist-list">${listHTML()}</div>`;
  };
  const redrawCal = () => { const c = root.querySelector('#cal'); if (c) c.innerHTML = calendarHTML(); };
  const shift = (n) => {
    const first = db.doneSessions()[0];
    const now = new Date();
    const maxBack = first ? Math.max(0, (now.getFullYear() - new Date(first.startedAt).getFullYear()) * 12 + now.getMonth() - new Date(first.startedAt).getMonth() - 2) : 0;
    const next = Math.max(0, Math.min(maxBack, offset + n));
    if (next === offset) return;
    offset = next;
    redrawCal();
    const months = root.querySelector('.cal-months');
    if (months) months.classList.add(n > 0 ? 'from-left' : 'from-right');
  };

  draw();
  // Workouts in der Liste nach links wegwischen. Das letzte eines Monats nimmt die Ueberschrift mit
  const swiper = swipeRows(root, {
    row: '.sw-row', main: '.hist-row',
    onDelete: (row) => { const { id } = row.dataset; return db.session(id) ? () => dropSession(id) : null; },
    fold: (row) => { const m = row.closest('.hist-month'); return m && m.querySelectorAll('.sw-row').length === 1 ? m : row; },
  });

  // Wischen ueber den Kalender: nach rechts = fruehere Monate
  let sw = null;
  const onDown = (e) => { if (e.target.closest('#cal')) sw = { x: e.clientX, y: e.clientY, pid: e.pointerId }; };
  const onUp = (e) => {
    if (!sw || e.pointerId !== sw.pid) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    sw = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      shift(dx > 0 ? 3 : -3);
      const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      root.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => root.removeEventListener('click', stop, { capture: true }), 60);
    }
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointerup', onUp);
  const onCancel = () => { sw = null; };
  root.addEventListener('pointercancel', onCancel);

  const clock = setInterval(() => {
    const a = db.activeSession();
    const c = root.querySelector('#hist-clock');
    if (a && c) c.textContent = fmtClock(sessionDuration(a));
  }, 1000);

  const offs = [
    on(root, 'click', '[data-filter]', (e, b) => {
      const x = root.querySelector('.hist-chips').scrollLeft;
      filter = filter === b.dataset.filter ? '' : b.dataset.filter;
      swiper.forget();
      root.querySelector('#hist-list').innerHTML = listHTML();
      root.querySelector('.hist-chips').scrollLeft = x;
    }),
    on(root, 'click', '[data-late]', () => startLate()),
    on(root, 'click', '[data-cal]', (e, b) => shift(Number(b.dataset.cal) * 3)),
    on(root, 'click', '[data-cup]', (e, b) => openEventSheet({ id: b.dataset.cup })),
    on(root, 'click', '[data-pause]', (e, b) => openPauseInfo(b.dataset.pause)),
    on(root, 'click', '[data-day]', async (e, b) => {
      const list = sessionsByDay().get(b.dataset.day) || [];
      if (list.length === 1) { navigate('#/verlauf/' + list[0].id); return; }
      const id = await actionSheet({
        title: fmtDateShort(fromKey(b.dataset.day)),
        actions: list.map((s) => ({ label: `${s.name}\u2003${fmtTimeOf(new Date(s.startedAt))}`, value: s.id, icon: 'dumbbell' })),
      });
      if (id) navigate('#/verlauf/' + id);
    }),
    db.subscribe(() => { swiper.forget(); draw(); }),
  ];
  return () => {
    swiper.destroy();
    offs.forEach((f) => f());
    clearInterval(clock);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('pointerup', onUp);
    root.removeEventListener('pointercancel', onCancel);
  };
}
