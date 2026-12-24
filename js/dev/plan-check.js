// NUR FUER DIE ENTWICKLUNG: rechnet alle Startplaene (data/plans.js) durch die Bewertung des Wochenplans.
// In der Konsole: await (await import('/js/dev/plan-check.js')).checkPlans()
// Aendert nur den Arbeitsspeicher und stellt ihn danach wieder her, gespeichert wird nichts.

import * as db from '../db.js';
import { starterPlan, suggestDays, GOALS, LEVELS, GEAR } from '../lib/setup.js';
import { analyzePlan, planStatus } from '../lib/plan.js';
import { templateMinutes } from '../lib/estimate.js';

/** -> je Plan eine Zeile: Minuten je Workout, zu kurze Muskeln, ueberlastete, Verhaeltnisse, Erholung, Fehler */
export function checkPlans() {
  const { templates, settings } = db.state;
  const rows = [];
  try {
    for (const goal of GOALS) for (const level of LEVELS) for (const gear of GEAR) for (const n of [1, 2, 3, 4, 5, 6]) {
      const list = starterPlan({ goals: [goal.id], level: level.id, gear: gear.id, days: suggestDays(n) });
      db.state.templates = list;
      db.state.settings = { ...settings, sport: null, sportEvents: [], plan: {} };
      const res = analyzePlan();
      const by = (s) => res.muscles.filter((m) => planStatus(m) === s).map((m) => m.id);
      const errors = list.flatMap((t) => [
        ...(t.items.length < 4 ? [`${t.name}: nur ${t.items.length} Uebungen`] : []),
        ...(new Set(t.items.map((i) => i.exerciseId)).size < t.items.length ? [`${t.name}: doppelt`] : []),
        ...t.items.filter((i) => !db.exercise(i.exerciseId) || !(i.repsMin <= i.repsMax)).map((i) => `${t.name}: ${i.exerciseId}`),
      ]);
      if (list.flatMap((t) => t.days).length !== n) errors.push('Tage');
      rows.push({
        plan: [goal.id, level.id, gear.id, n].join(' '), min: list.map((t) => Math.round(templateMinutes(t))),
        low: by('low'), over: res.muscles.filter((m) => m.status === 'high').map((m) => m.id),
        pairs: res.pairs.filter((p) => p.level === 'strong').map((p) => `${p.id} ${p.av}:${p.bv}`),
        tired: res.conflicts.map((c) => `${c.to.name}: ${c.muscles.map((m) => m.id).join(', ')}`), errors,
        verdict: res.verdict && res.verdict.title, list,
      });
    }
  } finally {
    db.state.templates = templates;
    db.state.settings = settings;
  }
  return rows;
}
