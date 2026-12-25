// Schlagschuss: das Tor liegt links (+x). Weit ausholen, das Gewicht auf das vordere Bein, der Schlaeger biegt sich auf dem Eis.
import { add } from '../mathe.js';
import { haltungen, bewegung, amStiel, stiel, amGeraet, inHand, matrix, bei, BODEN as B } from '../sport.js';
import { hockeyschlaeger, schlittschuh, puck, KUFE, HOCKEY } from '../geraete.js';
import { an, rechts } from '../haltung.js';

const T = 2.6, TREFF = 1.14;
const f = haltungen([
  [0, { h: [0.8, -0.18, -0.02], w: 47, beuge: 10, wende: 0, kopf: [-6, 26, 0], li: [0.24, B, 0.02, 0, 24], re: [0.26, B, -0.04, 0, 16], p: [0.31, 0.86, 0.36], d: [-0.66, -0.66, 0.34], g: 0.27, n: [1, 0, 0], vl: [0.8, -0.8, -0.3], vr: [0.8, -1, -0.2] }], [0.2, {}],
  // Ausholen
  [0.75, { h: [0.85, -0.16, -0.14], w: 60, wende: -26, dreh: -40, beuge: 6, kopf: [6, 66, 0], li: [0.26, B, 0.04, 0, 20], vl: [0.6, -0.9, 0.2], p: [-0.16, 0.96, 0.46], d: [-0.8, 0.5, -0.33], g: 0.44, n: [0.4, 0.8, 0.5] }],
  [0.88, { h: [0.82, -0.16, -0.08], wende: -20, dreh: -46, d: [-0.82, 0.48, -0.32] }],
  [1.02, { h: [0.75, -0.17, 0.06], w: 54, wende: 2, dreh: -26, neige: -6, kopf: [10, 44, 0], li: [0.36, B, 0.05, 0, 36], p: [0.06, 0.9, 0.42], d: [-0.9, -0.24, 0.2], g: 0.46, n: [0.4, -0.8, 0.3] }],
  [1.09, { p: [0.2, 0.86, 0.4], d: [-0.68, -0.58, 0.42], n: [0.8, -0.5, 0.3] }],
  // Treffpunkt: tief auf dem linken Bein
  [TREFF, { h: [0.72, -0.17, 0.12], w: 42, wende: 22, dreh: -14, neige: -10, beuge: 14, kopf: [6, 28, 0], li: [0.38, B, 0.05, 0, 40], vl: [0.8, -0.8, -0.2], p: [0.32, 0.82, 0.36], d: [-0.28, -0.73, 0.6], n: [1, -0.1, 0] }],
  [1.24, { h: [0.73, -0.16, 0.18], wende: 36, dreh: -2, p: [0.34, 0.88, 0.32], d: [0.74, -0.18, 0.6], n: [0.8, 0.3, -0.5] }],
  // Durchschwung, das rechte Bein loest sich
  [1.42, { h: [0.78, -0.14, 0.24], w: 62, wende: 44, dreh: 12, neige: -2, beuge: 8, kopf: [-4, 6, 0], re: [0.22, 0.2, -0.16, 34, 6], p: [0.28, 1.0, 0.38], d: [0.7, 0.62, 0.3], g: 0.42, n: [-0.3, 0.9, 0.1] }],
  [1.65, { h: [0.8, -0.13, 0.24], w: 66, re: [0.2, 0.22, -0.2, 40, 4], p: [0.29, 1.04, 0.37], d: [0.62, 0.72, 0.3] }],
  [1.95, { p: [0.33, 0.93, 0.38], d: [0.45, -0.35, 0.75], g: 0.36, n: [0.7, 0.4, -0.5] }],
  [2.25, { h: [0.8, -0.16, 0.12], w: 47, wende: 10, dreh: 4, kopf: [-6, 20, 0], re: [0.1, B, -0.04, 0, 12], vl: [0.8, -0.8, -0.3], p: [0.37, 0.86, 0.36], d: [-0.62, -0.66, 0.36], g: 0.27, n: [1, 0, 0] }], [T, {}],
], { faust: [true, true], gleitet: true, unten: () => [KUFE, KUFE], arme: (s, b) => amStiel(s.p, s.d, s.g, { b, pl: b.v(s.vl), pr: b.re.v(s.vr), schief: 28 }) });
/** Der Schaft liegt auf der Linie zwischen den Haenden, n sagt, wohin die Kelle schlaegt */
const schlaeger = (t) => { const g = inHand(f.pose(t), false); return stiel(g.o, g.y, f.bei(t).n); }, P = amGeraet(schlaeger(TREFF), [0.13, HOCKEY + 0.05, 0.03]), PUCK = [P[0], 0.013, P[2]], ball = (t) => { const d = Math.max(0, t - TREFF); return add(PUCK, [22 * d, 1.6 * d, 0]); };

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
