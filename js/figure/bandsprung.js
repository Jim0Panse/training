// Explosiv mit dem Widerstandsband: Weitsprung, Skatersprung und Kniehebelauf gegen das Band um die Taille, Rumpfdrehung.
import { mix } from './mathe.js';
import { eigenerTakt } from './uebung.js';
import { figur } from './haltung.js';
import { schiebe } from './maschine.js';
import { Mesh } from './formen.js';
import { inDerFaust, baender, pfosten, umPfosten, umTaille, UM_PFOSTEN, UM_TAILLE, alle } from './band.js';
import { weitsprung, skater } from './sprung.js';
import { kniehebelauf } from './laufen.js';
import { kabeldrehung } from './rumpf.js';

const HOCH = 0.98; // so hoch ist das Band am Pfosten befestigt, etwa auf Hoehe der Taille
/** Der Pfosten steht hinten und bleibt beim Sprung zurueck: das Band wird laenger. Danach blendet die Buehne aus */
export function weitsprungBand() {
  const o = weitsprung(false, { W: 1.15, schnitt: true }), Z0 = -1.02, n = o.geraet().teile.length;
  return {
    ...o, bewegt: (t) => { const z = Z0 - o.fahrt(t); return [...o.bewegt(t), schiebe([0, 0, z]), ...alle(umTaille(o.pose(t).gesaess, [0, HOCH, z]))]; },
    geraet: () => { const g = o.geraet(), m = new Mesh(); pfosten(m, [0, 0], 'hinten'); return { fest: g.fest, teile: [...g.teile.slice(0, n), m.done(), ...baender(UM_TAILLE)().teile] }; },
    KAMERA: { az: 58, el: 7, ziel: [0, 0.98, -0.62], breite: 3.3, hoehe: 2.4, schwenk: 9 },
  };
}
/** Der Pfosten steht rechts: nach links geht es gegen das Band, nach rechts zieht es mit */
export function skaterBand() {
  // Die Ellbogen sind staerker gebeugt als ohne Band, sonst schlagen die Unterarme dagegen
  const beugt = ([o, e, a, i]) => [o, 64 + 0.5 * e, a, i], o = skater({ rund: (s) => ({ ...s, al: beugt(s.al), ar: beugt(s.ar) }) }), P = [-1.42, HOCH - 0.06, -0.04];
  return { ...o, bewegt: (t) => alle(umTaille(o.pose(t).gesaess, P)), geraet: baender(UM_TAILLE, (m) => pfosten(m, [P[0], P[2]], 'rechts')), KAMERA: { az: 26, el: 8, ziel: [-0.42, 0.92, 0], breite: 3.1, hoehe: 2.2, schwenk: 10 } };
}
export function kniehebelaufBand() {
  const o = kniehebelauf({ w: 79 }), P = [0, HOCH, -1.12];
  return { ...o, bewegt: (t) => alle(umTaille(o.pose(t).gesaess, P)), geraet: baender(UM_TAILLE, (m) => pfosten(m, [P[0], P[2]], 'hinten')), KAMERA: { az: 58, el: 7, ziel: [0, 0.98, -0.46], breite: 2.7, hoehe: 2.3, schwenk: 9 } };
}
/** Drehung aus Huefte und Rumpf: schnell vom Pfosten weg, langsam zurueck */
export function drehungBand() {
  const o = kabeldrehung(), P = [-1.15, 1.27, 0.12];
  const takt = eigenerTakt({ T: 3.6, k: [[0.3, 0], [0.86, 1], [1.35, 1], [3.3, 0]], luft: [[0, 1], [0.86, 0], [1.3, 0], [3.4, 1]], last: [[0, 0.7], [0.3, 0.9], [0.6, 1], [1.35, 0.8], [3.3, 0.5], [3.6, 0.7]], phasen: [[0, 'hoch'], [1.35, 'ab']] });
  return {
    ...o, ...takt, LOGO: undefined, bewegt: (k) => { const [[, rein], ...rest] = inDerFaust(o.pose(k).griff, P, 1); rest[0][1] = [rest[0][1][0], rest[0][1][1] - 0.075, rest[0][1][2]]; rest[1] = [rest[0][1], [rest[0][1][0] + 0.012, rest[0][1][1] - 0.1, rest[0][1][2] - 0.015]]; return alle([...umPfosten(P, rein), ...rest]); },
    geraet: baender(UM_PFOSTEN + 2, (m) => pfosten(m, [P[0], P[2]], 'rechts')),
  };
}
