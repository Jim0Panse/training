// Ersatz fuer eine Uebung (z. B. Geraet besetzt): alle Uebungen, die einen Hauptmuskel teilen, die aehnlichsten zuerst.
//
// Aehnlichkeit: Hauptmuskel zaehlt 1, Nebenmuskel 0,5 (wie in der Statistik). Verglichen wird, wie viel beide
// Uebungen gemeinsam haben, geteilt durch alles, was sie zusammen trainieren (0–1). Damit liegen auch
// Grunduebungen vor Grunduebungen und Isolation vor Isolation: Zur Beinpresse passt der Hack Squat (0,8)
// besser als der Beinstrecker (0,4).

import * as db from '../db.js';
import { STAND_INS } from '../data/exercises.js';
import { STATION, OUTSIDE } from '../data/stations.js';
import { exerciseUseCount } from './stats.js';
import { byName } from './exercise-search.js';

/** Ab hier gilt eine Uebung als gleichwertig, darunter ist sie nur aehnlich */
export const EQUAL = 0.499;
/** Darunter haben die Uebungen zu wenig gemeinsam */
const MIN = 0.3;

// Diese Muskeln halten als Nebenmuskel meist nur mit (Rumpf, Griff) und sollen den Vergleich nicht bestimmen
const HOLDING = new Set(['bauch_oben', 'bauch_unten', 'seitl_bauch', 'unterer_ruecken', 'unterarme']);
const load = (ex, m) => (ex.primary.includes(m) ? 1 : !ex.secondary.includes(m) ? 0 : HOLDING.has(m) ? 0.25 : 0.5);

function similarity(a, b) {
  let both = 0, all = 0;
  new Set([...a.primary, ...a.secondary, ...b.primary, ...b.secondary]).forEach((m) => {
    const x = load(a, m), y = load(b, m);
    both += Math.min(x, y);
    all += Math.max(x, y);
  });
  return all ? both / all : 0;
}

const weighted = (ex) => ex.tracking === 'gewicht_wdh' || ex.tracking === 'zusatzgewicht_wdh';
/** Abzug: ohne Gewicht statt mit Gewicht laesst sich schlechter steigern, andere Art (Kraft statt Plyometrie) */
const fit = (ex, e) => similarity(ex, e) * (weighted(ex) && !weighted(e) ? 0.75 : 1) * (e.category === ex.category ? 1 : 0.8);

/**
 * Alle Uebungen, die ex ersetzen koennen, ohne skip (IDs, z. B. was schon im Workout steht).
 * busy: IDs der Uebungen, deren Geraet besetzt sein koennte; was am selben Geraet gemacht wird, bekommt same: true.
 * Fuer seltene Plyometrie (z. B. Push Press) springen Kraftuebungen ein.
 * -> [{ ex, score, used, same }], beste zuerst; bei Gleichstand die oefter trainierte
 */
export function substitutes(ex, { skip = new Set(), busy = [ex.id] } = {}) {
  const taken = new Set(busy.map((id) => STATION[id]).filter(Boolean));
  const find = (category) => db.state.exercises
    .filter((e) => e.category === category && e.id !== ex.id && !e.archived && !skip.has(e.id)
      && e.primary.some((m) => ex.primary.includes(m))
      && !OUTSIDE.has(e.id)
      && STAND_INS.has(e.id) === STAND_INS.has(ex.id))
    .map((e) => ({ ex: e, score: fit(ex, e), same: taken.has(STATION[e.id]) }))
    .filter((x) => x.score >= MIN);
  let list = find(ex.category);
  if (ex.category === 'plyometrie' && list.filter((x) => !x.same).length < 3) list = [...list, ...find('kraft')];
  return list
    .map((x) => ({ ...x, used: exerciseUseCount(x.ex.id) }))
    .sort((a, b) => b.score - a.score || b.used - a.used || byName(a.ex, b.ex));
}
