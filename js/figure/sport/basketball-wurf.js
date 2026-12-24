// Sprungwurf: aus den Knien, der Ball geht ueber die Stirn, das rechte Handgelenk klappt nach.
import { add, sub } from '../mathe.js';
import { haltungen, bewegung, arm, amBall, mischArm, flug, rollt, BODEN as B, WEG } from '../sport.js';
import { basketball, BASKETBALL as R } from '../geraete.js';

const T = 2.5, LOS = 1.12;
// b: Ball, rn/rf: rechte Hand (Richtung zum Ball, Finger), ln/lf: linke, v: 1 = Haende am Ball
const f = haltungen([
  [0, { h: [0.84, -0.04, 0], w: 74, beuge: 4, kopf: [-8, 0, 0], li: [0.16, B, -0.04, 4, 4], re: [0.16, B, 0.06, 4, 4], b: [-0.03, 1.1, 0.35], rn: [0.85, 0.5, 0.1], rf: [0.25, -0.05, 1], ln: [-0.95, 0.1, 0.2], lf: [0, 0.0, 1], rp: [-0.45, -1, -0.4], lp: [0.8, -1, -0.3], v: 1 }],
  [0.2, {}],
  [0.62, { h: [0.7, -0.13, 0], w: 66, beuge: 8, kopf: [-20, 0, 0], li: [0.16, B, -0.04, 10, 4], re: [0.16, B, 0.06, 10, 4], b: [-0.04, 1.03, 0.29], rn: [0.85, 0.5, 0.1], rf: [0.25, -0.05, 1], ln: [-0.95, 0.1, 0.2], lf: [0, 0.0, 1], rp: [-0.45, -1, -0.4], lp: [0.8, -1, -0.3] }],
  [0.71, { rn: [0.75, 0.2, 0.6], rf: [0, 1, 0.3] }], // die rechte Hand wandert von der Seite unter den Ball
  [0.8, { h: [0.83, -0.05, 0], w: 78, b: [-0.09, 1.4, 0.35], rn: [0.12, 0.72, 0.7], rf: [0.05, 0.8, -0.6], ln: [-1, 0.05, 0.1], lf: [0, 0.9, 0.6], rp: [-0.35, -1, 0.3], lp: [0.85, -0.9, 0.1] }],
  // Ball ueber der Stirn, beide Beine strecken
  [0.95, { h: [1.0, 0.02, 0], w: 88, beuge: -2, kopf: [-20, 0, 0], li: [0.16, B, -0.04, 56, 4], re: [0.16, B, 0.06, 56, 4], b: [-0.13, 1.78, 0.27], rn: [0.1, 0.8, 0.62], rf: [0.05, 0.55, -0.85], ln: [-1, 0.1, -0.1], lf: [0, 1, 0.1], rp: [-0.35, -0.4, 1], lp: [0.9, -0.5, 0.5] }],
  [1.0, { li: [0.155, 0.04, -0.05, 60, 4], re: [0.155, 0.04, 0.04, 60, 4], b: [-0.14, 1.86, 0.26] }],
  [LOS, { h: [1.17, 0.03, 0], w: 90, kopf: [-22, 0, 0], li: [0.15, 0.17, -0.06, 58, 4], re: [0.15, 0.17, 0.02, 58, 4], b: [-0.16, 2.24, 0.41], rn: [0.0, 0.62, 0.8], rf: [0, 1, 0.1], ln: [-1, -0.1, 0.1], lf: [0, 1, 0.2], v: 1, al: [[0.32, 0.85, 0.55], [0.05, 0.95, 0.3], [1, 0, 0]], ar: [[0.12, 0.88, 0.5], [0.0, 0.95, 0.35], [0, 0.35, -1]] }],
  [1.22, { h: [1.19, 0.03, 0], v: 0, b: [-0.16, 2.62, 0.95], ar: [[0.1, 0.88, 0.5], [-0.02, 0.93, 0.4], [0, 1, -0.2]] }],
  [1.5, { h: [0.88, 0.02, 0], w: 82, li: [0.16, B, -0.06, 26, 4], re: [0.16, B, 0.02, 26, 4], ar: [[0.12, 0.72, 0.65], [-0.02, 0.85, 0.5], [0, 1, 0]], al: [[0.36, 0.55, 0.7], [0.05, 0.8, 0.55], [1, 0, 0]] }],
  [1.72, { h: [0.78, -0.06, 0], w: 72, kopf: [-20, 0, 0], beuge: 4, li: [0.16, B, -0.06, 4, 4], re: [0.16, B, 0.02, 4, 4] }],
  [2.2, { h: [0.86, -0.02, 0], w: 80, kopf: [-10, 0, 0], al: [[0.3, -0.85, 0.35], [-0.1, 0.0, 1], [1, 0.2, 0]], ar: [[0.3, -0.85, 0.35], [-0.1, 0.0, 1], [1, 0.2, 0]] }], [T, {}],
], {
  mit: ['b'],
  arme: (s, b, t) => ({ arm: mischArm(arm(b, s.al), amBall(s.b, R, s.ln, s.lf, s.lp), s.v), armRe: mischArm(arm(b.re, s.ar), amBall(s.b, R, s.rn, s.rf, s.rp, true), s.v) }),
});
const P = f.bei(LOS).b, ball = (t) => (t < LOS ? f.bei(t).b : flug(t, [[LOS, LOS + 0.62, P, [-0.1, 3.0, 4.6], 0.7]]));

f.blick(() => [-0.1, 3.05, 4.4]); // die ganze Zeit am Ring

export default bewegung({
  T, pose: f.pose, treff: LOS, pruefe: (t) => (t < LOS ? f.pruefe(t) : 0), schnitt: true, name: 'Sprungwurf', ausruestung: 'Basketball',
  teile: () => [basketball()], bewegt: (t) => { const b = ball(t); return [b ? rollt(b, [1, 0, 0], t < LOS ? 0 : -500 * (t - LOS)) : WEG]; },
  spur: { dauer: 0.24, bahnen: (t) => { const b = ball(Math.max(LOS, t)) || [0, -1, 0]; return [[add(b, [0, 0.07, 0]), sub(b, [0, 0.07, 0])]]; }, kraft: (t) => (t > LOS && t < LOS + 0.6 ? 0.8 : 0) },
  ruhe: { hueft: 26, knie: 34, heb: 88 }, kamera: { az: 38, el: 5, ziel: [0, 1.36, 0.1], breite: 2.4, hoehe: 3.1 },
  phasen: [
    { id: 'tief', ab: 0.1, titel: 'In die Knie', text: 'Geh leicht in die Hocke und lade Beine und Hüfte auf. Der Ball bleibt nah am Körper.', last: { quadrizeps: 0.85, gesaess: 0.75, waden: 0.45, beinbeuger: 0.4, unterer_ruecken: 0.5, bizeps: 0.3 }, uebungen: ['kniebeuge', 'goblet-squat', 'box-kniebeuge', 'beinpresse'] },
    { id: 'absprung', ab: 0.64, titel: 'Absprung', text: 'Die Beine strecken sich, der Ball steigt mit. Die Kraft für die Weite kommt von unten.', last: { quadrizeps: 1, waden: 1, gesaess: 0.85, beinbeuger: 0.4, schulter_vorne: 0.6, bauch_oben: 0.4, bizeps: 0.35 }, uebungen: ['strecksprung', 'squat-jumps', 'box-jumps', 'calf-raise', 'push-press-lh'] },
    { id: 'wurf', ab: 0.95, titel: 'Abwurf', text: 'Im höchsten Punkt streckt der rechte Arm nach oben. Das Handgelenk klappt nach und gibt dem Ball Drall.', last: { trizeps: [0.35, 1], schulter_vorne: [0.6, 0.95], schulter_seite: [0.4, 0.6], unterarme: [0.25, 0.95], trapez: 0.5, bauch_oben: 0.55, brust: [0.15, 0.35] }, uebungen: ['schulterdruecken-kh', 'trizeps-pressdown', 'overhead-trizeps', 'handgelenkcurls', 'landmine-press'] },
    { id: 'landung', ab: 1.36, titel: 'Landung', text: 'Lande weich auf beiden Füßen und geh in die Knie. Die Hand bleibt noch kurz oben.', last: { quadrizeps: 0.95, gesaess: 0.75, waden: 0.7, beinbeuger: 0.4, unterer_ruecken: 0.35 }, uebungen: ['box-landung', 'drop-jumps', 'wandsitz', 'bulgarian-split-squats'] },
  ],
});
