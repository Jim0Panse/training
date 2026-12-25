// Abschlag beim Golf: das Ziel liegt links (+x). Erst die Huefte, dann Rumpf, Arme und Schlaeger.
import { add } from '../mathe.js';
import { haltungen, bewegung, stiel, inHand, amGeraet, matrix, bei, BODEN as B } from '../sport.js';
import { golfschlaeger, kleinerBall, tee, GOLF, GOLFBALL as R } from '../geraete.js';

const T = 3.1, TREFF = 1.72, SCHRAEG = 25;
// a, l: vom linken Schultergelenk zur Hand, d: Schlaeger (siehe gefuehrt() in sport.js)
const f = haltungen([
  [0, { h: [0.84, -0.14, 0], w: 58, beuge: 8, dreh: -4, neige: -7, kopf: [16, 0, 0], li: [0.24, B, 0, 0, 18], re: [0.24, B, 0, 0, 6], a: [-0.26, -0.97, 0.12], l: 0.525, d: [0.0, -0.66, 0.75], n: [1, 0, 0], vl: [0.45, -0.6, -0.7], vr: [0.4, -0.95, -0.5] }], [0.25, {}],
  // Schultern, Arme und Schlaeger gehen als ein Stueck zurueck
  [0.42, { a: [-0.46, -0.88, 0.1], l: 0.58, d: [-0.62, -0.4, 0.68] }],
  [0.62, { h: [0.85, -0.13, -0.03], wende: -10, dreh: -18, neige: -2, kopf: [16, 20, 0], a: [-0.72, -0.67, 0.2], l: 0.59, d: [-0.98, 0.0, 0.2], n: [0.3, -0.1, 1] }],
  // Der linke Arm bleibt lang und liegt quer vor der Brust, der Schlaeger steht senkrecht dazu
  [0.98, { wende: -28, dreh: -44, kopf: [16, 52, 0], li: [0.24, B, 0, 8, 10], a: [-0.97, -0.05, -0.05], d: [-0.15, 0.95, -0.28], n: [0.3, 0.2, 0.95] }],
  // Oben: Schultern weit gedreht, die Huefte nur halb so weit
  [1.36, { h: [0.85, -0.12, -0.05], w: 64, wende: -40, dreh: -50, kopf: [16, 66, 0], li: [0.24, B, 0, 16, 2], a: [-0.78, 0.5, -0.36], l: 0.58, d: [0.7, 0.62, -0.36], n: [0.1, 0.75, 0.65] }],
  // Die Huefte dreht schon vor, der Schlaeger bleibt noch zurueck
  [1.53, { h: [0.83, -0.12, 0.04], wende: -20, dreh: -60, kopf: [16, 56, 0], li: [0.24, B, 0, 0, 18], re: [0.24, B, 0, 8, 6], a: [-0.98, -0.1, -0.05], l: 0.585, d: [0.2, 0.92, -0.33], n: [0.2, 0.5, 0.8] }],
  [1.632, { h: [0.81, -0.12, 0.08], w: 54, wende: 20, dreh: -48, neige: -4, kopf: [16, 28, 0], re: [0.24, B, 0, 22, 0], a: [-0.7, -0.68, 0.16], l: 0.59, d: [-0.93, 0.34, 0.05], n: [0.25, 0.1, 1] }],
  [1.68, { a: [-0.42, -0.9, 0.08], d: [-0.8, -0.3, 0.52], n: [0.7, -0.3, 0.7] }],
  // Treffpunkt: der linke Arm und der Schlaeger sind lang, die Haende einen Hauch vor dem Ball
  [TREFF, { h: [0.8, -0.12, 0.1], w: 52, wende: 44, dreh: -28, neige: -8, kopf: [16, -2, 0], re: [0.24, B, 0, 34, -8], a: [-0.16, -0.99, 0.05], l: 0.585, d: [-0.1, -0.76, 0.65], n: [1, 0, 0] }],
  [1.8, { w: 57, a: [0.06, -0.93, 0.3], l: 0.57, d: [0.84, -0.14, 0.5], n: [0.6, 0, -0.8], wende: 48, dreh: -14, kopf: [16, -16, 0] }],
  // Beide Arme sind lang und zeigen dem Ball nach
  [1.87, { a: [0.24, -0.74, 0.6], l: 0.54, d: [0.72, 0.55, 0.36], vl: [0.6, -0.8, 0] }],
  [1.96, { h: [0.89, -0.09, 0.13], w: 70, wende: 62, dreh: 2, neige: -4, kopf: [10, -24, 0], re: [0.24, B, 0.0, 52, -26], vr: [0.1, -1, 0.6], a: [0.36, -0.2, 0.8], l: 0.47, d: [0.2, 0.96, -0.1], n: [-0.3, 0.2, -0.95] }],
  [2.1, { a: [0.45, 0.3, 0.6], l: 0.4, d: [-0.5, 0.75, -0.36], vl: [0.7, -0.7, 0.4] }],
  // Endstellung: Bauch zum Ziel, die Haende neben dem linken Ohr, der Schlaeger liegt hinter dem Nacken
  [2.42, { h: [0.9, -0.06, 0.16], w: 90, wende: 84, dreh: 26, neige: 0, beuge: -4, kopf: [0, -18, 0], li: [0.24, B, 0, 0, 30], re: [0.2, B, 0.0, 74, -48], vr: [-0.3, -0.7, 1], a: [0.25, 0.75, 0.15], l: 0.33, d: [-0.88, 0.1, 0.4], n: [0.4, -0.8, -0.4] }],
  [2.72, { d: [-0.86, -0.22, 0.42] }], [T, {}],
], { fuehrt: { weg: 0.088, schraeg: SCHRAEG } });
/** n sagt, wohin die Schlagflaeche zeigt: beim Ausholen dreht sie auf, im Treffpunkt genau zum Ziel */
const schlaeger = (t) => { const g = inHand(f.pose(t), false, SCHRAEG); return stiel(g.o, g.y, f.bei(t).n); }, P = amGeraet(schlaeger(TREFF), [0.036, GOLF, 0.045]), BALL = [P[0], 0.032 + R, P[2]];
const ball = (t) => { const d = Math.max(0, t - TREFF); return add(BALL, [26 * d, 6 * d, 0]); };

f.blick((t) => (t < TREFF + 0.14 ? BALL : [8, 2.2, 0.5])); // der Blick bleibt am Ball, bis die Schultern den Kopf mitnehmen

export default bewegung({
  T, pose: f.pose, treff: TREFF, pruefe: f.pruefe, schnitt: true, name: 'Abschlag', ausruestung: 'Golfschläger und Ball',
  geraet: (m) => tee(m, BALL, 0.034), teile: () => [golfschlaeger(), kleinerBall(R)], bewegt: (t) => [matrix(schlaeger(t)), bei(ball(t), t < TREFF + 0.12 ? 1 : 0.001)],
  spur: { dauer: 0.26, bahnen: (t) => { const s = schlaeger(t); return [[amGeraet(s, [0, GOLF * 0.72, 0]), amGeraet(s, [0.03, GOLF, 0])]]; }, kraft: (t) => (t > 1.36 && t < 2.3 ? 1 : 0) },
  ruhe: { hueft: 30, knie: 24, heb: 62, flach: false }, kamera: { az: 74, el: 7, ziel: [0, 1.08, 0.2], breite: 2.7, hoehe: 2.55, schwenk: 14 },
  phasen: [
    { id: 'ausholen', ab: 0.28, titel: 'Ausholen', text: 'Die Schultern drehen weit zurück, die Hüfte nur halb so weit. Der linke Arm bleibt lang.', last: { seitl_bauch: [0.6, 0.8], unterer_ruecken: 0.6, latissimus: [0.6, 0.3], schulter_hinten: [0.5, 0.4], trapez: 0.5, quadrizeps: [0.35, 0.6], gesaess: [0.3, 0.65], unterarme: 0.4 }, uebungen: ['kabelholzhacker', 'russian-twists', 'open-book', 'bws-strecken-rolle', 'reverse-butterfly'] },
    { id: 'huefte', ab: 1.36, titel: 'Hüfte zuerst', text: 'Die Hüfte dreht zum Ziel, während der Schläger noch oben ist. Diese Dehnung im Rumpf macht den Schlag schnell.', last: { gesaess: [0.75, 1], quadrizeps: [0.8, 0.7], adduktoren: [0.7, 0.6], beinbeuger: 0.55, waden: [0.4, 0.75], seitl_bauch: [1, 0.85], bauch_oben: 0.55, unterer_ruecken: 0.6 }, uebungen: ['hip-thrust', 'medball-rotationswurf', 'kabelrotation', 'hip-abduction', 'rdl'] },
    { id: 'treffer', ab: 1.6, titel: 'Treffmoment', text: 'Rumpf und Brust ziehen die Arme durch, die Unterarme halten die Schlagfläche gerade.', last: { seitl_bauch: [0.95, 1], brust: [0.5, 0.85], latissimus: [0.8, 0.45], unterarme: 1, trizeps: [0.45, 0.75], bauch_oben: 0.65, gesaess: [0.9, 0.7], quadrizeps: [0.85, 0.4], unterer_ruecken: 0.65, waden: [0.3, 0.7] }, uebungen: ['kabelholzhacker', 'handgelenkcurls', 'farmers-walk', 'kabel-flys', 'trizeps-pressdown'] },
    { id: 'ausschwung', ab: 1.86, titel: 'Ausschwung', text: 'Bremse den Schläger weich ab und dreh dich ganz zum Ziel. Du stehst sicher auf dem linken Bein.', last: { schulter_hinten: [0.65, 0.55], trapez: 0.55, seitl_bauch: 0.6, unterer_ruecken: 0.6, gesaess: [0.8, 0.3], quadrizeps: [0.65, 0.2], waden: [0.45, 0.35], latissimus: [0.3, 0.5] }, uebungen: ['face-pulls', 'pallof-press', 'rdl-einbeinig', 'hyperextensions', 'drehung-sitzend'] },
  ],
});
