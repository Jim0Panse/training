// Gewichtheben: Umsetzen, Stossen, Reissen und Thruster. Jede Uebung ist eine Reihe von Schluesselhaltungen, k ist die Zeit.
import { add, mul, mix, norm, dirDeg, schluessel } from './mathe.js';
import { figur, amRumpf, ballen, Y } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { mitStange } from './frei.js';
import { mitRuhe } from './rumpf.js';
import { VORN, neigung, ablage } from './kniebeuge.js';
import { J } from './koerper.js';

const KAMERA = { az: 38, el: 8, ziel: [0, 1.06, -0.02], breite: 2.5, hoehe: 2.55 };
const RACK = 0.31; // Griffweite: die Haende liegen knapp neben den Schultern
const UEBER = [0.9, -1, 0.1], ZUG = [0.8, 0, -1], HOCH = [1, 0.55, -0.35], FERSE = J.zehen[2];
/** Fuss: [zur Seite, Hoehe des Ballens, Ort der Ferse nach vorn, Ferse angehoben (Grad)] */
const fuss = ([x, y, z, w]) => { const f = ballen([x, y + 0.018, z + FERSE], Y, norm([0.18, 0, 1]), w); return { knoechel: f.knoechel, vorn: [0.22, 0, 1], fuss: f.fuss, zehen: f.zehen }; };
/** Neigung des Rumpfs, bei der die Stange auf den Schultern ueber dem Fuss steht */
const aufrecht = (z) => neigung(VORN.s, VORN.f, 0.045 - z);
/**
 * liste: [[Zeit, { h: [Hoehe, vor] der Huefte, w: Rumpf, bar: [Hoehe, vor], rack: 1 = Stange liegt vorn auf den Schultern, pol: Ellbogen, li, re: Fuesse, kopf }], ...]
 * x: Griffweite, die Haende bleiben die ganze Zeit an derselben Stelle der Stange. tief: siehe ablage()
 */
function heben(liste, x, takt, kamera, tief = 0.25) {
  const bei = schluessel(liste);
  const mitte = (k) => { const s = bei(k), a = amRumpf([0, ...s.h], s.w, VORN.s, VORN.f); return [0, mix(s.bar[0], a[1], s.rack), mix(s.bar[1], a[2], s.rack)]; };
  const pose = (k) => {
    const s = bei(k), m = mitte(k), gx = x > 0.35 ? x + J.schulter[0] - 0.208 : x, o = dirDeg(s.w), v = dirDeg(s.w - 90), r = add([0.55, 0, 0], add(v, mul(o, 0.1 - tief))), u = 5 * s.rack * (1 - s.rack); // u: der Ellbogen dreht unter der Stange durch
    return figur({ huefte: [0, ...s.h], rumpf: s.w, kopf: s.kopf, bein: fuss(s.li), beinRe: fuss(s.re), einseitig: false, arm: { griff: [gx, m[1], m[2]], achse: [-1, 0, 0], pol: add(s.pol.map((p, i) => mix(p, r[i], s.rack)), [0.3 * u, -u, 0]), fest: true, ...(s.rack ? ablage(s.w, s.rack, tief) : {}) } });
  };
  return mitStange({ ...eigenerTakt(takt), ...mitRuhe(pose, { hueft: 40, knie: 40, heb: x > 0.35 ? 70 : 40, flach: false }), PLATZ: [1, 0, 2], KAMERA: { ...KAMERA, ...kamera } }, mitte);
}
/** Die Haltungen vom Boden bis in den Stand mit der Stange auf den Schultern */
const STAND = { h: [0.908, -0.025], w: aufrecht(-0.025), rack: 1, bar: [1.42, 0.08], kopf: -2 };
const BODEN = { h: [0.504, -0.34], w: 33, bar: [0.225, 0.115], rack: 0, pol: ZUG, li: [0.13, 0, -0.02, 0], re: [0.13, 0, -0.02, 0], kopf: -24 };
const KNIE = { h: [0.68, -0.29], w: 40, bar: [0.452, 0.1], kopf: -20 };
const umsatz = (t) => [
  [t, BODEN], [t + 0.9, KNIE], [t + 1.3, { h: [0.8, -0.085], w: 72, bar: [0.735, 0.1], kopf: -8 }],
  [t + 1.55, { h: [0.965, 0.005], w: 95, bar: [1.0, 0.115], pol: HOCH, li: [0.13, 0, -0.02, 38], re: [0.13, 0, -0.02, 38], kopf: -2 }],
  [t + 1.8, { h: [0.87, -0.05], w: 88, bar: [1.24, 0.17], pol: [1, -0.1, 0.25], li: [0.15, 0.01, -0.02, 14], re: [0.15, 0.01, -0.02, 14] }],
  [t + 2.1, { h: [0.7, -0.13], w: aufrecht(-0.13), bar: [1.2, 0.07], rack: 1, li: [0.17, 0, -0.02, 0], re: [0.17, 0, -0.02, 0], kopf: -6 }],
  [t + 2.4, { h: [0.69, -0.135], w: aufrecht(-0.135) }], [t + 3.5, STAND],
];
/** Zurueck auf den Boden, ab der Haltung mit der Stange vor den Schultern */
const ablassen = (t) => [
  [t, STAND], [t + 0.3, { h: [0.88, -0.05], w: 87, bar: [1.25, 0.18], rack: 0.1, pol: [1, -0.2, 0.3] }], [t + 0.55, { h: [0.86, -0.09], w: 84, bar: [1.02, 0.14], rack: 0, pol: [1, 0.2, -0.2] }],
  [t + 0.9, { h: [0.8, -0.13], w: 66, bar: [0.735, 0.1], pol: ZUG, li: [0.15, 0, -0.02, 0], re: [0.15, 0, -0.02, 0], kopf: -10 }], [t + 1.4, KNIE], [t + 2.2, BODEN],
];
export function umsetzen() {
  return heben([...umsatz(0.4), ...ablassen(4.3), [7.2, BODEN]], RACK, {
    T: 7.2, luft: [[0, 0.85], [0.35, 1], [1.7, 1], [3.6, 0], [4.3, 0.1], [6.9, 0.85]], last: [[0, 0.4], [0.7, 0.8], [1.9, 1], [2.6, 0.9], [3.9, 0.5], [4.6, 0.5], [6, 0.65], [7.1, 0.4]],
    phasen: [[0, 'hoch'], [1.72, 'fang'], [2.7, 'stand'], [4.3, 'ab']],
  });
}
/** Umsetzen, dann im Ausfallschritt ueber Kopf stossen */
export function stossen() {
  const T = 11.2, U = { bar: [1.985, 0.0], rack: 0, pol: UEBER };
  return heben([
    ...umsatz(0.4), [4.3, STAND], [4.75, { h: [0.8, -0.05], w: aufrecht(-0.05) }],
    [5.05, { h: [0.955, -0.01], w: 91, bar: [1.6, 0.07], rack: 0, pol: [0.5, -1, 0.5], li: [0.15, 0, -0.02, 30], re: [0.15, 0, -0.02, 30], kopf: -10 }],
    [5.35, { h: [0.76, -0.03], w: 90, bar: [1.845, 0.01], pol: UEBER, li: [0.12, 0, 0.34, 0], re: [0.12, 0, -0.5, 48], kopf: 0 }],
    [5.9, { h: [0.755, -0.03] }], [6.6, { h: [0.84, -0.01], bar: [1.925, 0.01], li: [0.13, 0, 0.12, 0], re: [0.12, 0, -0.48, 40] }],
    [7.3, { h: [0.905, -0.02], w: 89, ...U, re: [0.15, 0, -0.02, 0], li: [0.14, 0, 0.05, 0] }], [7.6, { li: [0.15, 0, -0.02, 0] }], [8.1, {}],
    ...ablassen(8.75), [T, BODEN],
  ], RACK, {
    T, luft: [[0, 0.85], [0.35, 1], [1.7, 1], [3.4, 0], [4.4, 1], [5.2, 1], [6.8, 0.1], [8, 0.9], [10, 0.2], [11.1, 0.85]], last: [[0, 0.4], [0.7, 0.8], [1.9, 1], [3.9, 0.55], [4.7, 0.75], [5.3, 1], [7.6, 0.7], [9, 0.5], [10, 0.65], [11, 0.4]],
    phasen: [[0, 'hoch'], [1.72, 'fang'], [2.7, 'stand'], [4.3, 'stoss'], [5.95, 'fuesse'], [8.1, 'ab']],
  }, { ziel: [0, 1.12, -0.04], hoehe: 2.65 });
}
/** Reissen: mit breitem Griff in einem Zug ueber Kopf */
export function reissen() {
  const F = (w) => ({ li: [0.15, 0, -0.02, w], re: [0.15, 0, -0.02, w] }), OBEN = [1, -0.6, -0.15], B = { ...BODEN, h: [0.482, -0.35], w: 30, ...F(0) }, K = { h: [0.695, -0.3], w: 36, bar: [0.482, 0.1], kopf: -20 };
  return heben([
    [0.4, B], [1.35, K], [1.75, { h: [0.82, -0.075], w: 76, bar: [0.8, 0.105], kopf: -8 }],
    [2, { h: [0.965, 0.005], w: 95, bar: [1.12, 0.12], pol: HOCH, ...F(38), kopf: -2 }], [2.25, { h: [0.86, -0.05], w: 88, bar: [1.5, 0.13], pol: [1, 0.1, -0.3], ...F(12) }],
    [2.55, { h: [0.68, -0.15], w: 77, bar: [1.72, -0.02], pol: OBEN, ...F(0), kopf: -6 }], [2.9, { h: [0.67, -0.155], bar: [1.71, -0.02] }], [4, { h: [0.905, -0.02], w: 88, bar: [1.955, -0.005], kopf: 0 }], [4.7, {}],
    [5.35, { h: [0.84, -0.09], w: 80, bar: [1.2, 0.14], pol: [1, 0.2, -0.2], kopf: -6 }], [5.8, { h: [0.81, -0.12], w: 70, bar: [0.8, 0.105], pol: ZUG }], [6.4, K], [7.2, B], [7.6, B],
  ], 0.43, {
    T: 7.6, luft: [[0, 0.85], [0.35, 1], [2.2, 1], [4, 0], [4.7, 0.2], [7.2, 0.85]], last: [[0, 0.4], [0.7, 0.8], [2.2, 1], [3, 0.9], [4.4, 0.55], [5, 0.5], [6.4, 0.65], [7.4, 0.4]],
    phasen: [[0, 'hoch'], [2.1, 'fang'], [3, 'stand'], [4.7, 'ab']],
  }, { az: 46, ziel: [0, 1.1, -0.04], breite: 2.6, hoehe: 2.6 });
}
/** Thruster: Frontkniebeuge und Schulterdruecken in einer Bewegung */
export function thruster() {
  const F = { li: [0.17, 0, 0, 0], re: [0.17, 0, 0, 0] }, S = { ...STAND, ...F, pol: [0.45, -1, 0.55] }, Z = -0.2;
  return heben([
    [0.2, S], [1.9, { h: [0.43, Z], w: aufrecht(Z), kopf: -18 }], [2.05, {}], [2.85, { h: [0.87, -0.05], w: aufrecht(-0.05), kopf: -8 }],
    [3.05, { h: [0.915, -0.02], w: 90, bar: [1.56, 0.07], rack: 0, li: [0.17, 0, 0, 14], re: [0.17, 0, 0, 14] }], [3.6, { h: [0.908, -0.02], w: 89, bar: [1.985, 0], pol: UEBER, ...F, kopf: 0 }], [4, {}], [4.9, { bar: [1.52, 0.08], pol: [0.45, -1, 0.55], kopf: -8 }], [5.3, S], [5.5, S],
  ], RACK, {
    T: 5.5, luft: [[0, 0.7], [1.7, 1], [2.2, 1], [3.7, 0], [5.4, 0.7]], last: [[0, 0.4], [1.9, 0.8], [2.6, 1], [3.6, 0.95], [4.2, 0.6], [5.4, 0.4]],
    phasen: [[0, 'ab'], [2.0, 'hoch'], [3.05, 'druck'], [4, 'zurueck']],
  }, { ziel: [0, 1.1, -0.02], hoehe: 2.6 }, 0.62);
}
