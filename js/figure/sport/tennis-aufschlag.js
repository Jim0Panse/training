// Aufschlag beim Tennis: Ballwurf, Trophaeenstellung, Beinstoss, Schlaegerfall, Treffpunkt, Landung auf dem linken Fuss.
import { add } from '../mathe.js';
import { haltungen, bewegung, inHand, inFlacher, matrix, amGeraet, flug, BODEN as B, bei } from '../sport.js';
import { tennisschlaeger, tennisball, TENNISSCHLAEGER as R, TENNISBALL, bodenlinie } from '../geraete.js';

const T = 3.0, S = 24, LI = [0.05, B, 0.22, 0, -48], RE = [0.1, B, -0.24, 0, 82];
const f = haltungen([
  [0, { h: [0.88, 0, 0], w: 84, wende: -62, dreh: -4, kopf: [0, 56, 0], li: LI, re: RE, al: [[0.1, -0.7, 0.65], [-0.35, 0.05, 0.95], [0.7, -0.2, -0.6]], ar: [[0.2, -0.8, 0.5], [-0.35, 0.1, 0.95], [-0.3, 0.6, 0.75]] }],
  [0.25, {}],
  // Beide Arme sinken, dann hebt der linke den Ball
  [0.6, { h: [0.87, -0.05, 0], kopf: [4, 50, 0], al: [[0.15, -0.95, 0.3], [0.0, -0.8, 0.55], [0.6, 0.3, -0.7]], ar: [[0.4, -0.9, -0.15], [0.15, -0.95, 0.15], [0.05, -0.75, 0.6]] }],
  [0.8, { al: [[0.35, -0.2, 0.75], [0.12, 0.2, 0.9], [0.55, 0.0, -0.8]], ar: [[0.68, -0.72, -0.22], [0.3, -0.72, 0.35], [0.2, -0.25, 0.75]] }],
  [1.0, { h: [0.84, 0.03, 0], wende: -66, dreh: -14, kopf: [-22, 56, 0], al: [[0.5, 0.6, 0.6], [0.2, 0.9, 0.35], [0.5, -0.3, -0.8]], ar: [[0.85, -0.35, -0.45], [0.45, 0.1, -0.45], [0.35, 0.75, -0.3]] }],
  // Trophaeenstellung
  [1.35, { h: [0.76, 0.12, 0.02], w: 92, wende: -68, dreh: -18, kipp: -12, neige: -10, beuge: -6, kopf: [-30, 56, 0], li: [0.05, B, 0.22, 12, -48], re: [0.1, B, -0.18, 18, 74], al: [[0.45, 0.92, 0.2], [0.15, 0.98, 0.12], [0.4, -0.1, -0.9]], ar: [[0.94, 0.02, -0.34], [-0.05, 0.96, 0.2], [-0.5, 0.75, 0.2]] }],
  // Beinstoss, der Schlaeger faellt hinter den Ruecken
  [1.6, { h: [1.02, 0.26, 0.02], w: 92, wende: -62, dreh: -22, kipp: -6, neige: -2, beuge: -8, kopf: [-30, 48, 0], li: [0.05, 0.0, 0.24, 60, -44], re: [0.1, 0.02, -0.06, 64, 60], al: [[0.55, 0.45, 0.6], [0.0, 0.7, 0.6], [0.5, -0.1, -0.8]], ar: [[0.88, 0.36, -0.05], [0.1, 0.0, -0.98], [-0.2, -0.95, -0.15]] }],
  [1.7, { ar: [[0.62, 0.72, 0.1], [0.08, 0.62, -0.5], [-0.35, 0.0, -0.95]] }],
  // Treffpunkt
  [1.75, { h: [1.12, 0.34, 0.02], w: 86, wende: -8, dreh: 10, kipp: 4, neige: 20, beuge: 2, kopf: [-24, 14, -14], li: [0.06, 0.13, 0.26, 58, -20], re: [0.1, 0.18, -0.12, 66, 30], al: [[0.3, -0.7, 0.55], [-0.75, 0.05, 0.6], [0.6, 0.2, 0.7]], ar: [[0.32, 0.95, 0.22], [0.04, 0.97, 0.26], [-0.28, 0.92, 0.26]] }],
  [1.9, { h: [1.04, 0.42, 0.02], w: 72, wende: 14, dreh: 14, kipp: 0, neige: 6, beuge: 14, kopf: [-10, -8, 0], li: [0.08, 0.02, 0.34, 40, -6], re: [0.1, 0.26, -0.28, 74, 14], al: [[0.35, -0.8, 0.3], [-0.75, 0.1, 0.55], [0.6, 0.2, 0.7]], ar: [[0.12, 0.2, 0.96], [-0.15, -0.35, 0.95], [-0.1, -0.95, 0.35]] }],
  // Landung auf dem linken Fuss, das rechte Bein pendelt nach hinten hoch
  [2.12, { h: [0.84, 0.46, 0.0], w: 58, wende: 24, dreh: 16, neige: 0, beuge: 16, kopf: [-22, -14, 0], li: [0.08, B, 0.42, 4, 2], re: [0.12, 0.46, -0.42, 92, 10], al: [[0.65, -0.65, 0.1], [-0.2, 0.0, 0.9], [0.8, 0.3, 0.2]], ar: [[-0.35, -0.5, 0.85], [-0.75, -0.6, 0.2], [-0.75, -0.55, -0.35]] }],
  [2.35, { h: [0.82, 0.5, 0.0], w: 62, re: [0.13, 0.3, -0.05, 60, 10] }],
  [2.7, { h: [0.85, 0.52, 0], w: 74, wende: 0, dreh: 0, beuge: 6, kopf: [-8, 0, 0], li: [0.14, B, 0.42, 6, 8], re: [0.16, B, 0.52, 4, 10], al: [[0.35, -0.75, 0.45], [-0.3, 0.1, 0.95], [0.9, 0.2, 0]], ar: [[0.3, -0.8, 0.45], [-0.3, 0.1, 0.95], [-0.5, 0.75, 0.4]] }], [T, {}],
], { faust: [false, true], schraeg: [0, S] });
const schlaeger = (t) => inHand(f.pose(t), true, S), TREFF = 1.75, P = amGeraet(schlaeger(TREFF), [0, R.schlag, TENNISBALL]), LOS = 0.98, P0 = inFlacher(f.pose(LOS), false, TENNISBALL);
const ball = (t) => (t < LOS ? inFlacher(f.pose(t), false, TENNISBALL) : flug(t, [[LOS, TREFF, P0, P, 0.5]]) || add(P, [-0.5 * (t - TREFF), -2.6 * (t - TREFF), 14 * (t - TREFF)]));

f.blick((t) => (t < TREFF + 0.05 ? ball(t) : [0.2, 0.9, 6]));

export default bewegung({
  T, pose: f.pose, treff: TREFF, schnitt: true, name: 'Aufschlag', ausruestung: 'Tennisschläger und Ball',
  geraet: (m) => m.dazu(bodenlinie(1.0).versetzt([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0.44, 1], () => {})), teile: () => [tennisschlaeger(), tennisball()],
  bewegt: (t) => [matrix(schlaeger(t)), bei(ball(t), t < TREFF + 0.14 ? 1 : 0.001)],
  spur: { dauer: 0.17, bahnen: (t) => { const s = schlaeger(t); return [[amGeraet(s, [0, 0.3, 0]), amGeraet(s, [0, R.spitze, 0])]]; }, kraft: (t) => (t > 1.52 && t < 2.2 ? 1 : 0) },
  ruhe: { hueft: 24, knie: 30, heb: 78, flach: true, flachRe: false }, kamera: { az: 24, el: 6, ziel: [0, 1.4, 0.18], breite: 2.6, hoehe: 3.2 },
  phasen: [
    { id: 'wurf', ab: 0.2, titel: 'Ballwurf', text: 'Der linke Arm hebt den Ball ruhig nach oben. Das Gewicht geht auf den hinteren Fuß.', last: { schulter_vorne: [0.6, 0.1], schulter_seite: [0.3, 0.5], quadrizeps: 0.3, trapez: 0.35 }, uebungen: ['frontheben-kh', 'seitheben', 'schulterdruecken-kh'] },
    { id: 'spannung', ab: 1.05, titel: 'Spannung aufbauen', text: 'Knie beugen, Becken nach vorn, Schultern zurückdrehen: Der ganze Körper lädt sich auf wie ein Bogen.', last: { quadrizeps: 0.75, gesaess: 0.55, seitl_bauch: [0.6, 0.9], unterer_ruecken: 0.55, schulter_hinten: [0.1, 0.7], schulter_seite: [0.4, 0.6], trapez: [0.4, 0.6] }, uebungen: ['kniebeuge', 'goblet-squat', 'face-pulls', 'aussenrotation-kabel'] },
    { id: 'beinstoss', ab: 1.38, titel: 'Beinstoß', text: 'Die Beine drücken dich vom Boden hoch. Sie liefern den größten Teil der Kraft im Aufschlag.', last: { quadrizeps: 1, waden: 0.95, gesaess: 0.9, beinbeuger: 0.45, bauch_oben: 0.5, seitl_bauch: [0.7, 0.6] }, uebungen: ['kniebeuge', 'squat-jumps', 'strecksprung', 'calf-raise', 'push-press-lh'] },
    { id: 'schlag', ab: 1.6, titel: 'Schlag', text: 'Rumpf und Schulter schleudern den Arm nach oben, der Unterarm dreht den Schläger durch den Ball.', last: { brust: [0.1, 0.95], latissimus: [0.1, 1], schulter_vorne: [0.05, 0.8], trizeps: [0, 0.85], unterarme: [0.05, 0.9], bauch_oben: 0.9, bauch_unten: 0.6, seitl_bauch: [0.95, 0.7] }, uebungen: ['medball-ueberkopfwurf', 'medball-slam', 'ueberzug-kabel', 'innenrotation-kabel', 'trizeps-pressdown', 'latzug'] },
    { id: 'landung', ab: 1.98, titel: 'Landen und bremsen', text: 'Der linke Fuß fängt dich im Feld ab. Die hintere Schulter bremst den Arm.', last: { quadrizeps: [0.95, 0.2], gesaess: [0.9, 0.35], waden: [0.7, 0.1], beinbeuger: [0.5, 0.4], schulter_hinten: [0.1, 0.9], trapez: [0.2, 0.6], unterer_ruecken: 0.5 }, uebungen: ['bulgarian-split-squats', 'rdl-einbeinig', 'box-landung', 'reverse-butterfly', 'face-pulls'] },
  ],
});
