// Der naechste Schritt auf Start (in Erprobung, lib/trial.js „next“) und was der Woche noch fehlt („missing“).

import * as db from '../db.js';
import { weekPlan, todayPlan, planEntries } from './plan.js';
import { weekdayIdx } from './sport.js';
import { weekSets, muscleSets } from './muscle-load.js';
import { MUSCLES, muscleTarget } from '../data/muscles.js';
import { dateKey, startOfWeek } from './format.js';

// „Auslassen“ gilt nur fuer diese Woche und dieses Geraet
const SKIP = db.localKey('training-skip-late');
const skipKey = (s) => `${dateKey(startOfWeek(new Date()))}|${s.day}|${s.t.id}`;
function skipped() { try { return JSON.parse(localStorage.getItem(SKIP)) || []; } catch (e) { return []; } }
/** Verpasstes Workout auslassen -> Funktion, die es zurueckholt */
export function skipLate(s) {
  const was = skipped(), save = (l) => { try { localStorage.setItem(SKIP, JSON.stringify(l)); } catch (e) { /* egal */ } };
  save([...was.slice(-10), skipKey(s)]);
  return () => save(was);
}

/**
 * Was kommt als Naechstes, wenn heute nichts (mehr) offen ist? -> { kind: 'late', slot } verpasst und noch nicht nachgeholt,
 * { kind: 'done' | 'free', next: { t, date, inDays } } heute trainiert bzw. frei, oder null
 */
export function nextStep(now = new Date()) {
  const p = todayPlan(now);
  if (p.open) return null;
  const trained = db.doneSessions().some((s) => dateKey(new Date(s.startedAt)) === dateKey(now));
  const today = weekdayIdx(now), out = skipped();
  const late = trained ? null : weekPlan(now, now).slots.filter((s) => !s.done && s.day < today && !out.includes(skipKey(s))).pop();
  if (late) return { kind: 'late', slot: late };
  return p.next ? { kind: trained ? 'done' : 'free', next: p.next } : null;
}

/**
 * Stand der Woche je Muskel, mit dem, was der Plan bis Sonntag noch bringt.
 * -> { rest: offene Plaetze, late: verpasste { s, helps }, short: bleibt unter dem Minimum, coming: jetzt noch darunter, der Plan bringt es, fine }
 * je Muskel { id, name, sets, after, min, by: [Workouts, die ihn noch trainieren] }
 */
export function weekGaps(now = new Date()) {
  const have = weekSets(now), today = weekdayIdx(now);
  const open = weekPlan(now, now).slots.filter((s) => !s.done && !s.skip);
  const rest = open.filter((s) => s.day >= today);
  const loads = rest.map((s) => ({ s, load: muscleSets(planEntries(s.t)) }));
  const all = MUSCLES.map((m) => {
    const sets = have[m.id] || 0, by = loads.filter((x) => x.load[m.id] > 0);
    return { id: m.id, name: m.name, sets, min: muscleTarget(m.id).min, after: by.reduce((n, x) => n + x.load[m.id], sets), by: by.map((x) => x.s) };
  });
  const short = all.filter((m) => m.after < m.min).sort((a, b) => a.after / a.min - b.after / b.min);
  // Verpasste Workouts der Woche und welchen zu kurzen Muskeln sie noch helfen
  const late = open.filter((s) => s.day < today).map((s) => { const load = muscleSets(planEntries(s.t)); return { s, helps: short.filter((m) => load[m.id] > 0) }; }).filter((x) => x.helps.length);
  return {
    rest, late, short,
    coming: all.filter((m) => m.after >= m.min && m.sets < m.min),
    fine: all.filter((m) => m.sets >= m.min),
  };
}
