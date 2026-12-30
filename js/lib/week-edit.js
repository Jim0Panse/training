// Aenderungen am Wochenplan, die nur fuer eine einzige Woche gelten (Teil von „Plan, Sport und Balance“, lib/trial.js): ein Workout
// auf einen anderen Tag gelegt, ausgelassen oder leichter gemacht, dazu weggetippte Hinweise. Der Plan fuer jede Woche
// (template.days) bleibt unberuehrt, in der naechsten Woche ist alles wieder wie gewohnt.
//
// settings.planWeek = { '2026-12-28' (Montag): { move: { platz: tag }, skip: [platz], light: [platz], taper: true, hide: [hinweis] } }
// Ein Platz heisst nach seinem Tag im Plan und seinen Workouts, siehe slotKey().

import * as db from '../db.js';
import { systemOn } from './trial.js';
import { dateKey, startOfWeek, addDays } from './format.js';

const KEEP_DAYS = 14; // so lange bleibt Vergangenes liegen, damit Rueckgaengig ueber Sonntag hinaus geht
const all = () => db.state.settings.planWeek || {};

/** Fester Name eines Platzes; home: sein Tag im Plan, wenn er in dieser Woche woanders liegt */
export const slotKey = (s) => `${s.home ?? s.day}|${s.ts.map((t) => t.id).join('+')}`;
export const editsOf = (start) => all()[dateKey(start)] || {};

/** Aenderungen einer Woche speichern -> Funktion, die den alten Stand zurueckholt */
async function save(start, patch) {
  const key = dateKey(start), old = all()[key];
  const oldest = dateKey(addDays(startOfWeek(new Date()), -KEEP_DAYS));
  const put = (v) => {
    const next = Object.fromEntries(Object.entries(all()).filter(([k]) => k >= oldest && k !== key));
    return db.saveSettings({ planWeek: v ? { ...next, [key]: v } : next });
  };
  await put({ ...(old || {}), ...patch });
  return () => put(old);
}
const without = (list, k) => (list || []).filter((x) => x !== k);

/** Platz in dieser Woche auf einen anderen Tag legen; an seinen eigentlichen Tag heisst: Aenderung aufheben */
export function moveSlot(start, s, day) {
  const e = editsOf(start), k = slotKey(s), move = { ...(e.move || {}) };
  if (day === (s.home ?? s.day)) delete move[k]; else move[k] = day;
  return save(start, { move, skip: without(e.skip, k) });
}
export function skipSlot(start, s, on = true) {
  const e = editsOf(start), k = slotKey(s);
  return save(start, { skip: [...without(e.skip, k), ...(on ? [k] : [])] });
}
/** Mehrere Plaetze auf einmal leichter machen (oder wieder voll). taper: vor einem Turnier, dann die Haelfte der Saetze statt zwei Drittel */
export function lightSlots(start, slots, on = true, { taper = false } = {}) {
  const e = editsOf(start), keys = slots.map(slotKey);
  return save(start, { light: [...(e.light || []).filter((k) => !keys.includes(k)), ...(on ? keys : [])], taper: on ? taper || !!e.taper : !!e.taper });
}
/** Ist dieses Workout in der laufenden Woche leichter geplant (heute oder spaeter)? -> Anteil der Saetze, der wegfaellt, oder 0 */
export function lightShare(t, now = new Date()) {
  if (!systemOn() || !t) return 0;
  const { move = {}, light = [], taper } = editsOf(startOfWeek(now)), today = (now.getDay() + 6) % 7;
  return light.some((k) => { const [home, ids] = k.split('|'); return ids.split('+').includes(t.id) && (move[k] ?? Number(home)) >= today; }) ? (taper ? 1 / 2 : 1 / 3) : 0;
}
/** Hinweis fuer diese Woche weglegen */
export const hideHint = (start, id) => save(start, { hide: [...without(editsOf(start).hide, id), id] });
export const isHidden = (start, id) => (editsOf(start).hide || []).includes(id);

/** Plaetze einer Woche mit den Aenderungen: { …platz, day, home, skip, light }. Ohne das System unveraendert */
export function applyEdits(slots, start) {
  if (!systemOn()) return slots;
  const { move = {}, skip = [], light = [] } = editsOf(start);
  return slots.map((s) => {
    const k = slotKey(s), to = move[k];
    return { ...s, ...(to != null && to !== s.day ? { day: to, home: s.day } : {}), ...(skip.includes(k) ? { skip: true } : {}), ...(light.includes(k) ? { light: true } : {}) };
  }).sort((a, b) => a.day - b.day);
}
