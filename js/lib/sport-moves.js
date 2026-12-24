// Welche Uebungen eine Phase einer Sportbewegung staerker machen, mit dem eigenen Stand. Nichts davon wird gespeichert.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { lastPerformance, exerciseTrend } from './stats.js';
import { STAND_INS } from '../data/exercises.js';

const DAY = 864e5, SHOW = 5, OWN = 2;
const TOP = 0.85; // so stark muss ein Muskel arbeiten, damit eigene Uebungen fuer ihn zaehlen

/** Stand einer Uebung in Worten: laenger nicht gemacht, sonst der Trend. up: es geht aufwaerts */
export function exerciseState(ex, now = new Date()) {
  const l = lastPerformance(ex.id);
  if (!l) return { ex, last: 0, text: $t('noch nie gemacht') };
  const last = l.session.startedAt, days = Math.floor((now - last) / DAY), weeks = Math.floor(days / 7);
  if (weeks >= 2) return { ex, last, text: $t`seit ${weeks} Wochen nicht gemacht` };
  const t = exerciseTrend(ex, now);
  if (t && t.value > 0) return { ex, last, up: true, text: $t`${t.text} in 4 Wochen` };
  if (t && t.value < 0) return { ex, last, text: $t`${t.text} in 4 Wochen` };
  return { ex, last, text: weeks < 1 ? $t('diese Woche gemacht') : $t('letzte Woche gemacht') };
}

/** Uebungen fuer eine Phase: erst die ausgesuchten, die der Nutzer macht, dann eigene fuer dieselben Muskeln, dann der Rest als Vorschlag */
export function exercisesFor(phase, now = new Date()) {
  const all = db.state.exercises.filter((e) => !e.archived), byId = new Map(all.map((e) => [e.id, e]));
  const picked = phase.uebungen.map((id) => byId.get(id)).filter(Boolean).map((e) => exerciseState(e, now));
  const strong = Object.entries(phase.last).filter(([, w]) => Math.max(...[w].flat()) >= TOP).map(([m]) => (m === 'schienbein' ? 'waden' : m));
  const own = all.filter((e) => !phase.uebungen.includes(e.id) && !STAND_INS.has(e.id) && (e.category === 'kraft' || e.category === 'plyometrie') && e.primary.some((m) => strong.includes(m)))
    .map((e) => exerciseState(e, now)).filter((x) => x.last).sort((a, b) => b.last - a.last).slice(0, OWN);
  return [...picked.filter((x) => x.last), ...own, ...picked.filter((x) => !x.last)].slice(0, SHOW);
}
