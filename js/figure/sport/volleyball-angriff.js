// Angriffsschlag: Stemmschritt mit beiden Beinen, Doppelarmschwung, Bogenspannung und Schlag ueber das Netz.
import { add } from '../mathe.js';
import { haltungen, bewegung, inFlacher, flug, rollt, BODEN as B, WEG } from '../sport.js';
import { volleyball, netz, VOLLEYBALL as R } from '../geraete.js';

const T = 2.5, TREFF = 1.2, NETZ = 0.82;
const f = haltungen([
  [0, { h: [0.86, -0.85, 0], w: 74, wende: -6, kopf: [-14, 0, 0], li: [0.14, B, -0.75, 6, 6], re: [0.14, B, -1.15, 44, 10], al: [[0.3, -0.9, 0.2], [0.0, -0.4, 0.9]], ar: [[0.3, -0.9, 0.3], [0.0, -0.3, 0.95]] }],
  // Stemmschritt rechts, die Arme schwingen nach hinten
  [0.36, { h: [0.78, -0.62, 0], w: 62, wende: -16, kopf: [-22, 10, 0], li: [0.14, 0.05, -0.72, 44, 4], re: [0.15, B, -0.42, -10, 14], al: [[0.32, -0.55, -0.78], [0.3, -0.78, -0.55], [0.95, 0.1, 0.2]], ar: [[0.32, -0.55, -0.78], [0.3, -0.78, -0.55], [0.95, 0.1, 0.2]] }],
  [0.58, { h: [0.69, -0.34, 0], w: 54, wende: -26, dreh: -4, beuge: 6, kopf: [-34, 20, 0], li: [0.15, B, -0.12, 2, -16], re: [0.15, B, -0.36, 4, 28], al: [[0.32, -0.36, -0.88], [0.3, -0.6, -0.74], [0.95, 0.1, 0.2]], ar: [[0.32, -0.36, -0.88], [0.3, -0.6, -0.74], [0.95, 0.1, 0.2]] }],
  // Absprung, beide Arme schwingen unten durch und reissen hoch
  [0.69, { li: [0.15, B, -0.12, 14, -15], re: [0.15, B, -0.34, 18, 27], al: [[0.3, -0.9, 0.2], [0.24, -0.86, 0.42], [0.95, 0.1, 0.2]], ar: [[0.3, -0.9, 0.2], [0.24, -0.86, 0.42], [0.95, 0.1, 0.2]] }],
  [0.76, { li: [0.145, B, -0.12, 36, -13], re: [0.145, B, -0.32, 40, 25], al: [[0.3, -0.05, 0.95], [0.12, 0.15, 0.97], [0.97, 0.1, 0.1]], ar: [[0.38, -0.1, 0.92], [0.15, 0.15, 0.95], [0.9, 0.1, -0.2]] }],
  [0.82, { h: [1.02, -0.1, 0], w: 86, wende: -30, dreh: -8, beuge: -4, kopf: [-34, 28, 0], li: [0.14, B, -0.12, 58, -12], re: [0.14, B, -0.3, 60, 24], al: [[0.3, 0.6, 0.75], [0.05, 0.85, 0.5], [1, 0, 0.2]], ar: [[0.5, 0.35, 0.75], [0.1, 0.85, 0.35], [0.8, 0, -0.5]] }],
  // Bogenspannung in der Luft
  [1.06, { h: [1.4, 0.04, 0], w: 98, wende: -34, dreh: -24, beuge: -16, kopf: [-28, 48, 0], li: [0.13, 0.52, -0.3, 74, 4], re: [0.14, 0.56, -0.44, 80, 14], al: [[0.4, 0.85, 0.5], [0.1, 0.9, 0.45], [1, 0, 0.2]], ar: [[0.88, 0.36, -0.3], [0.0, 0.72, -0.68], [0.3, -0.3, -0.9]] }],
  [1.152, { ar: [[0.75, 0.66, 0.02], [0.05, 0.75, -0.62], [0.1, -0.3, -0.95]] }],
  [TREFF, { h: [1.42, 0.08, 0], w: 86, wende: -2, dreh: 10, neige: 14, beuge: 4, kopf: [-22, 0, -8], li: [0.13, 0.46, -0.14, 58, 6], re: [0.14, 0.5, -0.24, 64, 8], al: [[0.45, -0.55, 0.65], [-0.3, 0.1, 0.95], [0.8, 0.3, 0.3]], ar: [[0.3, 0.94, 0.26], [0.0, 0.95, 0.3], [0.05, 0.4, -0.95]] }],
  [1.34, { h: [1.34, 0.1, 0], w: 74, wende: 14, dreh: 16, neige: 4, beuge: 22, kopf: [-8, -10, 0], li: [0.13, 0.36, 0.02, 34, 6], re: [0.14, 0.36, 0.0, 34, 8], al: [[0.5, -0.8, 0.2], [-0.2, -0.1, 0.95], [0.9, 0.3, 0.1]], ar: [[0.12, 0.05, 1], [-0.12, -0.55, 0.85], [0.2, 0.85, 0.5]] }],
  [1.58, { h: [0.9, 0.08, 0], w: 74, wende: 10, dreh: 8, neige: 0, beuge: 12, kopf: [-12, -6, 0], li: [0.17, B, 0.02, 28, 8], re: [0.17, B, 0.06, 28, 8], ar: [[0.1, -0.75, 0.65], [-0.3, -0.6, 0.7], [0.8, 0.3, 0.3]] }],
  [1.8, { h: [0.72, -0.04, 0], w: 60, wende: 4, dreh: 2, beuge: 12, kopf: [-24, 0, 0], li: [0.18, B, 0.02, 4, 8], re: [0.18, B, 0.06, 4, 8], al: [[0.4, -0.75, 0.45], [-0.05, 0.3, 0.95]], ar: [[0.4, -0.75, 0.45], [-0.05, 0.3, 0.95]] }],
  [2.3, { h: [0.86, 0, 0], w: 80, wende: 0, dreh: 0, beuge: 2, kopf: [-6, 0, 0], al: [[0.35, -0.75, 0.45], [0, 0.45, 0.9]], ar: [[0.35, -0.75, 0.45], [0, 0.45, 0.9]] }], [T, {}],
]);
const P = inFlacher(f.pose(TREFF), true, R), ball = (t) => flug(t, [[0.1, TREFF, [0.75, 2.5, 0.42], P, 0.36], [TREFF, 1.5, P, [0.35, 0.5, 4.4], 0.05]]), hand = (t, d) => { const g = f.pose(t).re.griff, v = add(g.o, [0, 1, 2].map((i) => -0.1 * g.Y[i] + d * g.Z[i])); return [-v[0], v[1], v[2]]; };

f.blick((t) => (t < TREFF + 0.06 ? ball(Math.max(0.1, t)) || P : [0.3, 1.2, 3.5]));

export default bewegung({
  T, pose: f.pose, treff: TREFF, schnitt: true, name: 'Angriffsschlag', ausruestung: 'Volleyball und Netz',
  geraet: (m) => netz(m, NETZ, 1.15, 1.43, 2.43, 23, 10, 0.0022, 0.035), teile: () => [volleyball()],
  bewegt: (t) => { const b = ball(t); return [b ? rollt(b, [1, 0.2, 0], t < TREFF ? -90 * t : 900 * (t - TREFF)) : WEG]; },
  spur: { dauer: 0.16, bahnen: (t) => [[hand(t, -0.07), hand(t, 0.07)]], kraft: (t) => (t > 1.04 && t < 1.5 ? 1 : 0) },
  ruhe: { hueft: 24, knie: 34, heb: 84 }, kamera: { az: -36, el: 5, ziel: [0, 1.5, 0.12], breite: 2.7, hoehe: 3.35, schwenk: 9 },
  phasen: [
    { id: 'anlauf', ab: 0.05, titel: 'Stemmschritt', text: 'Ein langer Schritt, dann stemmen beide Beine das Tempo nach oben. Die Arme schwingen weit zurück.', last: { quadrizeps: 0.9, gesaess: 0.8, beinbeuger: 0.6, waden: 0.5, schulter_hinten: 0.6, unterer_ruecken: 0.6, latissimus: 0.3 }, uebungen: ['kniebeuge', 'bulgarian-split-squats', 'kettlebell-swings', 'drop-jumps', 'rdl'] },
    { id: 'absprung', ab: 0.6, titel: 'Absprung', text: 'Beine und Hüfte strecken sich explosiv. Der Schwung beider Arme bringt zusätzliche Höhe.', last: { quadrizeps: 1, waden: 1, gesaess: 1, beinbeuger: 0.5, schulter_vorne: 0.8, schulter_seite: 0.5, trapez: 0.5, unterer_ruecken: 0.45 }, uebungen: ['strecksprung', 'box-jumps', 'squat-jumps', 'hexbar-jumps', 'calf-raise'] },
    { id: 'bogen', ab: 0.92, titel: 'Bogenspannung', text: 'In der Luft spannst du dich auf wie ein Bogen: Brust raus, Ellbogen hoch, Schulter zurück.', last: { seitl_bauch: [0.9, 0.75], bauch_oben: 0.75, bauch_unten: 0.6, unterer_ruecken: 0.6, schulter_hinten: [0.1, 0.8], schulter_seite: [0.4, 0.7], beinbeuger: 0.4, trapez: [0.3, 0.6] }, uebungen: ['face-pulls', 'aussenrotation-kabel', 'medball-ueberkopfwurf', 'hollow-hold', 'reverse-butterfly'] },
    { id: 'schlag', ab: 1.1, titel: 'Schlag', text: 'Bauch und Schulter schlagen den Arm nach vorn. Die offene Hand trifft den Ball vor dem Kopf.', last: { brust: [0.1, 0.95], latissimus: [0.15, 1], schulter_vorne: [0.05, 0.85], trizeps: [0, 0.8], unterarme: [0, 0.75], bauch_oben: 1, bauch_unten: 0.7, seitl_bauch: [0.9, 0.7] }, uebungen: ['medball-slam', 'ueberzug-kabel', 'innenrotation-kabel', 'crunches-kabel', 'latzug'] },
    { id: 'landung', ab: 1.44, titel: 'Landung', text: 'Lande auf beiden Beinen und feder tief ab. Das schont Knie und Rücken.', last: { quadrizeps: 0.95, gesaess: 0.8, waden: 0.75, beinbeuger: 0.45, unterer_ruecken: 0.45, schulter_hinten: [0, 0.6] }, uebungen: ['box-landung', 'drop-jumps', 'nordic-curls', 'wandsitz'] },
  ],
});
