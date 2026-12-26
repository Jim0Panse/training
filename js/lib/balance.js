// Muskelbalance: Wie verteilt sich das Training auf die Muskeln – und wo fehlt es?
// Alles live aus den abgeschlossenen Workouts eines rollierenden Zeitraums (4 oder 12 Wochen).
//
// Grundlagen (die Quellen stehen auch im Info-Text der Ansicht):
// - Effektive Saetze: Hauptmuskel 1, Nebenmuskel 0,5. Diese Zaehlweise („fractional sets“) erklaert
//   die Muskelzuwaechse in Studien am besten (Pelland et al. 2024). Gezaehlt werden nur erledigte
//   Arbeitssaetze aus Kraftuebungen: Die Richtwerte stammen aus Studien mit Kraftsaetzen nahe am
//   Muskelversagen, Spruenge und Explosivuebungen sind damit nicht vergleichbar.
// - Richtwerte pro Woche je Muskel (TARGETS in data/muscles.js): Minimum 4 (Iversen et al. 2021),
//   10–15 als Ziel, bis 20 viel, ab 20 ueberlastet; stark mitarbeitende Bereiche 2, 4–8 und 12. Mehr als 10
//   Saetze bringen mehr (Schoenfeld et al. 2017), aber immer weniger je Satz (Pelland et al. 2024). Die Grenze
//   bei 20 ist eine Faustregel, keine gemessene Schwelle.
// - Der Hauptsport zaehlt auf Wunsch mit (sportInBalance in lib/sport.js), bei 4 und 12 Wochen mit den
//   eingetragenen Trainings, im Wochenplan mit den geplanten.
// - Verhaeltnisse: Druck/Zug und vordere/hintere Schulter (Freizeit-Kraftsportler vernachlaessigen
//   oft die hintere Schulter, Kolber et al. 2009), Quadrizeps/Beinbeuger, Ober-/Unterkoerper.
// - Rollierender Zeitraum statt Kalenderwoche: Bei Split-Plaenen (z. B. Upper/Lower im Wechsel)
//   zeigt eine einzelne Woche nur einen Teil des Plans und waere verzerrt.
// - Vorschlaege: hoechstens 6 Saetze mehr pro Woche und Muskel als erster Schritt, verteilt auf
//   zwei Workouts – mehr als ~11 effektive Saetze pro Muskel und Training bringen kaum zusaetzlich
//   (Remmert et al. 2025).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { MUSCLES, MUSCLE, muscleTarget } from '../data/muscles.js';
import { muscleSets, doneWorkSets } from './muscle-load.js';
import { exerciseSeries, exerciseUseCount, isWeighted } from './stats.js';
import { templateKind } from './workout.js';
import { doneEntries, entryMuscleSets, sportInBalance, sportOf } from './sport.js';
import { listText } from './i18n.js';
import { startOfDay, addDays, dayDiff, dateKey, fromKey, fmtNum } from './format.js';
import { clamp } from './dom.js';
import { ADDED_IDS, STAND_INS } from '../data/exercises.js';

export const STATUS_LABEL = { low: $t('Wenig'), mid: $t('Solide'), ok: $t('Im Ziel'), much: $t('Viel'), high: $t('Überlastet') };
export const STATUS_COUNT_LABEL = { low: $t('wenig'), mid: $t('solide'), ok: $t('im Ziel'), much: $t('viel'), high: $t('überlastet') };
export const PAIR_LABEL = { ok: $t('Ausgeglichen'), mild: $t('Leicht unausgeglichen'), strong: $t('Unausgeglichen'), none: $t('Noch keine Sätze') };
export const STATUS_KEYS = ['low', 'mid', 'ok', 'much', 'high'];
const RANK = { low: 0, mid: 1, ok: 2, much: 3, high: 4 };

export const MIN_DAYS = 14;      // mind. 2 Wochen, damit ein Split-Plan einmal komplett drin ist
export const MIN_SESSIONS = 3;
const MAX_STEP = 6;              // erster Schritt: hoechstens 6 Saetze mehr pro Woche fuer einen Muskel
const PAUSE_DAYS = 10;           // ab so vielen Tagen ohne Training gibt es einen Hinweis
const LOW_VOLUME = 12;           // ab so vielen Muskeln unter dem Ziel: eher insgesamt zu wenig

const r1 = (v) => Math.round(v * 10) / 10;

/** Status eines Wochenwerts gegen den Richtwert { min, from, to, over } */
export function statusOf(v, t) {
  if (v < t.min) return 'low';
  if (v < t.from) return 'mid';
  if (v <= t.to) return 'ok';
  if (v < t.over) return 'much';
  return 'high';
}

// Druck/Zug im Oberkoerper nach den Hauptmuskeln. Isolierte Arm-Uebungen und Seitheben zaehlen
// nicht – fuer die Balance der Schulter geht es ums Druecken und Ziehen.
const PUSH = new Set(['brust', 'schulter_vorne']);
const PULL = new Set(['latissimus', 'trapez', 'schulter_hinten']);
export function pattern(ex) {
  const push = ex.primary.some((m) => PUSH.has(m));
  const pull = ex.primary.some((m) => PULL.has(m));
  return push && !pull ? 'push' : pull && !push ? 'pull' : null;
}

// Paare a gegen b. ok: bis zu diesem Verhaeltnis ausgeglichen, mild: bis hier „leicht“.
// fix: Verhaeltnis, auf das ein Vorschlag hinarbeitet. oneWay: nur ein Uebergewicht von a zaehlt
// (mehr Zug als Druck ist in Ordnung, ebenso mehr hintere als vordere Schulter).
const PAIRS = [
  { id: 'pushpull', title: $t('Drücken und Ziehen'), a: $t('Druck'), b: $t('Zug'), ok: 1.1, mild: 1.5, fix: 1, oneWay: true,
    hint: $t('z. B. Rudern oder Face Pulls – oder entsprechend weniger Drücken') },
  { id: 'shoulder', title: $t('Schulter vorne und hinten'), a: $t('Vordere Schulter'), b: $t('Hintere Schulter'), ma: 'schulter_vorne', mb: 'schulter_hinten', ok: 1.5, mild: 2, fix: 1.5, oneWay: true,
    hint: $t('z. B. Face Pulls oder Reverse Butterfly') },
  { id: 'legs', title: $t('Oberschenkel vorne und hinten'), a: $t('Quadrizeps'), b: $t('Beinbeuger'), ma: 'quadrizeps', mb: 'beinbeuger', ok: 1.5, mild: 2, fix: 1.5,
    hintA: $t('z. B. Kniebeugen, Beinpresse oder Beinstrecker'), hint: $t('z. B. Beinbeuger-Curls oder Rumänisches Kreuzheben') },
  { id: 'body', title: $t('Ober- und Unterkörper'), a: $t('Oberkörper'), b: $t('Unterkörper'), ok: 1.5, mild: 2, fix: 1.5 },
];

function evalPair(def, av, bv) {
  const p = { ...def, av: r1(av), bv: r1(bv), level: 'none', weak: null, need: 0 };
  if (!(p.av > 0) && !(p.bv > 0)) return p;
  const overA = p.bv > 0 ? p.av / p.bv : Infinity;
  const overB = p.av > 0 ? p.bv / p.av : Infinity;
  const aHeavy = def.oneWay || overA >= overB;
  const r = aHeavy ? overA : overB;
  p.level = r <= def.ok ? 'ok' : r <= def.mild ? 'mild' : 'strong';
  if (p.level !== 'ok') {
    p.weak = aHeavy ? 'b' : 'a';
    const strong = aHeavy ? p.av : p.bv, weak = aHeavy ? p.bv : p.av;
    p.need = Math.max(1, Math.ceil(strong / def.fix - weak - 1e-9));
  }
  return p;
}

/** Verhaeltnis als Text: „1,3 : 1“ bzw. „1 : 1,8“ */
export function ratioText(p) {
  if (!(p.av > 0) || !(p.bv > 0)) return p.av > 0 ? $t`nur ${p.a}` : p.bv > 0 ? $t`nur ${p.b}` : '–';
  return p.av >= p.bv ? `${fmtNum(p.av / p.bv, 1)} : 1` : `1 : ${fmtNum(p.bv / p.av, 1)}`;
}

/** Laengste Strecke ohne Training im Zeitraum, in Tagen (heute zaehlt noch nicht als Luecke) */
function longestGap(dayKeys, from, now) {
  let prev = addDays(from, -1), gap = 0;
  for (const d of [...dayKeys].sort().map(fromKey)) { gap = Math.max(gap, dayDiff(prev, d) - 1); prev = d; }
  return Math.max(gap, dayDiff(prev, now) - 1);
}

/**
 * Kraftverlauf je Muskel: bestes e1RM der letzten 4 Wochen gegenueber 4 Wochen am Anfang des
 * Vergleichszeitraums (4-Wochen-Analyse: die 4 Wochen davor, 12 Wochen: die ersten 4 Wochen).
 * Mittel ueber die Hauptuebungen mit Gewicht, gewichtet mit ihren Saetzen im Zeitraum.
 * -> { muskel: { value: 0.05 (= +5 %), exercises } }
 */
function muscleTrends(exSets, now, weeks) {
  const span = Math.max(8, weeks) * 7;
  const r0 = startOfDay(addDays(now, -27)).getTime();
  const b0 = startOfDay(addDays(now, -(span - 1))).getTime();
  const b1 = startOfDay(addDays(now, -(span - 29))).getTime();
  const acc = {};
  for (const [id, n] of exSets) {
    const ex = db.exercise(id);
    if (!ex || !isWeighted(ex)) continue;
    let recent = 0, base = 0;
    for (const x of exerciseSeries(id)) {
      if (x.e1rm == null) continue;
      const t = x.date.getTime();
      if (t >= r0) recent = Math.max(recent, x.e1rm);
      else if (t >= b0 && t < b1) base = Math.max(base, x.e1rm);
    }
    if (!recent || !base) continue;
    const tr = recent / base - 1;
    for (const m of ex.primary) {
      const a = (acc[m] = acc[m] || { s: 0, w: 0, n: 0 });
      a.s += tr * n; a.w += n; a.n++;
    }
  }
  const out = {};
  for (const m in acc) out[m] = { value: acc[m].s / acc[m].w, exercises: acc[m].n };
  return out;
}

const tierRank = (m) => (m.tier === 'std' ? 0 : 1);
/** Nach Handlungsbedarf: Status, dann grosse vor kleinen Muskeln, dann Anteil am Zielbereich */
export const byNeed = (a, b) => RANK[a.status] - RANK[b.status] || tierRank(a) - tierRank(b)
  || a.perWeek / a.target.from - b.perWeek / b.target.from || a.name.localeCompare(b.name);

/** Passendste Uebung, um einen Muskel gezielt zu trainieren. Bei Gleichstand die Grundliste vor den vielen Varianten. */
function bestExercise(muscleId, exSets, high) {
  const score = (e) => (exSets.has(e.id) ? 4 : exerciseUseCount(e.id) ? 2 : 0)   // bekannt vor neu
    + (e.primary.length === 1 ? 2 : 0)                                                 // gezielt vor Grunduebung
    + (ADDED_IDS.has(e.id) ? 0 : 1)
    - 2 * [...e.primary, ...e.secondary].filter((x) => x !== muscleId && high.has(x)).length;
  return db.state.exercises
    .filter((e) => !e.archived && e.category === 'kraft' && e.primary.includes(muscleId) && !STAND_INS.has(e.id))
    .map((e) => ({ e, s: score(e) }))
    .sort((a, b) => b.s - a.s || a.e.name.localeCompare(b.e.name))[0]?.e || null;
}

/**
 * Vorschlag fuer einen Muskel: zusaetzliche Saetze auf die genutzten Workouts verteilen.
 * Hat ein Workout schon eine Hauptuebung fuer den Muskel, wird sie um bis zu 2 Saetze erweitert,
 * sonst kommt die passendste Uebung mit 2–3 Saetzen dazu. Wochenwirkung = Saetze × Haeufigkeit.
 */
function suggestFor(m, used, exSets, high) {
  const step = Math.min(MAX_STEP, m.target.from - m.perWeek);
  const primaryItem = (t) => (t.items || []).find((it) => {
    const e = db.exercise(it.exerciseId);
    return e && e.category === 'kraft' && e.primary.includes(m.id);
  });
  const fits = (t) => {
    if (m.region === 'core') return true;
    const k = templateKind(t);
    return !k || k === 'full' || k === m.region;
  };
  let pool = used.filter((x) => fits(x.t));
  if (!pool.length) pool = used.slice();
  pool.sort((a, b) => (primaryItem(b.t) ? 1 : 0) - (primaryItem(a.t) ? 1 : 0) || b.f - a.f || a.t.name.localeCompare(b.t.name));
  const pick = pool.slice(0, step >= 3 && pool.length > 1 ? 2 : 1);
  const best = bestExercise(m.id, exSets, high);
  const actions = [];
  let gain = 0;
  if (pick.length) {
    const sumF = pick.reduce((a, x) => a + x.f, 0);
    const k = clamp(Math.round(step / sumF), 2, 3);
    for (const { t, f } of pick) {
      const it = primaryItem(t);
      const cur = it ? it.sets || 0 : 0;
      const add = it ? Math.min(k, 2, Math.max(0, 5 - cur)) : 0;
      if (add > 0) {
        actions.push({ tpl: t, ex: db.exercise(it.exerciseId), from: cur, to: cur + add });
        gain += add * f;
      } else if (best && (!it || it.exerciseId !== best.id)) {
        actions.push({ tpl: t, ex: best, isNew: true, to: k });
        gain += k * f;
      }
    }
  }
  // Ohne Vorlagen (freie Workouts): allgemein 2× pro Woche
  const generic = !actions.length && best ? { ex: best, times: 2, sets: clamp(Math.ceil(step / 2), 2, 3) } : null;
  if (generic) gain = generic.times * generic.sets;
  return { muscle: m, step: r1(step), gain: r1(gain), after: r1(m.perWeek + gain), actions, generic };
}

function buildSuggestions(muscles, exSets, tplFreq, skip) {
  const used = [...tplFreq].map(([id, f]) => ({ t: db.template(id), f })).filter((x) => x.t);
  const high = new Set(muscles.filter((m) => RANK[m.status] > RANK.ok).map((m) => m.id));
  return muscles
    .filter((m) => RANK[m.status] < RANK.ok && m.target.from - m.perWeek >= 1 && !(skip && skip.has(m.id)))
    .sort(byNeed)
    .slice(0, 3)
    .map((m) => suggestFor(m, used, exSets, high));
}

// ---------- Zaehlwerk ----------
// Gemeinsam fuer den Rueckblick (analyzeBalance: erledigte Saetze) und den Wochenplan (lib/plan.js:
// geplante Saetze), damit beide gleich rechnen.
export function newTally() {
  return {
    sum: {}, freq: {}, maxS: {},   // je Muskel: Saetze, Einheiten mit mind. 1 Satz, meiste Saetze in einer Einheit
    push: 0, pull: 0, upper: 0, lower: 0, plyo: { push: 0, pull: 0 },
    exSets: new Map(),             // Uebung -> Arbeitssaetze
  };
}

/** Eine Einheit mit fertigen Saetzen je Muskel dazuzaehlen (z. B. der Hauptsport) */
export function tallyLoad(t, per) {
  for (const m in per) {
    t.sum[m] = (t.sum[m] || 0) + per[m];
    if (per[m] >= 1) t.freq[m] = (t.freq[m] || 0) + 1;
    if (per[m] > (t.maxS[m] || 0)) t.maxS[m] = per[m];
  }
}

/** Ein Workout dazuzaehlen: [[uebung, saetze], …] */
export function tallyWorkout(t, entries) {
  tallyLoad(t, muscleSets(entries));
  for (const [ex, n] of entries) {
    if (!ex || !n) continue;
    const p = pattern(ex);
    if (ex.category === 'plyometrie') { if (p) t.plyo[p] += n; continue; }
    if (ex.category !== 'kraft') continue;
    t.exSets.set(ex.id, (t.exSets.get(ex.id) || 0) + n);
    if (p) t[p] += n;
    if (ex.primary.length) {
      const w = n / ex.primary.length; // Satz anteilig auf die Hauptmuskeln
      for (const m of ex.primary) {
        const r = MUSCLE[m]?.region;
        if (r === 'upper' || r === 'lower') t[r] += w;
      }
    }
  }
}

/**
 * Zaehlwerk auswerten: Wochenwert und Status je Muskel, Verhaeltnisse und Vorschlaege. wk: Wochen, die
 * es umfasst; tplFreq: Vorlage -> Workouts pro Woche; skip: Muskeln ohne Vorschlag.
 */
export function evaluateTally(t, wk, { trend = {}, tplFreq = new Map(), skip = null } = {}) {
  const muscles = MUSCLES.map((m) => {
    const target = muscleTarget(m.id);
    const v = r1((t.sum[m.id] || 0) / wk);
    return {
      id: m.id, name: m.name, region: m.region, tier: m.tier, target,
      perWeek: v,
      status: statusOf(v, target),
      freq: (t.freq[m.id] || 0) / wk,      // Workouts pro Woche mit mind. 1 effektiven Satz
      maxSession: t.maxS[m.id] || 0,
      trend: trend[m.id] || null,
    };
  });
  const byId = Object.fromEntries(muscles.map((m) => [m.id, m]));
  const pairs = PAIRS.map((d) => {
    if (d.ma) return evalPair(d, byId[d.ma].perWeek, byId[d.mb].perWeek);
    if (d.id === 'pushpull') return { ...evalPair(d, t.push / wk, t.pull / wk), plyo: { push: r1(t.plyo.push / wk), pull: r1(t.plyo.pull / wk) } };
    return evalPair(d, t.upper / wk, t.lower / wk);
  });
  return { muscles, pairs, suggestions: buildSuggestions(muscles, t.exSets, tplFreq, skip) };
}

/** Hinweis „insgesamt eher wenig Volumen“, wenn sehr viele Muskeln unter dem Ziel liegen */
export function volumeNote(muscles) {
  const below = muscles.filter((m) => RANK[m.status] < RANK.ok).length;
  return below >= LOW_VOLUME ? { type: 'volume', below } : null;
}

/**
 * Analyse eines rollierenden Zeitraums (weeks Wochen bis heute, bei kuerzerer Trainingshistorie
 * ab dem ersten Workout). trends: Kraftverlauf berechnen (fuer die Detailansicht).
 */
export function analyzeBalance({ weeks = 4, now = new Date(), trends = true } = {}) {
  const done = db.doneSessions();
  const first = done.length ? new Date(done[0].startedAt) : null;
  const windowStart = startOfDay(addDays(now, -(weeks * 7 - 1)));
  const from = first && first > windowStart ? startOfDay(first) : windowStart;
  const days = dayDiff(from, now) + 1;
  const wk = Math.max(7, days) / 7;
  const t0 = from.getTime(), tn = now.getTime();
  const list = done.filter((s) => { const t = new Date(s.startedAt).getTime(); return t >= t0 && t <= tn; });

  const tally = newTally();
  const tplCount = new Map();   // Vorlage -> Workouts im Zeitraum
  const dayKeys = new Set();
  for (const s of list) {
    dayKeys.add(dateKey(new Date(s.startedAt)));
    if (s.templateId) tplCount.set(s.templateId, (tplCount.get(s.templateId) || 0) + 1);
    tallyWorkout(tally, s.items.map((it) => [db.exercise(it.exerciseId), doneWorkSets(it).length]));
  }
  const units = doneEntries(t0, tn).filter((e) => sportInBalance(sportOf(e)));
  units.forEach((e) => tallyLoad(tally, entryMuscleSets(e)));
  const tplFreq = new Map([...tplCount].map(([id, c]) => [id, c / wk]));
  const { muscles, pairs, suggestions } = evaluateTally(tally, wk, {
    trend: trends && list.length ? muscleTrends(tally.exSets, now, weeks) : {}, tplFreq,
  });

  const notes = [];
  if (list.length) {
    const gap = longestGap(dayKeys, from, now);
    if (gap >= PAUSE_DAYS) notes.push({ type: 'pause', days: gap });
    const vol = volumeNote(muscles);
    if (vol) notes.push(vol);
  }

  return {
    weeks, from, days, weeksEff: wk, first, sessions: list.length, units,
    enough: days >= MIN_DAYS && list.length >= MIN_SESSIONS,
    muscles, pairs, notes, tplFreq,
    suggestions: list.length ? suggestions : [],
  };
}

/** Warum es noch keine Auswertung gibt (fuer Karte und Detailseite) */
export function waitText(res) {
  if (!res.first) return $t('Nach etwa 2 Wochen Training zeigt die Analyse, welche Muskeln zu kurz kommen.');
  if (!res.sessions) return $t`In den letzten ${res.weeks} Wochen gab es kein Training.`;
  const parts = [];
  const d = MIN_DAYS - res.days, n = MIN_SESSIONS - res.sessions;
  if (d > 0) parts.push(`${d} ${d === 1 ? $t('Tag##Anzahl') : $t('Tage##Anzahl')}`);
  if (n > 0) parts.push(`${n} ${n === 1 ? $t('Workout##klein') : $t('Workouts##klein')}`);
  return $t`Noch ${listText(parts)}, dann ist genug Training für eine verlässliche Auswertung da.`;
}

/**
 * Wichtigste Befunde fuer die Kurzansicht: zuerst vernachlaessigte grosse Muskeln, dann starke
 * Ungleichgewichte, kleinere Bereiche, leichte Ungleichgewichte und ausbaufaehige Muskeln.
 * Ein Paar entfaellt, wenn seine schwache Seite schon als Muskel genannt ist.
 */
export function topFindings(res, n = 3) {
  const ms = res.muscles.slice().sort(byNeed);
  const shown = new Set();
  const out = [];
  const muscle = (m) => { if (out.length < n) { out.push({ type: 'muscle', m }); shown.add(m.id); } };
  const pair = (p) => {
    const weakMuscle = p.weak === 'a' ? p.ma : p.mb;
    if (out.length < n && !(weakMuscle && shown.has(weakMuscle))) out.push({ type: 'pair', p });
  };
  ms.filter((m) => m.status === 'low' && m.tier === 'std').forEach(muscle);
  res.pairs.filter((p) => p.level === 'strong').forEach(pair);
  ms.filter((m) => m.status === 'low' && m.tier !== 'std').forEach(muscle);
  res.pairs.filter((p) => p.level === 'mild').forEach(pair);
  ms.filter((m) => m.status === 'mid').forEach(muscle);
  return out;
}
