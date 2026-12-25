// Vollspannschuss: letzter Anlaufschritt, Standbein neben den Ball, das Schussbein schwingt aus der Huefte durch.
import { add } from '../mathe.js';
import { haltungen, bewegung, BODEN as B, rollt, WEG } from '../sport.js';
import { fussball, FUSSBALL } from '../geraete.js';

const T = 2.5, BALL = [-0.13, FUSSBALL, 0.5];
const f = haltungen([
  [0, { h: [0.86, -0.95, 0.34], w: 78, wende: -4, kopf: [16, 0, 0], li: [0.45, B, -1.3, 40, 0], re: [-0.22, B, -0.8, 0, 0], al: [[0.3, -0.9, 0.35], [0.05, -0.1, 1]], ar: [[0.3, -0.9, -0.45], [0.05, -0.4, 0.9]] }],
  [0.3, { h: [0.88, -0.6, 0.24], w: 80, wende: -10, dreh: 6, kopf: [20, 6, 0], li: [0.3, 0.16, -0.6, 34, 0], re: [-0.2, B, -0.8, 34, 0], al: [[0.7, -0.6, 0.2], [0.3, 0.0, 0.9]], ar: [[0.35, -0.85, 0.3], [-0.1, 0.0, 1]] }],
  // Standbein neben dem Ball, das Schussbein ist weit hinten
  [0.62, { h: [0.84, 0.02, 0.1], w: 92, wende: -34, dreh: 26, neige: 0, kipp: 6, beuge: -4, kopf: [30, 12, 0], li: [0.13, B, 0.26, -8, -2], re: [0.17, 0.5, -0.66, 104, 6], al: [[0.92, 0.15, 0.25], [0.6, 0.35, 0.7]], ar: [[0.55, -0.75, -0.45], [0.35, -0.6, 0.55]] }],
  // Die Huefte dreht vor, der Oberschenkel kommt nach vorn, der Unterschenkel haengt noch zurueck
  [0.71, { li: [0.13, B, 0.26, 0, -2], h: [0.81, 0.13, 0.09], wende: -14, dreh: 14, re: [0.18, 0.5, -0.46, 104, 6], kopf: [32, 6, 0] }],
  [0.762, { h: [0.82, 0.18, 0.085], wende: 0, dreh: 2, re: [0.15, 0.3, -0.16, 84, 4] }],
  // Treffpunkt: der Spann ist gestreckt
  [0.8, { h: [0.85, 0.22, 0.08], w: 82, wende: 8, dreh: -12, kipp: 8, beuge: 12, kopf: [30, 0, 0], li: [0.13, B, 0.26, 4, -2], re: [0.08, 0.09, 0.27, 58, 2], kr: [0.1, 0.2, 0], al: [[0.7, -0.15, 0.7], [-0.1, 0.1, 1]], ar: [[0.6, -0.55, -0.6], [0.45, -0.55, 0.3]] }],
  [0.845, { h: [0.87, 0.24, 0.08], wende: 13, dreh: -16, re: [0.05, 0.15, 0.7, 40, 1], kr: [0.05, 0.9, 0] }],
  // Durchschwung
  [0.98, { h: [0.94, 0.3, 0.07], w: 78, wende: 24, dreh: -26, kipp: 6, beuge: 22, kopf: [16, 0, 0], li: [0.13, B, 0.26, 40, -2], re: [0.02, 0.76, 1.1, 14, 0], kr: [0, 2.5, 0], al: [[0.35, -0.35, 0.9], [-0.55, 0.1, 0.8]], ar: [[0.75, -0.4, -0.55], [0.6, -0.4, 0.1]] }],
  [1.14, { h: [0.93, 0.34, 0.06], wende: 26, li: [0.13, B, 0.26, 44, -2], re: [0.0, 0.8, 1.06, 6, 0], kr: [0, 2.5, 0], beuge: 20 }],
  [1.6, { h: [0.84, 0.55, 0.02], w: 72, wende: 8, dreh: -4, kipp: 0, beuge: 10, kopf: [-4, 0, 0], li: [0.14, B, 0.26, 52, 2], re: [0.12, B, 0.86, 0, 6], kr: [0, 0, 0], al: [[0.45, -0.75, 0.35], [-0.1, 0.0, 1]], ar: [[0.4, -0.85, -0.25], [0.0, -0.1, 1]] }],
  [2.1, { h: [0.88, 0.76, 0], w: 82, wende: 0, dreh: 0, beuge: 2, kopf: [0, 0, 0], li: [0.14, B, 0.76, 0, 8], re: [0.14, B, 0.8, 0, 8], al: [[0.3, -0.9, 0.15], [0.0, -0.4, 0.9]], ar: [[0.3, -0.9, 0.15], [0.0, -0.4, 0.9]] }], [T, {}],
]);
const TREFF = 0.8, weg = (t) => Math.max(0, t - TREFF), ball = (t) => add(BALL, [0.3 * weg(t), 5.2 * weg(t), 17 * weg(t)]);
const spann = (t) => { const p = f.pose(t).re, g = p.fuss, q = (y, z) => { const v = add(g.o, [0, 1, 2].map((i) => g.X[i] * 0 + g.Y[i] * (y - g.j[1]) + g.Z[i] * (z - g.j[2]))); return [-v[0], v[1], v[2]]; }; return [q(0.09, 0.0), q(0.02, 0.2)]; };

f.blick((t) => (t < TREFF + 0.1 ? BALL : [0.2, 0.9, 5])); // der Blick bleibt auf dem Ball, bis er weg ist

export default bewegung({
  T, pose: f.pose, treff: TREFF, tritt: true, schnitt: true, name: 'Vollspannschuss', ausruestung: 'Fußball',
  teile: () => [fussball()], bewegt: (t) => [t < TREFF + 0.12 ? rollt(ball(t), [1, 0, 0.2], 1400 * weg(t)) : WEG],
  spur: { dauer: 0.2, bahnen: (t) => [spann(t)], kraft: (t) => (t > 0.6 && t < 1.2 ? 1 : 0) },
  ruhe: { hueft: 14, knie: 34, heb: 42 }, kamera: { az: 158, el: 7, ziel: [0, 0.96, 0.06], breite: 2.7, hoehe: 2.2 },
  phasen: [
    { id: 'anlauf', ab: 0, titel: 'Anlauf', text: 'Der letzte Schritt ist lang. Er dreht die Hüfte zurück und gibt dem Bein Weg zum Ausholen.', last: { waden: [0.4, 0.85], quadrizeps: [0.4, 0.75], gesaess: [0.4, 0.8], beinbeuger: 0.45, seitl_bauch: 0.3 }, uebungen: ['sprintintervalle', 'sprunglauf', 'step-ups', 'calf-raise'] },
    { id: 'standbein', ab: 0.45, titel: 'Standbein', text: 'Der linke Fuß steht neben dem Ball und zeigt zum Ziel. Das Standbein fängt dein ganzes Gewicht ab.', last: { quadrizeps: [1, 0.35], gesaess: [0.95, 0.4], beinbeuger: [0.55, 0.8], waden: [0.6, 0.1], adduktoren: [0.5, 0.35], unterer_ruecken: 0.6, seitl_bauch: 0.5 }, uebungen: ['bulgarian-split-squats', 'ausfallschritte-gehend', 'pistol-squat', 'rdl-einbeinig', 'box-landung'] },
    { id: 'schuss', ab: 0.68, titel: 'Schuss', text: 'Hüfte und Bauch reißen das Bein nach vorn, der Oberschenkel streckt das Knie durch den Ball.', last: { quadrizeps: [0.7, 1], adduktoren: [0.4, 0.95], bauch_unten: 0.95, bauch_oben: 0.6, seitl_bauch: [0.9, 0.6], gesaess: [0.75, 0.1], waden: [0.45, 0.4] }, uebungen: ['leg-extension', 'hip-adduction', 'copenhagen-plank', 'knieheben-haengend', 'kabelholzhacker'] },
    { id: 'durchschwung', ab: 0.9, titel: 'Durchschwung', text: 'Das Bein schwingt nach oben aus. Die Rückseite des Oberschenkels bremst, hier passieren viele Zerrungen.', last: { beinbeuger: [0.4, 1], gesaess: [0.6, 0.75], waden: [0.75, 0.2], bauch_oben: 0.5, bauch_unten: 0.55, quadrizeps: [0.5, 0.25] }, uebungen: ['nordic-curls', 'rdl', 'leg-curl', 'rdl-einbeinig', 'leg-swings'] },
    { id: 'auslaufen', ab: 1.32, titel: 'Auslaufen', text: 'Der rechte Fuß setzt vorn auf, du läufst locker weiter.', last: { quadrizeps: [0.3, 0.6], gesaess: [0.3, 0.5], waden: [0.45, 0.4] }, uebungen: ['laufen', 'step-ups', 'ausfallschritte'] },
  ],
});
