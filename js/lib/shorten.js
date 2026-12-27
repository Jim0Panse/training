// „Weniger Zeit heute?“ (in Erprobung, lib/trial.js „short“): ein Workout vor dem Start auf eine Dauer kuerzen. Zuerst fallen
// Saetze ueber zwei weg, von hinten, danach ganze Uebungen: immer die, deren Muskeln die uebrigen am ehesten mittrainieren. Die
// erste bleibt immer, mindestens drei bleiben mit zwei Saetzen, das Aufwaermen bleibt ganz. Die Vorlage aendert sich nie.

import * as db from '../db.js';
import { newSession, normalizeGroups } from './workout.js';
import { remainingMinutes } from './estimate.js';

const KEEP = 3;  // so viele Uebungen bleiben immer
const LEAST = 2; // und so viele Arbeitssaetze
const work = (it) => it.sets.filter((x) => x.type !== 'warmup').length;

/** Was geht verloren, wenn item wegfaellt? Hauptmuskeln, die sonst keine Uebung trifft, zaehlen am meisten */
function loss(item, items) {
  const ex = db.exercise(item.exerciseId), rest = items.filter((x) => x !== item).map((x) => db.exercise(x.exerciseId));
  const hit = (m, k) => rest.some((e) => (e[k] || []).includes(m));
  return ex.primary.reduce((n, m) => n + (hit(m, 'primary') ? 0 : hit(m, 'secondary') ? 1 : 2), 0) + (ex.primary.length + ex.secondary.length) * 0.1;
}

/** Einen Schritt kuerzen -> false, wenn nichts mehr geht */
function cutOne(s) {
  const most = Math.max(...s.items.map(work));
  if (most > LEAST) {
    s.items.filter((it) => work(it) === most).pop().sets.pop();
    return true;
  }
  if (s.items.length <= KEEP) return false;
  const least = s.items.slice(1).reduce((a, b) => (loss(b, s.items) <= loss(a, s.items) ? b : a));
  s.items.splice(s.items.indexOf(least), 1);
  normalizeGroups(s.items);
  return true;
}

/** Laufendes Workout s (frisch aus einer Vorlage) auf hoechstens minutes kuerzen */
export function shorten(s, minutes) {
  while (remainingMinutes(s) > minutes + 0.5 && cutOne(s)) { /* weiter */ }
  s.short = true; // fragt am Ende nicht, ob die Vorlage so bleiben soll, und vergleicht nicht mit dem letzten Mal
  s.light = true; // wie „Leichter trainieren“: zaehlt nicht im Vergleich der Kraft im Zyklus
}

const to5 = (v, f) => f(v / 5) * 5;
/** In welchem Bereich laesst sich eine Vorlage kuerzen? -> { min, max, full } in Minuten oder null, wenn es sich nicht lohnt */
export function shortRange(t) {
  const full = remainingMinutes(newSession(t)), s = newSession(t);
  if (s.items.length) while (cutOne(s)) { /* bis zum Kleinsten */ }
  const min = to5(remainingMinutes(s), Math.ceil), max = to5(full - 1, Math.floor);
  return s.items.length && max - min >= 10 ? { min, max, full } : null;
}
/** Was faellt weg? -> { min: Dauer danach, rows: [{ name, from, to }] }, to 0 = ganze Uebung */
export function shortPreview(t, minutes) {
  const b = newSession(t), all = [...b.items], before = all.map(work);
  shorten(b, minutes);
  return {
    min: remainingMinutes(b),
    rows: all.map((it, i) => ({ name: (db.exercise(it.exerciseId) || {}).name, from: before[i], to: b.items.includes(it) ? work(it) : 0 })).filter((x) => x.to < x.from),
  };
}
