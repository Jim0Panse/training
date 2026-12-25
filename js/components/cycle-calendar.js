// Kalender auf der Seite „Zyklus“: ein Monat mit grossen Tagen zum Antippen.
// Eingetragen und erwartet sind auf den ersten Blick verschieden: Die eingetragene Periode ist ein volles Band, die
// erwartete gestreift, die Tage der Unsicherheit davor und danach sind nur umrandet. Darunter ein Punkt fuer einen
// Eintrag zur Tagesform und einer fuer ein Workout.

import { $t } from '../lib/i18n.js';
import { sessionsByDay } from './calendar.js';
import { entry, expectedOn, forecast, periodOn, plus, usualBleed } from '../lib/cycle.js';
import { WEEKDAYS_SHORT } from '../lib/sport.js';
import { dateKey, addMonths, startOfMonth, fmtMonthYear, fmtDateFull, fromKey } from '../lib/format.js';
import { icon } from '../lib/icons.js';

/** So weit laesst sich vorblaettern: so weit reicht die Vorhersage */
const AHEAD = 3;

export function cycleCalendarHTML(month) {
  const t = dateKey(), f = forecast(), gym = sessionsByDay(), bleed = usualBleed();
  const y = month.getFullYear(), m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  // Laeuft die Periode, sind die Tage bis zur ueblichen Dauer wahrscheinlich
  const open = periodOn(t), kind = (key) => {
    if (periodOn(key)) return 'p';
    if (open && !open.end && key > t && key < plus(open.start, bleed)) return 'x2';
    return ['', 'x1', 'x2'][expectedOn(key, f)];
  };
  const words = { p: $t('Periode'), x2: $t('Periode erwartet'), x1: $t('Periode möglich'), '': '' };
  let cells = '<span></span>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const key = dateKey(new Date(y, m, d)), k = kind(key);
    const col = (lead + d - 1) % 7;
    const l = k && col > 0 && d > 1 && kind(plus(key, -1)) === k, r = k && col < 6 && d < days && kind(plus(key, 1)) === k;
    const e = entry(key), g = gym.has(key);
    const say = [fmtDateFull(fromKey(key)), words[k], e ? $t('mit Eintrag') : '', g ? $t('Workout##Anzahl') : ''].filter(Boolean).join(', ');
    const inner = `<span class="cy-n">${d}</span><span class="cy-marks">${e ? '<i class="e"></i>' : ''}${g ? '<i class="g"></i>' : ''}</span>`;
    const cls = `cy-d ${k} ${l ? 'l' : ''} ${r ? 'r' : ''} ${key === t ? 'today' : ''} ${key > t ? 'future' : ''}`;
    cells += key > t ? `<span class="${cls}" role="img" aria-label="${say}">${inner}</span>` : `<button class="${cls}" type="button" data-cy-open="${key}" aria-label="${say}">${inner}</button>`;
  }
  const last = startOfMonth(addMonths(new Date(), AHEAD));
  return `<div class="cal-head"><button class="icon-btn plain" type="button" data-cy-month="-1" aria-label="${$t('Vorheriger Monat')}">${icon('chevronLeft')}</button>
      <span class="row-title">${fmtMonthYear(month)}</span>
      <button class="icon-btn plain" type="button" data-cy-month="1" aria-label="${$t('Nächster Monat')}" ${month >= last ? 'disabled' : ''}>${icon('chevronRight')}</button></div>
    <div class="cy-grid cy-wd" aria-hidden="true">${WEEKDAYS_SHORT.map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cy-grid">${cells}</div>
    <div class="sw-legend cy-legend"><span><i class="k p"></i>${$t('Periode')}</span>${f ? `<span><i class="k x2"></i>${$t('erwartet')}</span><span><i class="k x1"></i>${$t('möglich')}</span>` : ''}<span><i class="k e"></i>${$t('Eintrag##Tagesform')}</span><span><i class="k g"></i>${$t('Workout')}</span></div>`;
}
