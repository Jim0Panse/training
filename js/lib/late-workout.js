// Workout nachtragen: Entwurf fuer ein Workout, das man ohne die App gemacht hat (Verlauf, Plus oben).
//
// Er sieht aus wie ein beendetes Workout und ist mit den Werten vom letzten Mal vorausgefuellt, sonst mit den Vorgaben
// der Vorlage. Bearbeitet wird er in views/session-detail.js (Route #/nachtragen) und erst beim Speichern angelegt.
// addedAt haelt fest, wann es eingetragen wurde (fuer die Erinnerung an die Sicherung).

import * as db from '../db.js';
import { newSession, newSet } from './workout.js';
import { templateMinutes } from './estimate.js';
import { lastPerformance } from './stats.js';
import { dayDiff } from './format.js';

let pending = null;
/** Vorlage waehlen (null = frei), day: ein frueherer Tag, vom Wochenplan aus; die Seite holt sich den Entwurf mit takeLate() ab */
export function prepareLate(template, day = null) { pending = lateSession(template, day); }
export function takeLate() { const s = pending; pending = null; return s; }

function filled(item) {
  const last = lastPerformance(item.exerciseId), t = item.target || {};
  const { tracking } = db.exercise(item.exerciseId) || {};
  const plan = tracking === 'zeit' ? { seconds: t.seconds } : tracking === 'distanz_zeit' ? { km: t.km, seconds: t.seconds }
    : tracking === 'wdh' ? { reps: t.repsMax } : { kg: t.startKg, reps: t.startKg != null ? t.repsMax : null };
  item.sets = item.sets.filter((x) => x.type !== 'warmup').map((x, i) => {
    const from = last && last.work.length ? last.work[Math.min(i, last.work.length - 1)] : plan;
    return { ...newSet(), kg: from.kg ?? null, reps: from.reps ?? null, seconds: from.seconds ?? null, km: from.km ?? null };
  });
  return item;
}

function lateSession(template, day) {
  const s = newSession(template);
  s.items = s.items.map(filled);
  s.warmup = null;
  s.stopwatch = null;
  s.status = 'done';
  s.addedAt = new Date().toISOString();
  const min = Math.max(15, Math.round((template ? templateMinutes(template) : Number(db.state.settings.minutes) || 60) / 5) * 5);
  const start = new Date(Date.now() - (min + 5) * 6e4);
  if (day && dayDiff(day, new Date()) > 0) { start.setFullYear(day.getFullYear(), day.getMonth(), day.getDate()); start.setHours(18, 0, 0, 0); }
  return setTimes(s, start, min);
}

/** Beginn und Dauer (Minuten) setzen */
export function setTimes(s, start, min) {
  s.startedAt = start.toISOString();
  s.endedAt = new Date(start.getTime() + min * 6e4).toISOString();
  return s;
}
