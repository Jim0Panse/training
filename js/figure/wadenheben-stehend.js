// Wadenheben im Stehen an der Maschine: Schulterpolster heben den Gewichtsblock direkt mit an.
import { add, frame, frameYZ, toWorld, sub, ik } from './mathe.js';
import { J, L } from './koerper.js';
import { Mesh } from './formen.js';
import { schiebe } from './maschine.js';
import { fuss, bein, STRECK } from './wade.js';
export { REST, ZIELE, MUSKELN } from './wade.js';
export { takt as ablauf, DAUER } from './maschine.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
const STUFE = 0.17, KANTE = 0.088, BALLEN = [0.1, STUFE + J.zehen[1], 0.1]; // Trittstufe: Hoehe, hintere Kante
const GRIFF = [0.31, 1.33, 0.27];                    // Hand, im Stand gemessen: die Griffe fahren mit

const knoechel = (k) => fuss(k, BALLEN, Y, Z).knoechel;
const huefte = (k) => { const a = knoechel(k); return [0, a[1] + Math.sqrt(STRECK ** 2 - a[2] ** 2 - (a[0] - J.huefte[0]) ** 2), 0]; };

/** Koerperhaltung zu k: 0 = Ferse tief, 1 = auf dem Ballen */
export function pose(k) {
  const rumpf = frame(X, Y, Z, [0, J.huefte[1], 0], huefte(k)), f = fuss(k, BALLEN, Y, Z);
  const sw = toWorld(rumpf, J.schulter), griff = toWorld(rumpf, GRIFF), arm = ik(sw, griff, L.oberarm, L.unterarm, [0.5, -1, -0.1]);
  return {
    rumpf, gesaess: rumpf, kopf: frame(X, Y, Z, J.hals, toWorld(rumpf, J.hals)),
    ...bein(toWorld(rumpf, J.huefte), f.knoechel, [0.1, 0, 1]), fuss: f.fuss, zehen: f.zehen,
    arm: frameYZ(sub(sw, arm.mid), sub(griff, arm.mid), J.schulter, sw),
    hand: frameYZ(sub(arm.mid, griff), Y, J.ellbogen, arm.mid),
  };
}
export const bewegt = (k) => [schiebe(sub(huefte(k), huefte(0)))]; // Schulterpolster und Gewichte

export const PHASEN = {
  hoch: { titel: 'Hochdrücken', atem: 'Ausatmen', text: 'Drück dich über den Ballen so hoch wie möglich. Oben kurz halten.' },
  ab: { titel: 'Absenken', atem: 'Einatmen', text: 'Senk die Fersen langsam unter die Kante der Stufe, bis du die Dehnung in den Waden spürst.' },
};
export const GERAET = 'Wadenmaschine, stehend, mit Gewichtsblock';
export const KAMERA = { az: -38, el: 9, schwenk: 13, fov: 24, ziel: [0, 1.06, 0.26], breite: 2, hoehe: 2.55 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Stell dich mit den Ballen auf die Stufe, die Fersen sind frei.',
    'Geh mit den Schultern unter die Polster, richte dich auf und halte dich an den Griffen fest.',
    'Atme ein und senk die Fersen langsam ab, bis du die Dehnung in den Waden spürst.',
    'Atme aus und drück dich über die Ballen so hoch wie möglich.',
    'Halte oben eine Sekunde und senk die Fersen wieder langsam ab.',
  ],
  achten: [
    'Die Bewegung kommt nur aus dem Sprunggelenk, die Knie bleiben fast gestreckt.',
    'Nicht federn: unten kurz bleiben, statt Schwung zu holen.',
    'Der Druck liegt auf dem ganzen Ballen. Der Fuß kippt nicht nach außen.',
    'Rumpf fest anspannen und den Rücken gerade halten.',
  ],
};

// ---------- Geraet ----------
// Werkstoffe: 0 Rahmen, 1 Stahl, 2 Polster, 3 Fussplatte, 4 Gewicht, 5 Gummi, 6 Nabe
const TURM = 0.62, PL = 0.0275, FEST = 6, OBEN = 1.9;                  // Gewichtsblock vor dem Sportler
const KOPF = 0.078 + PL * (FEST * 2 - 1) + 0.0645;
export function geraet() {
  const fest = new Mesh(), teil = new Mesh();
  // koerper(x, y, z): Punkt am Koerper im Stand gemessen, in der untersten Haltung
  const h0 = huefte(0), koerper = (x, y, z) => add(h0, [x, y - J.huefte[1], z]);
  const arm = koerper(0, 1.575, 0)[1];                                  // Hoehe der Ausleger
  for (const s of [1, -1]) {
    // Bodenrahmen, Trittstufe, Turm
    fest.box([0.27 * s, 0.035, 0.27], [0.03, 0.03, 0.5], 0.012, [X, Y, Z], 0);
    for (const z of [-0.2, 0.74]) fest.box([0.27 * s, 0.006, z], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
    fest.box([0.24 * s, 0.1, KANTE + 0.1], [0.02, 0.055, 0.07], 0.008, [X, Y, Z], 0);
    fest.box([0.2 * s, OBEN / 2, TURM + 0.08], [0.024, OBEN / 2, 0.024], 0.008, [X, Y, Z], 0);
    fest.cyl([0.1 * s, 0.06, TURM], [0.1 * s, OBEN - 0.02, TURM], 0.009, 1);
    // Ausleger mit Schulterpolster und Griff
    teil.beam([0.15 * s, arm + 0.02, TURM], [0.15 * s, arm + 0.02, -0.07], 0.02, 0);
    teil.box(koerper(0.15 * s, 1.523, 0.01), [0.055, 0.035, 0.105], 0.032, [X, Y, Z], 2);
    const g = (y) => koerper(GRIFF[0] * s, y, GRIFF[2]);
    teil.cyl([0.15 * s, arm + 0.02, GRIFF[2]], [GRIFF[0] * s, arm + 0.02, GRIFF[2]], 0.015, 1);
    teil.cyl([GRIFF[0] * s, arm + 0.032, GRIFF[2]], g(1.24), 0.014, 1);
    teil.cyl(g(1.42), g(1.245), 0.0185, 5);
  }
  for (const z of [-0.2, TURM + 0.08]) fest.box([0, 0.035, z], [0.27, 0.028, 0.028], 0.012, [X, Y, Z], 0);
  fest.box([0, OBEN, TURM + 0.04], [0.226, 0.035, 0.066], 0.014, [X, Y, Z], 0);
  fest.box([0, STUFE - 0.018, KANTE + 0.11], [0.29, 0.018, 0.11], 0.012, [X, Y, Z], 3);
  for (let i = 0; i < 4; i++) fest.box([0, STUFE + 0.0002, KANTE + 0.03 + i * 0.05], [0.25, 0.002, 0.006], 0.0015, [X, Y, Z], 5);
  // Gewichtsblock: die obere Haelfte haengt am Traeger der Ausleger
  const pl = (m, i) => m.box([0, 0.078 + PL * i, TURM], [0.155, 0.0125, 0.058], 0.003, [X, Y, Z], 4);
  for (let i = 0; i < FEST; i++) pl(fest, i);
  for (let i = FEST; i < FEST * 2; i++) pl(teil, i);
  teil.box([0, KOPF, TURM], [0.155, 0.05, 0.058], 0.006, [X, Y, Z], 4);
  teil.beam([0, KOPF + 0.04, TURM], [0, arm + 0.04, TURM], 0.024, 0);
  teil.box([0, arm + 0.02, TURM], [0.17, 0.03, 0.034], 0.01, [X, Y, Z], 0);
  teil.cyl([0, 0.078 + PL * FEST, TURM - 0.055], [0, 0.078 + PL * FEST, TURM - 0.095], 0.008, 1);
  return { fest: fest.done(), teile: [teil.done()] };
}
// Easteregg: das Faultier (faultier.js) seitlich auf dem Kopf des Gewichtsblocks
export const LOGO = { ort: [0.15, KOPF, TURM], r: 0.05 };
