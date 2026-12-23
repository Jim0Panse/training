// Leg Curl (Beinbeuger), sitzend: die Rolle liegt hinten an der Wade, ein Polster haelt die Oberschenkel unten.
import { add, mul, dirDeg, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { sitz, gestell, takt, dreh, schiebe, X, DAUER, LOGO } from './maschine.js';

const S = sitz({ hoehe: 0.62, lehne: 106, sitz: 4 });
const OBEN = -6, UNTEN = -104;                // Richtung des Unterschenkels: fast gestreckt, dann unter den Sitz gezogen
const winkel = (k) => mix(OBEN, UNTEN, k);
/** k: 0 = Beine fast gestreckt, 1 = gebeugt */
export function pose(k) {
  const g = winkel(k);
  return S.bein(S.se, S.sn, dirDeg(g), dirDeg(g + 90), dirDeg(g + 180 - 4), dirDeg(g + 90 - 4));
}
export const REST = 0.5;
export { DAUER, LOGO };
export const ablauf = takt;
export const PHASEN = {
  hoch: { titel: 'Beugen', atem: 'Ausatmen', text: 'Der Beinbeuger zieht die Rolle nach unten unter den Sitz. Dort kurz halten.' },
  ab: { titel: 'Zurücklassen', atem: 'Einatmen', text: 'Lass die Beine langsam nach vorn, bis die Knie fast gestreckt sind. Der Beinbeuger bremst und wird gedehnt.' },
};
export const GERAET = 'Beinbeuger, sitzend, mit Gewichtsblock';
export const KAMERA = { az: 15, el: 9, schwenk: 13, fov: 24, ziel: [0, 0.73, 0.1], breite: 2, hoehe: 1.72 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Stell die Lehne so ein, dass deine Knie auf Höhe der Drehachse sind und der Rücken anliegt.',
    'Leg die Unterschenkel auf die Rolle, sie sitzt knapp über den Fersen.',
    'Stell das obere Polster fest auf die Oberschenkel und halte dich an den Griffen fest.',
    'Atme aus und zieh die Fersen nach unten unter den Sitz. Halte kurz.',
    'Atme ein und lass die Beine langsam wieder nach vorn.',
  ],
  achten: [
    'Gesäß und unterer Rücken bleiben am Polster.',
    'Die Oberschenkel heben nicht ab. Sonst sitzt das obere Polster zu locker.',
    'Lass das Gewicht nicht zurückschnellen.',
    'Streck die Knie vorn nicht ganz durch.',
  ],
};
export const ZIELE = ['beinbeuger'];
export const MUSKELN = [{ name: 'Beinbeuger', art: 'Hauptmuskel', platz: 1, b: 'ober', p: [0.14, 0.7, -0.06] }];

// ---------- Geraet ----------
const K = [0, S.knie[1], S.knie[2]], SEITE = -0.25;
export const bewegt = (k) => [dreh(K, X, OBEN - winkel(k)), schiebe([0, 0.34 * k, 0])];
export function geraet() {
  const { fest, stapel } = gestell(S, { vorn: 0.3 }), hebel = new Mesh();
  const d = dirDeg(OBEN), f = dirDeg(OBEN + 90), rolle = add(K, add(mul(d, 0.35), mul(f, -0.094)));
  const bei = (p, x) => [x, p[1], p[2]];
  hebel.cyl(bei(rolle, SEITE), bei(rolle, 0.215), 0.014, 1);
  hebel.rolle(bei(rolle, -0.2), bei(rolle, 0.2), 0.055, 2);
  hebel.beam(bei(K, SEITE), bei(rolle, SEITE), 0.02, 0);
  hebel.lathe(bei(K, SEITE), X, [[-0.028, 0], [-0.028, 0.07], [-0.022, 0.078], [0.022, 0.078], [0.028, 0.07], [0.028, 0]], 0);
  hebel.cyl(bei(K, SEITE - 0.04), bei(K, SEITE + 0.04), 0.026, 1);
  fest.beam([0, S.HIP[1] - 0.215, 0.05], [SEITE + 0.05, S.HIP[1] - 0.215, 0.16], 0.022, 0);
  fest.beam([SEITE + 0.05, S.HIP[1] - 0.225, 0.15], bei(K, SEITE + 0.05), 0.022, 0);
  // Polster auf den Oberschenkeln
  const o = add(S.HIP, add(mul(S.se, 0.335), mul(S.sn, 0.138)));
  fest.rolle(bei(o, -0.2), bei(o, 0.2), 0.05, 2);
  fest.cyl(bei(o, SEITE + 0.05), bei(o, 0.21), 0.013, 1);
  fest.beam(bei(K, SEITE + 0.05), bei(o, SEITE + 0.05), 0.017, 0);
  return { fest: fest.done(), teile: [hebel.done(), stapel.done()] };
}
