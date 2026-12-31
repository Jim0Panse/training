// Widerstandsband im Stehen: Seitheben, Curls, Face Pulls und Auseinanderziehen. Das Band ist immer gespannt und laeuft an der Haut vorbei, nie hindurch.
import { add, sub, mul, mix, dirDeg, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { J } from './koerper.js';
import { figur, amRumpf, strecke, RUMPF } from './haltung.js';
import { ziehen } from './uebung.js';
import { gummiband, bandpfosten, PFOSTEN } from './geraete.js';
import { stand, STEH } from './frei.js';
import { beuge, griffachse } from './arme.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 }, rad = (g) => g * Math.PI / 180, r = ([x, y, z]) => [-x, y, z];
/** Mitte der Faust */
const faust = (f) => add(f.o, mul(f.Y, J.faust[1] - J.handgelenk[1]));
/** Band in der linken Faust f: es kommt von `von`, laeuft quer durch die Faust, das kurze Ende haengt heraus.
 *  daumen: 1 = es kommt an der Daumenseite herein, -1 = an der Kleinfingerseite. ende: Richtung des kurzen Endes */
function inDerFaust(f, von, daumen, ende = [0.012, -0.1, -0.015]) {
  const m = faust(f), s = mul(f.stab, 0.05 * daumen), rein = add(m, s), raus = sub(m, s);
  return [[von, rein], [rein, raus], [raus, add(raus, ende)]];
}
/** Stuecke der linken Seite, gespiegelt fuer rechts, dazu Stuecke in der Mitte */
const beide = (links, mitte = []) => [...links, ...links.map(([a, b]) => [r(a), r(b)]), ...mitte].map(([a, b]) => strecke(a, b));
const baender = (n, bau = () => {}) => () => { const m = new Mesh(); bau(m); return { fest: m.done(), teile: Array.from({ length: n }, () => gummiband().done()) }; };
/** Das Band liegt unter beiden Fuessen. p: wo es am linken Fuss aussen hervorkommt */
const unterDenFuessen = (p) => [[r(p), p]];

const STEHKAMERA = { az: 50, el: 7, ziel: [0, 0.98, 0], breite: 2.05, hoehe: 2.05 };

/** Seitheben: mit beiden Fuessen auf der Mitte des Bands */
export function seithebenBand() {
  const H = [0, STEH, -0.02], S = amRumpf(H, 88, RUMPF), F = [0.198, 0.0095, 0.045];
  const pose = (k) => {
    const g = rad(mix(11, 87, k)), l = 0.56;
    return figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(-0.01), arm: { griff: [J.schulter[0] + l * Math.sin(g), S[1] - l * Math.cos(g), S[2] + mix(0.05, 0.13, k)], achse: [0, mix(0, -0.12, k), 1], pol: [0.15, mix(0, 0.5, k), -1] } });
  };
  return { ...O, REST: 0.8, ARMRUHE: false, pose, bewegt: (k) => beide(inDerFaust(pose(k).griff, F, -1, [0.004, -0.1, 0.012]), unterDenFuessen(F)), geraet: baender(7), KAMERA: { ...STEHKAMERA, el: 12 } };
}
/** Bizepscurls: die Handflaechen drehen sich auf dem Weg nach oben */
export function curlBand() {
  const H = [0, STEH, -0.03], S = amRumpf(H, 89, RUMPF), F = [0.187, 0.0095, 0.06];
  const pose = (k) => { const u = mix(-78, 52, k), b = beuge(S, mix(-90, -82, k), u, J.schulter[0] + mix(0.055, 0.02, k)); return figur({ huefte: H, rumpf: 89, kopf: -2, bein: stand(-0.02, 0.13), arm: { griff: b.griff, achse: griffachse(mix(45, 90, smooth(0.05, 0.5, k)), u), pol: b.pol } }); };
  return { ...O, pose, bewegt: (k) => beide(inDerFaust(pose(k).griff, F, -1, [0.03, -0.095, 0.01]), unterDenFuessen(F)), geraet: baender(7), KAMERA: STEHKAMERA };
}
/** Face Pull: das Band liegt auf Augenhoehe um einen Pfosten, ein Ende in jeder Hand */
export function facePullBand() {
  const H = [0, 0.9, -0.34], w = 93, S = amRumpf(H, w, RUMPF), P = [0, 1.6, 0.98], V = [PFOSTEN + 0.008, P[1], P[2]], HI = [PFOSTEN + 0.008, P[1], P[2] + PFOSTEN + 0.008];
  const pose = (k) => figur({
    huefte: H, rumpf: w, kopf: 0, bein: { knoechel: [0.13, 0.075, -0.46], vorn: [0.1, 0, 1] }, beinRe: { knoechel: [0.13, 0.075, -0.14], vorn: [0.1, 0, 1] },
    arm: { griff: [mix(0.09, 0.235, k), mix(S[1] + 0.07, S[1] + 0.15, k), S[2] + mix(0.561, 0.135, k)], achse: [mix(0.18, 0.62, k), mix(0.3, 0.12, k), -1], pol: [1, mix(-0.15, 0.05, k), mix(-0.2, -0.35, k)] },
  });
  return {
    ...O, pose, einseitig: false, bewegt: (k) => beide([...inDerFaust(pose(k).griff, V, -1, [0.035, -0.085, mix(-0.01, 0.03, k)]), [V, HI]], [[r(HI), HI]]),
    geraet: baender(9, (m) => bandpfosten(m, P[2])), KAMERA: { az: -36, el: 9, ziel: [0, 1.04, 0.24], breite: 2.4, hoehe: 2.35, schwenk: 10 },
  };
}
/** Auseinanderziehen: das Band vor der Brust, die Arme oeffnen sich im Bogen bis zur Seite */
export function auseinander() {
  const H = [0, STEH, -0.02], S = amRumpf(H, 89, RUMPF);
  const pose = (k) => {
    const g = rad(mix(3, 80, k)), l = mix(0.598, 0.576, k), c = Math.cos(g), s = Math.sin(g);
    return figur({ huefte: H, rumpf: 89, kopf: -1, bein: stand(-0.01), arm: { griff: [J.schulter[0] + l * s, S[1] + mix(-0.02, -0.03, k), S[2] + l * c], achse: [-c, 0, s], pol: [c, mix(-0.55, -0.35, k), -s], blatt: true } });
  };
  return {
    ...O, pose, bewegt: (k) => { const [[, rein], ...rest] = inDerFaust(pose(k).griff, [0, 0, 0], 1, [0.01, -0.1, 0]); return beide(rest, [[r(rein), rein]]); },
    geraet: baender(5), KAMERA: { ...STEHKAMERA, az: -26, el: 15, ziel: [0, 1.0, 0.05] },
  };
}
