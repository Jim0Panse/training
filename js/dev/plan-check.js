// NUR FUER DIE ENTWICKLUNG: rechnet alle Musterplaene (data/plans.js) durch die Bewertung des Wochenplans.
// In der Konsole: (await import('/js/dev/plan-check.js')).checkPlans()
// Aendert nur den Arbeitsspeicher und stellt ihn danach wieder her, gespeichert wird nichts.

import * as db from '../db.js';
import { starterPlan, suggestDays, splitsOf, planBasis, restProblem, LEVELS } from '../lib/setup.js';

import { analyzePlan, planStatus, planRecovery } from '../lib/plan.js';
import { templateMinutes } from '../lib/estimate.js';

const PLAN_MINUTES = [20, 30, 45, 60, 75, 90, 120, 200]; // Stichproben aus PLAN_RANGE
// Ziele: jedes allein, dazu die Paare, die etwas anderes ergeben als ihr erstes Ziel
const GOAL_SETS = [['muskeln'], ['kraft'], ['abnehmen'], ['fit'], ['sport'], ['muskeln', 'abnehmen'], ['muskeln', 'kraft'], ['kraft', 'abnehmen'], ['fit', 'muskeln'], ['muskeln', 'sport']];
const BODIES = [['m', 'alle'], ['w', 'alle'], ['m', 'ober'], ['w', 'po']]; // Koerper und Schwerpunkt
// Ausstattung, danach die Extras. Mehreres zugleich steht als Liste, in der Kennung mit &: "studio&kurzhanteln"
const GEAR_SETS = [['studio'], ['kurzhanteln'], ['kurzhanteln', 'bank'], ['kurzhanteln', 'bank', 'stange'], ['park'], ['koerper'], ['koerper', 'stange'],
  ['kurzhanteln', 'band'], ['park', 'band'], ['koerper', 'band'], ['koerper', 'stange', 'band'], [['studio', 'koerper'], 'band'],
  [['studio', 'kurzhanteln']], [['studio', 'kurzhanteln'], 'bank'], [['studio', 'park']], [['studio', 'koerper']], [['kurzhanteln', 'park']], [['kurzhanteln', 'koerper']], [['park', 'koerper']],
  [['studio', 'kurzhanteln', 'park']], [['studio', 'kurzhanteln', 'park', 'koerper'], 'bank', 'stange'],
  // Homegym: von einem einzelnen Geraet bis zum vollen Raum
  ...['kh', 'lh', 'kb', 'stange', 'barren', 'kabel', 'laufband', 'kh bank', 'kh stange', 'lh rack', 'lh rack bank', 'lh rack bank stange', 'kh lh bank rack', 'kh bank stange barren rad', 'kabel beine bank', 'kh kb roller rudergeraet', 'band', 'kb band', 'lh band', 'lh kb barren band', 'kh bank stange band',
    'kh lh sz bank rack stange barren kabel beine band kb roller laufband'].map((kit) => ['homegym', ...kit.split(' ')]),
  [['studio', 'homegym'], 'kh', 'bank'], [['homegym', 'park'], 'lh', 'rack', 'bank', 'band']];
const kitName = (gear, extras) => [[].concat(gear).join('&'), ...extras].join('+');

/**
 * -> je Plan eine Zeile: Minuten je Workout, zu kurze Muskeln, ueberlastete, Verhaeltnisse, Erholung, Fehler.
 * only: nur Plaene, deren Kennung ("muskeln+abnehmen w po neu kurzhanteln+bank 4 ou 60") passt. Alle zusammen sind es weit ueber
 * 100000, das dauert viele Minuten; besser in Teilen, z. B. checkPlans(/ studio /), oder als Stichprobe: every 7 nimmt jeden siebten
 */
export function checkPlans(only = /./, every = 1) {
  let hit = 0;
  const { templates, settings } = db.state;
  const rows = [];
  try {
    for (const goals of GOAL_SETS) for (const [sex, focus] of BODIES) for (const level of LEVELS) for (const [gear, ...extras] of GEAR_SETS) for (const n of [1, 2, 3, 4, 5, 6]) {
      const answers = { goals, sex, focus, level: level.id, gear, extras, days: suggestDays(n) };
      for (const split of splitsOf(answers)) for (const minutes of PLAN_MINUTES) {
        const plan = [goals.join('+'), sex, focus, level.id, kitName(gear, extras), n, split.id, minutes].join(' ');
        if (!only.test(plan) || hit++ % every) continue;
        const list = starterPlan({ ...answers, split: split.id, minutes });
        db.state.templates = list;
        db.state.settings = { ...settings, sport: null, sportMore: [], sportEvents: [], plan: {} };
        const res = analyzePlan();
        const by = (s) => res.muscles.filter((m) => planStatus(m) === s).map((m) => m.id);
        const min = list.map((t) => Math.round(templateMinutes(t)));
        const errors = list.flatMap((t, i) => [
          ...(t.items.length < (minutes < 30 ? 1 : minutes < 45 ? 2 : 3) ? [`${t.name}: nur ${t.items.length} Uebungen`] : []),
          ...(min[i] > minutes + 4 ? [`${t.name}: ${min[i]} min`] : []),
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

/**
 * Passen Empfehlung und Reihenfolge zu den Wochentagen? Rechnet alle Kombinationen von Tagen mit Stichproben der Antworten durch
 * -> { n, tired: je Ausstattung und Zahl der Tage die Plaene, in denen ein Muskel zu frueh wieder drankommt, wrong: Tage falsch
 * verteilt (muss leer sein), texts: die Hinweise der Umfrage dazu, picks: empfohlene Aufteilungen je Tage }. Dauert etwa eine
 * Minute; zwischendurch steht der Stand in window.__days
 */
export async function checkDays(only = GEAR_SETS.filter(([gear]) => !Array.isArray(gear))) {
  const out = (window.__days = { n: 0, tired: {}, wrong: [], texts: {}, picks: {}, done: false });
  const add = (box, key) => { box[key] = (box[key] || 0) + 1; };
  for (let bits = 1; bits < 127; bits++) {
    const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => bits & (1 << d));
    for (const [gear, ...extras] of only) for (const goals of [['muskeln'], ['kraft'], ['abnehmen'], ['sport'], ['muskeln', 'abnehmen']]) {
      for (const [sex, level] of [['m', 'neu'], ['w', 'geuebt'], ['m', 'profi']]) for (const minutes of [45, 60, 90]) {
        const answers = { goals, sex, level, gear, extras, days, minutes };
        const list = starterPlan(answers), kit = kitName(gear, extras);
        out.n++;
        if (list.flatMap((t) => t.days).sort().join() !== days.join()) out.wrong.push([kit, days.join(''), ...list.map((t) => `${t.name} ${t.days}`)].join(' '));
        add(out.picks[`${kit} ${days.join('')}`] ||= {}, planBasis(answers).split);
        const text = restProblem(answers);
        if (!!text !== planRecovery(list).conflicts.length > 0) out.wrong.push(`Hinweis ${kit} ${days.join('')}`);
        if (text) { add(out.tired, `${kit} ${days.length}`); add(out.texts, text); }
      }
    }
    await new Promise((r) => { setTimeout(r); });
  }
  out.done = true;
  return out;
}
