// Einrichtung beim ersten Start: Stand, Ziele und Trainingstage (views/onboarding.js, components/tour.js).
//
// settings.onboarding: 'survey' (Umfrage steht an), 'tour' (Umfrage fertig, Rundgang laeuft) oder null (fertig).
// Nur eine neue Datenbank beginnt mit 'survey' (db.js, seed); bestehende Installationen haben das Feld nicht.
// Dazu settings.goals (Ziele, Schluessel aus GOALS, das erste ist das Hauptziel), settings.level und settings.gear
// (Erfahrung und Ausstattung) und settings.trackWeight (Kachel Koerpergewicht auf Start).
//
// Startplaene (data/plans.js): Beim ersten Start ersetzt applyStarter() den einfachen Plan aus dem Seed. Wer die
// Einrichtung wiederholt, behaelt seine Workouts; addStarter() legt den neuen Plan nur auf Wunsch dazu.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { uid } from './dom.js';
import { templateKind } from './workout.js';
import { toLang } from './i18n-data.js';
import { buildPlan, isStarter, DEFAULT_ANSWERS } from '../data/plans.js';

export const GOALS = [
  { id: 'muskeln', name: $t('Muskeln aufbauen'), icon: 'dumbbell' },
  { id: 'kraft', name: $t('Stärker werden'), icon: 'trendUp' },
  { id: 'abnehmen', name: $t('Abnehmen'), icon: 'scale' },
  { id: 'fit', name: $t('Fit und gesund bleiben'), icon: 'body' },
  { id: 'sport', name: $t('Besser im Sport werden'), icon: 'trophy' },
];

export const LEVELS = [
  { id: 'neu', name: $t('Ich fange gerade an'), sub: $t('Oder ich steige nach einer langen Pause wieder ein'), icon: 'play' },
  { id: 'geuebt', name: $t('Ich trainiere schon länger'), sub: $t('Seit mindestens einem halben Jahr, die Grundübungen kenne ich'), icon: 'flame' },
];
export const GEAR = [
  { id: 'studio', name: $t('Fitnessstudio'), sub: $t('Maschinen, Kabelzüge und freie Gewichte'), icon: 'grid' },
  { id: 'kurzhanteln', name: $t('Nur Kurzhanteln'), sub: $t('Zum Beispiel zu Hause, auch ohne Bank'), icon: 'dumbbell' },
  { id: 'koerper', name: $t('Nur mein Körper'), sub: $t('Für den Rücken brauchst du eine Klimmzugstange'), icon: 'body' },
];

export const setupState = () => db.state.settings.onboarding || null;
export const setSetupState = (v) => db.saveSettings({ onboarding: v });
/** Zeigt Start das Koerpergewicht? (an, solange man es nicht ausschaltet) */
export const tracksWeight = () => db.state.settings.trackWeight !== false;

/** Abstand des Pausentons, der zum Hauptziel passt: schwere Saetze und Spruenge brauchen laengere Pausen */
export const suggestInterval = (goals) => ({ kraft: 120, muskeln: 90, sport: 90 })[goals[0]] || 60;

// ---------- Trainingstage ----------
const SUGGEST = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const MAX_DAYS = 6; // ein Tag Pause bleibt
/** Gut verteilte Wochentage fuer n Workouts (0 = Montag) */
export const suggestDays = (n) => [...(SUGGEST[n] || [])];

/** Alle Workouts, Unter- und Oberkoerper abwechselnd (gibt es nur eine Art: in der Reihenfolge der Auswahl) */
export function alternating() {
  const list = db.state.templates;
  const low = list.filter((t) => templateKind(t) === 'lower');
  const rest = list.filter((t) => !low.includes(t));
  const out = [];
  for (let i = 0; i < Math.max(low.length, rest.length); i++) out.push(...[low[i], rest[i]].filter(Boolean));
  return out;
}

/**
 * Workouts auf die Tage verteilen -> [{ day, ts }]. Mehr Tage als Workouts: Es geht wieder von vorn los.
 * Weniger Tage: Mehrere Workouts teilen sich einen Tag und wechseln sich dort ab, so kommt jedes dran.
 */
export function distribute(days, seq = alternating()) {
  const list = [...days].sort((a, b) => a - b);
  const n = list.length;
  if (!seq.length || !n) return [];
  if (n >= seq.length) return list.map((day, i) => ({ day, ts: [seq[i % seq.length]] }));
  if (n === seq.length - 1) return list.map((day, i) => ({ day, ts: i === n - 1 ? seq.slice(i) : [seq[i]] }));
  return list.map((day, i) => ({ day, ts: seq.filter((t, j) => j % n === i) }));
}

// ---------- Startplaene ----------
/** Vorlagen zu den Antworten { goals, level, gear, days: [wochentage] }, mit Tagen, in der Sprache der App. tag: siehe buildPlan */
export function starterPlan({ goals = [], level, gear, days = [] }, tag = '') {
  const list = buildPlan({ goal: goals[0], level, gear, days: Math.min(days.length, MAX_DAYS) || DEFAULT_ANSWERS.days }, tag)
    .map((t) => toLang('templates', { ...t, items: t.items.filter((it) => db.exercise(it.exerciseId)) }));
  const slots = distribute(days, list);
  return list.map((t) => ({ ...t, days: slots.filter((s) => s.ts.includes(t)).map((s) => s.day) }));
}

/** Erster Start: den Plan aus dem Seed durch den passenden ersetzen. withDays: auch die Wochentage uebernehmen */
export async function applyStarter(answers, withDays) {
  const list = starterPlan(answers).map((t) => (withDays ? t : { ...t, days: [] }));
  await db.swapTemplates(db.state.templates.filter((t) => isStarter(t.id)).map((t) => t.id), list);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: [] } });
}

/** Spaeter: den Plan zu den vorhandenen Workouts dazulegen, ohne Wochentage, damit der Wochenplan bleibt, wie er ist */
export async function addStarter(answers) {
  const from = Math.max(-1, ...db.state.templates.map((t) => t.order ?? 0)) + 1;
  await db.swapTemplates([], starterPlan(answers, `-${uid()}`).map((t, i) => ({ ...t, days: [], order: from + i })));
}

/** Verteilung als normalen Wochenplan speichern (der Plan fuer Turnierwochen bleibt) */
export async function savePlanDays(days) {
  const slots = distribute(days);
  db.state.templates.forEach((t) => { t.days = slots.filter((s) => s.ts.includes(t)).map((s) => s.day); });
  await db.putTemplates(db.state.templates);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: slots.filter((s) => s.ts.length > 1).map((s) => s.day) } });
}
