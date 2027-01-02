// Voraussichtliche Dauer eines Workouts nach der Faustregel des Nutzers (Dezember 2026):
// jeder Arbeitssatz ca. 3 min (im Supersatz 2, weil die Pause wegfaellt), jeder Aufwaermsatz ca. 2 min, das Aufwaermen (Cardio + Mobility)
// 10 min (ohne Mobility 5) und die Explosivuebungen (Plyometrie) zusammen 10 min.
// Was abgehakt ist, faellt weg; so sinkt die Restzeit mit jedem Haken.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { newSession } from './workout.js';
import { MINUTES } from '../data/minutes.js';

const isWarm = (x) => x.type === 'warmup';

/** Restdauer eines (laufenden) Workouts in Minuten, ungerundet */
export function remainingMinutes(s) {
  if (!s) return 0;
  const items = s.items || [];
  const started = items.some((it) => it.sets.some((x) => x.done));
  let min = 0;

  // Aufwaermen: anteilig nach offenen Pflicht-Zeilen. Vorbei, sobald der erste Satz abgehakt ist,
  // auch wenn man die Zeilen nicht abgehakt hat.
  const rows = s.warmup && s.warmup.rows ? s.warmup.rows.filter((r) => !r.optional) : [];
  const block = s.warmup && s.warmup.rows && s.warmup.rows.some((r) => r.kind === 'mobility') ? MINUTES.warmupBlock : MINUTES.warmupShort;
  if (rows.length && !started) min += block * rows.filter((r) => !r.done).length / rows.length;

  // Explosivuebungen zaehlen gemeinsam als ein Block, anteilig nach offenen Saetzen
  let plyoAll = 0, plyoOpen = 0;
  items.forEach((it) => {
    const ex = db.exercise(it.exerciseId);
    const plyo = !!ex && ex.category === 'plyometrie';
    const work = it.supersetGroup && items.some((x) => x !== it && x.supersetGroup === it.supersetGroup) ? MINUTES.superset : MINUTES.work;
    const fixed = s.home === 'cardio' ? MINUTES.interval : s.home === 'dehnen' ? MINUTES.stretch : 0; // Training fuer zuhause
    const cardio = ex && ex.category === 'cardio' && it.target ? (it.target.seconds || 0) / 60 : 0; // Zielzeit statt Faustregel
    // Ein offener Aufwaermsatz gilt als uebersprungen, sobald die Arbeitssaetze der Uebung laufen
    const working = it.sets.some((x) => !isWarm(x) && x.done);
    it.sets.forEach((x) => {
      const open = !x.done && !(isWarm(x) && working);
      if (plyo) { plyoAll++; if (open) plyoOpen++; } else if (open) min += isWarm(x) ? MINUTES.warmup : fixed || cardio || work;
    });
  });
  if (plyoAll) min += MINUTES.plyoBlock * plyoOpen / plyoAll;
  return min;
}

/**
 * Geschaetzte Gesamtdauer eines laufenden Workouts in seiner jetzigen Form (mit hinzugefuegten oder
 * geloeschten Saetzen): so, als waere noch nichts abgehakt. Fortschritt = 1 − Rest / Gesamt.
 */
export function totalMinutes(s) {
  if (!s) return 0;
  return remainingMinutes({
    ...s,
    items: (s.items || []).map((it) => ({ ...it, sets: it.sets.map((x) => ({ ...x, done: false })) })),
    warmup: s.warmup && s.warmup.rows ? { ...s.warmup, rows: s.warmup.rows.map((r) => ({ ...r, done: false })) } : s.warmup,
  });
}

/** Geschaetzte Gesamtdauer einer Vorlage: so, wie das Workout beim Start aussieht */
export const templateMinutes = (t) => remainingMinutes(newSession(t));

/** "ca. 45 min" / "ca. 1:35 h" (wie „noch 1:31 h“ im laufenden Workout); leer, wenn nichts mehr offen ist */
export function fmtEstimate(min) {
  if (!(min > 0)) return '';
  const m = Math.max(1, Math.round(min));
  return m < 60 ? $t`ca. ${m} min` : $t`ca. ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')} h`;
}
