// Punkte-Kalender, gemeinsam fuer Verlauf (3 Monate) und Jahresansicht (12 Monate):
// Trainingstage mit Workout als grosser blauer Punkt (antippbar -> Workout), Tage mit dem Hauptsport
// hellblau, beides am selben Tag halb und halb. Heute hat einen Ring, kommende Tage sind blass.
// Turniere, Wettkaempfe und Rennen sind ein Pokal, auch kommende (data-cup -> openEventSheet).
// Pausen der Streak (Urlaub, krank) sind ein Band; ein Tipp darauf nennt Grund und Zeitraum (data-pause ->
// openPauseInfo in components/pause-sheet.js). Tage mit Workout oeffnen auch darin das Workout.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sportDays, cupDays, eventTitle, eventKind } from '../lib/sport.js';
import { pauses, pauseOn, PAUSE_WHY } from '../lib/streak.js';
import { fmtMonthShort, fmtDateShort, dateKey, fromKey } from '../lib/format.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Trainingstage: dateKey -> [sessions] */
export function sessionsByDay() {
  const map = new Map();
  for (const s of db.doneSessions()) {
    const k = dateKey(new Date(s.startedAt));
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(s);
  }
  return map;
}

/** Alles, was ein Monat zum Zeichnen braucht (einmal je Kalender berechnen) */
export function calendarData() {
  return { byDay: sessionsByDay(), sportDays: sportDays(), cups: cupDays(), todayKey: dateKey(new Date()), pauses: pauses() };
}

/** Ein Monat: Titel, Tage Mo–So, darunter die Zahl der Workouts */
export function monthHTML(m, { byDay, sportDays, cups, todayKey, pauses: pl = [] }, { yearInTitle = false } = {}) {
  const year = m.getFullYear(), month = m.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  let count = 0;
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span class="cal-d blank"></span>';
  for (let d = 1; d <= days; d++) {
    const key = dateKey(new Date(year, month, d));
    const list = byDay.get(key);
    const played = sportDays.get(key), cup = cups.get(key);
    const mark = cup ? icon('trophy', 'cal-cup') : '<i></i>';
    const pause = pl.length ? pauseOn(key, pl) : null; // Streak pausiert (Urlaub, krank): Tage als Band hinterlegt
    const cls = `${list ? 'on' : ''} ${played ? 'sport' : ''} ${cup ? 'cup' : ''} ${key === todayKey ? 'today' : ''} ${key > todayKey ? 'future' : ''} ${pause ? `pause pause-${pause.why}` : ''}`;
    if (list) {
      count += list.length;
      const names = list.map((s) => s.name).concat(cup ? [eventTitle(cup)] : played || []);
      cells += `<button class="cal-d ${cls}" type="button" data-day="${key}" aria-label="${esc(fmtDateShort(fromKey(key)))}: ${esc(names.join(', '))}">${mark}</button>`;
    } else if (cup) {
      cells += `<button class="cal-d ${cls}" type="button" data-cup="${esc(cup.id)}" aria-label="${esc(fmtDateShort(fromKey(key)))}: ${esc(eventTitle(cup))}">${mark}</button>`;
    } else if (pause) {
      cells += `<button class="cal-d ${cls}" type="button" data-pause="${esc(pause.id)}" aria-label="${$t`${esc(fmtDateShort(fromKey(key)))}: Pause (${esc(PAUSE_WHY[pause.why] || $t('Pause##Streak'))})`}"><i></i></button>`;
    } else if (played) {
      cells += `<span class="cal-d ${cls}" role="img" aria-label="${esc(fmtDateShort(fromKey(key)))}: ${esc(played.join(', '))}"><i></i></span>`;
    } else cells += `<span class="cal-d ${cls}"><i></i></span>`;
  }
  const label = fmtMonthShort(m) + (!yearInTitle && year !== new Date().getFullYear() ? ` ’${String(year).slice(2)}` : '');
  return `<div class="cal-m">
    <div class="cal-mt">${esc(label)}</div>
    <div class="cal-grid">${cells}</div>
    <div class="cal-mc">${count ? `${count} ${count === 1 ? $t('Workout##klein') : $t('Workouts##klein')}` : '–'}</div>
  </div>`;
}

/** „Turnier“, „Wettkampf“ oder „Rennen“, wie der erste Termin heisst */
const cupWord = (cups) => eventKind([...cups.values()][0]);

/** Legende unter dem Kalender, nur wenn es Tage mit Sport, Turniere oder Pausen der Streak gibt */
export function legendHTML(data) {
  const names = [...new Set([...data.sportDays.values()].flat())];
  const showSport = names.length > 0;
  const showPause = data.pauses && data.pauses.length;
  if (!showSport && !showPause && !data.cups.size) return '';
  return `<div class="cal-legend"><span><i class="cal-key"></i>${$t('Workout##klein')}</span>${showSport ? `<span><i class="cal-key sport"></i>${esc(names.join(', '))}</span>` : ''}${data.cups.size ? `<span>${icon('trophy', 'cal-cup')}${esc(cupWord(data.cups))}</span>` : ''}${showPause ? '<span><i class="cal-key pause"></i>' + $t('Pause##Streak') + '</span>' : ''}</div>`;
}
