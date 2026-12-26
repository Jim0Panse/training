// Jahresrueckblick: die Zahlen eines Jahres, live berechnet (views/year-review.js zeigt sie).
//
// Groesste Steigerung: die Kraftuebung mit Gewicht, die am staerksten zugelegt hat, gemessen am geschaetzten Maximum.
// Verglichen wird der Bestwert der ersten drei Einheiten des Jahres mit dem der letzten drei; so zaehlt weder ein einzelner
// guter Tag noch ein Tippfehler allein. Dafuer braucht sie mindestens sechs Einheiten im Jahr.

import * as db from '../db.js';
import { sessionVolume, sessionDuration, sessionRecords, exerciseSeries, isWeighted, isPlyo, doneWorkSets } from './stats.js';
import { doneEntries, countBySport } from './sport.js';
import { weekState, pauses } from './streak.js';
import { addDays, dateKey, startOfWeek } from './format.js';

const EDGE = 3, MIN_UNITS = 6;

export const sessionsOfYear = (year) => db.doneSessions().filter((s) => new Date(s.startedAt).getFullYear() === year);

/** Das Jahr, dessen Rueckblick gerade dran ist (26. Dezember bis 10. Januar), sonst null */
export function reviewYear(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const year = m === 11 && d >= 26 ? y : m === 0 && d <= 10 ? y - 1 : null;
  return year && sessionsOfYear(year).length ? year : null;
}
/** Laesst sich dieses Jahr ansehen? Vergangene immer, das laufende ab Ende Dezember */
export const canReview = (year, now = new Date()) => sessionsOfYear(year).length > 0 && (year < now.getFullYear() || reviewYear(now) === year);

/** -> { ex, from, to, pct } oder null */
function biggestGain(year) {
  let best = null;
  for (const ex of db.state.exercises) {
    if (!isWeighted(ex) || isPlyo(ex)) continue;
    const list = exerciseSeries(ex.id).filter((x) => x.e1rm > 0 && x.date.getFullYear() === year);
    if (list.length < MIN_UNITS) continue;
    const top = (part) => Math.max(...part.map((x) => x.e1rm));
    const from = top(list.slice(0, EDGE)), to = top(list.slice(-EDGE)), pct = to / from - 1;
    if (pct > 0.005 && (!best || pct > best.pct)) best = { ex, from, to, pct };
  }
  return best;
}

/** Laengste Streak des Jahres in Wochen; Pausen unterbrechen sie nicht, zaehlen aber auch nicht mit */
function longestStreak(year, now) {
  const list = pauses(), sessions = db.doneSessions();
  let run = 0, best = 0;
  for (let w = startOfWeek(new Date(year, 0, 4)); w.getFullYear() <= year && w <= now; w = addDays(w, 7)) {
    const st = weekState(w, list, sessions);
    if (st.ok) best = Math.max(best, ++run);
    else if (!st.neutral) run = 0;
  }
  return best;
}

export function yearReview(year, now = new Date()) {
  const list = sessionsOfYear(year);
  const months = Array(12).fill(0), uses = new Map(), days = new Set();
  let ms = 0, volume = 0, sets = 0, records = 0;
  for (const s of list) {
    const d = new Date(s.startedAt);
    months[d.getMonth()] += 1;
    days.add(dateKey(d));
    ms += sessionDuration(s);
    volume += sessionVolume(s);
    records += new Set(sessionRecords(s).list.map((r) => r.exerciseId)).size;
    new Set(s.items.filter((it) => doneWorkSets(it).length).map((it) => it.exerciseId)).forEach((id) => uses.set(id, (uses.get(id) || 0) + 1));
    sets += s.items.reduce((n, it) => n + doneWorkSets(it).length, 0);
  }
  const top = [...uses].filter(([id]) => db.exercise(id)).sort((a, b) => b[1] - a[1])[0];
  const max = Math.max(...months);
  return {
    year, workouts: list.length, days: days.size, ms, hours: ms / 36e5, volume, sets, records, months,
    bestMonth: max > 0 ? months.indexOf(max) : null,
    favorite: top ? { ex: db.exercise(top[0]), n: top[1] } : null,
    gain: biggestGain(year),
    streak: longestStreak(year, now),
    sport: countBySport(doneEntries(new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime())),
  };
}
