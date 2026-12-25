// Beinpresse (45 Grad): Bewegung, Anspannung und Geraet. Vorlage fuer alle Uebungen; Maschinen zum Sitzen nutzen maschine.js.
import { add, sub, mul, dirDeg, frame, frameYZ, toWorld, ik, mix, smooth, norm, cross } from './mathe.js';
import { J, L } from './koerper.js';
import { Mesh } from './formen.js';
import { schiebe } from './maschine.js';
import { polster } from './geraete.js';

const HIP = [0, 0.5, 0];
const u = dirDeg(45), v = dirDeg(135);          // Schiene und quer dazu
const REC = 152;                                // Neigung der Rueckenlehne
const back = dirDeg(REC), front = dirDeg(REC - 90);
const TOE = dirDeg(125), SOLE = dirDeg(215);    // Fussplatte: Richtung der Zehen, Blick zum Sportler
const S_TOP = 0.838, S_BOT = 0.565, FOOT_V = 0.1, FOOT_X = 0.15;
const GRIP = [0.3, 0.47, -0.03], GRIP_DIR = norm([0, 0.86, 0.5]);

const ankle = (s) => add(HIP, add(mul(u, s), mul(v, FOOT_V)));

/** Koerperhaltung zu k: 0 = Beine fast gestreckt, 1 = unten */
export function pose(k) {
  const s = mix(S_TOP, S_BOT, k);
  const rumpf = frame([1, 0, 0], back, front, [0, J.huefte[1], 0], HIP);
  const hw = toWorld(rumpf, J.huefte), a = add(ankle(s), [FOOT_X, 0, 0]);
  const bein = ik(hw, a, L.oberschenkel, L.unterschenkel, add(v, [0.3, 0, 0]));
  const ober = frameYZ(sub(hw, bein.mid), bein.bend, J.huefte, hw);
  const unter = frameYZ(sub(bein.mid, a), bein.bend, J.knie, bein.mid);
  const fuss = frameYZ(SOLE, add(TOE, [0.18, 0, 0]), J.knoechel, a);
  const sw = toWorld(rumpf, J.schulter), arm = ik(sw, GRIP, L.oberarm, L.unterarm, [0.8, -0.5, -0.35]);
  const n = 13 * Math.PI / 180;
  const hy = add(mul(back, Math.cos(n)), mul(front, Math.sin(n)));
  return {
    rumpf, gesaess: rumpf, kopf: frameYZ(hy, front, J.hals, toWorld(rumpf, J.hals)),
    ober, unter, fuss,
    arm: frameYZ(sub(sw, arm.mid), [0, 1, 0.4], J.schulter, sw),
    hand: frameYZ(sub(arm.mid, GRIP), GRIP_DIR, J.ellbogen, arm.mid),
  };
}
export const REST = 0.35;
export const bewegt = (k) => [schiebe(mul(u, mix(S_TOP, S_BOT, k) - S_TOP))]; // Schlitten

// ---------- Ablauf einer Wiederholung ----------
export const DAUER = 5.2;
const T = { ab: 0.4, unten: 2.7, hoch: 3.05, oben: 4.7 };
export function ablauf(t) {
  t = ((t % DAUER) + DAUER) % DAUER;
  const k = t < T.unten ? smooth(T.ab, T.unten, t) : 1 - smooth(T.hoch, T.oben, t);
  const druck = smooth(T.unten, T.hoch + 0.15, t) * (1 - smooth(T.oben - 0.15, DAUER, t)); // 1 = druecken, 0 = bremsen
  const act = [mix(0.38 + 0.27 * k, 0.72 + 0.28 * k, druck), mix(0.18 + 0.42 * k, 0.34 + 0.62 * k, druck), mix(0.14 + 0.3 * k, 0.24 + 0.44 * k, druck)];
  return { t, k, luft: k, act, kurz: [1 - k, 1 - k, 1 - k], phase: t < T.unten + 0.17 ? 'ab' : 'hoch', anteil: t / DAUER };
}
export const PHASEN = {
  ab: { titel: 'Ablassen', atem: 'Einatmen', text: 'Beug die Beine, bis die Knie etwa im rechten Winkel stehen. Die Muskeln bremsen das Gewicht und werden gedehnt.' },
  hoch: { titel: 'Drücken', atem: 'Ausatmen', text: 'Der Quadrizeps streckt das Knie, das Gesäß die Hüfte. Die Knie oben nicht ganz durchstrecken.' },
};
export const GERAET = 'Beinpresse 45°, mit Gewichtsscheiben';
export const KAMERA = { az: -30, el: 14, schwenk: 13, fov: 24, ziel: [0, 0.81, 0.17], breite: 2.2, hoehe: 1.74 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Setz dich so hin, dass Rücken und Gesäß fest am Polster liegen.',
    'Stell die Füße etwa schulterbreit mitten auf die Platte, die Zehen zeigen leicht nach außen.',
    'Drück die Platte weg, löse die Sicherung und halte dich an den Griffen fest.',
    'Atme ein und senk das Gewicht langsam ab, bis die Knie etwa im rechten Winkel stehen.',
    'Atme aus und drück die Platte mit dem ganzen Fuß wieder hoch.',
  ],
  achten: [
    'Gesäß und unterer Rücken bleiben am Polster. Heben sie ab, gehst du zu tief.',
    'Die Knie zeigen in Richtung der Zehen und kippen nicht nach innen.',
    'Die Knie oben nicht ganz durchstrecken.',
    'Die Fersen bleiben auf der Platte.',
  ],
};
export const ZIELE = ['quadrizeps', 'gesaess', 'adduktoren'];
export const MUSKELN = [
  { name: 'Quadrizeps', art: 'Hauptmuskel', b: 'ober', p: [0.118, 0.72, 0.085] },
  { name: 'Gesäß', art: 'Hauptmuskel', b: 'gesaess', p: [0.14, 0.885, -0.085] },
  { name: 'Adduktoren', art: 'Nebenmuskel', b: 'ober', p: [-0.05, 0.79, 0.055] },
];

// ---------- Geraet ----------
// Werkstoffe: 0 Rahmen, 1 Stahl, 2 Polster, 3 Fussplatte, 4 Gewicht, 5 Gummi, 6 Nabe
export function geraet() {
  const fest = new Mesh(), schlitten = new Mesh();
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const rail = (t, x = 0, o = -0.3) => add(add(HIP, [x, 0, 0]), add(mul(u, t), mul(v, o)));
  for (const sx of [1, -1]) {
    const x = 0.345 * sx;
    fest.box(rail(0.55, x), [0.026, 0.026, 0.94], 0.01, [X, v, u], 0);
    fest.cyl(rail(0.02, x, -0.258), rail(1.46, x, -0.258), 0.014, 1);
    fest.box([x, 0.035, 0.2], [0.032, 0.035, 1.02], 0.012, [X, Y, Z], 0);
    fest.box([x, 0.665, 1.2], [0.028, 0.63, 0.028], 0.01, [X, Y, Z], 0);
    fest.box([x, 0.007, -0.8], [0.05, 0.007, 0.05], 0.004, [X, Y, Z], 5);
    fest.box([x, 0.007, 1.2], [0.05, 0.007, 0.05], 0.004, [X, Y, Z], 5);
    // Griffe neben dem Sitz
    const g0 = add([GRIP[0] * sx, GRIP[1], GRIP[2]], mul(GRIP_DIR, -0.2)), g1 = add([GRIP[0] * sx, GRIP[1], GRIP[2]], mul(GRIP_DIR, 0.085));
    fest.cyl(g0, add(g1, mul(GRIP_DIR, -0.01)), 0.014, 1);
    fest.cyl(add([GRIP[0] * sx, GRIP[1], GRIP[2]], mul(GRIP_DIR, -0.07)), g1, 0.0185, 5);
    fest.cyl([0.16 * sx, g0[1], g0[2]], g0, 0.02, 0);
    // Schlitten: Laufwagen, Streben, Gewichtsaufnahme
    const s = S_TOP;
    schlitten.box(rail(s + 0.26, x, -0.222), [0.04, 0.03, 0.27], 0.012, [X, v, u], 0);
    for (const t of [s + 0.04, s + 0.48]) schlitten.cyl(add(rail(t, x, -0.222), [0.036 * sx, 0, 0]), add(rail(t, x, -0.222), [0.056 * sx, 0, 0]), 0.03, 1);
    schlitten.beam(rail(s + 0.42, 0.29 * sx, -0.24), rail(s + 0.42, 0.29 * sx, 0.14), 0.024, 0);
    schlitten.beam(rail(s + 0.42, 0.29 * sx, 0.12), rail(s + 0.17, 0.29 * sx, 0.12), 0.02, 0);
    schlitten.beam(rail(s + 0.06, 0.29 * sx, -0.21), rail(s + 0.42, 0.29 * sx, -0.21), 0.02, 0);
    const h = (x2) => rail(s + 0.42, x2 * sx, 0.0);
    schlitten.cyl(h(0.3), h(0.4), 0.036, 0);
    schlitten.cyl(h(0.4), h(0.68), 0.025, 1);
    [0.425, 0.47, 0.515].forEach((x2) => schlitten.plate(h(x2), mul(X, sx), 0.225, 0.04, 4, 6));
    schlitten.cyl(h(0.542), h(0.565), 0.042, 1);
  }
  // Querstreben
  fest.box([0, 0.035, -0.78], [0.345, 0.03, 0.03], 0.012, [X, Y, Z], 0);
  fest.box([0, 0.035, 1.2], [0.345, 0.03, 0.03], 0.012, [X, Y, Z], 0);
  fest.box([0, 0.035, 0.0], [0.345, 0.03, 0.03], 0.012, [X, Y, Z], 0);
  fest.box([0, 1.29, 1.2], [0.345, 0.028, 0.028], 0.012, [X, Y, Z], 0);
  schlitten.beam(rail(S_TOP + 0.42, -0.29, 0.12), rail(S_TOP + 0.42, 0.29, 0.12), 0.022, 0);
  schlitten.beam(rail(S_TOP + 0.42, -0.29, 0), rail(S_TOP + 0.42, 0.29, 0), 0.022, 0);
  // Fussplatte
  const sole = add(ankle(S_TOP), mul(SOLE, -0.075));
  schlitten.box(add(add(sole, mul(TOE, 0.06)), mul(SOLE, -0.017)), [0.33, 0.25, 0.017], 0.012, [X, TOE, SOLE], 3);
  for (let i = -4; i <= 4; i++) schlitten.box(add(add(sole, mul(TOE, 0.06 + i * 0.05)), mul(SOLE, 0.0005)), [0.29, 0.006, 0.002], 0.0015, [X, TOE, SOLE], 5);
  // Polster: Lehne, Kopf, Sitz
  fest.box(add(add(HIP, mul(back, 0.29)), mul(front, -polster() - 0.04)), [0.2, 0.335, 0.04], 0.03, [X, back, front], 2);
  fest.box(add(add(HIP, mul(back, 0.29)), mul(front, -polster() - 0.088)), [0.15, 0.3, 0.008], 0.004, [X, back, front], 0);
  const K = pose(REST).kopf;
  fest.box(toWorld(K, [0, 1.71, -0.146]), [0.125, 0.09, 0.035], 0.028, [X, K.Y, K.Z], 2);
  fest.beam(toWorld(K, [0, 1.71, -0.182]), add(add(HIP, mul(back, 0.5)), mul(front, -0.225)), 0.018, 1);
  const se = dirDeg(30), sn = dirDeg(120);
  fest.box(add(add(HIP, mul(se, 0.13)), mul(sn, -polster() - 0.03)), [0.2, 0.15, 0.04], 0.03, [X, se, sn], 2);
  fest.box(add(add(HIP, mul(se, 0.12)), mul(sn, -polster() - 0.077)), [0.15, 0.12, 0.008], 0.004, [X, se, sn], 0);
  // Gestell unter Lehne und Sitz
  const p1 = add(add(HIP, mul(back, 0.45)), mul(front, -0.235));
  fest.beam([0, 0.05, p1[2] - 0.05], p1, 0.026, 0);
  fest.beam([0, 0.05, 0.0], add(add(HIP, mul(se, 0.1)), mul(sn, -0.2)), 0.026, 0);
  fest.beam([0, 0.05, -0.8], [0, 0.05, 0.02], 0.026, 0);
  fest.beam([-0.17, 0.298, -0.13], [0.17, 0.298, -0.13], 0.02, 0);
  return { fest: fest.done(), teile: [schlitten.done()] };
}
// Kleines Easteregg: das Faultier mit der Hantel (faultier.js) auf den aeusseren Gewichtsscheiben, unter der Nabe
export const LOGO = { ort: add(rail0(S_TOP + 0.42), [0.524, -0.12, 0]), r: 0.058 };
function rail0(t) { return add(HIP, mul(u, t)); }
/** Fussplatte fuer wadenheben-presse.js: Richtungen und Mitte der unteren Kante bei Schlittenstellung S_TOP */
export const PLATTE = { u, SOLE, TOE, S_TOP, kante: add(add(ankle(S_TOP), mul(SOLE, -0.075)), mul(TOE, -0.19)) };
