// Einrichtung beim ersten Start: Stand, Ziele und Trainingstage (views/onboarding.js, components/tour.js).
//
// settings.onboarding: 'survey' (Umfrage steht an), 'tour' (Umfrage fertig, Rundgang laeuft) oder null (fertig).
// Nur eine neue Datenbank beginnt mit 'survey' (db.js, seed); bestehende Installationen haben das Feld nicht.
// Dazu settings.goals (Ziele, Schluessel aus GOALS) und settings.trackWeight (Kachel Koerpergewicht auf Start).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { templateKind } from './workout.js';

export const GOALS = [
  { id: 'muskeln', name: $t('Muskeln aufbauen'), icon: 'dumbbell' },
  { id: 'kraft', name: $t('Stärker werden'), icon: 'trendUp' },
  { id: 'abnehmen', name: $t('Abnehmen'), icon: 'scale' },
  { id: 'fit', name: $t('Fit und gesund bleiben'), icon: 'body' },
  { id: 'sport', name: $t('Besser im Sport werden'), icon: 'trophy' },
];

export const setupState = () => db.state.settings.onboarding || null;
export const setSetupState = (v) => db.saveSettings({ onboarding: v });
/** Zeigt Start das Koerpergewicht? (an, solange man es nicht ausschaltet) */
export const tracksWeight = () => db.state.settings.trackWeight !== false;

/** Abstand des Pausentons, der zum Ziel passt: schwere Saetze brauchen laengere Pausen */
export function suggestInterval(goals) {
  if (goals.includes('kraft')) return 120;
  if (goals.includes('muskeln')) return 90;
  return 60;
}

// ---------- Trainingstage ----------
const SUGGEST = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const MAX_DAYS = 6; // ein Tag Pause bleibt
/** Gut verteilte Wochentage fuer n Workouts (0 = Montag) */
export const suggestDays = (n) => [...(SUGGEST[n] || [])];

/** Alle Workouts, Unter- und Oberkoerper abwechselnd (gibt es nur eine Art: in der Reihenfolge der Auswahl) */
function alternating() {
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
export function distribute(days) {
  const seq = alternating();
  const list = [...days].sort((a, b) => a - b);
  const n = list.length;
  if (!seq.length || !n) return [];
  if (n >= seq.length) return list.map((day, i) => ({ day, ts: [seq[i % seq.length]] }));
  if (n === seq.length - 1) return list.map((day, i) => ({ day, ts: i === n - 1 ? seq.slice(i) : [seq[i]] }));
  return list.map((day, i) => ({ day, ts: seq.filter((t, j) => j % n === i) }));
}

/** Verteilung als normalen Wochenplan speichern (der Plan fuer Turnierwochen bleibt) */
export async function savePlanDays(days) {
  const slots = distribute(days);
  db.state.templates.forEach((t) => { t.days = slots.filter((s) => s.ts.includes(t)).map((s) => s.day); });
  await db.putTemplates(db.state.templates);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: slots.filter((s) => s.ts.length > 1).map((s) => s.day) } });
}
