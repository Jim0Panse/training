// Zeitkapsel am Gewicht: eine Nachricht an sich selbst, die erst aufgeht, wenn man das Gewicht bewegt hat.
//
// Aufbau (Speicher „capsules“ in db.js):
//   id, exerciseId, kg (Zielgewicht, immer in kg), reps (Wiederholungen, mindestens 1), createdAt
//   text, photo (data:image/jpeg …), audio (data:audio/…), audioSec    Inhalt, mindestens eines davon
//   openedAt, sessionId, doneKg, doneReps                              gesetzt, sobald der Umschlag offen ist
//
// Es zaehlen nur abgehakte Arbeitssaetze, die nach dem Versiegeln gemacht wurden. Ob eine Kapsel faellig ist, wird
// live berechnet (reachedBy); gespeichert wird erst das Oeffnen. So stoert „Zurueck ins Workout“ nichts, und wer die
// Zusammenfassung wegwischt, findet den Umschlag spaeter auf der Seite der Uebung.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { doneWorkSets, exerciseRecords, isWeighted, isPlyo } from './stats.js';
import { fmtKg, fmtW, toW, fromW, wu } from './format.js';
import { uid } from './dom.js';

/** Zeitkapseln gibt es bei allen Uebungen mit Gewicht */
export const canSeal = (ex) => !!ex && isWeighted(ex);
/** „100 kg“, bei Zusatzgewicht „+20 kg“ */
export const targetText = (c, ex) => `${ex && ex.tracking === 'zusatzgewicht_wdh' && !isPlyo(ex) ? '+' : ''}${fmtKg(c.kg)} ${wu()}`;
/** „100 kg“ oder „100 kg × 5“ */
export const goalText = (c, ex) => (c.reps > 1 ? `${targetText(c, ex)} × ${c.reps}` : targetText(c, ex));

export const capsule = (id) => db.state.capsules.find((c) => c.id === id);
/** Alle einer Uebung: offene Ziele zuerst (leichtestes oben), dann die geoeffneten, juengste zuerst */
export function capsulesOf(exId) {
  const all = db.state.capsules.filter((c) => c.exerciseId === exId);
  return [...all.filter((c) => !c.openedAt).sort((a, b) => a.kg - b.kg || a.reps - b.reps),
    ...all.filter((c) => c.openedAt).sort((a, b) => (a.openedAt < b.openedAt ? 1 : -1))];
}

const EPS = 0.05; // Rundung zwischen kg und lbs
/** Der erste Satz in s, der die Kapsel aufmacht, sonst null */
function hitIn(c, s) {
  for (const it of s.items) {
    if (it.exerciseId !== c.exerciseId) continue;
    const x = doneWorkSets(it).find((w) => (w.kg ?? 0) >= c.kg - EPS && (w.reps ?? 0) >= c.reps && (w.doneAt || s.startedAt) > c.createdAt);
    if (x) return x;
  }
  return null;
}
/** Wodurch die versiegelte Kapsel aufgeht: { session, set } oder null */
export function reachedBy(c) {
  for (const s of db.doneSessions()) {
    if ((s.endedAt || s.startedAt) <= c.createdAt) continue;
    const set = hitIn(c, s);
    if (set) return { session: s, set };
  }
  return null;
}
/** Versiegelte Kapseln, die dieses Workout aufmacht (leichteste zuerst) */
export const dueIn = (s) => (s.status !== 'done' ? [] : db.state.capsules.filter((c) => !c.openedAt && hitIn(c, s)).sort((a, b) => a.kg - b.kg));
/** Kapseln, die in diesem Workout aufgegangen sind */
export const openedIn = (s) => db.state.capsules.filter((c) => c.openedAt && c.sessionId === s.id);

/** Neu versiegeln -> Kapsel */
export async function seal({ exerciseId, kg, reps, text, photo, audio, audioSec }) {
  const c = { id: uid(), exerciseId, kg, reps, text: (text || '').trim(), photo: photo || null, audio: audio || null, audioSec: audio ? audioSec : null, createdAt: new Date().toISOString(), openedAt: null };
  await db.putCapsule(c);
  return c;
}
/** Umschlag ist offen: merken, wann und womit */
export async function markOpened(c) {
  const by = reachedBy(c);
  if (c.openedAt || !by) return c;
  const next = { ...c, openedAt: new Date().toISOString(), sessionId: by.session.id, doneKg: by.set.kg, doneReps: by.set.reps };
  await db.putCapsule(next);
  return next;
}

/** Bisher schwerster Satz mit mindestens so vielen Wiederholungen (kg) oder null */
export function bestFor(exId, reps) {
  let best = null;
  db.doneSessions().forEach((s) => s.items.forEach((it) => {
    if (it.exerciseId !== exId) return;
    doneWorkSets(it).forEach((x) => { if ((x.reps ?? 0) >= reps && x.kg != null && (best == null || x.kg > best)) best = x.kg; });
  }));
  return best;
}
/** Vorschlag fuers Zielgewicht: die naechste runde Zahl ueber dem Rekord, in der Anzeigeeinheit gerundet (kg) */
export function suggestKg(exId) {
  const rec = exerciseRecords(exId);
  const v = toW((rec && rec.weight) || 0);
  if (!v) return null;
  const step = v < 20 ? 2.5 : 10;
  return fromW(Math.ceil((v + 0.01) / step) * step);
}

/** Was drin steckt, ohne es zu verraten: ['Text', 'Foto', 'Aufnahme'] */
export const insideList = (c) => [c.text && $t('Text##Kapsel'), c.photo && $t('Foto'), c.audio && $t('Sprachnachricht')].filter(Boolean);
/** „Noch 12,5 kg“ bis zum Ziel, gemessen am Bestwert mit diesen Wiederholungen; '' ohne Bestwert */
export function leftText(c) {
  const best = bestFor(c.exerciseId, c.reps);
  return best == null || c.kg - best < EPS ? '' : $t`Noch ${fmtW(c.kg - best, 1)} ${wu()}`;
}
