// Jahresrueckblick: die Zahlen eines Jahres, live berechnet (views/year-review.js zeigt sie).
//
// Groesste Steigerung: die Kraftuebung mit Gewicht, die am staerksten zugelegt hat, gemessen am geschaetzten Maximum.
// Verglichen wird der Bestwert der ersten drei Einheiten des Jahres mit dem der letzten drei; so zaehlt weder ein einzelner
// guter Tag noch ein Tippfehler allein. Dafuer braucht sie mindestens sechs Einheiten im Jahr.
//
// In Erprobung (lib/trial.js, yearOn): Ausgeschaltet laesst sich kein Jahr ansehen, also gibt es auch keine Leiste und keinen Link.

import * as db from '../db.js';
import { sessionVolume, sessionDuration, sessionRecords, exerciseSeries, isWeighted, isPlyo, doneWorkSets } from './stats.js';
import { doneEntries, countBySport } from './sport.js';
import { weekState, pauses } from './streak.js';
import { yearOn } from './trial.js';
import { addDays, dateKey, startOfWeek } from './format.js';

const EDGE = 3, MIN_UNITS = 6;

export const sessionsOfYear = (year) => db.doneSessions().filter((s) => new Date(s.startedAt).getFullYear() === year);

/** Das Jahr, dessen Rueckblick gerade dran ist (26. Dezember bis 10. Januar), sonst null */
export function reviewYear(now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
  const year = m === 11 && d >= 26 ? y : m === 0 && d <= 10 ? y - 1 : null;
  return year && yearOn() && sessionsOfYear(year).length ? year : null;
}
/** Laesst sich dieses Jahr ansehen? Vergangene immer, das laufende ab Ende Dezember */
export const canReview = (year, now = new Date()) => yearOn() && sessionsOfYear(year).length > 0 && (year < now.getFullYear() || reviewYear(now) === year);

/** Das juengste Jahr, das sich ansehen laesst, sonst null */
export function lastReview(now = new Date()) {
  const years = new Set(db.doneSessions().map((s) => new Date(s.startedAt).getFullYear()));
  return [...years].sort((a, b) => b - a).find((y) => canReview(y, now)) || null;
}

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
export function longestStreak(year, now, sessions = db.doneSessions()) {
  const list = pauses();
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
  const leaves = Array.from({ length: 12 }, () => []); // Baum: je Monat ein Eintrag pro Workout, true = goldenes Blatt
  const months = Array(12).fill(0), uses = new Map(), days = new Set();
  const rich = []; // Workouts mit Rekord: [Anzahl, Monat, Stelle]
  let ms = 0, volume = 0, sets = 0, reps = 0, records = 0;
  for (const s of list) {
    const d = new Date(s.startedAt);
    months[d.getMonth()] += 1;
    days.add(dateKey(d));
    ms += sessionDuration(s);
    volume += sessionVolume(s);
    const best = new Set(sessionRecords(s).list.map((r) => r.exerciseId)).size;
    records += best;
    const m = d.getMonth();
    if (best) rich.push([best, m, leaves[m].length]);
    leaves[m].push(false);
    new Set(s.items.filter((it) => doneWorkSets(it).length).map((it) => it.exerciseId)).forEach((id) => uses.set(id, (uses.get(id) || 0) + 1));
    sets += s.items.reduce((n, it) => n + doneWorkSets(it).length, 0);
    reps += s.items.reduce((n, it) => n + doneWorkSets(it).reduce((m, x) => m + (x.reps || 0), 0), 0);
  }
  const top = [...uses].filter(([id]) => db.exercise(id)).sort((a, b) => b[1] - a[1])[0];
  // Golden wird hoechstens jedes vierte Blatt: Wer viel dazulernt, hat fast in jedem Workout einen Rekord
  rich.sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(list.length / 4)).forEach(([, m, i]) => { leaves[m][i] = true; });
  const max = Math.max(...months);
  const practice = doneEntries(new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime());
  return {
    year, workouts: list.length, days: days.size, ms, hours: ms / 36e5, volume, sets, reps, records, months, leaves,
    trained: days, practiced: new Set(practice.map((e) => e.date)), // Tage als dateKey
    bestMonth: max > 0 ? months.indexOf(max) : null,
    favorite: top ? { ex: db.exercise(top[0]), n: top[1] } : null,
    gain: biggestGain(year),
    streak: longestStreak(year, now),
    sport: countBySport(practice),
  };
}
