// Jahresvorsaetze (#/vorsaetze, in Erprobung: lib/trial.js, vowsOn): was man sich fuer ein Jahr vornimmt.
//
// settings.vows = [{ id, year, kind, createdAt, … }], je nach Art dazu:
//   workouts  n                          so viele Workouts im Jahr
//   streak    n                          so viele geschaffte Wochen in Folge
//   lift      exerciseId, kg, reps, startKg   Gewicht einer Uebung (kg; startKg: Bestwert beim Vornehmen oder null)
//   weight    kg, startKg                Koerpergewicht, gemessen am 7-Tage-Mittel
//   own       text, doneAt               eigener Vorsatz, man hakt ihn selbst ab
// Der Stand wird immer live aus den Daten des Jahres berechnet; gespeichert wird nur das Abhaken eigener Vorsaetze.
// Bewusst ohne Tadel: Es gibt kein „im Rueckstand“, nur was noch fehlt und wie viel das pro Woche waere.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { doneWorkSets } from './stats.js';
import { longestStreak } from './year-review.js';
import { weekGoal } from './streak.js';
import { hasPlan, weekPlan } from './plan.js';
import { weightSeries, goalBase } from './bodyweight.js';
import { tracksWeight } from './setup.js';
import { goalText, targetText, bestFor } from './capsules.js';
import { vowsOn } from './trial.js';
import { fmtInt, fmtNum, fmtKg, fmtW, wu, fmtDayMonthShort } from './format.js';

const WEEK = 7 * 864e5, EPS = 0.05;
export const KINDS = {
  workouts: { icon: 'dumbbell', name: $t('Anzahl Workouts'), sub: $t('Wie oft möchtest du trainieren?') },
  streak: { icon: 'flame', name: $t('Lange Streak'), sub: $t('Geschaffte Wochen in Folge') },
  lift: { icon: 'trophy', name: $t('Gewicht einer Übung'), sub: $t('Zum Beispiel 100 kg Bankdrücken') },
  weight: { icon: 'scale', name: $t('Körpergewicht'), sub: $t('Zunehmen oder abnehmen') },
  own: { icon: 'pencil', name: $t('Eigener Vorsatz'), sub: $t('Du schreibst ihn auf und hakst ihn ab') },
};

const all = () => (Array.isArray(db.state.settings.vows) ? db.state.settings.vows : []).filter((v) => v && KINDS[v.kind]);
export const vowsOf = (year) => all().filter((v) => v.year === year);
export const vow = (id) => all().find((v) => v.id === id);
const inDecember = (now) => now.getMonth() === 11;

/** Jahre, zwischen denen die Seite blaettert -> [erstes, letztes]. Das naechste Jahr gibt es ab Dezember */
export function vowYears(now = new Date()) {
  const y = now.getFullYear(), years = all().map((v) => v.year);
  return [Math.min(y, ...years), Math.max(inDecember(now) ? y + 1 : y, ...years)];
}
/** Das Jahr, um das es gerade geht: das laufende, im Dezember ohne Vorsaetze schon das naechste */
export function currentYear(now = new Date()) {
  const y = now.getFullYear();
  return inDecember(now) && !vowsOf(y).length ? y + 1 : y;
}
/** Arten, die sich fuer das Jahr noch waehlen lassen; Workouts, Streak und Koerpergewicht gibt es je einmal */
export function kindsFor(year) {
  const used = new Set(vowsOf(year).map((v) => v.kind));
  return Object.keys(KINDS).filter((k) => {
    if (k === 'lift' || k === 'own') return true;
    if (k === 'streak' && !hasPlan() && !weekGoal()) return false; // ohne Wochenziel gibt es keine Streak
    if (k === 'weight' && !tracksWeight()) return false;
    return !used.has(k);
  });
}

export async function saveVow(v) {
  const list = all(), i = list.findIndex((x) => x.id === v.id);
  await db.saveSettings({ vows: i < 0 ? [...list, v] : list.map((x) => (x.id === v.id ? v : x)) });
}
/** Loeschen -> Funktion, die ihn an seine Stelle zurueckholt */
export async function dropVow(id) {
  const list = all(), i = list.findIndex((v) => v.id === id), old = list[i];
  await db.saveSettings({ vows: list.filter((v) => v.id !== id) });
  return () => { const cur = all(); return db.saveSettings({ vows: [...cur.slice(0, i), old, ...cur.slice(i)] }); };
}

// ---------- Stand ----------
const yearOf = (s) => new Date(s.startedAt).getFullYear();
const inYear = (year, sessions) => sessions.filter((s) => yearOf(s) === year);

/** Schwerster Satz eines Workouts mit mindestens reps Wiederholungen (kg) oder null */
function topIn(s, v) {
  let best = null;
  for (const it of s.items) {
    if (it.exerciseId !== v.exerciseId) continue;
    for (const x of doneWorkSets(it)) if ((x.reps ?? 0) >= v.reps && x.kg != null && (best == null || x.kg > best)) best = x.kg;
  }
  return best;
}
/** Bestes Gewicht einer Uebung in einem Jahr (kg) oder null */
export const bestInYear = (v, sessions = db.doneSessions()) => inYear(v.year, sessions).reduce((b, s) => { const t = topIn(s, v); return t != null && (b == null || t > b) ? t : b; }, null);
export const workoutsIn = (year, sessions = db.doneSessions()) => inYear(year, sessions).length;
export const streakIn = (year, now = new Date(), sessions = undefined) => (hasPlan() || weekGoal() ? longestStreak(year, now, sessions) : 0);

const part = (from, to, x) => (x == null || from === to ? 0 : Math.max(0, Math.min(1, (x - from) / (to - from))));
/**
 * -> { value: Stand (Zahl oder null), pct 0–1, done, on: Tag, an dem es geschafft war (Date oder null) }
 * sessions und now: fuer den Stand zu einem frueheren Zeitpunkt (reachedIn)
 */
export function vowState(v, { sessions = db.doneSessions(), now = new Date() } = {}) {
  if (v.kind === 'own') return { value: null, pct: v.doneAt ? 1 : 0, done: !!v.doneAt, on: v.doneAt ? new Date(v.doneAt) : null };
  if (v.kind === 'workouts') {
    const list = inYear(v.year, sessions), hit = list[v.n - 1];
    return { value: list.length, pct: part(0, v.n, list.length), done: !!hit, on: hit ? new Date(hit.startedAt) : null };
  }
  if (v.kind === 'streak') {
    const n = streakIn(v.year, now, sessions);
    return { value: n, pct: part(0, v.n, n), done: n >= v.n, on: null };
  }
  if (v.kind === 'lift') {
    const best = bestInYear(v, sessions), hit = inYear(v.year, sessions).find((s) => (topIn(s, v) ?? -Infinity) >= v.kg - EPS);
    return { value: best, pct: hit ? 1 : Math.min(0.99, part(v.startKg != null && v.startKg < v.kg ? v.startKg : 0, v.kg, best)), done: !!hit, on: hit ? new Date(hit.startedAt) : null };
  }
  const line = weightSeries().avg.filter((p) => new Date(p.x).getFullYear() === v.year);
  if (!line.length) return { value: null, pct: 0, done: false, on: null };
  const from = v.startKg ?? line[0].y, down = v.kg <= from;
  const hit = line.find((p) => (down ? p.y <= v.kg + EPS : p.y >= v.kg - EPS)), last = line[line.length - 1].y;
  return { value: last, pct: hit ? 1 : Math.min(0.99, part(from, v.kg, last)), done: !!hit, on: hit ? new Date(hit.x) : null };
}

/** Vorsaetze, die genau dieses Workout geschafft hat */
export function reachedIn(s) {
  if (!vowsOn() || s.status !== 'done') return [];
  const now = new Date(s.startedAt), before = db.doneSessions().filter((x) => x.startedAt < s.startedAt), after = [...before, s];
  return vowsOf(yearOf(s)).filter((v) => ['workouts', 'streak', 'lift'].includes(v.kind)
    && vowState(v, { sessions: after, now }).done && !vowState(v, { sessions: before, now }).done);
}

// ---------- Texte (unmaskiert, die Ansichten setzen esc() darum) ----------
/** „150 Workouts“, „Bankdrücken: 100 kg × 5“ */
export function vowTitle(v) {
  if (v.kind === 'own') return v.text;
  if (v.kind === 'workouts') return $t`${fmtInt(v.n)} Workouts`;
  if (v.kind === 'streak') return $t`Streak von ${v.n} Wochen`;
  if (v.kind === 'weight') return $t`${fmtKg(v.kg)} ${wu()} Körpergewicht`;
  const ex = db.exercise(v.exerciseId);
  return `${ex ? ex.name : '–'}: ${goalText(v, ex).replaceAll(' ', '\u00a0')}`; // bricht nie mitten im Gewicht um
}
/** Der Stand als Zahl mit Einheit, '' wenn es keinen gibt */
export function vowValue(v, st) {
  if (st.value == null) return '';
  if (v.kind === 'lift') return targetText({ kg: st.value }, db.exercise(v.exerciseId));
  return v.kind === 'weight' ? `${fmtW(st.value, 1)} ${wu()}` : fmtInt(st.value);
}
/** Workouts pro Woche, damit es bis Jahresende reicht; null, wenn das keine sinnvolle Zahl mehr ist */
export function perWeek(year, n, now = new Date()) {
  const from = Math.max(now.getTime(), new Date(year, 0, 1).getTime()), weeks = (new Date(year + 1, 0, 1) - from) / WEEK;
  const x = weeks > 1 ? n / weeks : 0;
  return x > 0 && x <= 7 ? fmtNum(Math.max(0.1, x), 1) : null;
}
/** Eine Zeile zum Stand, '' wenn es nichts zu sagen gibt */
export function vowSub(v, st, now = new Date()) {
  if (st.done) return st.on ? $t`Geschafft am ${fmtDayMonthShort(st.on)}` : $t('Geschafft');
  const y = now.getFullYear();
  if (v.year < y) return '';
  if (v.kind === 'workouts') {
    const left = v.n - st.value, rate = perWeek(v.year, left, now);
    if (v.year > y) return rate ? $t`Etwa ${rate} pro Woche` : '';
    return rate ? $t`Noch ${fmtInt(left)}, etwa ${rate} pro Woche` : $t`Noch ${fmtInt(left)}`;
  }
  if (v.year > y || v.kind === 'own') return '';
  if (v.kind === 'streak') return $t('Deine längste Streak in diesem Jahr');
  if (st.value == null) return v.kind === 'lift' ? $t('Noch kein Satz') : $t('Noch kein Eintrag');
  return $t`Noch ${fmtW(Math.abs(v.kg - st.value), 1)} ${wu()}`;
}

// ---------- Vorschlaege fuer das Formular ----------
/** Workouts: der heutige Wochenplan bis Jahresende, mit etwas Luft fuer Urlaub und Krankheit, auf fuenf gerundet */
export function suggestWorkouts(year, now = new Date()) {
  const week = (hasPlan() ? weekPlan(now, now).slots.length : weekGoal()) || 2;
  const from = Math.max(now.getTime(), new Date(year, 0, 1).getTime());
  const have = workoutsIn(year), n = have + week * 0.9 * ((new Date(year + 1, 0, 1) - from) / WEEK);
  return Math.max(5, have + 1, Math.round(n / 5) * 5);
}
/** Streak: etwas laenger als die laengste des Vorjahrs und dieses Jahres */
export const suggestStreak = (year) => Math.min(52, Math.max(4, streakIn(year - 1), streakIn(year)) + 4);
export const startKgOf = (exId, reps) => bestFor(exId, reps);
export const weightNow = () => goalBase();
