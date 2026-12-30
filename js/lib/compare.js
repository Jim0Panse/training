// Das bewegte Gewicht eines Workouts in Dingen, die man sich vorstellen kann.
// - volumeAs(), asIndex(): der Vergleich in der Kachel „Volumen“ der Zusammenfassung (components/volume-card.js),
//   mit jedem Workout ein anderer
// - THINGS, thingFor(), weighIn(): der eine Vergleich fuer den Stapel auf dem Bild zum Teilen (lib/share-image.js).
//   Meist Faultiere, zur Abwechslung Waschmaschinen oder Kleinwagen. Ein Bild zeigt hoechstens MAX Stueck;
//   sind es mehr, steht jedes fuer mehrere (per).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { sessionVolume } from './stats.js';
import { fmtInt, fmtNum, PCT } from './format.js';

const MAX = 30;
const STEPS = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];

// kg = ungefaehres Gewicht eines Stuecks; from = erst ab diesem Gewicht im Wechsel
export const THINGS = {
  faultier: { kg: 5, from: 0 },
  waschmaschine: { kg: 70, from: 700 },
  kleinwagen: { kg: 1000, from: 2500 },
};

/** Vergleich fuer dieses Workout: Faultiere sind die Regel, jedes sechste Mal kommt etwas anderes. Bleibt je Workout gleich. */
export function thingFor(s, kg = sessionVolume(s)) {
  const n = db.doneSessions().filter((x) => x.startedAt < s.startedAt).length % 6;
  const want = n === 3 ? 'waschmaschine' : n === 5 ? 'kleinwagen' : 'faultier';
  return kg >= THINGS[want].from ? want : 'faultier';
}

/** { id, n, text, per, count }: so viele Stueck, Zahl als Text, jedes Bild steht fuer per, count Stueck im Bild */
export function weighIn(kg, id) {
  const raw = kg / THINGS[id].kg;
  const n = raw < 10 && id !== 'faultier' ? Math.round(raw * 10) / 10 : Math.max(1, Math.round(raw));
  const per = STEPS.find((p) => n / p <= MAX) || Math.ceil(n / MAX);
  return { id, n, text: n < 10 ? fmtNum(n, 1) : fmtInt(n), per, count: Math.max(1, Math.round(n / per)) };
}

// Reihenfolge des Wechsels: [Ding, kg, Einzahl, Mehrzahl]. Ungefaehre Gewichte: Elefant = grosser Bulle, Klavier ohne Fluegel,
// Sofa = Dreisitzer. Die Kachel ist schmal: Namen mit hoechstens zehn Buchstaben
const AS = [
  ['faultier', THINGS.faultier.kg, $t('Faultier'), $t('Faultiere')],
  ['kleinwagen', THINGS.kleinwagen.kg, $t('Kleinwagen##eins'), $t('Kleinwagen')],
  ['blauwal', 150000, $t('Blauwal'), $t('Blauwale')],
  ['elefant', 5000, $t('Elefant'), $t('Elefanten')],
  ['sofa', 70, $t('Sofa'), $t('Sofas')],
  ['klavier', 250, $t('Klavier'), $t('Klaviere')],
  ['fahrrad', 15, $t('Fahrrad'), $t('Fahrräder')],
];

/** Welcher Vergleich ist bei diesem Workout dran? Reihum, je Workout immer derselbe */
export const asIndex = (s) => db.doneSessions().filter((x) => x.startedAt < s.startedAt).length % AS.length;

/** „1.130 Faultiere“, „5,7 Kleinwagen“, „4 % Blauwal“ -> { id, num, name }; i zaehlt reihum weiter */
export const volumeAs = (kg, i) => inThing(kg, AS[i % AS.length]);
/** Dasselbe mit einem bestimmten Ding: asThing(kg, 'blauwal') -> { id, n, num, name } */
export const asThing = (kg, id) => inThing(kg, AS.find((x) => x[0] === id));
function inThing(kg, [id, w, one, many]) {
  const n = kg / w;
  if (n < 0.95) return { id, n, num: `${fmtNum(n * 100, n < 0.01 ? 2 : n < 0.095 ? 1 : 0)}${PCT}`, name: one };
  const num = fmtNum(n, n < 9.95 ? 1 : 0);
  return { id, n, num, name: num === '1' ? one : many };
}
