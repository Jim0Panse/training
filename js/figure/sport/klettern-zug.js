// Dynamischer Zug an der Kletterwand: lang haengen, aus Bein und Arm hochschnellen, den Griff fassen, Spannung halten.
import { add, mul } from '../mathe.js';
import { haltungen, bewegung } from '../sport.js';
import { kletterwand, klettergriff } from '../geraete.js';

const T = 3.4, ZW = 0.42, W = 8 * Math.PI / 180, N = [0, -Math.sin(W), -Math.cos(W)], wand = (x, y, a = 0.05) => add([x, y * Math.cos(W), ZW - y * Math.sin(W)], mul(N, a));
// Griffe in der Welt: links bleibt, rechts springt von R0 nach R1
const L = wand(0.24, 1.72, 0.055), R0 = wand(-0.2, 1.58, 0.055), R1 = wand(-0.26, 2.44, 0.06), FL = [0.28, 0.45], FR = [0.24, 0.24], ZL = ZW - 0.45 * Math.sin(W) - 0.27, ZR = ZW - 0.24 * Math.sin(W) - 0.27, sp = (v) => [-v[0], v[1], v[2]];
const f = haltungen([
  // Lang haengen, Becken an der Wand
  [0, { h: [0.73, -0.19, 0.02], w: 90, kopf: [-26, -6, 0], li: [FL[0], FL[1], ZL, 24, 24], re: [FR[0], FR[1], ZR, 24, 24], kl: [0.2, 0.3, 0], kr: [0.15, 0.2, 0], r: sp(R0), ra: [-1, 0, 0], v: 0 }], [0.25, {}],
  // Schwung holen: tief und weg von der Wand
  [0.75, { h: [0.67, -0.27, 0.02], w: 82, beuge: 4, kopf: [-34, -10, 0] }],
  // Hochschnellen
  [1.12, { h: [1.22, -0.07, -0.02], w: 90, dreh: 8, wende: 6, beuge: -4, kopf: [-34, -10, 0], li: [FL[0], FL[1], ZL, 52, 30], re: [FR[0], FR[1], ZR, 60, 26], r: sp(add(R0, [-0.02, 0.42, -0.1])) }],
  // Griff gefasst, die Fuesse schwingen frei
  [1.34, { h: [1.5, -0.1, -0.03], w: 94, dreh: 12, wende: 8, beuge: -8, neige: -6, li: [0.22, 0.7, ZL - 0.12, 64, 14], re: [0.18, 0.56, ZR - 0.2, 66, 12], r: sp(R1) }],
  [1.62, { h: [1.44, -0.24, -0.05], w: 72, dreh: 6, wende: 4, beuge: 10, neige: -4, kopf: [-26, -8, 0], li: [0.2, 0.6, -0.32, 66, 8], re: [0.17, 0.52, -0.46, 70, 8], kl: [0.2, 0, 0], kr: [0.2, 0, 0] }],
  // Fuesse wieder an die Wand
  [2.15, { h: [1.31, -0.13, -0.02], w: 92, dreh: 2, wende: 2, beuge: 4, neige: 0, kopf: [-20, -6, 0], li: [0.3, 1.0, ZW - 1.0 * Math.sin(W) - 0.27, 22, 40], re: [FR[0], 0.62, ZW - 0.62 * Math.sin(W) - 0.27, 22, 36], kl: [0.6, 0.2, 0], kr: [0.5, 0.1, 0] }],
  [2.7, { h: [1.34, -0.13, -0.02], w: 92 }], [T, {}],
], {
  gleitet: true, faust: [true, true], arme: (s, b) => ({ arm: { griff: L, achse: [-1, 0, 0], pol: b.v([0.9, -1, -0.5]) }, armRe: { griff: s.r, achse: [-1, 0, 0], pol: b.re.v([0.9, -1, -0.5]) } }),
});

f.blick((t) => (t < 1.7 ? R1 : [0, 2.6, ZW]));

export default bewegung({
  T, pose: f.pose, pruefe: f.pruefe, schnitt: true, name: 'Dynamischer Zug', ausruestung: 'Kletterwand',
  geraet: (m) => {
    kletterwand(m, ZW, 0.95, 3.0, 8);
    for (const p of [[0.24, 1.71, 0.075], [-0.2, 1.57, 0.07], [-0.26, 2.43, 0.085], [0.28, 0.39, 0.05], [-0.24, 0.18, 0.05], [0.3, 0.94, 0.055], [-0.24, 0.56, 0.055], [0.6, 2.2, 0.07], [-0.66, 1.1, 0.06], [0.62, 0.3, 0.06], [-0.58, 1.95, 0.05], [0.66, 1.36, 0.055], [0.12, 2.72, 0.075], [-0.7, 0.35, 0.05]]) klettergriff(m, wand(p[0], p[1], 0), p[2], N, p[2] > 0.07 ? 3 : 4);
  },
  ruhe: { hueft: 28, knie: 40, heb: 100, flach: false }, kamera: { az: -118, el: 5, ziel: [0, 1.42, 0.05], breite: 2.2, hoehe: 3.05, sonne: [-0.35, 1, -0.75] },
  phasen: [
    { id: 'haengen', ab: 0, titel: 'Lang hängen', text: 'Die Arme sind lang, die Hüfte ist nah an der Wand. So sparst du Kraft in den Fingern.', last: { unterarme: 0.85, latissimus: 0.45, bizeps: 0.35, trapez: 0.45, quadrizeps: 0.4, waden: 0.5, gesaess: 0.35, bauch_oben: 0.35 }, uebungen: ['aushaengen', 'plate-pinch', 'klimmzuege-negativ', 'farmers-walk'] },
    { id: 'schwung', ab: 0.36, titel: 'Schwung holen', text: 'Geh tief in die Knie und schau den Zielgriff an. Die Beine starten den Zug, nicht die Arme.', last: { unterarme: 0.95, quadrizeps: 0.7, gesaess: 0.6, latissimus: 0.6, bizeps: 0.45, trapez: 0.55, waden: 0.6, unterer_ruecken: 0.4 }, uebungen: ['goblet-squat', 'pistol-squat', 'step-ups', 'aushaengen'] },
    { id: 'zug', ab: 0.8, titel: 'Hochschnellen', text: 'Beine drücken, Arme ziehen, dann schießt die rechte Hand zum Griff.', last: { latissimus: [1, 0.85], bizeps: [0.95, 0.7], quadrizeps: 0.9, gesaess: 0.8, waden: 0.9, trapez: 0.75, schulter_hinten: 0.65, unterarme: [1, 0.5], bauch_oben: 0.5 }, uebungen: ['klimmzuege', 'latzug', 'rudern-eng', 'strecksprung', 'bizepscurls'] },
    { id: 'halten', ab: 1.26, titel: 'Fassen und halten', text: 'Die Finger schließen, die Füße kommen frei. Der Bauch fängt den Schwung ab.', last: { unterarme: 1, latissimus: [0.75, 1], bizeps: [0.7, 0.65], bauch_unten: 0.95, bauch_oben: 0.9, seitl_bauch: 0.8, trapez: [0.6, 0.85], schulter_hinten: 0.6, brust: 0.35 }, uebungen: ['beinheben-haengend', 'hollow-hold', 'aushaengen', 'klimmzuege-negativ', 'plate-pinch'] },
    { id: 'fuesse', ab: 1.86, titel: 'Füße setzen', text: 'Zieh die Füße zurück an die Wand und nimm das Gewicht wieder auf die Beine.', last: { bauch_unten: 0.75, unterarme: 0.8, latissimus: 0.6, bizeps: 0.45, quadrizeps: 0.55, gesaess: 0.5, waden: 0.55, adduktoren: 0.4, trapez: 0.5 }, uebungen: ['knieheben-haengend', 'cossack-squat', 'frosch-dehnung', 'step-ups'] },
  ],
});
