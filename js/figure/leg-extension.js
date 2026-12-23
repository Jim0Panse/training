// Leg Extension (Beinstrecker): sitzend, die Rolle liegt vorn am Schienbein, das Knie dreht um die Achse des Geraets.
import { add, mul, dirDeg, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { sitz, gestell, takt, dreh, schiebe, X, DAUER, LOGO } from './maschine.js';

const S = sitz({ hoehe: 0.6, lehne: 106, sitz: 6 });
const UNTEN = -100, OBEN = 1;                 // Richtung des Unterschenkels (0 = waagerecht nach vorn)
const winkel = (k) => mix(UNTEN, OBEN, k);
/** k: 0 = Beine gebeugt, 1 = gestreckt */
export function pose(k) {
  const g = winkel(k);
  return S.bein(S.se, S.sn, dirDeg(g), dirDeg(g + 90), dirDeg(g + 180 - 8), dirDeg(g + 90 - 8));
}
export const REST = 0.5;
export { DAUER, LOGO };
export const ablauf = takt;
export const PHASEN = {
  hoch: { titel: 'Strecken', atem: 'Ausatmen', text: 'Der Quadrizeps streckt die Knie und hebt die Rolle. Oben kurz halten.' },
  ab: { titel: 'Ablassen', atem: 'Einatmen', text: 'Lass die Rolle langsam herunter, ohne das Gewicht ganz abzusetzen. Der Quadrizeps bremst dabei.' },
};
export const GERAET = 'Beinstrecker, sitzend, mit Gewichtsblock';
export const KAMERA = { az: 24, el: 13, schwenk: 12, fov: 24, ziel: [0, 0.73, 0.1], breite: 1.95, hoehe: 1.72 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Stell die Lehne so ein, dass deine Knie auf Höhe der Drehachse sind und der Rücken anliegt.',
    'Stell die Rolle so ein, dass sie knapp über den Füßen am Schienbein liegt.',
    'Halte dich an den Griffen fest.',
    'Atme aus und streck die Knie, bis die Beine fast gerade sind. Halte kurz.',
    'Atme ein und lass die Rolle langsam wieder herunter.',
  ],
  achten: [
    'Gesäß und Rücken bleiben am Polster, auch wenn es schwer wird.',
    'Arbeite ohne Schwung.',
    'Streck die Knie oben kontrolliert, nicht ruckartig.',
    'Zieh die Zehen leicht an und dreh die Füße nicht.',
  ],
};
export const ZIELE = ['quadrizeps'];
export const MUSKELN = [{ name: 'Quadrizeps', art: 'Hauptmuskel', platz: 1, b: 'ober', p: [0.135, 0.7, 0.06] }]; // platz 1: Name unten links, sonst liefe die Linie ueber den Oberkoerper

// ---------- Geraet ----------
const K = [0, S.knie[1], S.knie[2]], SEITE = -0.25; // Drehachse durch die Knie, der Hebel sitzt an der rechten Seite
export const bewegt = (k) => [dreh(K, X, UNTEN - winkel(k)), schiebe([0, 0.34 * k, 0])];
export function geraet() {
  const { fest, stapel } = gestell(S, { vorn: 0.34 }), hebel = new Mesh();
  const d = dirDeg(UNTEN), f = dirDeg(UNTEN + 90), rolle = add(K, add(mul(d, 0.345), mul(f, 0.103)));
  const bei = (p, x) => [x, p[1], p[2]];
  hebel.cyl(bei(rolle, SEITE), bei(rolle, 0.215), 0.014, 1);
  hebel.rolle(bei(rolle, -0.2), bei(rolle, 0.2), 0.055, 2);
  hebel.beam(bei(K, SEITE), bei(rolle, SEITE), 0.02, 0);
  hebel.lathe(bei(K, SEITE), X, [[-0.028, 0], [-0.028, 0.07], [-0.022, 0.078], [0.022, 0.078], [0.028, 0.07], [0.028, 0]], 0);
  hebel.cyl(bei(K, SEITE - 0.04), bei(K, SEITE + 0.04), 0.026, 1);
  fest.beam([0, S.HIP[1] - 0.215, 0.05], [SEITE + 0.05, S.HIP[1] - 0.215, 0.16], 0.022, 0);
  fest.beam([SEITE + 0.05, S.HIP[1] - 0.225, 0.15], bei(K, SEITE + 0.05), 0.022, 0);
  return { fest: fest.done(), teile: [hebel.done(), stapel.done()] };
}
