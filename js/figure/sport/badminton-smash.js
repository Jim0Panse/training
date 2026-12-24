// Sprung-Smash: aus der Drehung abspringen, der Schlaeger faellt hinter den Ruecken, Treffpunkt vor und ueber dem Kopf.
import { add } from '../mathe.js';
import { haltungen, bewegung, inHand, matrix, amGeraet, BODEN, WEG, rollt } from '../sport.js';
import { badmintonschlaeger, federball, FEDERBALLSCHLAEGER as R } from '../geraete.js';

const T = 2.7, SCHRAEG = 26, B = BODEN;
const bereit = {
  h: [0.83, 0, 0], w: 80, wende: -18, dreh: -6, beuge: 6, neige: 0, kopf: [-4, 20, 0],
  li: [0.2, B, 0.14, 6, 6], re: [0.22, B, -0.12, 12, 24],
  al: [[0.45, -0.7, 0.45], [-0.15, 0.35, 1]], ar: [[0.4, -0.8, 0.35], [-0.1, 0.5, 0.9], [-0.35, 0.95, 0.35]],
};
const f = haltungen([
  [0, bereit], [0.2, { h: [0.81, -0.02, 0] }],
  // Zurueckdrehen und tief gehen, der linke Arm zeigt zum Ball
  [0.62, { h: [0.72, -0.1, -0.05], w: 82, wende: -58, dreh: -16, beuge: 4, kopf: [-22, 62, 0], li: [0.1, B, 0.22, 10, -10], re: [0.2, B, -0.24, 4, 66], al: [[0.55, 0.35, 0.7], [0.2, 0.8, 0.55]], ar: [[0.9, -0.05, -0.35], [0.15, 0.95, 0.25], [-0.45, 0.85, -0.25]] }],
  // Absprung
  [0.86, { h: [1.0, -0.03, 0], w: 88, wende: -52, dreh: -20, beuge: -4, kopf: [-28, 62, 0], li: [0.1, B, 0.18, 44, 0], re: [0.16, B, -0.22, 58, 56], al: [[0.4, 0.85, 0.4], [0.2, 0.95, 0.2]], ar: [[0.95, 0.12, -0.3], [0.1, 0.9, -0.1], [-0.4, 0.7, -0.6]] }],
  // Hoechster Punkt: Bogenspannung, der Schlaeger haengt hinter dem Ruecken
  [1.1, { h: [1.3, 0.04, 0], w: 96, wende: -34, dreh: -26, beuge: -14, kopf: [-26, 48, 0], li: [0.13, 0.42, -0.12, 58, 4], re: [0.16, 0.5, -0.38, 74, 20], al: [[0.5, 0.45, 0.75], [0.1, 0.4, 0.9]], ar: [[0.85, 0.42, 0.05], [0.12, 0.25, -0.95], [-0.42, -0.75, -0.4]] }],
  [1.18, { ar: [[0.62, 0.74, 0.16], [0.1, 0.66, -0.45], [-0.38, 0.05, -0.92]] }],
  // Treffpunkt
  [1.25, { h: [1.32, 0.06, 0], w: 86, wende: 2, dreh: 12, beuge: 2, neige: 17, kopf: [-20, 0, -10], li: [0.13, 0.36, -0.02, 46, 6], re: [0.14, 0.42, -0.22, 60, 10], al: [[0.5, -0.6, 0.35], [-0.35, 0.2, 0.9]], ar: [[0.34, 0.94, 0.26], [0.06, 0.95, 0.3], [-0.3, 0.88, 0.36]] }],
  // Durchschwung nach links unten
  [1.38, { h: [1.25, 0.09, 0], w: 74, wende: 18, dreh: 20, beuge: 16, neige: 4, kopf: [-6, -14, 0], li: [0.13, 0.27, 0.0, 34, 6], re: [0.14, 0.26, 0.0, 34, 8], al: [[0.6, -0.65, -0.2], [0.1, -0.1, 0.9]], ar: [[0.15, 0.25, 0.95], [-0.2, -0.45, 0.9], [-0.2, -0.95, 0.3]] }],
  [1.55, { h: [0.98, 0.12, 0], w: 70, wende: 24, dreh: 18, beuge: 20, neige: 0, kopf: [-10, -16, 0], li: [0.16, B, 0.05, 26, 8], re: [0.16, B, 0.2, 14, 8], al: [[0.7, -0.6, -0.35], [0.2, -0.3, 0.8]], ar: [[-0.3, -0.45, 0.9], [-0.75, -0.55, 0.3], [-0.75, -0.6, -0.3]] }],
  [1.8, { h: [0.76, 0.06, 0], w: 62, wende: 14, dreh: 10, beuge: 16, kopf: [-20, -8, 0], li: [0.2, B, 0.0, 8, 10], re: [0.2, B, 0.22, 2, 10], al: [[0.7, -0.65, 0.1], [0.05, 0.1, 1]], ar: [[0.05, -0.8, 0.6], [-0.55, -0.1, 0.85], [-0.6, 0.45, 0.4]] }],
  [2.35, bereit], [T, {}],
], { faust: [false, true], schraeg: [0, SCHRAEG] });
const schlaeger = (t) => inHand(f.pose(t), true, SCHRAEG);
const TREFF = 1.25, P = amGeraet(schlaeger(TREFF), [0, R.schlag, 0.03]);
const ball = (t) => (t < TREFF ? add(P, [0.1 * (TREFF - t), 1.5 * (TREFF - t) - 0.55 * (TREFF - t) ** 2, 1.1 * (TREFF - t)]) : add(P, [-0.6 * (t - TREFF), -5.2 * (t - TREFF), 11 * (t - TREFF)]));

export default bewegung({
  T, pose: f.pose, name: 'Sprung-Smash', ausruestung: 'Badmintonschläger und Federball',
  teile: () => [badmintonschlaeger(), federball()],
  bewegt: (t) => { const s = schlaeger(t), an = t > 0.45 && t < TREFF + 0.16; return [matrix(s), an ? rollt(ball(t), [1, 0, 0], t < TREFF ? 10 : 295) : WEG]; },
  spur: { dauer: 0.16, bahnen: (t) => { const s = schlaeger(t); return [[amGeraet(s, [0, 0.33, 0]), amGeraet(s, [0, R.spitze, 0])]]; }, kraft: (t) => (t > 1.02 && t < 1.62 ? 1 : 0) },
  ruhe: { hueft: 26, knie: 36, heb: 78, flach: true, flachRe: false }, kamera: { az: 38, el: 6, ziel: [0, 1.4, 0.05], breite: 2.6, hoehe: 3.25 },
  phasen: [
    { id: 'sprung', ab: 0.2, titel: 'Absprung', text: 'Beide Beine drücken dich nach oben, das rechte etwas stärker. Aus dieser Höhe wird der Winkel steil.', last: { waden: [0.75, 1], quadrizeps: [0.8, 1], gesaess: [0.7, 0.95], beinbeuger: 0.45, unterer_ruecken: 0.4 }, uebungen: ['strecksprung', 'squat-jumps', 'bulgarian-split-squats', 'calf-raise', 'box-jumps'] },
    { id: 'rumpf', ab: 0.95, titel: 'Rumpfdrehung', text: 'Der Körper steht unter Spannung wie ein Bogen, dann reißt der Rumpf die Schulter nach vorn. Von hier kommt die Härte.', last: { seitl_bauch: [1, 0.85], bauch_oben: 0.8, bauch_unten: 0.6, brust: [0.2, 0.6], latissimus: [0.1, 0.4], schulter_vorne: [0.1, 0.4] }, uebungen: ['kabelholzhacker', 'medball-rotationswurf', 'russian-twists', 'crunches', 'kabelrotation'] },
    { id: 'schulter', ab: 1.14, titel: 'Schulter', text: 'Brust, Rücken und Schulter schleudern den Arm nach oben. Der Schläger hängt noch hinten.', last: { schulter_vorne: [0.1, 0.9], schulter_seite: [0.1, 0.6], brust: [0.2, 1], latissimus: [0.1, 0.95], trizeps: [0, 0.8], bauch_oben: 0.6, seitl_bauch: 0.5 }, uebungen: ['medball-slam', 'ueberzug-kabel', 'schulterdruecken-kh', 'latzug', 'innenrotation-kabel'] },
    { id: 'arm', ab: 1.21, titel: 'Unterarm', text: 'Der Unterarm dreht sich blitzschnell nach innen und peitscht den Schläger durch den Treffpunkt.', last: { unterarme: [0.05, 1], trizeps: [0, 0.75], latissimus: [0, 0.5], brust: [0, 0.5] }, uebungen: ['handgelenkcurls', 'plate-pinch', 'trizeps-pressdown', 'farmers-walk'] },
    { id: 'landung', ab: 1.45, titel: 'Landung', text: 'Lande weich auf beiden Füßen. Die hintere Schulter bremst den Schlagarm ab.', last: { quadrizeps: [0.7, 0.9], gesaess: [0.6, 0.8], waden: 0.65, schulter_hinten: [0, 0.6], unterer_ruecken: 0.4 }, uebungen: ['box-landung', 'drop-jumps', 'kniebeuge', 'aussenrotation-kabel', 'face-pulls'] },
  ],
});
