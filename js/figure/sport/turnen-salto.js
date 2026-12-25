// Rueckwaertssalto gehockt: ausholen, abspringen, eng machen, oeffnen, landen. rolle dreht den ganzen Koerper um die Huefte.
import { add, mul } from '../mathe.js';
import { haltungen, bewegung, BODEN as B } from '../sport.js';
import { matte, MATTE } from '../geraete.js';

const T = 2.9, beide = (x, y, z, w, a = 5) => ({ li: [x, y, z, w, a], re: [x, y, z, w, a] }), arme = (o, u, h) => ({ al: [o, u, h || [1, 0.1, 0]], ar: [o, u, h || [1, 0.1, 0]] });
/** Fuesse im Verhaeltnis zur Huefte h: unten und vor ihr */
const luft = (h, x, runter, vor, w) => ({ h, ...beide(x, h[0] - runter, h[1] + vor, w) });
const f = haltungen([
  [0, { h: [0.92, 0.06, 0], w: 90, kopf: [0, 0, 0], ...beide(0.1, B, 0.02, 0), ...arme([0.25, 0.95, 0.25], [0.05, 1, 0.1]) }], [0.25, {}],
  // Ausholen: setzen, die Arme schwingen vorn herunter und nach hinten
  [0.42, arme([0.25, 0.15, 0.97], [0.05, 0.3, 0.95])], [0.54, arme([0.28, -0.88, 0.35], [0.22, -0.85, 0.5])],
  [0.66, { h: [0.69, -0.2, 0], w: 60, beuge: 4, kopf: [-22, 0, 0], ...arme([0.34, -0.48, -0.8], [0.3, -0.7, -0.64]) }], [0.72, {}],
  // Absprung, die Arme reissen vorn hoch
  [0.82, { ...beide(0.1, B, 0.02, 6), ...arme([0.26, -0.9, 0.3], [0.18, -0.86, 0.48]) }], [0.89, { ...beide(0.1, B, 0.02, 26), ...arme([0.24, 0.1, 0.97], [0.05, 0.22, 0.97]) }],
  [0.96, { h: [1.03, -0.02, 0], w: 95, beuge: -8, kopf: [-8, 0, 0], ...beide(0.1, B, 0.02, 58), ...arme([0.22, 0.95, 0.35], [0.0, 1, 0.15]) }],
  [1.1, { ...luft([1.32, -0.06, 0], 0.08, 0.92, 0.0, 66), rolle: 16, w: 92, beuge: -2, kopf: [0, 0, 0] }],
  // Hocken: die Knie zur Brust, die Haende an die Schienbeine
  [1.23, { ...luft([1.58, -0.12, 0], 0.09, 0.3, 0.12, 66), rolle: 96, w: 74, beuge: 32, kopf: [18, 0, 0], ...arme([0.3, -0.42, 0.85], [-0.15, -0.7, 0.65]) }],
  [1.38, { ...luft([1.62, -0.2, 0], 0.09, 0.27, 0.11, 62), rolle: 212, w: 74, beuge: 36 }],
  // Oeffnen, den Boden suchen
  [1.54, { ...luft([1.4, -0.3, 0], 0.1, 0.78, 0.2, 40), rolle: 318, w: 82, beuge: 10, kopf: [-6, 0, 0], ...arme([0.35, -0.2, 0.95], [0.05, 0.0, 1]) }],
  [1.69, { h: [0.94, -0.4, 0], w: 72, rolle: 360, beuge: 4, kopf: [-14, 0, 0], ...beide(0.12, B, -0.32, 16), ...arme([0.35, 0.1, 0.95], [0.05, 0.15, 1]) }],
  // Landung
  [1.91, { h: [0.66, -0.52, 0], w: 58, beuge: 8, kopf: [-26, 0, 0], ...beide(0.14, B, -0.32, 0), ...arme([0.4, 0.05, 0.95], [0.05, 0.1, 1]) }], [2.0, {}],
  [2.5, { h: [0.91, -0.3, 0], w: 91, beuge: -2, kopf: [-4, 0, 0], ...arme([0.35, 0.92, 0.25], [0.15, 1, 0.1]) }], [T, {}],
], { unten: () => [MATTE, MATTE] });
const fuss = (t) => { const p = f.pose(t), l = (g, m) => [0.0, 0.16].map((z) => { const v = add(add(g.o, mul(g.Z, z)), mul(g.Y, -0.03)); return [m * v[0], v[1], v[2]]; }); return [l(p.fuss, 1), l(p.re.fuss, -1)]; };

export default bewegung({
  T, pose: f.pose, schnitt: true, name: 'Rückwärtssalto', ausruestung: 'Turnmatte', geraet: (m) => matte(m, -1.05, 0.62, 0.62),
  spur: { dauer: 0.3, bahnen: fuss, kraft: (t) => (t > 0.98 && t < 1.8 ? 0.85 : 0) },
  ruhe: { hueft: 40, knie: 50, heb: 90 }, kamera: { az: 14, el: 5, ziel: [0, 1.28, -0.16], breite: 2.6, hoehe: 2.95 },
  phasen: [
    { id: 'ausholen', ab: 0.25, titel: 'Schwung holen', text: 'Setz dich kurz nach hinten, die Arme schwingen zurück. So lädst du Beine und Hüfte auf.', last: { quadrizeps: 0.8, gesaess: 0.8, beinbeuger: 0.55, waden: 0.35, unterer_ruecken: 0.6, schulter_hinten: 0.5, trizeps: 0.3 }, uebungen: ['kniebeuge', 'box-jumps', 'kettlebell-swings', 'rdl'] },
    { id: 'absprung', ab: 0.72, titel: 'Absprung', text: 'Spring gerade nach oben, nicht nach hinten. Beine und Arme strecken sich gemeinsam.', last: { quadrizeps: 1, gesaess: 1, waden: 1, beinbeuger: 0.5, schulter_vorne: 0.85, schulter_seite: 0.55, trapez: 0.65, unterer_ruecken: 0.65, bauch_oben: 0.4 }, uebungen: ['strecksprung', 'box-jumps', 'hexbar-jumps', 'squat-jumps', 'push-press-lh'] },
    { id: 'hocke', ab: 1.08, titel: 'Eng machen', text: 'Der Bauch zieht die Knie zur Brust. Je kleiner du dich machst, desto schneller drehst du.', last: { bauch_unten: 1, bauch_oben: 1, seitl_bauch: 0.6, quadrizeps: 0.45, bizeps: 0.5, latissimus: 0.5, unterarme: 0.35 }, uebungen: ['hocksprung', 'knieheben-haengend', 'beinheben-haengend', 'hollow-hold', 'reverse-crunches'] },
    { id: 'oeffnen', ab: 1.44, titel: 'Öffnen', text: 'Streck dich, sobald du den Boden siehst. Das bremst die Drehung.', last: { gesaess: 0.7, quadrizeps: 0.6, unterer_ruecken: 0.7, bauch_oben: 0.55, bauch_unten: 0.55, beinbeuger: 0.45, schulter_vorne: 0.4, waden: 0.35 }, uebungen: ['superman', 'hyperextensions', 'hip-thrust', 'plank'] },
    { id: 'landung', ab: 1.67, titel: 'Landung', text: 'Lande auf den ganzen Füßen und feder tief ab. Beine und Rücken fangen ein Vielfaches deines Gewichts ab.', last: { quadrizeps: 1, gesaess: 0.95, waden: 0.8, beinbeuger: 0.6, unterer_ruecken: 0.75, bauch_oben: 0.45, adduktoren: 0.4 }, uebungen: ['box-landung', 'drop-jumps', 'frontkniebeuge', 'wandsitz'] },
  ],
});
