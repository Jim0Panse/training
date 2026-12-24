// Rundkick zum Koerper mit dem hinteren Bein: Standfuss dreht aus, Huefte dreht durch, das Schienbein trifft den Sack.
import { add, mul, smooth, ruhig } from '../mathe.js';
import { haltungen, bewegung, tritt, bein, BODEN as B } from '../sport.js';
import { J } from '../koerper.js';
import { boxsack } from '../geraete.js';

const T = 2.3, TREFF = 0.92, AUF = [0.12, 2.68, 0.68];
const wache = { h: [0.85, -0.04, 0], w: 84, wende: -34, dreh: 0, neige: 0, kipp: 0, beuge: 6, kopf: [4, 30, 0], li: [0.12, B, 0.16, 6, 4], re: [0.16, B, -0.32, 26, 24], kr: [0, 0, 0], al: [[0.25, -0.85, 0.5], [-0.3, 0.85, 0.5], [-0.7, 0.2, -0.6]], ar: [[0.3, -0.92, 0.3], [-0.35, 0.9, 0.4], [-0.7, 0.2, -0.6]], ko: [0.2, -0.9, 0.3], ku: [0.1, -0.7, -0.7], kn: [0.3, 0.3, 1], v: 0 };
const f = haltungen([
  [0, wache], [0.28, { h: [0.83, -0.02, 0] }],
  // Standfuss dreht nach aussen, das Knie kommt hoch
  [0.62, { h: [0.92, 0.02, 0.04], w: 92, wende: -8, dreh: -10, kipp: 12, kopf: [4, 8, 0], li: [0.1, B, 0.1, 34, 62], re: [0.34, 0.5, -0.16, 60, 30], kr: [0.7, 0.3, 0], ko: [0.72, 0.12, 0.7], ku: [0.5, -0.62, -0.55], kn: [0.5, 0.6, 0.6], v: 0.85, al: [[0.35, -0.7, 0.6], [-0.4, 0.85, 0.35], [-0.7, 0.2, -0.6]], ar: [[0.7, -0.65, 0.2], [0.1, 0.1, 0.9], [-0.6, 0.6, 0.3]] }],
  // Das Knie zeigt schon zum Ziel, der Unterschenkel haengt noch zurueck
  [0.765, { h: [0.95, 0.05, 0.05], w: 98, wende: 12, dreh: -22, kipp: 20, kopf: [4, -8, 3], li: [0.09, B, 0.08, 38, 86], ko: [0.5, 0.2, 0.86], ku: [0.62, 0.12, -0.72], kn: [0.55, 0.7, 0.2], v: 1 }],
  [0.85, { ko: [0.36, 0.27, 0.9], ku: [0.72, 0.28, 0.2], kn: [0.56, 0.74, 0.0] }],
  // Treffer: Bein waagerecht, Huefte ganz durchgedreht
  [TREFF, { h: [0.97, 0.06, 0.06], w: 102, wende: 64, dreh: -34, kipp: 26, beuge: 0, kopf: [2, -24, 6], li: [0.08, B, 0.06, 40, 104], ko: [0.22, 0.3, 0.92], ku: [0.05, 0.3, 0.95], kn: [0.55, 0.75, -0.2], v: 1, al: [[0.4, -0.6, 0.65], [-0.45, 0.85, 0.3], [-0.7, 0.2, -0.6]], ar: [[0.75, -0.55, -0.4], [0.6, -0.6, 0.35], [0.0, 0.3, 0.9]] }],
  [1.02, { wende: 66 }],
  // Zurueckschnappen
  [1.28, { h: [0.93, 0.02, 0.04], w: 94, wende: 20, dreh: -14, kipp: 14, kopf: [4, -4, 0], li: [0.1, B, 0.1, 26, 60], ko: [0.7, 0.05, 0.7], ku: [0.4, -0.75, -0.45], kn: [0.5, 0.6, 0.6], v: 0.85, ar: [[0.6, -0.75, 0.2], [0.0, 0.3, 0.9], [-0.6, 0.5, 0]] }],
  [1.66, { ...wache, re: [0.16, B, -0.3, 22, 24] }], [T, wache],
], {
  faust: [true, true], arme: (s, b, t, hw) => ({ beinRe: tritt(hw.re.p(J.huefte), bein(hw.re.p(J.huefte), s.re, s.kr), { o: s.ko, u: s.ku, k: s.kn, streck: 58 }, s.v) }),
});
const pendel = (t) => { const d = t - TREFF; return d <= 0 ? 0 : 9 * Math.exp(-1.7 * d) * Math.sin(3.0 * d) * smooth(0, 0.08, d) * (1 - smooth(1.0, 1.36, d)); };
const spann = (t) => { const g = f.pose(t).re.unter, q = (y, z) => { const v = add(add(g.o, mul(g.Y, y - g.j[1])), mul(g.Z, z)); return [-v[0], v[1], v[2]]; }; return [q(0.3, 0.05), q(0.06, 0.06)]; };

f.blick(() => [0.05, 1.3, 1.1]);

export default bewegung({
  T, pose: f.pose, treff: TREFF, tritt: true, name: 'Rundkick', ausruestung: 'Boxsack', teile: () => [boxsack()],
  bewegt: (t) => { const w = pendel(t) * Math.PI / 180, c = Math.cos(w), s = Math.sin(w); return [[c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, AUF[0], AUF[1], AUF[2], 1]]; },
  spur: { dauer: 0.2, bahnen: (t) => [spann(t)], kraft: (t) => ruhig(t, [[0.5, 0], [0.66, 1], [1.02, 1], [1.2, 0]]) },
  ruhe: { hueft: 24, knie: 34, heb: 52, flach: false }, kamera: { az: 152, el: 7, ziel: [0, 1.12, 0.16], breite: 2.6, hoehe: 2.6 },
  phasen: [
    { id: 'eindrehen', ab: 0.12, titel: 'Abdrücken und eindrehen', text: 'Der hintere Fuß drückt sich ab, der Standfuß dreht nach außen. Die Hände bleiben oben.', last: { waden: [0.8, 0.9], quadrizeps: [0.6, 0.75], gesaess: [0.6, 0.8], seitl_bauch: 0.6, bauch_unten: [0.2, 0.5], schulter_vorne: 0.35, bizeps: 0.3 }, uebungen: ['calf-raise', 'skatersprung', 'kabelrotation', 'schattenboxen'] },
    { id: 'knie', ab: 0.44, titel: 'Knie hoch', text: 'Heb das Knie zur Seite, bevor du trittst. Das Gesäß des Standbeins hält dich im Gleichgewicht.', last: { bauch_unten: 0.85, quadrizeps: [0.7, 0.75], gesaess: [0.95, 0.7], adduktoren: [0.5, 0.3], seitl_bauch: [0.7, 0.9], waden: [0.75, 0.1], schulter_vorne: 0.3 }, uebungen: ['knieheben-haengend', 'hip-abduction', 'huefte-cars', 'rdl-einbeinig'] },
    { id: 'treffer', ab: 0.72, titel: 'Durchdrehen und treffen', text: 'Hüfte und Rumpf drehen voll durch, das Schienbein schlägt in den Sack.', last: { seitl_bauch: [1, 0.9], quadrizeps: [0.7, 1], gesaess: [0.9, 0.8], adduktoren: [0.5, 0.75], bauch_oben: 0.75, bauch_unten: 0.7, waden: [0.8, 0.4], unterer_ruecken: 0.55, latissimus: [0.1, 0.4] }, uebungen: ['kabelholzhacker', 'medball-rotationswurf', 'leg-extension', 'russian-twists', 'hip-thrust'] },
    { id: 'zurueck', ab: 1.08, titel: 'Zurück in die Deckung', text: 'Zieh das Bein schnell zurück und setz es hinten ab. Erst dann ist der Kick zu Ende.', last: { beinbeuger: [0.4, 0.9], gesaess: [0.8, 0.5], quadrizeps: [0.6, 0.35], bauch_unten: 0.55, seitl_bauch: 0.6, waden: [0.6, 0.35], schulter_vorne: 0.35 }, uebungen: ['leg-curl', 'nordic-curls', 'copenhagen-plank', 'beinpendel-seitlich'] },
  ],
});
