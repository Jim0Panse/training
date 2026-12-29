// Mobility-Routinen: Listen aus Uebungen, die ein Workout beim Aufwaermen zum Abhaken zeigt (template.mobility = ID).
//
// settings.routines haelt die Routinen des Nutzers: [{ id, name, note, items: [{ exerciseId, optional }] }]. null = noch nie
// geaendert, dann gelten die mitgelieferten (data/mobility.js); mit der ersten Aenderung wird die ganze Liste gespeichert.
// Geloeschte und archivierte Uebungen fallen beim Lesen heraus und kommen mit „Rückgängig“ von selbst wieder. Zeigt eine
// Vorlage auf eine geloeschte Routine, hat sie einfach keine.

import * as db from '../db.js';
import { toLang } from './i18n-data.js';
import { ROUTINES } from '../data/mobility.js';

export const routines = () => db.state.settings.routines || toLang('settings', { routines: ROUTINES }).routines;
export const routine = (id) => (id && routines().find((r) => r.id === id)) || null;

/** Eintraege, deren Uebung es noch gibt -> [{ exerciseId, optional, ex }] (auch fuer template.warmupItems) */
export const present = (items) => (items || []).map((it) => ({ ...it, ex: db.exercise(it.exerciseId) })).filter((it) => it.ex && !it.ex.archived);

const store = (list) => db.saveSettings({ routines: list });
export const saveRoutine = (r) => store(routine(r.id) ? routines().map((x) => (x.id === r.id ? r : x)) : [...routines(), r]);
/** Loeschen -> Funktion, die die Routine an ihren Platz zuruecklegt */
export async function removeRoutine(id) {
  const i = routines().findIndex((r) => r.id === id), old = routines()[i];
  await store(routines().filter((r) => r.id !== id));
  return () => { const list = routines().filter((r) => r.id !== id); list.splice(i, 0, old); return store(list); };
}
