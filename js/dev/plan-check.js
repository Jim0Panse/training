// NUR FUER DIE ENTWICKLUNG: rechnet alle Musterplaene (data/plans.js) durch die Bewertung des Wochenplans.
// In der Konsole: (await import('/js/dev/plan-check.js')).checkPlans()
// Aendert nur den Arbeitsspeicher und stellt ihn danach wieder her, gespeichert wird nichts.

import * as db from '../db.js';
import { starterPlan, suggestDays, splitsOf, GOALS, LEVELS, GEAR } from '../lib/setup.js';

import { analyzePlan, planStatus } from '../lib/plan.js';
import { templateMinutes } from '../lib/estimate.js';

const PLAN_MINUTES = [20, 30, 45, 60, 75, 90, 120, 200]; // Stichproben aus PLAN_RANGE

/**
 * -> je Plan eine Zeile: Minuten je Workout, zu kurze Muskeln, ueberlastete, Verhaeltnisse, Erholung, Fehler.
 * only: nur Plaene, deren Kennung ("muskeln neu studio 4 ou 60") passt
 */
export function checkPlans(only = /./) {
  const { templates, settings } = db.state;
  const rows = [];
  try {
    for (const goal of GOALS) for (const level of LEVELS) for (const gear of GEAR) for (const n of [1, 2, 3, 4, 5, 6]) {
      const answers = { goals: [goal.id], level: level.id, gear: gear.id, days: suggestDays(n) };
      for (const split of splitsOf(answers)) for (const minutes of PLAN_MINUTES) {
        const plan = [goal.id, level.id, gear.id, n, split.id, minutes].join(' ');
        if (!only.test(plan)) continue;
        const list = starterPlan({ ...answers, split: split.id, minutes });
        db.state.templates = list;
        db.state.settings = { ...settings, sport: null, sportMore: [], sportEvents: [], plan: {} };
        const res = analyzePlan();
        const by = (s) => res.muscles.filter((m) => planStatus(m) === s).map((m) => m.id);
        const min = list.map((t) => Math.round(templateMinutes(t)));
        const errors = list.flatMap((t, i) => [
          ...(t.items.length < (minutes < 30 ? 1 : minutes < 45 ? 2 : 3) ? [`${t.name}: nur ${t.items.length} Uebungen`] : []),
          ...(min[i] > minutes + 5 ? [`${t.name}: ${min[i]} min`] : []),
          ...(new Set(t.items.map((x) => x.exerciseId)).size < t.items.length ? [`${t.name}: doppelt`] : []),
          ...t.items.filter((x) => !db.exercise(x.exerciseId) || !(x.repsMin <= x.repsMax)).map((x) => `${t.name}: ${x.exerciseId}`),
        ]);
        if (list.flatMap((t) => t.days).length !== n) errors.push('Tage');
        rows.push({
          plan, min, low: by('low'), over: res.muscles.filter((m) => m.status === 'high').map((m) => m.id),
          pairs: res.pairs.filter((p) => p.level === 'strong').map((p) => `${p.id} ${p.av}:${p.bv}`),
          tired: res.conflicts.map((c) => `${c.to.name}: ${c.muscles.map((m) => m.id).join(', ')}`), errors,
          sets: Object.fromEntries(res.muscles.map((m) => [m.id, m.value ?? m.sets])),
          verdict: res.verdict && res.verdict.title, list,
        });
      }
    }
  } finally {
    db.state.templates = templates;
    db.state.settings = settings;
  }
  return rows;
}
