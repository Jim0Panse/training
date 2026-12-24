// Vorhand-Topspin: tief ausholen, aus Bein und Huefte nach oben und vorn durchziehen.
import { add } from '../mathe.js';
import { haltungen, bewegung, inHand, matrix, amGeraet, flug, BODEN as B, bei } from '../sport.js';
import { tischtennisschlaeger, tischtennistisch, kleinerBall, TTSCHLAEGER as R, TTBALL, TISCH } from '../geraete.js';

const T = 1.7, S = 46, Z = 0.52;
const bereit = { h: [0.74, -0.14, 0], w: 62, wende: 0, dreh: 0, beuge: 10, kopf: [-22, 0, 0], li: [0.27, B, 0.12, 8, 14], re: [0.29, B, -0.12, 12, 26], al: [[0.4, -0.75, 0.5], [-0.2, 0.15, 1], [0.9, 0.3, 0]], ar: [[0.42, -0.78, 0.42], [-0.12, 0.42, 0.9], [-0.2, 0.75, 0.6]] };
const f = haltungen([
  [0, bereit], [0.15, {}],
  [0.55, { h: [0.67, -0.17, -0.1], w: 60, wende: -36, dreh: -26, beuge: 12, kopf: [-22, 44, 0], li: [0.27, B, 0.12, 16, 6], re: [0.29, B, -0.12, 4, 40], al: [[0.45, -0.5, 0.75], [-0.35, 0.3, 0.9], [0.8, 0.4, 0]], ar: [[0.55, -0.82, -0.32], [0.55, -0.62, 0.35], [0.6, -0.35, 0.65]] }],
  // Beine und Huefte schieben schon, der Schlaeger wartet noch unten
  [0.655, { h: [0.7, -0.12, -0.05], wende: -22, dreh: -20, re: [0.29, B, -0.12, 14, 36], ar: [[0.58, -0.8, -0.12], [0.66, -0.55, 0.42], [0.64, -0.22, 0.66]] }],
  [0.75, { h: [0.76, -0.06, 0], w: 66, wende: 0, dreh: 4, beuge: 8, kopf: [-18, 4, 0], re: [0.29, B, -0.12, 26, 30], al: [[0.55, -0.6, 0.4], [-0.5, 0.35, 0.75], [0.7, 0.4, 0.3]], ar: [[0.55, -0.62, 0.55], [0.9, 0.05, 0.5], [0.72, 0.52, 0.5]] }],
  [0.94, { h: [0.8, -0.01, 0.07], w: 70, wende: 24, dreh: 20, beuge: 6, kopf: [-14, -26, 0], li: [0.27, B, 0.12, 4, 14], re: [0.29, B, -0.12, 44, 22], al: [[0.7, -0.65, 0.1], [-0.4, 0.35, 0.75], [0.7, 0.4, 0.3]], ar: [[0.12, 0.18, 0.95], [-0.62, 0.72, 0.4], [-0.75, 0.75, -0.1]] }],
  [1.02, {}], [1.48, bereit], [T, {}],
], { faust: [false, true], schraeg: [0, S] });
const schlaeger = (t) => inHand(f.pose(t), true, S), TREFF = 0.75, P = amGeraet(schlaeger(TREFF), [0, R.schlag, TTBALL + 0.006]), AUF = [P[0] * 0.8 - 0.05, TISCH + TTBALL, Z + 0.42], NETZ = Z + 1.37;
const ball = (t) => flug(t, [[0.2, 0.5, [0.1, TISCH + 0.3, NETZ + 0.2], AUF, 0.08], [0.5, TREFF, AUF, P, 0.1], [TREFF, 1.0, P, [0.25, TISCH + TTBALL, NETZ + 0.4], 0.18]]);

f.blick((t) => ball(Math.max(0.2, Math.min(t, 0.99))) || [0.2, TISCH, NETZ]);

export default bewegung({
  T, pose: f.pose, treff: TREFF, tempo: 0.9, name: 'Vorhand-Topspin', ausruestung: 'Tischtennisschläger, Ball und Tisch',
  geraet: (m) => tischtennistisch(m, Z), teile: () => [tischtennisschlaeger(), kleinerBall(TTBALL)],
  bewegt: (t) => { const b = ball(t); return [matrix(schlaeger(t)), b ? bei(b) : bei([0, -1, 0], 0.001)]; },
  spur: { dauer: 0.2, bahnen: (t) => { const s = schlaeger(t); return [[amGeraet(s, [0, 0.06, 0]), amGeraet(s, [0, R.spitze, 0])]]; }, kraft: (t) => (t > 0.56 && t < 1.12 ? 1 : 0) },
  ruhe: { hueft: 34, knie: 40, heb: 52, flach: true, flachRe: false }, kamera: { az: 150, el: 11, ziel: [0, 0.92, 0.32], breite: 2.5, hoehe: 2.1 },
  phasen: [
    { id: 'ausholen', ab: 0.1, titel: 'Ausholen', text: 'Dreh Hüfte und Schultern zurück und geh tief ins rechte Bein. Der Schläger sinkt unter den Ball.', last: { quadrizeps: [0.55, 0.9], gesaess: [0.4, 0.8], waden: [0.35, 0.5], seitl_bauch: [0.45, 0.75], unterer_ruecken: 0.5, schulter_hinten: [0.05, 0.4] }, uebungen: ['goblet-squat', 'ausfallschritte-seitlich', 'cossack-squat', 'bulgarian-split-squats'] },
    { id: 'huefte', ab: 0.55, titel: 'Bein und Hüfte', text: 'Das rechte Bein stößt sich ab, die Hüfte dreht vor. Daraus kommt das Tempo.', last: { gesaess: [0.4, 1], quadrizeps: [0.5, 0.85], adduktoren: [0.6, 0.7], waden: [0.3, 0.85], seitl_bauch: [1, 0.8], bauch_oben: 0.4 }, uebungen: ['kabelholzhacker', 'medball-rotationswurf', 'kabelrotation', 'skatersprung', 'hip-thrust'] },
    { id: 'zug', ab: 0.7, titel: 'Armzug', text: 'Der Unterarm zieht nach oben und vorn über den Ball. So entsteht der Drall.', last: { schulter_vorne: [0.05, 0.9], brust: [0.05, 0.75], bizeps: [0.05, 0.8], unterarme: [0.1, 1], seitl_bauch: [0.7, 0.5], bauch_oben: 0.35 }, uebungen: ['bizepscurls', 'hammercurls', 'kabel-flys-unten-oben', 'frontheben-kh', 'handgelenkcurls'] },
    { id: 'zurueck', ab: 1.02, titel: 'Zurück in Stellung', text: 'Beide Beine federn dich sofort wieder in die Mitte, bereit für den nächsten Ball.', last: { quadrizeps: 0.7, gesaess: 0.5, waden: 0.65, adduktoren: 0.4, schulter_hinten: [0.05, 0.5], unterer_ruecken: 0.4 }, uebungen: ['liniensprung-seitlich', 'split-step-antritt', 'pogo-jumps', 'wandsitz'] },
  ],
});
