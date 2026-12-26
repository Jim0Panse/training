// Zielgewicht einer Uebung: ein Gewicht (mit Wiederholungen), das man schaffen moechte.
//
// Steht als ex.goal an der Uebung: { kg, reps, startKg (Bestwert beim Festlegen oder null), createdAt }. Ob es geschafft
// ist, wird wie bei den Zeitkapseln live berechnet: Es zaehlen abgehakte Arbeitssaetze nach dem Festlegen. Mit dem Ziel
// laesst sich eine Nachricht an sich selbst versiegeln (lib/capsules.js), die dann am selben Tag aufgeht.

import * as db from '../db.js';
import { reachedBy, bestFor } from './capsules.js';

const asCapsule = (ex) => ({ ...ex.goal, exerciseId: ex.id });

/** Stand des Ziels oder null: { kg, reps, best (kg oder null), left (kg oder null), pct 0–1, by: { session, set } | null } */
export function goalState(ex) {
  const g = ex && ex.goal;
  if (!g) return null;
  const by = reachedBy(asCapsule(ex));
  const best = bestFor(ex.id, g.reps);
  const from = g.startKg != null && g.startKg < g.kg ? g.startKg : 0;
  const pct = by ? 1 : best == null ? 0 : Math.max(0, Math.min(0.99, (best - from) / (g.kg - from)));
  return { kg: g.kg, reps: g.reps, best, left: best == null ? null : Math.max(0, g.kg - best), pct, by };
}

/** Uebungen, deren Ziel dieses Workout zum ersten Mal geschafft hat */
export const goalsReachedIn = (s) => db.state.exercises.filter((ex) => {
  if (!ex.goal || !s.items.some((it) => it.exerciseId === ex.id)) return false;
  const by = reachedBy(asCapsule(ex));
  return by && by.session.id === s.id;
});

export const saveGoal = (ex, { kg, reps }) => db.putExercise({ ...db.exercise(ex.id), goal: { kg, reps, startKg: bestFor(ex.id, reps), createdAt: new Date().toISOString() } });
/** Ziel entfernen -> Funktion, die es zurueckholt */
export async function dropGoal(ex) {
  const { goal, ...rest } = db.exercise(ex.id);
  await db.putExercise(rest);
  return () => db.putExercise({ ...db.exercise(ex.id), goal });
}
