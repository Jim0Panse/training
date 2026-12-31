// Widerstandsband: Uebungen im Stehen (Seitheben, Curls, Face Pulls, Auseinanderziehen) und alles, was ein Band kann: um Pfosten, Taille, beide Beine oder ein Sprunggelenk
// (benutzt von bandkraft.js, bandsprung.js, banddehnung.js). Es ist immer gespannt und laeuft an der Haut vorbei, nie hindurch.
import { add, sub, mul, mix, dot, norm, cross, dirDeg, smooth, toBone, toWorld } from './mathe.js';
import { Mesh } from './formen.js';
import { J, art } from './koerper.js';
import { figur, amRumpf, strecke, lage, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';
import { gummiband, bandpfosten, PFOSTEN } from './geraete.js';
import { stand, STEH } from './frei.js';
import { beuge, griffachse } from './arme.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 }, rad = (g) => g * Math.PI / 180;
/** Gespiegelt auf die rechte Seite */
export const r = ([x, y, z]) => [-x, y, z];
/** Mitte der Faust */
export const faust = (f) => add(f.o, mul(f.Y, J.faust[1] - J.handgelenk[1]));
/** Band in der linken Faust f: es kommt von `von`, laeuft quer durch die Faust, das kurze Ende haengt heraus.
 *  daumen: 1 = es kommt an der Daumenseite herein, -1 = an der Kleinfingerseite. ende: Richtung des kurzen Endes */
export function inDerFaust(f, von, daumen, ende = [0.012, -0.1, -0.015]) {
  const m = faust(f), s = mul(f.stab, 0.05 * daumen), rein = add(m, s), raus = sub(m, s);
  return [[von, rein], [rein, raus], [raus, add(raus, ende)]];
}
/** Stuecke der linken Seite, gespiegelt fuer rechts, dazu Stuecke in der Mitte */
export const beide = (links, mitte = []) => [...links, ...links.map(([a, b]) => [r(a), r(b)]), ...mitte].map(([a, b]) => strecke(a, b));
export const baender = (n, bau = () => {}) => () => { const m = new Mesh(); bau(m); return { fest: m.done(), teile: Array.from({ length: n }, () => gummiband().done()) }; };
/** Das Band liegt unter beiden Fuessen. p: wo es am linken Fuss aussen hervorkommt */
export const unterDenFuessen = (p) => [[r(p), p]];

/** Pfosten bei ort [x, z]. weg: dorthin zeigt sein Standfuss, also vom Sportler weg: 'vorn', 'rechts' oder 'hinten' */
export function pfosten(m, [x, z], weg = 'vorn') {
  const M = { vorn: lage(X, Y, Z, [x, 0, z]), rechts: lage(Z, Y, [-1, 0, 0], [x, 0, z]), hinten: lage([-1, 0, 0], Y, [0, 0, -1], [x, 0, z]) }[weg];
  m.versetzt(M, () => bandpfosten(m, 0));
}
/** Schlaufe um den Pfosten P [x, y, z]: Stuecke von a zu seiner einen Seite, hinten herum und von der anderen Seite zu b */
export function umPfosten(P, a, b = a) {
  const v = sub(mul(add(a, b), 0.5), P), d = Math.abs(v[0]) > Math.abs(v[2]) ? [Math.sign(v[0]), 0, 0] : [0, 0, Math.sign(v[2])], R = PFOSTEN + 0.008;
  let n = mul(cross(Y, d), R); if (dot(sub(a, b), n) < 0) n = mul(n, -1);
  const h = mul(d, -R), c1 = add(add(P, n), mul(h, -1)), c2 = add(sub(P, n), mul(h, -1)), h1 = add(add(P, n), h), h2 = add(sub(P, n), h);
  return [[a, c1], [c1, h1], [h1, h2], [h2, c2], [c2, b]];
}
export const UM_PFOSTEN = 5;
const TEILE = 16, TAILLE = 1.08;
/** Band um die Taille und zum Pfosten P. B: Becken aus figur(). Es liegt auf der Seite an, die vom Pfosten weg zeigt, und laeuft als Tangente zu ihm */
export function umTaille(B, P) {
  const [a, vor, hint] = art === 'w' ? [0.128, 0.091, 0.087] : [0.149, 0.104, 0.096], q = toBone(B, P), R = 0.009, e = 2 / 2.3, hoch = (v) => Math.sign(v) * Math.abs(v) ** e;
  const p = (g) => { const s = Math.sin(g); return [(a + R) * hoch(Math.cos(g)), TAILLE, ((s > 0 ? vor : hint) + R) * hoch(s)]; };
  const sieht = (g) => { const o = p(g), t = sub(p(g + 1e-3), p(g - 1e-3)); return t[2] * (q[0] - o[0]) - t[0] * (q[2] - o[2]); }; // > 0: diese Stelle zeigt zum Pfosten
  const zu = Math.atan2(q[2], q[0]), grenze = (s) => { let i = 0, j = Math.PI; for (let n = 0; n < 24; n++) { const m = (i + j) / 2; if (sieht(zu + s * m) > 0) i = m; else j = m; } return zu + s * i; };
  const g0 = grenze(1), g1 = grenze(-1) + 2 * Math.PI, w = (g) => toWorld(B, p(g)), bogen = Array.from({ length: TEILE }, (_, i) => [w(mix(g0, g1, i / TEILE)), w(mix(g0, g1, (i + 1) / TEILE))]);
  return [...bogen, ...umPfosten(P, bogen[0][0], bogen[TEILE - 1][1])];
}
export const UM_TAILLE = TEILE + UM_PFOSTEN;
/** Band, das von A nach B straff um Koerperteile laeuft: Punkte, die sich glatt ziehen und aus den Huellen [Ende, Ende, Radius] heraus rutschen. ueber: auf dieser Seite geht es vorbei */
export function gespannt(A, B, ueber, huellen, n = 9) {
  const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return add(add(mul(A, u * u), mul(ueber, 2 * u * t)), mul(B, t * t)); });
  for (let runde = 0; runde < 120; runde++) for (let i = 1; i < n; i++) {
    let q = sub(mul(add(p[i - 1], p[i + 1]), 0.85), mul(p[i], 0.7)); // etwas ueber das Ziel hinaus, so ist das Band schneller straff
    for (const [a, b, R] of huellen) { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(q, a), d) / dot(d, d))), c = add(a, mul(d, t)), v = sub(q, c), l = Math.hypot(...v); if (l < R) q = add(c, mul(v, R / l)); }
    p[i] = q;
  }
  return p.slice(1).map((q, i) => [p[i], q]);
}
/** Schlaufe vorn um das linke Sprunggelenk, knapp unter den Knoecheln: Punkte am Fuss (im Stand gemessen) von innen nach aussen */
export const FUSSSCHLAUFE = [[0.041, 0.09, 0], [0.048, 0.093, 0.042], [0.074, 0.095, 0.066], [0.112, 0.095, 0.067], [0.138, 0.093, 0.044], [0.146, 0.09, 0]];
/** Schlaufe um beide Beine. li, re: Knochen aus figur() (re: f.re oder derselbe), mass: { y, x, z, rx, rz } Querschnitt am Knochen */
export function umBeide(li, re, { y, x, z, rx, rz }) {
  const l = [90, 60, 30, 0, -30, -60, -90].map((g) => [x + (rx + 0.0085) * Math.cos(rad(g)), y, z + (rz + 0.0085) * Math.sin(rad(g))]), L = l.map((p) => toWorld(li, p)), R = l.map((p) => r(toWorld(re, p))), kette = (k) => k.slice(1).map((p, i) => [k[i], p]);
  return [...kette(L), ...kette(R), [L[0], R[0]], [L[6], R[6]]];
}
export const UM_BEIDE = 14;
export const alle = (l) => l.map(([a, b]) => strecke(a, b));

export const STEHKAMERA = { az: 50, el: 7, ziel: [0, 0.98, 0], breite: 2.05, hoehe: 2.05 };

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
