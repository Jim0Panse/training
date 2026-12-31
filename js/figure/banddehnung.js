// Dehnen mit dem Widerstandsband: Sprunggelenk, Latissimus, Oberschenkel vorne in Bauchlage, Innenseite der Oberschenkel.
import { add, sub, mul, mix, norm, dirDeg, toWorld } from './mathe.js';
import { J, L } from './koerper.js';
import { figur, amKoerper, amRumpf, aufSchenkel, rumpfLage, RUMPF, X, Y } from './haltung.js';
import { DEHNEN, ziehen } from './uebung.js';
import { matte, MATTE, LIEGE, KNIE_Y, SPANN } from './geraete.js';
import { r, faust, inDerFaust, baender, pfosten, umPfosten, UM_PFOSTEN, FUSSSCHLAUFE, alle } from './band.js';
import { mitRuhe } from './rumpf.js';
import { flachArm } from './bruecke.js';
import { anHuefte } from './schulter.js';

const schulter = (o, s = 1) => amKoerper(rumpfLage(o).rumpf).p([J.schulter[0] * s, J.schulter[1], J.schulter[2]]);
/** Knie vorn ueber die Zehen schieben, das Band zieht das Sprungbein nach hinten. Der Pfosten steht hinten, das Band ist tief befestigt */
export function sprunggelenkBand() {
  const A = [0.1, MATTE + 0.075, 0.2], K = [0.095, KNIE_Y, A[2] - 0.31], P = [0.06, 0.1, -1.02];
  const pose = (k) => {
    const g = mix(0, 19, k) * Math.PI / 180, H = [0, K[1] + L.oberschenkel * Math.cos(g), K[2] + L.oberschenkel * Math.sin(g)];
    const o = { huefte: H, rumpf: mix(80, 74, k), kopf: mix(6, 10, k), einseitig: true, bein: { knoechel: A, vorn: [0.06, 0.3, 1], spitze: [0.06, 0, 1] }, beinRe: { ober: sub(K, [J.huefte[0], H[1], H[2]]), unter: [0, 0, -1], streck: SPANN, vorn: [0, -0.2, 1] } };
    return figur({ ...o, arm: aufSchenkel(figur({ ...o, arm: anHuefte(H) }), { t: 0.1, x: 0.015, quer: 0.05 }), armRe: anHuefte(H) });
  };
  return {
    ...mitRuhe(pose, { hueft: 40, knie: 45, heb: 30, einseitig: true }), ablauf: ziehen, PLATZ: 1,
    bewegt: (k) => { const f = pose(k).fuss, R = FUSSSCHLAUFE.map((p) => toWorld(f, p)); return alle([...R.slice(1).map((p, i) => [R[i], p]), ...umPfosten(P, R[5], R[0])]); },
    geraet: baender(5 + UM_PFOSTEN, (m) => { matte(m, -0.72, 0.46); pfosten(m, [P[0], P[2]], 'hinten'); }), KAMERA: { az: 40, el: 11, ziel: [0, 0.56, -0.2], breite: 1.95, hoehe: 1.5 },
  };
}
/** Der linke Arm haengt lang im Band, Huefte nach hinten, Brust Richtung Boden */
export function latBand() {
  const P = [0.12, 1.32, 1.02], M = add(P, [0, 0, -0.04]);
  const pose = (k) => {
    const o = { huefte: [0, mix(0.89, 0.8, k), mix(-0.12, -0.4, k)], rumpf: mix(76, 24, k), neige: -9 * k, kopf: { nick: mix(0, 4, k) }, bein: { knoechel: [0.14, 0.075, -0.08], vorn: [0.14, 0, 1] } }, S = schulter(o), z = norm(sub(M, S));
    return figur({ ...o, arm: { griff: add(S, mul(z, 0.6)), achse: [-0.25, 1, 0], pol: [1, -0.5, -0.2], blatt: true }, armRe: aufSchenkel(figur({ ...o, arm: anHuefte([0, 0.9, 0]) }), { t: mix(0.42, 0.2, k), pol: [1, 0.1, -0.6] }) });
  };
  return {
    ...DEHNEN, ...mitRuhe(pose, { hueft: 25, knie: 15, heb: 110, flach: false, flachRe: true, einseitig: true }), PLATZ: 1,
    bewegt: (k) => { const [[, rein], ...rest] = inDerFaust(pose(k).griff, P, 1); return alle([...umPfosten(P, rein), ...rest]); },
    geraet: baender(UM_PFOSTEN + 2, (m) => pfosten(m, [P[0], P[2]])), KAMERA: { az: 52, el: 8, ziel: [0, 0.92, 0.2], breite: 2.3, hoehe: 2.1, schwenk: 10 },
  };
}
/** Bauchlage: das Band liegt um den linken Fussruecken und laeuft ueber die Schulter zur linken Hand, der Ellbogen liegt vorn auf */
export function quadBand() {
  const H = [0, LIEGE, -0.02], o = { huefte: H, liegt: true, rumpf: 1, kopf: -4 };
  const pose = (k) => {
    const S = schulter(o), t = mix(183, 178, k), y = MATTE + 0.047, dy = S[1] - y, E = [S[0] + 0.05, y, S[2] + Math.sqrt(0.285 ** 2 - dy * dy - 0.0025)], u = mix(112, 66, k), G = add(E, mul(dirDeg(u), 0.303)), d = dirDeg(0);
    return figur({
      ...o, einseitig: true, bein: { winkel: [t, t - mix(92, 124, k), 28], x: 0.06, xu: 0.02 }, beinRe: { winkel: [183, 183, 62], x: 0.09, xu: 0.09 },
      arm: { griff: G, achse: [-1, 0, 0], pol: sub(E, mul(add(S, G), 0.5)) }, armRe: { ort: add([0.24, S[1] - 0.066, S[2]], mul(d, 0.5)), oben: Y, finger: d, pol: [1, 0.3, 0] },
    });
  };
  return {
    ...DEHNEN, ...mitRuhe(pose, { hueft: 0, knie: 50, heb: 90, flach: false, flachRe: true, einseitig: true }), PLATZ: 1,
    bewegt: (k) => { const p = pose(k), R = FUSSSCHLAUFE.map((q) => toWorld(p.fuss, q)), [[, rein], ...rest] = inDerFaust(p.griff, H, 1, [0.03, -0.095, 0.01]); return alle([...R.slice(1).map((q, i) => [R[i], q]), [R[0], rein], [R[5], rein], ...rest]); },
    geraet: baender(9, (m) => matte(m, -1.02, 1.12)), KAMERA: { az: 40, el: 17, ziel: [0, 0.24, 0.04], breite: 2.35, hoehe: 1.35 },
  };
}
/** Rueckenlage: das gestreckte linke Bein sinkt im Band zur Seite, das rechte bleibt liegen */
export function adduktorenBand() {
  const H = [0, LIEGE, 0.1], S = amRumpf(H, 180, RUMPF);
  const pose = (k) => {
    const d = norm([mix(0.06, 0.9, k), mix(1, 0.62, k), mix(0.16, 0.2, k)]);
    return figur({
      huefte: H, liegt: true, rumpf: 180, kopf: 4, einseitig: true, bein: { ober: d, unter: d, streck: -4, vorn: [mix(0, -0.15, k), 0, -1] }, beinRe: { winkel: [-1.4, -1.8, 14], x: 0.08, xu: 0.08 },
      arm: { griff: [mix(0.2, 0.5, k), S[1] + mix(0.34, 0.24, k), S[2] + mix(0.26, 0.22, k)], achse: [mix(-0.5, -0.1, k), 0.85, mix(-0.05, 0.15, k)], pol: [1, -0.6, -0.1] }, armRe: flachArm(S, 0.38),
    });
  };
  return {
    ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 15, spreiz: 14, heb: 50, flach: false, flachRe: true, einseitig: true }), PLATZ: 1,
    bewegt: (k) => { const p = pose(k), s = (x) => toWorld(p.fuss, [x, 0.0, 0.09]), a = s(0.144), b = s(0.054), [[, rein], ...rest] = inDerFaust(p.griff, a, 1); return alle([[a, rein], [b, rein], [a, b], ...rest]); },
    geraet: baender(5, (m) => matte(m, -0.8, 1.05, 0.42)), KAMERA: { az: -28, el: 26, ziel: [0.2, 0.38, 0.06], breite: 2.35, hoehe: 1.75 },
  };
}
