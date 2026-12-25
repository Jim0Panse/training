// Schlagschuss: das Tor liegt links (+x). Weit ausholen, das Gewicht auf das vordere Bein, der Schlaeger biegt sich auf dem Eis.
import { add } from '../mathe.js';
import { haltungen, bewegung, stiel, amGeraet, inHand, matrix, bei, BODEN as B } from '../sport.js';
import { hockeyschlaeger, schlittschuh, puck, KUFE, HOCKEY } from '../geraete.js';
import { an, rechts } from '../haltung.js';

const T = 2.7, TREFF = 1.14, SCHRAEG = 26;
// a, l: vom linken Schultergelenk zur oberen Hand, d: Schlaeger, g: Abstand der unteren Hand (siehe gefuehrt() in sport.js)
export const f = haltungen([
  [0, { a: [0.12, -0.71, 0.69], l: 0.445, d: [-0.66, -0.75, -0.05], vl: [0.78, 0.04, -0.63], vr: [0.5, -0.75, -0.45], h: [0.86, -0.17, -0.02], w: 58, beuge: 12, wende: 0, dreh: 14, neige: -8, kopf: [-6, 26, 0], li: [0.24, B, 0.02, 0, 24], re: [0.26, B, -0.04, 0, 16], g: 0.32, n: [1, 0, 0] }], [0.18, {}],
  // Ausholen: der rechte Arm bleibt lang, der linke zieht quer vor der Brust mit
  [0.44, { a: [-0.05, -0.89, 0.46], l: 0.494, d: [-0.98, 0.17, -0.08], vl: [0.72, -0.08, -0.69], g: 0.36, n: [0.8, 0.2, 0.5] }],
  [0.72, { a: [-0.23, -0.9, 0.37], l: 0.521, d: [-0.69, 0.61, -0.38], h: [0.89, -0.16, -0.14], w: 64, wende: -26, dreh: -42, beuge: 6, kopf: [6, 66, 0], li: [0.26, B, 0.04, 0, 20], g: 0.4, n: [0.4, 0.8, 0.5] }],
  [0.88, { a: [-0.21, -0.86, 0.46], l: 0.525, d: [-0.73, 0.59, -0.33], h: [0.87, -0.16, -0.08], wende: -20, dreh: -48 }],
  [1.02, { a: [-0.08, -0.86, 0.5], l: 0.537, d: [-1, -0.01, 0.07], vl: [0.54, -0.29, -0.79], h: [0.83, -0.17, 0.06], w: 60, wende: 6, dreh: -28, neige: -11, kopf: [10, 44, 0], li: [0.36, B, 0.05, 0, 36], g: 0.4, n: [0.4, -0.8, 0.3] }],
  [1.09, { a: [0.2, -0.86, 0.47], d: [-0.87, -0.35, 0.35], n: [0.8, -0.5, 0.3] }],
  // Treffpunkt: tief auf dem linken Bein, beide Arme lang
  [TREFF, { a: [0.43, -0.81, 0.41], l: 0.518, d: [-0.69, -0.62, 0.36], vl: [0.62, -0.16, -0.77], h: [0.8, -0.17, 0.12], w: 54, wende: 30, dreh: -2, neige: -17, beuge: 14, kopf: [6, 28, 0], li: [0.38, B, 0.05, 0, 40], n: [1, -0.1, 0] }],
  [1.24, { a: [0.11, -0.97, 0.24], l: 0.495, d: [0.28, -0.08, 0.96], vl: [0.74, -0.12, -0.67], h: [0.8, -0.16, 0.18], w: 57, wende: 42, dreh: 6, neige: -13, n: [0.8, 0.3, -0.5] }],
  // Durchschwung zum Tor: die Arme bleiben lang, bis der Schlaeger oben ist. Das rechte Bein loest sich
  [1.42, { a: [0.14, -0.75, 0.65], l: 0.546, d: [0.71, 0.62, 0.33], vl: [0.81, -0.08, -0.59], h: [0.84, -0.14, 0.24], w: 66, wende: 46, dreh: 16, neige: -4, beuge: 8, kopf: [-4, 6, 0], re: [0.22, 0.2, -0.16, 34, 6], g: 0.4, n: [-0.3, 0.9, 0.1] }],
  [1.68, { a: [0.01, -0.68, 0.74], l: 0.537, d: [0.72, 0.68, 0.15], vl: [0.75, -0.13, -0.65], h: [0.86, -0.13, 0.24], w: 70, re: [0.2, 0.22, -0.2, 40, 4] }],
  // Zurueck in die Grundhaltung: erst quer vor den Koerper, dann die Kelle absenken
  [1.94, { a: [-0.18, -0.89, 0.42], l: 0.493, d: [0.35, 0.26, 0.9], vl: [0.61, -0.61, -0.51], g: 0.36, n: [0.7, 0.4, -0.5] }],
  [2.14, { a: [0.02, -0.86, 0.52], l: 0.479, d: [-0.52, 0.1, 0.85], vl: [0.36, -0.66, -0.66], g: 0.34, n: [0.85, 0, 0.5] }],
  [2.36, { a: [0.12, -0.71, 0.69], l: 0.46, d: [-0.67, -0.74, -0.05], vl: [0.6, 0.06, -0.8], h: [0.86, -0.16, 0.12], w: 58, wende: 6, dreh: 14, neige: -8, beuge: 12, kopf: [-6, 20, 0], re: [0.1, B, -0.04, 0, 12], g: 0.32, n: [1, 0, 0] }], [T, {}],
], { fuehrt: { schraeg: SCHRAEG }, gleitet: true, unten: () => [KUFE, KUFE] });
/** Der Schaft liegt auf der Linie zwischen den Haenden, n sagt, wohin die Kelle schlaegt */
const schlaeger = (t) => { const g = inHand(f.pose(t), false, SCHRAEG); return stiel(g.o, g.y, f.bei(t).n); }, P = amGeraet(schlaeger(TREFF), [0.13, HOCKEY + 0.05, 0.03]), PUCK = [P[0], 0.013, P[2]], ball = (t) => { const d = Math.max(0, t - TREFF); return add(PUCK, [22 * d, 1.6 * d, 0]); };

f.blick((t) => (t < TREFF + 0.03 ? PUCK : [6, 0.6, 0.5]));

export default bewegung({
  T, pose: f.pose, treff: TREFF, pruefe: f.pruefe, schnitt: true, name: 'Schlagschuss', ausruestung: 'Eishockeyschläger, Puck und Schlittschuhe',
  teile: () => [hockeyschlaeger(), puck(), schlittschuh(), schlittschuh()],
  bewegt: (t) => { const p = f.pose(t); return [matrix(schlaeger(t)), bei(ball(t), t < TREFF + 0.12 ? 1 : 0.001), an(p.fuss), rechts(an(p.re.fuss))]; },
  spur: { dauer: 0.24, bahnen: (t) => { const s = schlaeger(t); return [[amGeraet(s, [0, HOCKEY * 0.75, 0]), amGeraet(s, [0.14, HOCKEY + 0.05, 0])]]; }, kraft: (t) => (t > 0.84 && t < 1.62 ? 1 : 0) },
  ruhe: { hueft: 34, knie: 34, heb: 56, flach: false }, kamera: { az: 70, el: 9, ziel: [0.05, 0.92, 0.22], breite: 2.9, hoehe: 2.35, schwenk: 13 },
  phasen: [
    { id: 'ausholen', ab: 0.15, titel: 'Ausholen', text: 'Das Gewicht wandert auf das rechte Bein, Schultern und Schläger drehen weit zurück.', last: { quadrizeps: [0.45, 0.85], gesaess: [0.35, 0.8], adduktoren: 0.55, seitl_bauch: [0.6, 0.8], unterer_ruecken: 0.65, schulter_hinten: [0.4, 0.7], schulter_seite: [0.3, 0.65], trapez: 0.5, unterarme: 0.5 }, uebungen: ['skatersprung', 'cossack-squat', 'reverse-butterfly', 'russian-twists'] },
    { id: 'stemmen', ab: 0.84, titel: 'Gewicht nach vorn', text: 'Das rechte Bein schiebt dich auf das linke. Du gehst tief und bringst dein Gewicht über den Schläger.', last: { gesaess: [0.85, 1], quadrizeps: [0.95, 0.85], adduktoren: 0.85, beinbeuger: 0.55, waden: 0.45, seitl_bauch: [0.95, 0.8], bauch_oben: 0.6, unterer_ruecken: 0.6 }, uebungen: ['ausfallschritte-seitlich', 'hip-adduction', 'copenhagen-plank', 'skatersprung', 'kniebeuge'] },
    { id: 'schuss', ab: 1.04, titel: 'Schuss', text: 'Die Kelle trifft das Eis knapp vor dem Puck. Der Schaft biegt sich und schnellt mit dem Rumpf nach vorn.', last: { seitl_bauch: [1, 0.95], bauch_oben: 0.85, brust: [0.45, 0.9], trizeps: [0.4, 0.95], latissimus: [0.85, 0.5], unterarme: 1, schulter_vorne: [0.3, 0.8], quadrizeps: [1, 0.4], gesaess: [0.9, 0.5], adduktoren: 0.6 }, uebungen: ['kabelholzhacker', 'medball-rotationswurf', 'medball-slam', 'trizeps-pressdown', 'farmers-walk'] },
    { id: 'durchschwung', ab: 1.3, titel: 'Durchschwung', text: 'Schwing Richtung Tor aus. Das linke Bein trägt dich allein auf der schmalen Kufe.', last: { gesaess: [1, 0.45], quadrizeps: [0.9, 0.2], adduktoren: [0.7, 0.4], waden: [0.55, 0.1], schulter_hinten: 0.6, trapez: 0.5, seitl_bauch: 0.6, unterer_ruecken: 0.55, unterarme: 0.55 }, uebungen: ['pistol-squat', 'bulgarian-split-squats', 'rdl-einbeinig', 'hip-abduction', 'face-pulls'] },
  ],
});
