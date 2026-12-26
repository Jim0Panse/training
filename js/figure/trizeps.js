// Trizeps: am Kabel, ueber Kopf, im Liegen, vorgebeugt und mit den Haenden auf der Bank. Druecken am Kabel mit beiden Haenden steht in arme.js.
import { add, mix, mul, sub, dirDeg } from './mathe.js';
import { J } from './koerper.js';
import { figur, amRumpf, RUMPF, lage, X, Y } from './haltung.js';
import { ziehen, senken } from './uebung.js';
import { bank, querbank, BANK, SZ } from './geraete.js';
import { Mesh } from './formen.js';
import { mitHanteln, mitSZ, stand } from './frei.js';
import { kabelturm, amTurm, einhand, zugtau } from './kabelturm.js';
import { locker } from './schulter.js';
import { beuge, griffachse } from './arme.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 };

export function pressdownEinarmig() {
  const T = kabelturm({ ort: [0.2, 0.66], zu: [0, -1], hoehe: 1.98 }), H = [0, 0.893, -0.12], w = 77, S = amRumpf(H, w, RUMPF), u = (k) => mix(26, -76, k);
  const pose = (k) => { const g = beuge(S, mix(-86, -92, k), u(k), J.schulter[0] + 0.01); return figur({ huefte: H, rumpf: w, kopf: -4, bein: stand(-0.09, 0.13), arm: { griff: g.griff, achse: [-1, 0, 0], pol: g.pol }, armRe: locker(S) }); };
  return { ...O, pose, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: -24, el: 7, ziel: [0.05, 1.06, 0.2], breite: 2.4, hoehe: 2.35, schwenk: 10 } };
}
/** Ueber Kopf am Kabel: mit dem Ruecken zum Turm, die Oberarme bleiben neben dem Kopf */
export function ueberKopfKabel() {
  const T = kabelturm({ ort: [0, -1.12], zu: [0, 1], hoehe: 1.62 }), H = [0, 0.87, -0.04], w = 60, S = amRumpf(H, w, RUMPF), xe = () => J.schulter[0] - 0.035;
  const pose = (k) => {
    const u = mix(182, 32, k), g = beuge(S, mix(52, 36, k), u, mix(0.085, 0.12, k), xe()); // die Haende gehen nach vorn, vom Turm weg
    return figur({ huefte: H, rumpf: w, kopf: 2, bein: { knoechel: [0.12, 0.148, -0.32], vorn: [0.05, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, beinRe: { knoechel: [0.12, 0.075, 0.24], vorn: [0.1, 0, 1] }, arm: { griff: g.griff, achse: griffachse(6, u), pol: add(g.pol, [0.04, -0.015, 0]) }, einseitig: false });
  };
  return { ...O, pose, ...amTurm(T, zugtau(pose, T.quelle, -1, 0.2)), KAMERA: { az: 24, el: 7, ziel: [0, 1.06, -0.3], breite: 2.5, hoehe: 2.4, schwenk: 10 } };
}
/** Ueber Kopf mit einer Kurzhantel: beide Handflaechen tragen die obere Scheibe, die Hantel haengt senkrecht */
export function ueberKopfKH() {
  const H = [0, 0.505, 0], w = 96, S = amRumpf(H, w, RUMPF), bein = { knoechel: [0.2, 0.075, 0.42], vorn: [0.25, 1, 0.5] };
  // Handgelenk am Ende des Unterarms, die Hantel haengt zwischen den Haenden
  const g = (k) => { const u = mix(222, 97, k), E = add([J.schulter[0] - 0.035, S[1] + 0.045, S[2]], mul(dirDeg(mix(84, 93, k)), 0.28)); return { u, E, ort: add([0.075, E[1], E[2]], mul(dirDeg(u), 0.2)) }; };
  const pose = (k) => { const { E, ort } = g(k); return figur({ huefte: H, rumpf: w, kopf: 4, bein, arm: { ort, oben: [0, -1, 0], finger: [-0.8, 0, -0.45], pol: add(sub(E, mul(add([J.schulter[0], S[1], S[2]], ort), 0.5)), [0.03, 0, 0]) } }); };
  const o = mitHanteln({ ...O, pose, KAMERA: { az: -22, el: 12, ziel: [0, 0.93, -0.02], breite: 2.1, hoehe: 2.2 } }, { nur: 'links', dazu: (m) => bank(m, { huefte: H, lehne: 98, sitz: 2, kopf: 0.52 }) });
  return { ...o, bewegt: (k) => { const p = g(k).ort, f = J.faust; return [lage(X, [0, 0, 1], [0, -1, 0], [-f[0], p[1] - 0.041, p[2] - 0.045 - f[1]])]; } };
}
/** Stirndruecken mit der SZ-Stange im Liegen */
export function stirn() {
  const H = [0, 0.565, 0], S = amRumpf(H, 180, RUMPF), u = (k) => mix(106, 207, k), G = SZ.aussen;
  const g = (k) => beuge(S, mix(97, 100, k), u(k), G.x, J.schulter[0] - 0.02), n = (k) => mul(dirDeg(u(k) + 90), -1);
  const pose = (k) => figur({ huefte: H, rumpf: 180, kopf: 0, bein: { knoechel: [0.2, 0.075, 0.42], vorn: [0.25, 1, 0.5] }, arm: { griff: g(k).griff, achse: mul(add(X, mul(n(k), G.neigung)), -1), pol: g(k).pol, fest: true } });
  return mitSZ({ ...O, ablauf: senken, pose, KAMERA: { az: 42, el: 15, ziel: [0, 0.68, -0.24], breite: 2.2, hoehe: 1.8 } }, (k) => [0, ...g(k).griff.slice(1)], n, G, { dazu: (m) => bank(m, { huefte: H }) });
}
/** Kickback vorgebeugt: die Oberarme liegen am Rumpf, die Unterarme gehen nach hinten */
export function kickback() {
  const H = [0, 0.79, -0.31], w = 24, S = amRumpf(H, w, RUMPF), o = w + 170;
  const pose = (k) => { const u = mix(-88, -161, k), g = beuge(S, o, u, J.schulter[0] + 0.03); return figur({ huefte: H, rumpf: w, kopf: -14, bein: stand(-0.02, 0.14), arm: { griff: g.griff, achse: griffachse(0, u), pol: g.pol } }); };
  return mitHanteln({ ...O, pose, KAMERA: { az: 24, el: 10, ziel: [0, 0.62, -0.08], breite: 2.0, hoehe: 1.65 } });
}
/** Dips an der Bank: die Haende hinter dem Koerper auf der Kante, die Fersen vorn */
export function bankDips() {
  // Oben sind die Arme fast gestreckt: hoeher kommt der Koerper nicht, sonst heben die Haende von der Bank ab
  const H = (k) => [0, mix(0.44, 0.275, k), mix(0.165, 0.185, k)], w = (k) => mix(94, 90, k);
  const pose = (k) => figur({ huefte: H(k), rumpf: w(k), kopf: 0, bein: { knoechel: [0.1, 0.088, 0.915], vorn: [0.08, 1, 0.2], sohle: [0, 0.94, -0.34], spitze: [0.12, 0.34, 0.94] }, arm: { ort: [0.215, BANK + 0.021, -0.03], oben: Y, finger: [-0.08, 0, 1], pol: [0.15, 0.2, -1] } });
  return {
    pose, REST: 0.5, ablauf: senken, PLATZ: 0, bewegt: () => [],
    geraet: () => { const m = new Mesh(); querbank(m, -0.13); return { fest: m.done(), teile: [] }; },
    KAMERA: { az: 28, el: 11, ziel: [0, 0.52, 0.28], breite: 2.1, hoehe: 1.5 },
  };
}
