// Sprungwurf: Absprung vom linken Bein, das rechte Knie geht hoch, Wurf aus der Drehung.
import { add } from '../mathe.js';
import { haltungen, bewegung, inFlacher, rollt, BODEN as B, WEG } from '../sport.js';
import { fussball, HANDBALL as R } from '../geraete.js';

const T = 2.4, LOS = 1.115, FREI = 1.082; // LOS: Schluesselhaltung am Ende der Beschleunigung, FREI: der Ball verlaesst die Hand, wenn sie am schnellsten ist
const f = haltungen([
  [0, { h: [0.86, -0.85, 0], w: 76, wende: -8, kopf: [-10, 0, 0], li: [0.12, B, -1.3, 50, 4], re: [0.12, B, -0.72, 2, 4], al: [[0.3, -0.75, 0.6], [-0.4, 0.1, 0.95]], ar: [[0.35, -0.85, 0.35], [-0.2, 0.2, 1], [0.7, -0.6, 0.2]] }],
  [0.36, { h: [0.84, -0.45, 0], w: 82, wende: -22, dreh: -4, kopf: [-10, 16, 0], li: [0.12, B, -0.14, -8, 2], re: [0.12, B, -0.74, 52, 8], al: [[0.4, -0.5, 0.75], [-0.2, 0.3, 0.95]], ar: [[0.6, -0.75, -0.2], [0.5, -0.35, 0.5], [0.4, 0.3, -0.8]] }],
  [0.52, { h: [0.82, -0.2, 0], w: 82, wende: -30, dreh: -8, li: [0.12, B, -0.14, 4, 0], re: [0.15, 0.3, -0.5, 60, 12], kr: [0.2, 0, 0] }],
  // Absprung links, rechtes Knie hoch
  [0.7, { h: [1.02, 0.0, 0], w: 88, wende: -38, dreh: -12, beuge: -4, kopf: [-10, 40, 0], li: [0.1, B, -0.14, 60, 0], re: [0.24, 0.5, 0.08, 42, 30], kr: [0.5, 0.3, 0], al: [[0.45, 0.3, 0.85], [0.0, 0.35, 0.95], [0.9, 0.4, 0]], ar: [[0.88, 0.1, -0.35], [0.35, 0.65, -0.35], [0.1, 0.0, -1]] }],
  // Hoechster Punkt: weit ausgeholt
  [0.96, { h: [1.36, 0.1, 0], w: 92, wende: -48, dreh: -24, beuge: -8, kopf: [-8, 62, 0], li: [0.11, 0.33, -0.14, 64, 2], re: [0.26, 0.78, 0.02, 48, 36], kr: [0.6, 0.35, 0], al: [[0.4, 0.2, 0.9], [-0.05, 0.25, 0.97], [0.9, 0.4, 0]], ar: [[0.9, 0.3, -0.4], [0.18, 0.88, -0.42], [0.1, -0.3, -0.95]] }],
  [1.07, { wende: -26, dreh: -12, ar: [[0.8, 0.58, 0.05], [0.12, 0.6, -0.6], [0.05, -0.5, -0.85]] }],
  // Abwurf
  [LOS, { h: [1.38, 0.18, 0], w: 82, wende: 2, dreh: 14, neige: 8, beuge: 8, kopf: [-6, -4, -4], li: [0.12, 0.38, -0.2, 58, 4], re: [0.18, 0.58, 0.0, 46, 16], kr: [0.3, 0.1, 0], al: [[0.5, -0.45, 0.55], [-0.45, 0.0, 0.85], [0.8, 0.4, 0.2]], ar: [[0.45, 0.72, 0.62], [0.06, 0.8, 0.62], [0.05, 0.55, -0.85]] }],
  [1.23, { h: [1.12, 0.24, 0], w: 74, wende: 20, dreh: 20, neige: 2, beuge: 18, kopf: [-4, -20, 0], li: [0.12, 0.1, 0.12, 26, 4], re: [0.14, 0.4, -0.14, 62, 10], al: [[0.65, -0.6, 0.0], [-0.1, 0.05, 0.9], [0.8, 0.4, 0.2]], ar: [[0.05, 0.05, 1], [-0.45, -0.5, 0.8], [0.3, 0.8, 0.5]] }],
  // Landung auf dem Sprungbein
  [1.34, { h: [0.92, 0.3, 0], w: 70, wende: 22, dreh: 16, beuge: 18, kopf: [-12, -20, 0], li: [0.1, B, 0.24, 20, 4], re: [0.13, 0.3, -0.2, 70, 8], kr: [0, 0, 0], ar: [[-0.15, -0.55, 0.85], [-0.7, -0.5, 0.4], [0.5, 0.6, 0.5]] }],
  [1.56, { h: [0.76, 0.36, 0], w: 64, li: [0.1, B, 0.24, 2, 4], re: [0.13, 0.14, 0.2, 24, 8] }],
  [1.95, { h: [0.82, 0.52, 0], w: 74, wende: 6, dreh: 4, beuge: 8, kopf: [-8, -4, 0], li: [0.12, B, 0.24, 30, 4], re: [0.14, B, 0.72, 0, 6], ar: [[0.35, -0.8, 0.35], [-0.2, 0.1, 1]], al: [[0.35, -0.8, 0.35], [-0.2, 0.1, 1]] }],
  [2.3, { h: [0.87, 0.62, 0], w: 80, li: [0.14, B, 0.52, 10, 4] }], [T, {}],
]);
const inHand = (t) => inFlacher(f.pose(t), true, R), P = inHand(FREI), V = [0.6, -1.2, 21], ball = (t) => (t <= FREI ? inHand(t) : add(P, V.map((v) => v * (t - FREI))));

f.blick(() => [0.1, 1.3, 5]);

export default bewegung({
  T, pose: f.pose, treff: FREI, schnitt: true, name: 'Sprungwurf', ausruestung: 'Handball',
  teile: () => [fussball(R)], bewegt: (t) => [t < FREI + 0.16 ? rollt(ball(t), [1, 0, 0], 1200 * Math.max(0, t - FREI)) : WEG],
  spur: { dauer: 0.18, bahnen: (t) => { const b = ball(t); return [[add(b, [0, 0.06, 0]), add(b, [0, -0.06, 0])]]; }, kraft: (t) => (t > 0.98 && t < LOS + 0.16 ? 1 : 0) },
  ruhe: { hueft: 24, knie: 32, heb: 80 }, kamera: { az: 60, el: 5, ziel: [0, 1.28, 0.02], breite: 2.7, hoehe: 2.95 },
  phasen: [
    { id: 'anlauf', ab: 0, titel: 'Anlauf', text: 'Der letzte Schritt setzt links auf und stemmt. Der Ball wandert dabei schon nach hinten.', last: { quadrizeps: [0.9, 0.5], gesaess: [0.8, 0.6], waden: [0.5, 0.75], beinbeuger: 0.5, schulter_hinten: [0, 0.4], unterarme: [0, 0.4] }, uebungen: ['bulgarian-split-squats', 'step-ups', 'sprunglauf', 'ausfallschritte-gehend'] },
    { id: 'absprung', ab: 0.52, titel: 'Absprung', text: 'Das linke Bein drückt dich hoch, das rechte Knie reißt nach oben und zur Seite.', last: { quadrizeps: [1, 0.45], waden: [1, 0.1], gesaess: [1, 0.35], beinbeuger: [0.5, 0.2], bauch_unten: [0.3, 0.75], adduktoren: 0.3, schulter_seite: [0.4, 0.6] }, uebungen: ['step-up-jumps', 'box-jumps-einbeinig', 'weitsprung-einbeinig', 'hopserlauf', 'calf-raise'] },
    { id: 'ausholen', ab: 0.8, titel: 'Ausholen', text: 'In der Luft drehst du dich auf. Die Schulter liegt weit zurück, der Bauch hält die Spannung.', last: { seitl_bauch: [0.9, 0.8], bauch_oben: 0.7, unterer_ruecken: 0.5, schulter_hinten: [0, 0.8], schulter_seite: [0.3, 0.8], trapez: [0.2, 0.7], unterarme: [0, 0.6] }, uebungen: ['aussenrotation-kabel', 'face-pulls', 'reverse-butterfly', 'russian-twists', 'pallof-press'] },
    { id: 'wurf', ab: 0.99, titel: 'Wurf', text: 'Hüfte und Rumpf drehen vor, dann folgen Schulter, Ellbogen und Handgelenk wie eine Peitsche.', last: { brust: [0.1, 1], latissimus: [0.1, 0.9], schulter_vorne: [0, 0.85], trizeps: [0, 0.9], unterarme: [0, 0.95], seitl_bauch: [1, 0.75], bauch_oben: 0.9, bauch_unten: 0.55 }, uebungen: ['medball-rotationswurf', 'medball-ueberkopfwurf', 'kabelholzhacker', 'ueberzug-kabel', 'innenrotation-kabel'] },
    { id: 'landung', ab: 1.26, titel: 'Landung', text: 'Du landest auf dem Sprungbein. Knie und Hüfte fangen dich ab, die hintere Schulter bremst den Arm.', last: { quadrizeps: [1, 0.2], gesaess: [0.95, 0.3], waden: [0.8, 0.1], beinbeuger: [0.55, 0.3], schulter_hinten: [0, 0.85], unterer_ruecken: 0.45 }, uebungen: ['box-landung', 'pistol-squat', 'rdl-einbeinig', 'copenhagen-plank', 'reverse-butterfly'] },
  ],
});
