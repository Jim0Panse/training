// Volumen, Rekorde, e1RM, „Letztes Mal“, Steigerungshinweis – immer live aus den Sessions.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { doneWorkSets } from './muscle-load.js';
import { dateKey, startOfDay, addDays, fmtKg, fmtNum, fmtPct, fmtSigned, toW, wu } from './format.js';

export { doneWorkSets };


/** Geschaetztes Maximalgewicht (Epley), nur fuer 1–12 Wiederholungen */
export function e1rm(kg, reps) {
  if (!(kg > 0) || !(reps >= 1) || reps > 12) return null;
  return kg * (1 + reps / 30);
}

/** Koerpergewicht am Datum: letzter Eintrag am oder vor dem Datum */
export function bodyweightAt(date) {
  const k = dateKey(new Date(date));
  let v = null;
  for (const b of db.state.bodyweight) { if (b.date <= k) v = b.kg; else break; }
  return v;
}

export const isWeighted = (ex) => ex && (ex.tracking === 'gewicht_wdh' || ex.tracking === 'zusatzgewicht_wdh');

/**
 * Plyometrie: Es zaehlt nur das eingetragene Gewicht, nichts eingetragen = 0 (nur Koerpergewicht).
 * Kein e1RM (Explosivitaet, nicht Maximalkraft), Verlauf und Trend laufen ueber das Gewicht.
 */
export const isPlyo = (ex) => !!ex && ex.category === 'plyometrie';
const setKg = (set, ex) => set.kg ?? (isPlyo(ex) && isWeighted(ex) ? 0 : null);

/** Last eines Satzes in kg: gewicht_wdh und Plyometrie -> kg, sonst zusatzgewicht_wdh -> Koerpergewicht + Zusatz */
export function setLoad(set, ex, date) {
  if (isPlyo(ex)) return setKg(set, ex) || 0;
  if (ex.tracking === 'gewicht_wdh') return set.kg || 0;
  if (ex.tracking === 'zusatzgewicht_wdh') return (bodyweightAt(date) || 0) + (set.kg || 0);
  return 0;
}
export function setVolume(set, ex, date) {
  if (!isWeighted(ex)) return 0;
  return setLoad(set, ex, date) * (set.reps || 0);
}
export function setE1rm(set, ex, date) {
  if (!isWeighted(ex) || isPlyo(ex)) return null;
  return e1rm(setLoad(set, ex, date), set.reps);
}

export function sessionVolume(session) {
  let v = 0;
  for (const item of session.items) {
    const ex = db.exercise(item.exerciseId);
    if (!ex) continue;
    for (const s of doneWorkSets(item)) v += setVolume(s, ex, session.startedAt);
  }
  return v;
}
export const sessionWorkSets = (session) => session.items.reduce((n, it) => n + doneWorkSets(it).length, 0);
/** Trainierte Zeit in ms: bis zum Ende (bzw. jetzt), ohne die Pausen (lib/workout.js, pauseWorkout) */
export function sessionDuration(s) {
  const end = s.endedAt || s.pausedAt;
  return Math.max(0, (end ? new Date(end) : new Date()) - new Date(s.startedAt) - (s.pausedMs || 0));
}

/** Alle Einheiten einer Uebung (aelteste zuerst): [{ session, sets }] – nur abgeschlossene Workouts */
export function exerciseHistory(exId, { excludeSessionId = null, before = null } = {}) {
  const out = [];
  for (const s of db.state.sessions) {
    if (s.status !== 'done' || s.id === excludeSessionId) continue;
    if (before && s.startedAt >= before) continue;
    const sets = s.items.filter((it) => it.exerciseId === exId).flatMap(doneWorkSets);
    if (sets.length) out.push({ session: s, sets });
  }
  return out;
}

/** Wie oft wurde die Uebung trainiert? (inkl. laufendem Workout) */
export function exerciseUseCount(exId) {
  return db.state.sessions.filter((s) => s.items.some((it) => it.exerciseId === exId)).length;
}

/** Letzte Einheit mit dieser Uebung, egal welches Workout */
export function lastPerformance(exId, excludeSessionId = null) {
  for (let i = db.state.sessions.length - 1; i >= 0; i--) {
    const s = db.state.sessions[i];
    if (s.status !== 'done' || s.id === excludeSessionId) continue;
    const items = s.items.filter((it) => it.exerciseId === exId);
    const all = items.flatMap((it) => it.sets.filter((x) => x.done));
    if (!all.length) continue;
    return {
      session: s,
      work: all.filter((x) => x.type !== 'warmup'),
      warmup: all.filter((x) => x.type === 'warmup'),
    };
  }
  return null;
}

/** Schwerstes Gewicht der Arbeitssaetze vom letzten Mal in kg; null, wenn die Uebung noch nie gemacht wurde */
export function lastKg(exId) {
  const last = lastPerformance(exId);
  return last && last.work.length ? Math.max(...last.work.map((x) => x.kg ?? 0)) : null;
}

/**
 * Gewicht, das im Editor fuer das naechste Mal eingetragen wurde (it.startKg, geschrieben am it.startAt). Es gilt, bis die
 * Uebung danach wieder gemacht wurde, von da an zaehlt wieder das letzte Gewicht. -> kg oder null
 */
export function plannedKg(exId, it, last = lastPerformance(exId)) {
  if (!it || it.startKg == null) return null;
  return !last || !last.work.length || (it.startAt && it.startAt > last.session.startedAt) ? it.startKg : null;
}

/** Kurzform eines Satzes: „80 × 8“, „12 Wdh.“, „+10 × 8“, „1:30 min“, „5 km  25:00“ (Geviert-Leerzeichen) */
export function setLabel(set, ex) {
  if (isPlyo(ex) && isWeighted(ex)) {
    // Saetze aus der Zeit, als die Uebung noch Zeit oder Distanz erfasste
    if (set.reps == null && (set.seconds || set.km)) return setLabel(set, { tracking: set.km ? 'distanz_zeit' : 'zeit' });
    if (!set.kg) return $t`${set.reps ?? '–'} Wdh.`;
  }
  switch (ex.tracking) {
    case 'gewicht_wdh': return `${set.kg != null ? fmtKg(set.kg) : '–'} × ${set.reps ?? '–'}`;
    case 'zusatzgewicht_wdh': return set.kg ? `+${fmtKg(set.kg)} × ${set.reps ?? '–'}` : $t`${set.reps ?? '–'} Wdh.`;
    case 'wdh': return $t`${set.reps ?? '–'} Wdh.`;
    case 'zeit': return fmtSec(set.seconds);
    case 'distanz_zeit': return `${set.km != null ? fmtNum(set.km, 2) + ' km' : '–'}${set.seconds ? '\u2003' + fmtSec(set.seconds) : ''}`;
    default: return '';
  }
}
export function fmtSec(sec) {
  if (sec == null) return '–';
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return m ? `${m}:${String(s).padStart(2, '0')} min` : `${s} s`;
}

// ---------- Rekorde ----------
export const RECORD_LABEL = {
  weight: $t('Höchstes Gewicht'),
  e1rm: $t('Bestes e1RM'),
  reps: $t('Meiste Wdh.'),
  volume: $t('Höchstes Satz-Volumen'),
  seconds: $t('Längste Zeit'),
  km: $t('Längste Distanz'),
};

function emptyBest() {
  return { weight: null, e1rm: null, reps: null, volume: null, seconds: null, km: null, pairs: [], sets: {} };
}

/** Bestwerte aus einer Historie [{session, sets}] */
export function bestFromHistory(hist, ex) {
  const best = emptyBest();
  for (const h of hist) for (const s of h.sets) addToBest(best, s, ex, h.session.startedAt, h.session);
  return best;
}

function addToBest(best, s, ex, date, session) {
  const upd = (key, v) => {
    if (v == null || !Number.isFinite(v)) return;
    if (best[key] == null || v > best[key]) { best[key] = v; best.sets[key] = { set: s, date, session, value: v }; }
  };
  if (ex.tracking === 'gewicht_wdh' || ex.tracking === 'zusatzgewicht_wdh') {
    const kg = setKg(s, ex);
    if (ex.tracking === 'gewicht_wdh' && !isPlyo(ex) ? kg > 0 : kg != null) upd('weight', kg);
    upd('e1rm', setE1rm(s, ex, date));
    upd('volume', setVolume(s, ex, date) || null);
    upd('reps', s.reps);
    best.pairs.push({ kg: s.kg || 0, reps: s.reps || 0 });
  } else if (ex.tracking === 'wdh') upd('reps', s.reps);
  else if (ex.tracking === 'zeit') upd('seconds', s.seconds);
  else if (ex.tracking === 'distanz_zeit') { upd('km', s.km); upd('seconds', s.seconds); }
}

/** Welche Rekorde bricht dieser Satz gegenueber „best“? -> [{type, value, prev}] */
function recordsOf(s, ex, date, best) {
  const out = [];
  const beat = (type, v) => {
    if (v == null || !Number.isFinite(v) || best[type] == null) return;
    if (v > best[type] + 1e-9) out.push({ type, value: v, prev: best[type] });
  };
  if (ex.tracking === 'gewicht_wdh' || ex.tracking === 'zusatzgewicht_wdh') {
    if (s.kg > 0) beat('weight', s.kg);
    beat('e1rm', setE1rm(s, ex, date));
    beat('volume', setVolume(s, ex, date));
    // Meiste Wdh. bei gleichem oder hoeherem Gewicht
    const kg = s.kg || 0, reps = s.reps || 0;
    const heavier = best.pairs.filter((p) => p.kg >= kg);
    if (heavier.length && reps > 0) {
      const prev = Math.max(...heavier.map((p) => p.reps));
      if (reps > prev) out.push({ type: 'reps', value: reps, prev, kg });
    }
  } else if (ex.tracking === 'wdh') beat('reps', s.reps);
  else if (ex.tracking === 'zeit') beat('seconds', s.seconds);
  else if (ex.tracking === 'distanz_zeit') beat('km', s.km);
  return out;
}

/**
 * Rekorde einer Session (in Abhak-Reihenfolge). Ein Rekord zaehlt nur, wenn es vorher schon
 * mindestens eine Session mit dieser Uebung gab.
 * -> { bySet: Map(set -> [{type,value,prev}]), list: [{exerciseId, type, value, prev, kg}] }
 */
export function sessionRecords(session) {
  const bySet = new Map();
  const summary = new Map(); // `${exId}|${type}` -> eintrag
  const exIds = [...new Set(session.items.map((it) => it.exerciseId))];
  for (const exId of exIds) {
    const ex = db.exercise(exId);
    if (!ex) continue;
    const hist = exerciseHistory(exId, { excludeSessionId: session.id, before: session.startedAt });
    if (!hist.length) continue;
    const best = bestFromHistory(hist, ex);
    const initial = { ...best };
    const sets = session.items.filter((it) => it.exerciseId === exId).flatMap(doneWorkSets)
      .map((s, i) => ({ s, i }))
      .sort((a, b) => (a.s.doneAt || '').localeCompare(b.s.doneAt || '') || a.i - b.i)
      .map((x) => x.s);
    for (const s of sets) {
      const recs = recordsOf(s, ex, session.startedAt, best);
      if (recs.length) {
        bySet.set(s, recs);
        for (const r of recs) {
          const key = `${exId}|${r.type}`;
          const prevInitial = r.type === 'reps' && r.kg != null ? r.prev : initial[r.type];
          const cur = summary.get(key);
          if (!cur || r.value > cur.value) summary.set(key, { exerciseId: exId, type: r.type, value: r.value, prev: cur ? cur.prev : prevInitial, kg: r.kg });
        }
      }
      addToBest(best, s, ex, session.startedAt, session);
    }
  }
  return { bySet, list: [...summary.values()] };
}

/** Rekorde einer Uebung ueber alle Zeit (fuer Detailseiten) */
export function exerciseRecords(exId) {
  const ex = db.exercise(exId);
  if (!ex) return null;
  return bestFromHistory(exerciseHistory(exId), ex);
}

/** Der Wert, an dem man einen Bestwert misst: Gewicht, sonst Wdh., Zeit oder Strecke */
const mainValue = (s, ex) => (isWeighted(ex) ? (s.kg > 0 ? s.kg : null) : { wdh: s.reps, zeit: s.seconds, distanz_zeit: s.km }[ex.tracking]);
/**
 * Neue Bestwerte aller Workouts in einem Durchgang: Map(sessionId -> [exerciseId]). Strenger als sessionRecords(): Es zaehlt
 * nur mehr Gewicht (bzw. Wdh., Zeit, Strecke), nicht e1RM oder Volumen, sonst traegt fast jedes Workout einen Pokal.
 */
export function bestMarks() {
  const best = new Map(), out = new Map();
  for (const s of db.state.sessions) {
    if (s.status !== 'done') continue;
    const top = new Map();
    for (const it of s.items) {
      const ex = db.exercise(it.exerciseId);
      if (!ex) continue;
      for (const x of doneWorkSets(it)) { const v = mainValue(x, ex); if (v != null && v > (top.get(ex.id) ?? -1)) top.set(ex.id, v); }
    }
    for (const [id, v] of top) {
      if (best.has(id) && v > best.get(id) + 1e-9) out.set(s.id, [...(out.get(s.id) || []), id]);
      best.set(id, Math.max(v, best.get(id) ?? v));
    }
  }
  return out;
}

// ---------- Steigerungshinweis ----------
/**
 * Zeit fuer mehr Gewicht? Ja, sobald ein Arbeitssatz mit dem aktuellen Gewicht die Zielwiederholungen erreicht hat, bei
 * einer Spanne (6–8) die obere Zahl. Um wie viel, sagt die App nicht: Die Stufen sind an jedem Geraet anders (Wunsch des Nutzers).
 * Aktuell ist das hoechste Gewicht, das heute eingetragen oder geschafft ist, sonst das vom letzten Mal.
 * goal: Zielwiederholungen, today: Saetze im laufenden Workout, not: dessen ID. -> { kg: geschafftes Gewicht } oder null
 * Nie, wenn die Empfehlung fuer die Uebung ausgeschaltet ist (ex.noHint). plan: Fuer heute steht schon ein eigenes Gewicht in
 * der Vorlage (plannedKg); dann erst nach dem, was heute eingetragen oder geschafft ist.
 */
export function raiseHint(exId, goal, { today = [], not = null, plan = null } = {}) {
  const ex = db.exercise(exId);
  if (!ex || ex.noHint || !goal || !isWeighted(ex)) return null;
  const last = lastPerformance(exId, not), kgOf = (x) => x.kg ?? 0;
  const work = today.filter((x) => x.type !== 'warmup'), before = last ? last.work : [];
  const used = work.filter((x) => x.done || x.kg != null), ref = used.length ? used : plan != null ? [] : before;
  if (!ref.length) return null;
  const kg = Math.max(...ref.map(kgOf));
  // Plyometrie wird immer ueber das Gewicht gesteigert, auch von 0 kg aus
  if (ex.tracking === 'gewicht_wdh' && !isPlyo(ex) && !(kg > 0)) return null;
  return [...before, ...work.filter((x) => x.done)].some((x) => kgOf(x) >= kg && (x.reps ?? 0) >= goal) ? { kg } : null;
}

// ---------- Verlaeufe ----------
/** Pro Session: bestes e1RM, hoechstes Gewicht, bester Satz – fuer Graphen und Tabellen */
export function exerciseSeries(exId) {
  const ex = db.exercise(exId);
  if (!ex) return [];
  return exerciseHistory(exId).map(({ session, sets }) => {
    let bestE = null, maxKg = null, bestSet = null, vol = 0, maxReps = null, maxSec = null;
    for (const s of sets) {
      const e = setE1rm(s, ex, session.startedAt);
      if (e != null && (bestE == null || e > bestE)) { bestE = e; bestSet = s; }
      const kg = setKg(s, ex);
      if (kg != null && (maxKg == null || kg > maxKg)) maxKg = kg;
      if (s.reps != null && (maxReps == null || s.reps > maxReps)) maxReps = s.reps;
      if (s.seconds != null && (maxSec == null || s.seconds > maxSec)) maxSec = s.seconds;
      vol += setVolume(s, ex, session.startedAt);
    }
    // Plyometrie: schwerster Satz, bei gleichem Gewicht der mit den meisten Wdh.
    if (isPlyo(ex) && isWeighted(ex)) bestSet = sets.reduce((a, b) => (setKg(b, ex) - setKg(a, ex) || (b.reps || 0) - (a.reps || 0)) > 0 ? b : a);
    if (!bestSet) bestSet = sets.reduce((a, b) => ((b.reps || 0) > (a.reps || 0) ? b : a), sets[0]);
    return { date: new Date(session.startedAt), session, sets, e1rm: bestE, maxKg, maxReps, maxSec, volume: vol, bestSet };
  });
}

/** Bestwerte (e1rm oder maxKg) der letzten 4 Wochen und der 4 Wochen davor -> { recent, before } */
function fourWeekBest(exId, key, now) {
  const series = exerciseSeries(exId);
  const t0 = startOfDay(addDays(now, -27)).getTime();
  const t1 = startOfDay(addDays(now, -55)).getTime();
  const max = (arr) => arr.reduce((m, x) => (x[key] != null && (m == null || x[key] > m) ? x[key] : m), null);
  const recent = max(series.filter((x) => x.date.getTime() >= t0));
  const before = max(series.filter((x) => x.date.getTime() >= t1 && x.date.getTime() < t0));
  return { recent, before };
}

/** Messwert einer Uebung mit Gewicht: Plyometrie hoechstes Gewicht, sonst e1RM (Feld aus exerciseSeries) */
export const progressKey = (ex) => (isPlyo(ex) ? 'maxKg' : 'e1rm');

/**
 * Steigerung von einem Messwert zum anderen fuer die Anzeige -> { value, text }; value ist gerundet wie der Text.
 * Kraft in % oder kg (settings.trendUnit), Plyometrie immer in kg, denn von 0 kg aus gibt es keine Prozente.
 */
export function progressText(ex, from, to) {
  if (!isPlyo(ex) && db.state.settings.trendUnit !== 'kg' && from > 0) {
    const p = to / from - 1;
    return { value: Math.round(p * 100), text: fmtPct(p) };
  }
  const dec = isPlyo(ex) ? 2 : 1;
  const d = toW(to - from);
  return { value: Number(d.toFixed(dec)), text: `${fmtSigned(d, dec)} ${wu()}` };
}

/** 4-Wochen-Trend einer Uebung fuer die Anzeige -> { value, text } oder null; Plyometrie ohne Veraenderung null */
export function exerciseTrend(ex, now = new Date()) {
  if (!isWeighted(ex)) return null;
  const { recent, before } = fourWeekBest(ex.id, progressKey(ex), now);
  if (recent == null || before == null || (isPlyo(ex) && recent === before)) return null;
  return progressText(ex, before, recent);
}
