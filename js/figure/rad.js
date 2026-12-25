// Raeder: Ergometer, Liegeergometer, Indoor Bike, Fahrrad, Air Bike. Die Fuesse stehen auf den Pedalen und drehen die Kurbel.
import { add, sub, mul, norm, dirDeg } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, ballen, lage, an, rechts, X, Y, Z } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { dreh, sitzUndLehne } from './maschine.js';
import { quer } from './rudersitz.js';
import { mitRuhe } from './rumpf.js';
import { atmen } from './laufen.js';
import { bodenlinien } from './sprung.js';
import { sattel, kurbel, pedal, KURBEL, PEDAL_X, gehaeuse, LAUFRAD, bildschirm, rennsattel, rennlaufrad, fahrradhelm, radschuh } from './geraete.js';

/**
 * C: Tretlager, H: Huefte, fuss: Neigung der Sohle (Grad), wenn das Pedal oben steht; D: Dauer einer Umdrehung.
 * arm(w): linker Arm beim Kurbelwinkel w (Bogenmass), armRe bekommt den der rechten Seite
 */
function rad({ C, H, rumpf, beuge = 0, fuss = 17, kopf = -4, D = 1, n = 4, arm, dreh: wiege = 0, bauen, teile = () => [], lagen = () => [], ruhe = {}, KAMERA, PLATZ = 1 }) {
  const T = D * n, w = (t) => 2 * Math.PI * t / D;
  // Pedal auf seiner Seite: Ort, Sohle (N) und Fussspitze (V)
  const tritt = (a) => { const g = (fuss - 9 * Math.sin(a)) * Math.PI / 180, N = [0, Math.cos(g), Math.sin(g)], V = [0, -Math.sin(g), Math.cos(g)]; return { p: add(C, [PEDAL_X, KURBEL * Math.cos(a), KURBEL * Math.sin(a)]), N, V }; };
  const bein = (a) => { const { p, N, V } = tritt(a), f = ballen(add(p, mul(N, 0.018)), N, V, 0); return { ...f, vorn: [0.06, 0.5, 1] }; };
  const pose = (t) => figur({ huefte: H, rumpf, beuge, kopf, dreh: wiege * Math.sin(w(t)), bein: bein(w(t)), beinRe: bein(w(t) + Math.PI), arm: arm(w(t)), armRe: arm(w(t) + Math.PI), einseitig: false });
  return {
    ...eigenerTakt(atmen(T, n / 4)), ...mitRuhe(pose, { hueft: 50, knie: 70, heb: 45, flach: false, ...ruhe }), PLATZ,
    bewegt: (t) => { const a = w(t); return [dreh(C, X, a * 180 / Math.PI), ...[[a, 1], [a + Math.PI, -1]].map(([v, s]) => { const { p, N, V } = tritt(v); return lage(X, N, V, [p[0] * s, p[1], p[2]]); }), ...lagen(t, a, pose(t))]; },
    geraet: () => { const m = new Mesh(); bauen(m); return { fest: m.done(), teile: [kurbel(C).done(), pedal().done(), pedal().done(), ...teile().map((q) => q.done())] }; },
    KAMERA: { az: 24, el: 8, ziel: [0, 0.97, 0.1], breite: 2.1, hoehe: 2.2, schwenk: 11, ...KAMERA },
  };
}
const halte = (griff, achse, pol = [0.7, -0.8, -0.4], mehr = {}) => () => ({ griff, achse, pol, ...mehr });
/** Rahmen auf zwei Querfuessen */
const fussgestell = (m, a, b) => { quer(m, a, 0.24); quer(m, b, 0.24); m.box([0, 0.062, (a + b) / 2], [0.032, 0.026, (b - a) / 2], 0.01, [X, Y, Z], 0); };

export function ergometer() {
  const C = [0, 0.35, 0.1], H = [0, 1.06, -0.18], G = [0.2, 1.24, 0.35], A = norm([-0.1, 0.45, 1]);
  return rad({
    C, H, rumpf: 76, arm: halte(G, A), bauen: (m) => {
      fussgestell(m, -0.5, 0.62);
      gehaeuse(m, C, 0.13); gehaeuse(m, [0, 0.36, 0.36], 0.25);
      m.beam([0, 0.07, -0.02], add(H, [0, -0.17, 0]), 0.026, 0); sattel(m, H);
      m.beam([0, 0.5, 0.4], [0, 1.2, 0.5], 0.028, 0); bildschirm(m, [0, 1.33, 0.5]);
      for (const s of [1, -1]) { const g = (q) => [q[0] * s, q[1], q[2]], a = add(G, mul(A, -0.085)), b = add(G, mul(A, 0.09)); m.cyl(g(a), g(b), 0.0175, 5); m.cyl(g(b), [0, 1.2, 0.5], 0.014, 1); }
    },
  });
}
export function indoorBike() {
  const C = [0, 0.34, 0.06], H = [0, 1.045, -0.2], G = [0.17, 1.12, 0.46];
  return rad({
    C, H, rumpf: 52, kopf: -26, D: 0.8, arm: halte(G, [-1, 0, 0.12], [0.8, -0.8, -0.3], { fest: true }), bauen: (m) => {
      fussgestell(m, -0.52, 0.72);
      m.plate([0, 0.36, 0.56], X, 0.235, 0.05, 4, 6);
      gehaeuse(m, C, 0.1); m.beam([0, 0.1, -0.3], [0, 0.9, 0.42], 0.03, 0); m.beam([0, 0.1, 0.05], add(H, [0, -0.17, -0.02]), 0.026, 0); m.beam([0, 0.36, 0.06], [0, 0.36, 0.3], 0.022, 0);
      for (const s of [1, -1]) m.beam([0.045 * s, 0.36, 0.56], [0.045 * s, 0.78, 0.36], 0.014, 0);
      m.beam([0, 0.85, 0.38], [0, 1.1, 0.46], 0.022, 1); sattel(m, H);
      m.cyl([-0.25, 1.12, 0.47], [0.25, 1.12, 0.47], 0.0175, 5); for (const s of [1, -1]) m.cyl([0.25 * s, 1.12, 0.47], [0.22 * s, 1.16, 0.62], 0.0175, 5);
      bildschirm(m, [0, 1.22, 0.58], 0.08);
    },
    KAMERA: { ziel: [0, 0.87, 0.08], hoehe: 2.0 },
  });
}
/** Rennrad: tiefer Oberkoerper, Haende auf den Bremsgriffen, dazu Helm und Radschuhe */
export function fahrrad() {
  const C = [0, 0.285, 0.02], H = [0, 0.99, -0.21], G = [0.2, 0.93, 0.545], A = norm([-0.05, 0.42, 1]), HI = [0, LAUFRAD, -0.405], VO = [0, LAUFRAD, 0.565], D = 1, U = 2 * Math.PI * LAUFRAD;
  const linien = bodenlinien((t) => U * t / D, U / 3), KU = [0, 0.71, 0.4], KO = [0, 0.845, 0.36], LE = [0, 0.878, 0.447]; // Steuerrohr unten und oben, Mitte des Lenkers
  return rad({
    C, H, rumpf: 47, beuge: 12, kopf: -32, D, arm: halte(G, A, [0.55, -1, -0.25], { fest: true }), ruhe: { helm: true },
    bauen: (m) => {
      const S = [0, 0.8, -0.165], r = (a, b, d = 0.014, w = 6) => m.cyl(a, b, d, w);
      r(C, S, 0.016); r(S, add(H, [0, -0.13, 0]), 0.0125, 0); r(add(C, [0, 0.01, 0.01]), add(KU, [0, 0.03, -0.01]), 0.0215); r(S, add(KO, [0, -0.03, 0.005]), 0.0145); r(add(KU, [0, -0.015, 0.005]), KO, 0.0205);
      m.cyl([-0.036, C[1], C[2]], [0.036, C[1], C[2]], 0.024, 0);
      for (const s of [1, -1]) { const h = [0.055 * s, HI[1], HI[2]]; r(h, [0.03 * s, C[1], C[2] - 0.03], 0.0085); r(h, [0.012 * s, 0.75, -0.158], 0.0065); }
      // Gabel: gerade nach unten, die Achse liegt etwas davor
      for (const s of [1, -1]) m.rohr([[0.012 * s, 0.705, 0.402], [0.036 * s, 0.66, 0.418], [0.044 * s, 0.5, 0.482], [0.046 * s, 0.4, 0.53], [0.047 * s, VO[1], VO[2]]], [0.015, 0.0135, 0.0105, 0.0085, 0.008], 0);
      m.lathe([0.045, C[1], C[2]], X, [[0, 0], [0, 0.098], [0.005, 0.098], [0.005, 0]], 0, 40); m.lathe([0.053, C[1], C[2]], X, [[0, 0], [0, 0.072], [0.004, 0.072], [0.004, 0]], 1, 40);
      m.lathe([0.03, HI[1], HI[2]], X, [[0, 0], [0, 0.05], [0.018, 0.028], [0.018, 0]], 1, 32);
      for (const [y0, y1] of [[0.098, 0.045], [-0.098, -0.045]]) m.cyl([0.0475, C[1] + y0, C[2]], [0.042, HI[1] + y1, HI[2]], 0.003, 4); // Kette
      rennsattel(m, H);
      m.cyl(KO, add(KO, [0, 0.03, -0.009]), 0.0185, 0); m.cyl(add(KO, [0, 0.018, -0.004]), LE, 0.0145, 0);
      for (const s of [1, -1]) {
        const q = (p) => [p[0] * s, p[1], p[2]], l = (P, d, w) => m.rohr(P.map(q), d, w);
        l([[0, 0.878, 0.447], [0.1, 0.878, 0.447], [0.155, 0.879, 0.45], [0.186, 0.881, 0.463], [0.198, 0.882, 0.487], [0.2, 0.874, 0.523], [0.201, 0.848, 0.546], [0.203, 0.812, 0.545], [0.205, 0.781, 0.522], [0.207, 0.766, 0.482], [0.208, 0.762, 0.425]], 0.0142, 5);
        const v = (t, x = 0) => add(add([0.2, G[1], G[2]], mul(A, t)), [x, 0, 0]);
        l([[0.199, 0.884, 0.482], v(-0.045), v(0), v(0.04), add(v(0.058), [0, 0.012, 0]), add(v(0.064), [0, 0.028, 0])], [0.013, 0.0165, 0.0165, 0.017, 0.0165, 0.008], 5);
        l([add(v(0.05), [0, -0.012, 0]), add(v(0.058), [0.004, -0.05, 0.004]), add(v(0.036), [0.007, -0.1, 0.0]), add(v(0.018), [0.012, -0.125, 0])], [0.005, 0.0062, 0.006, 0.004], 1);
      }
    },
    teile: () => [rennlaufrad(), rennlaufrad(), fahrradhelm(), radschuh(), radschuh(), ...linien.teile().map((q) => ({ done: () => q }))],
    lagen: (t, a, p) => { const g = -360 * t / D; return [HI, VO].map((o) => { const q = dreh([0, 0, 0], X, -g); return [...q.slice(0, 12), ...o, 1]; }).concat([an(p.kopf), an(p.fuss), rechts(an(p.re.fuss))], linien.lage(t)); },
    KAMERA: { az: 20, ziel: [0, 0.77, 0.08], breite: 2.2, hoehe: 1.8 },
  });
}
export function airBike() {
  const C = [0, 0.36, 0.06], H = [0, 1.07, -0.22], P = [0.235, 0.42, 0.3], LH = 0.84, F = [0, 0.52, 0.56];
  const neig = (a) => -0.06 - 0.17 * Math.sin(a), ende = (a, l) => { const v = neig(a); return add(P, [0, l * Math.cos(v), l * Math.sin(v)]); };
  return rad({
    C, H, rumpf: 78, dreh: -5, arm: (a) => ({ griff: ende(a, LH), achse: norm(sub(ende(a, 1), P)), pol: [0.5, -1, -0.4] }), D: 0.9, PLATZ: 1,
    bauen: (m) => {
      fussgestell(m, -0.5, 0.78); gehaeuse(m, C, 0.13); gehaeuse(m, [0, 0.36, 0.26], 0.12);
      // Kaefig um das Windrad
      for (const s of [1, -1]) {
        for (const r of [0.3, 0.2]) m.lathe(add(F, [0.075 * s, 0, 0]), X, [[-0.007, r], [0, r + 0.007], [0.007, r], [0, r - 0.007], [-0.007, r]], r > 0.25 ? 0 : 1, 48);
        for (let i = 0; i < 12; i++) { const w = i * Math.PI / 6, d = [0, Math.cos(w), Math.sin(w)]; m.cyl(add(F, add([0.075 * s, 0, 0], mul(d, 0.04))), add(F, add([0.075 * s, 0, 0], mul(d, 0.3))), 0.004, 1); }
        m.cyl(add(F, [0.06 * s, 0, 0]), add(F, [0.09 * s, 0, 0]), 0.045, 0); m.beam([0.09 * s, 0.07, 0.6], add(F, [0.09 * s, 0, 0]), 0.018, 0);
        m.cyl([0.05 * s, P[1], P[2]], [P[0] * s, P[1], P[2]], 0.016, 0);
      }
      m.beam([0, 0.07, -0.05], add(H, [0, -0.17, 0]), 0.026, 0); sattel(m, H); m.beam([0, 0.45, 0.3], [0, 1.16, 0.46], 0.024, 0); bildschirm(m, [0, 1.26, 0.47], 0.09);
    },
    teile: () => { const h = () => { const m = new Mesh(); m.cyl([0, -0.03, 0], [0, LH - 0.07, 0], 0.017, 0); m.cyl([0, LH - 0.09, 0], [0, LH + 0.09, 0], 0.0185, 5); m.cyl([-0.02, 0, 0], [0.02, 0, 0], 0.032, 1); return m; }, f = new Mesh();
      for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, d = [0, Math.cos(w), Math.sin(w)], q = [0, -d[2], d[1]]; f.box(mul(d, 0.19), [0.045, 0.085, 0.004], 0.003, [X, d, q], 3); f.cyl([0, 0, 0], mul(d, 0.12), 0.006, 1); }
      return [h(), h(), f]; },
    lagen: (t, a) => [...[[a, 1], [a + Math.PI, -1]].map(([v, s]) => { const g = neig(v), y = [0, Math.cos(g), Math.sin(g)], z = [0, -Math.sin(g), Math.cos(g)]; return lage(X, y, z, [P[0] * s, P[1], P[2]]); }), (() => { const q = dreh([0, 0, 0], X, 200 * t / 0.9); return [...q.slice(0, 12), ...F, 1]; })()],
    KAMERA: { ziel: [0, 0.98, 0.12] },
  });
}
export function liegeergometer() {
  const C = [0, 0.43, 0.5], H = [0, 0.53, -0.26], L = 114, G = [0.31, 0.6, -0.16], A = dirDeg(20);
  return rad({
    C, H, rumpf: L, kopf: { nick: 14 }, fuss: -58, arm: halte(G, A, [0.7, -0.4, -0.8]), ruhe: { hueft: 50, knie: 40, heb: 25 },
    bauen: (m) => {
      fussgestell(m, -0.72, 0.86);
      const back = dirDeg(L), front = dirDeg(L - 90), se = dirDeg(8), sn = dirDeg(98);
      sitzUndLehne(m, { HIP: H, back, front, se, sn }, { sitzLang: 0.165, sitzMitte: 0.07 });
      m.beam([0, 0.07, -0.2], add(H, [0, -0.2, 0.02]), 0.032, 0); m.beam([0, 0.07, -0.55], add(H, add(mul(back, 0.32), mul(front, -0.225))), 0.026, 0);
      gehaeuse(m, C, 0.14); gehaeuse(m, [0, 0.38, 0.72], 0.24);
      m.beam([0, 0.5, 0.72], [0, 1.02, 0.6], 0.026, 0); bildschirm(m, [0, 1.12, 0.58]);
      for (const s of [1, -1]) { const g = (q) => [q[0] * s, q[1], q[2]], a = add(G, mul(A, -0.09)), b = add(G, mul(A, 0.09)); m.cyl(g(a), g(b), 0.0185, 5); m.cyl(g(a), [0.31 * s, 0.33, a[2]], 0.014, 1); m.cyl([0, 0.33, a[2]], [0.31 * s, 0.33, a[2]], 0.016, 0); }
    },
    KAMERA: { az: 24, el: 10, ziel: [0, 0.64, 0.04], breite: 2.2, hoehe: 1.6 },
  });
}
