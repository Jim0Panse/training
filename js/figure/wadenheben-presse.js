// Wadenheben an der Beinpresse: dieselbe Maschine, die Ballen stehen an der unteren Kante der Fussplatte.
import { add, sub, mul, dot, dirDeg, toWorld } from './mathe.js';
import { J } from './koerper.js';
import { schiebe } from './maschine.js';
import { pose as liegen, PLATTE } from './beinpresse.js';
import { fuss, bein, STRECK } from './wade.js';
export { geraet, LOGO } from './beinpresse.js';
export { REST, ZIELE, MUSKELN } from './wade.js';
export { takt as ablauf, DAUER } from './maschine.js';

const { u, SOLE, TOE, S_TOP, kante } = PLATTE;
// Zehengelenk bei Schlittenstellung S_TOP: knapp ueber der unteren Kante
const BALLEN = add(add(kante, [0.125, 0, 0]), add(mul(TOE, 0.016), mul(SOLE, J.zehen[1])));

/** Weg des Schlittens zu k: so weit, dass das Bein immer gleich gestreckt bleibt */
function weg(k) {
  const d = sub(fuss(k, BALLEN, SOLE, TOE).knoechel, toWorld(liegen(0).rumpf, J.huefte)), b = dot(d, u);
  return -b + Math.sqrt(b * b - dot(d, d) + STRECK ** 2);
}
/** Koerperhaltung zu k: 0 = Ferse tief, 1 = auf dem Ballen */
export function pose(k) {
  const p = liegen(0), f = fuss(k, add(BALLEN, mul(u, weg(k))), SOLE, TOE);
  return { ...p, ...bein(toWorld(p.rumpf, J.huefte), f.knoechel, add(dirDeg(135), [0.1, 0, 0])), fuss: f.fuss, zehen: f.zehen };
}
export const bewegt = (k) => [schiebe(mul(u, weg(k)))]; // Schlitten

export const PHASEN = {
  hoch: { titel: 'Drücken', atem: 'Ausatmen', text: 'Drück die Platte nur mit den Ballen weg, bis die Füße ganz gestreckt sind. Kurz halten.' },
  ab: { titel: 'Ablassen', atem: 'Einatmen', text: 'Lass die Fersen langsam nach vorn sinken, bis du die Dehnung in den Waden spürst. Die Knie bleiben fast gestreckt.' },
};
export const GERAET = 'Beinpresse 45°, mit Gewichtsscheiben';
export const KAMERA = { az: -30, el: 14, schwenk: 13, fov: 24, ziel: [0, 0.93, 0.25], breite: 2.45, hoehe: 1.95 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Setz dich in die Beinpresse, Rücken und Gesäß liegen fest am Polster.',
    'Stell die Ballen an die untere Kante der Platte, die Fersen sind frei.',
    'Drück die Platte weg, bis die Knie fast gestreckt sind. Lass die Sicherung möglichst eingerastet.',
    'Atme ein und lass die Platte langsam näher kommen, bis du die Dehnung in den Waden spürst.',
    'Atme aus, drück die Platte mit den Ballen weg und halte eine Sekunde.',
  ],
  achten: [
    'Die Ballen brauchen festen Halt. Rutschen sie, setz die Füße etwas höher.',
    'Die Bewegung kommt nur aus dem Sprunggelenk, nicht aus den Knien.',
    'Die Knie nie ganz durchstrecken.',
    'Nicht federn: unten kurz bleiben, statt Schwung zu holen.',
  ],
};
