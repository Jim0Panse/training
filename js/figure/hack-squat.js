// Hack Squat: Ruecken und Schultern am Schlitten, die Fuesse stehen fest. Hier faehrt der ganze Koerper mit.
import { add, sub, mul, dirDeg, frame, frameYZ, toWorld, ik, mix } from './mathe.js';
import { J, L } from './koerper.js';
import { Mesh } from './formen.js';
import { schiebe } from './maschine.js';
import { polster } from './geraete.js';
export { ablauf, DAUER } from './beinpresse.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const u = dirDeg(130), v = dirDeg(40);                 // Schiene (nach oben) und quer dazu nach vorn
const SOLE = dirDeg(115), TOE = dirDeg(25);            // Fussplatte: Blick zum Sportler, Richtung der Zehen
const KN = [0, 0.3, 0.36], VOR = 0.13, FOOT_X = 0.15;  // Knoechel; so weit stehen die Fuesse vor dem Koerper
const S_TOP = 0.832, S_BOT = 0.395;
const GRIFF = [0.33, 1.3, 0.29];                       // Hand, im Stand gemessen: die Griffe fahren am Schlitten mit

const huefte = (k) => add(add(KN, mul(u, mix(S_TOP, S_BOT, k))), mul(v, -VOR));

/** Koerperhaltung zu k: 0 = Beine fast gestreckt, 1 = unten */
export function pose(k) {
  const rumpf = frame(X, u, v, [0, J.huefte[1], 0], huefte(k));
  const hw = toWorld(rumpf, J.huefte), a = add(KN, [FOOT_X, 0, 0]);
  const bein = ik(hw, a, L.oberschenkel, L.unterschenkel, add(v, [0.3, 0, 0]));
  const sw = toWorld(rumpf, J.schulter), griff = toWorld(rumpf, GRIFF);
  const arm = ik(sw, griff, L.oberarm, L.unterarm, add(mul(u, -1), [0.55, 0, 0]));
  const n = 12 * Math.PI / 180, hy = add(mul(u, Math.cos(n)), mul(v, Math.sin(n)));
  return {
    rumpf, gesaess: rumpf, kopf: frameYZ(hy, v, J.kopf, toWorld(rumpf, J.hals)),
    ober: frameYZ(sub(hw, bein.mid), bein.bend, J.huefte, hw),
    unter: frameYZ(sub(bein.mid, a), bein.bend, J.knie, bein.mid),
    fuss: frameYZ(SOLE, add(TOE, [0.18, 0, 0]), J.knoechel, a),
    arm: frameYZ(sub(sw, arm.mid), sub(griff, arm.mid), J.schulter, sw),
    hand: frameYZ(sub(arm.mid, griff), u, J.ellbogen, arm.mid),
  };
}
export const REST = 0.35;
export const bewegt = (k) => [schiebe(sub(huefte(k), huefte(0)))]; // Schlitten

export const PHASEN = {
  ab: { titel: 'Ablassen', atem: 'Einatmen', text: 'Beug die Knie und gleite langsam nach unten, bis die Oberschenkel etwa parallel zur Fußplatte sind. Der Quadrizeps bremst das Gewicht.' },
  hoch: { titel: 'Drücken', atem: 'Ausatmen', text: 'Der Quadrizeps streckt die Knie und schiebt dich mit dem Schlitten hoch. Gesäß und Adduktoren helfen mit.' },
};
export const GERAET = 'Hack-Squat-Maschine, mit Gewichtsscheiben';
export const KAMERA = { az: 24, el: 11, schwenk: 14, fov: 24, ziel: [0, 0.7, -0.2], breite: 2.3, hoehe: 1.95 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Stell dich auf die Platte, lehn den Rücken ans Polster und die Schultern unter die Schulterpolster.',
    'Stell die Füße etwa schulterbreit hin, die Zehen zeigen leicht nach außen.',
    'Streck die Beine, löse die Sicherung und halte dich an den Griffen fest.',
    'Atme ein und senk dich langsam ab, bis die Oberschenkel etwa parallel zur Fußplatte sind.',
    'Atme aus und drück dich mit dem ganzen Fuß wieder hoch.',
  ],
  achten: [
    'Rücken und Gesäß bleiben die ganze Zeit am Polster.',
    'Die Knie zeigen in Richtung der Zehen und kippen nicht nach innen.',
    'Die Fersen bleiben auf der Platte. Heben sie ab, stell die Füße etwas weiter nach vorn.',
    'Die Knie oben nicht ganz durchstrecken.',
  ],
};
export const ZIELE = ['quadrizeps', '-', 'gesaess+adduktoren'];
export const MUSKELN = [
  { name: 'Quadrizeps', art: 'Hauptmuskel', platz: 1, b: 'ober', p: [0.118, 0.72, 0.085] },
  { name: 'Gesäß', art: 'Nebenmuskel', b: 'gesaess', p: [0.14, 0.885, -0.085] },
  { name: 'Adduktoren', art: 'Nebenmuskel', b: 'ober', p: [0.05, 0.79, 0.055] },
];

// ---------- Geraet ----------
// Werkstoffe: 0 Rahmen, 1 Stahl, 2 Polster, 3 Fussplatte, 4 Gewicht, 5 Gummi, 6 Nabe
const SX = 0.27, SO = -0.33;   // Schienen: Abstand zur Mitte und hinter dem Koerper
const at = (t, o, x = 0) => add(add(huefte(0), [x, 0, 0]), add(mul(u, t), mul(v, o))); // t entlang der Schiene, ab der Huefte (oben)
export function geraet() {
  const fest = new Mesh(), schlitten = new Mesh();
  const tUnten = (0.045 - at(0, SO)[1]) / u[1], tOben = 0.84, oben = at(tOben, SO), unten = at(tUnten, SO);
  for (const s of [1, -1]) {
    const x = SX * s;
    // Schienen mit Laufstange, Bodenrahmen, Pfosten
    fest.beam(at(tUnten, SO, x), at(tOben, SO, x), 0.027, 0);
    fest.cyl(at(tUnten + 0.12, SO + 0.045, x), at(tOben - 0.02, SO + 0.045, x), 0.014, 1);
    fest.cyl(at(-0.6, SO + 0.045, x), at(-0.56, SO + 0.045, x), 0.03, 5);
    fest.box([x, 0.035, (oben[2] + 0.72) / 2], [0.03, 0.03, (0.72 - oben[2]) / 2], 0.012, [X, Y, Z], 0);
    fest.box([x, oben[1] / 2, oben[2]], [0.027, oben[1] / 2, 0.027], 0.01, [X, Y, Z], 0);
    for (const z of [oben[2], 0.69]) fest.box([x, 0.006, z], [0.05, 0.006, 0.05], 0.004, [X, Y, Z], 5);
    // Stuetzen der Fussplatte
    fest.beam([0.22 * s, 0.04, 0.3], add(platte(-0.08), [0.22 * s, 0, 0]), 0.02, 0);
    fest.beam([0.22 * s, 0.04, 0.62], add(platte(0.23), [0.22 * s, 0, 0]), 0.02, 0);
    // Schlitten: Laufwagen, Traeger, Schulterpolster, Griffe, Gewichtsaufnahme
    schlitten.box(at(0.28, SO + 0.05, x), [0.04, 0.3, 0.032], 0.012, [X, u, v], 0);
    schlitten.beam(at(-0.12, -0.232, 0.13 * s), at(0.68, -0.232, 0.13 * s), 0.02, 0);
    schlitten.box(at(0.603, 0.015, 0.145 * s), [0.055, 0.035, 0.11], 0.032, [X, u, v], 2);
    schlitten.beam(at(0.64, -0.232, 0.145 * s), at(0.65, 0.085, 0.145 * s), 0.016, 0);
    const g = (y, z = GRIFF[2]) => at(y - J.huefte[1], z, GRIFF[0] * s);
    schlitten.cyl(at(0.65, 0.06, 0.145 * s), g(1.45), 0.014, 1);
    schlitten.cyl(g(1.46), g(1.21), 0.014, 1);
    schlitten.cyl(g(1.385), g(1.215), 0.0185, 5);
    const h = (x2) => at(0.46, -0.3, x2 * s);
    schlitten.cyl(h(0.29), h(0.39), 0.034, 0);
    schlitten.cyl(h(0.39), h(0.62), 0.025, 1);
    [0.415, 0.46, 0.505].forEach((x2) => schlitten.plate(h(x2), mul(X, s), 0.19, 0.04, 4, 6));
    schlitten.cyl(h(0.53), h(0.553), 0.042, 1);
  }
  for (const t of [0.02, 0.46]) schlitten.beam(at(t, -0.262, -0.29), at(t, -0.262, 0.29), 0.022, 0);
  for (const [y, z] of [[0.035, oben[2]], [oben[1], oben[2]], [0.035, unten[2]], [0.035, 0.69]]) fest.box([0, y, z], [SX, 0.028, 0.028], 0.012, [X, Y, Z], 0);
  // Fussplatte mit Rillen
  fest.box(add(platte(0.07), mul(SOLE, -0.017)), [0.3, 0.21, 0.017], 0.012, [X, TOE, SOLE], 3);
  for (let i = -3; i <= 3; i++) fest.box(add(platte(0.07 + i * 0.055), mul(SOLE, 0.0005)), [0.26, 0.006, 0.002], 0.0015, [X, TOE, SOLE], 5);
  // Polster: Ruecken und Kopf
  schlitten.box(at(0.2, -polster() - 0.04), [0.19, 0.36, 0.04], 0.03, [X, u, v], 2);
  schlitten.box(at(0.2, -polster() - 0.087), [0.15, 0.33, 0.008], 0.004, [X, u, v], 0);
  const K = pose(0).kopf;
  schlitten.box(toWorld(K, [0, 1.71, -0.146]), [0.115, 0.085, 0.033], 0.028, [X, K.Y, K.Z], 2);
  schlitten.beam(toWorld(K, [0, 1.71, -0.18]), at(0.6, -0.235), 0.017, 1);
  schlitten.beam(at(0.6, -0.235, -0.13), at(0.6, -0.235, 0.13), 0.018, 0);
  return { fest: fest.done(), teile: [schlitten.done()] };
}
/** Punkt auf der Fussplatte, t in Richtung der Zehen ab dem Knoechel */
function platte(t) { return add(add(KN, mul(SOLE, -0.075)), mul(TOE, t)); }
// Easteregg: das Faultier (faultier.js) auf den aeusseren Gewichtsscheiben, unter der Nabe
export const LOGO = { ort: add(at(0.46, -0.3), [0.514, -0.108, 0]), r: 0.05 };
