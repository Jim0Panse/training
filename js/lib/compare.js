// „Gewogen in Faultieren“: das bewegte Gewicht eines Workouts in Dingen, die man sich vorstellen kann.
// Meist Faultiere, zur Abwechslung Waschmaschinen oder Kleinwagen (thingFor), uebers Jahr Blauwale (whaleYear).
// Ein Bild zeigt hoechstens MAX Stueck; sind es mehr, steht jedes fuer mehrere (per).
// Gezeichnet werden die Stapel in components/pile.js (Zusammenfassung) und lib/share-image.js (Bild zum Teilen).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { sessionVolume } from './stats.js';
import { fmtInt, fmtNum, fmtW, fmtVolume, wu, PCT } from './format.js';

const MAX = 30;
const STEPS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];
const WHALE_KG = 150000; // ein grosser Blauwal

// kg = ungefaehres Gewicht eines Stuecks; from = erst ab diesem Gewicht im Wechsel
export const THINGS = {
  faultier: { kg: 5, from: 0 },
  waschmaschine: { kg: 70, from: 700 },
  kleinwagen: { kg: 1000, from: 2500 },
};
const ORDER = Object.keys(THINGS);

/** Dinge, die zu diesem Gewicht passen (Faultiere immer) */
export const thingsFor = (kg) => (kg > 0 ? ORDER.filter((id) => kg >= THINGS[id].from) : []);

/** Vergleich fuer dieses Workout: Faultiere sind die Regel, jedes sechste Mal kommt etwas anderes. Bleibt je Workout gleich. */
export function thingFor(s, kg = sessionVolume(s)) {
  const n = db.doneSessions().filter((x) => x.startedAt < s.startedAt).length % 6;
  const want = n === 3 ? 'waschmaschine' : n === 5 ? 'kleinwagen' : 'faultier';
  return thingsFor(kg).includes(want) ? want : 'faultier';
}

/** { id, n, text, per, count }: so viele Stueck, Zahl als Text, jedes Bild steht fuer per, count Stueck im Bild */
export function weighIn(kg, id) {
  const raw = kg / THINGS[id].kg;
  const n = raw < 10 && id !== 'faultier' ? Math.round(raw * 10) / 10 : Math.max(1, Math.round(raw));
  const per = STEPS.find((p) => n / p <= MAX) || Math.ceil(n / MAX);
  return { id, n, text: n < 10 ? fmtNum(n, 1) : fmtInt(n), per, count: Math.max(1, Math.round(n / per)) };
}

/** „Das sind 1.130 Faultiere“; num = Zahl, auf Wunsch schon in HTML verpackt */
export function thingText({ id, n }, num) {
  const one = n === 1;
  if (id === 'waschmaschine') return one ? $t`Das ist ${num} Waschmaschine` : $t`Das sind ${num} Waschmaschinen`;
  if (id === 'kleinwagen') return one ? $t`Das ist ${num} Kleinwagen` : $t`Das sind ${num} Kleinwagen`;
  return one ? $t`Das ist ${num} Faultier` : $t`Das sind ${num} Faultiere`;
}

/** Kleingedrucktes: Womit gerechnet wird und wofuer ein Stueck im Bild steht */
export function thingNote({ id, per }) {
  const w = `${fmtW(THINGS[id].kg, 0)} ${wu()}`;
  const a = id === 'waschmaschine' ? $t`Eine Waschmaschine wiegt etwa ${w}.` : id === 'kleinwagen' ? $t`Ein Kleinwagen wiegt etwa ${w}.` : $t`Ein Faultier wiegt etwa ${w}.`;
  if (per === 1) return a;
  return `${a} ${id === 'waschmaschine' ? $t`Jede im Bild steht für ${fmtInt(per)}.` : $t`Jedes im Bild steht für ${fmtInt(per)}.`}`;
}

/** Alles, was in diesem Jahr bewegt wurde, in Blauwalen: { part (0–1 des naechsten Wals), text } oder null */
export function whaleYear(s, now = new Date()) {
  const y = now.getFullYear();
  if (new Date(s.startedAt).getFullYear() !== y) return null;
  const kg = db.doneSessions().filter((x) => new Date(x.startedAt).getFullYear() === y).reduce((sum, x) => sum + sessionVolume(x), 0);
  const n = kg / WHALE_KG;
  if (n < 0.01) return null;
  const vol = fmtVolume(kg);
  if (n < 1) return { part: n, text: $t`Dieses Jahr ${vol}, das sind ${`${Math.floor(n * 100)}${PCT}`} eines Blauwals` };
  const w = Math.floor(n * 10) / 10;
  return { part: 1, text: w === 1 ? $t`Dieses Jahr ${vol}, das ist ein ganzer Blauwal` : $t`Dieses Jahr ${vol}, das sind ${fmtNum(w, 1)} Blauwale` };
}
