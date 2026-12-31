// Streak: wie viele Wochen in Folge der Wochenplan geschafft wurde.
//
// Eine Woche ist geschafft, wenn jedes Workout, das der Plan fuer sie vorsieht, gemacht wurde (an welchem Tag,
// ist egal). Gerechnet wird mit dem heutigen Plan (lib/plan.js, plannedSlots), auch fuer vergangene Wochen;
// nichts davon wird gespeichert. Ausnahme: Hat man sich einen neuen Plan erstellen lassen, gilt fuer die Wochen davor der
// alte (settings.plan.past, lib/setup.js), sonst risse die Streak mit den neuen Workouts ab.
//
// Pausen (Urlaub, krank) liegen in settings.streakPauses = [{ id, from, to, why: 'urlaub' | 'krank' | 'reise' }] mit
// from/to als 'YYYY-MM-DD' (beide eingeschlossen). Geplante Workouts an Pausentagen fallen weg. Bleibt in
// einer Woche nichts uebrig, zaehlt sie gar nicht: Die Streak waechst nicht, reisst aber auch nicht ab.
// Die laufende Woche reisst die Streak nie, sie kann sie nur verlaengern.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { plannedSlots, hasPlan, isEventWeek } from './plan.js';
import { addDays, dateKey, startOfWeek } from './format.js';

// Hat noch kein Workout feste Tage, gilt settings.weekGoal (so oft pro Woche, aus der Einrichtung): Dann zaehlt jedes
// Workout, und an Pausentagen sinkt das Ziel hoechstens auf die Tage, die uebrig sind.

const MAX_WEEKS = 520;
/** Workouts pro Woche ohne feste Tage; 0, sobald es einen Wochenplan gibt */
export const weekGoal = () => (hasPlan() ? 0 : Number(db.state.settings.weekGoal) || 0);
export const PAUSE_WHY = { urlaub: $t('Urlaub'), krank: $t('Krank'), reise: $t('Dienstreise') };

/** Alle Pausen, nach Beginn sortiert */
export function pauses() {
  const list = db.state.settings.streakPauses;
  return (Array.isArray(list) ? list : []).filter((p) => p && p.from && p.to && p.from <= p.to)
    .sort((a, b) => (a.from < b.from ? -1 : 1));
}
/** Pause an einem Tag ('YYYY-MM-DD') oder null */
export const pauseOn = (key, list = pauses()) => list.find((p) => p.from <= key && key <= p.to) || null;
/** Laufende oder kommende Pausen */
export const openPauses = (now = new Date()) => pauses().filter((p) => p.to >= dateKey(now));

export async function savePause(p) {
  const list = pauses().filter((x) => x.id !== p.id);
  await db.saveSettings({ streakPauses: [...list, p] });
}
export async function deletePause(id) {
  const old = pauses();
  await db.saveSettings({ streakPauses: old.filter((x) => x.id !== id) });
  return () => db.saveSettings({ streakPauses: old });
}

/**
 * Der Plan, der in einer vergangenen Woche galt, oder null (der heutige):
 * settings.plan.past = [{ before: gilt fuer Wochen vor diesem Montag, goal: Ziel ohne feste Tage, slots, event: [[tag, [vorlagen]]] }]
 */
function oldPlan(start) {
  const { past } = db.state.settings.plan || {}, key = dateKey(start);
  const p = (Array.isArray(past) ? past : []).filter((x) => x.before > key).sort((a, b) => (a.before < b.before ? -1 : 1))[0];
  if (!p) return null;
  const slots = p.event && isEventWeek(start) ? p.event : p.slots;
  return { goal: p.goal, slots: slots.map(([day, ids]) => ({ day, ts: ids.map((id) => ({ id })) })) };
}

/** Stand einer Woche -> { target, done, ok, neutral } */
export function weekState(start, list = pauses(), sessions = db.doneSessions()) {
  const from = start.getTime(), to = addDays(start, 7).getTime();
  const old = oldPlan(start), goal = old ? old.goal : weekGoal();
  const pool = sessions.filter((s) => (goal || s.templateId) && (() => { const t = new Date(s.startedAt).getTime(); return t >= from && t < to; })());
  if (goal) {
    const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !pauseOn(dateKey(addDays(start, d)), list)).length;
    const target = Math.min(goal, free);
    return { target, done: Math.min(target, pool.length), ok: target > 0 && pool.length >= target, neutral: target === 0 };
  }
  const slots = (old ? old.slots : plannedSlots(start)).filter((s) => !pauseOn(dateKey(addDays(start, s.day)), list));
  let done = 0;
  for (const s of slots) {
    const i = pool.findIndex((x) => s.ts.some((t) => t.id === x.templateId));
    if (i >= 0) { pool.splice(i, 1); done++; }
  }
  return { target: slots.length, done, ok: slots.length > 0 && done >= slots.length, neutral: slots.length === 0 };
}

/**
 * Streak und diese Woche -> { on: Plan vorhanden, count, week: { target, done, ok, neutral }, pause: heutige Pause }
 * count zaehlt die geschaffte laufende Woche mit.
 */
export function streak(now = new Date()) {
  if (!hasPlan() && !weekGoal()) return { on: false, count: 0, week: { target: 0, done: 0, ok: false, neutral: true }, pause: null };
  const list = pauses();
  const sessions = db.doneSessions();
  const first = sessions.reduce((m, s) => Math.min(m, new Date(s.startedAt).getTime()), Infinity);
  const cur = startOfWeek(now);
  const week = weekState(cur, list, sessions);
  let count = week.ok ? 1 : 0;
  for (let i = 1, start = addDays(cur, -7); i <= MAX_WEEKS && addDays(start, 7).getTime() > first; i++, start = addDays(start, -7)) {
    const w = weekState(start, list, sessions);
    if (w.neutral) continue;
    if (!w.ok) break;
    count++;
  }
  return { on: true, count, week, pause: pauseOn(dateKey(now), list) };
}

/**
 * Verlauf fuer die Seite „Streak“ -> { weeks: [{ start, target, done, ok, neutral, current }] (die letzten n,
 * aelteste zuerst), best: laengste Streak bisher }
 */
export function streakHistory(now = new Date(), n = 12) {
  const list = pauses();
  const sessions = db.doneSessions();
  const cur = startOfWeek(now);
  const first = sessions.reduce((m, s) => Math.min(m, new Date(s.startedAt).getTime()), Infinity);
  const weeks = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = addDays(cur, -7 * i);
    weeks.push({ start, current: i === 0, ...weekState(start, list, sessions) });
  }
  let best = 0, run = 0;
  if ((hasPlan() || weekGoal()) && first < Infinity) {
    for (let start = startOfWeek(new Date(first)), k = 0; start <= cur && k <= MAX_WEEKS; start = addDays(start, 7), k++) {
      const w = weekState(start, list, sessions);
      if (w.neutral) continue;
      if (w.ok) best = Math.max(best, ++run);
      else if (start.getTime() !== cur.getTime()) run = 0;
    }
  }
  return { weeks, best };
}
