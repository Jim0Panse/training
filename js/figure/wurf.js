// Wuerfe mit dem Medizinball, gebaut wie die Spruenge (sprung.js): Schluesselhaltungen, k ist die Zeit.
// b: Ort des Balls, solange er in den Haenden ist, v: 1 = die Haende halten den Ball, 0 = die Arme gehen frei (al, ar).
// f: Richtung der Finger, n: so weit liegen die Haende hinter dem Ball, p: dorthin zeigen die Ellbogen, q: Haende nach links gedreht (Grad)
import { add, mul, sub, mix, norm, drehV, schluessel, ruhig } from './mathe.js';
import { sprung, arm, arme, beide, GRUND, BODEN, holt, steht, federt, bodenlinien } from './sprung.js';
import { MEDBALL, medizinball, wand, seitenwand } from './geraete.js';
import { X, Y } from './haltung.js';

const m3 = (a, b, v) => a.map((q, i) => mix(q, b[i], v));
/** Zwei Armhaltungen mischen: v = 0 ist a, 1 ist b */
const misch = (a, b, v) => Object.fromEntries(['ort', 'oben', 'finger', 'pol'].map((n) => [n, m3(a[n], b[n], v)]));
const R = MEDBALL + 0.02;
/** Hand am Ball. s: -1 = rechte Hand, Ergebnis dann gespiegelt wie bei armRe */
function amBall(B, k, s) {
  const f = drehV(norm(k.f), Y, k.q), n = norm(sub(mul(drehV(X, Y, k.q), s), mul(f, k.n))), o = add(B, sub(mul(n, R), mul(f, 0.085))), r = (v) => (s < 0 ? [-v[0], v[1], v[2]] : v);
  return { ort: r(o), oben: r(n), finger: r(f), pol: mul(k.p, 6) };
}
/** flug: [[von, bis, Start, Ziel, Bogen], ...] der Ball fliegt frei */
function wurf(liste, takt, flug, o) {
  const bei = schluessel(liste);
  const ball = (t) => { for (const [a, b, p, q, h] of flug) if (t >= a && t < b) { const u = (t - a) / (b - a); return add(m3(p, q, u), [0, 4 * h * u * (1 - u), 0]); } return bei(t).b; };
  const s = sprung(liste, takt, {
    PLATZ: [1, 0], ...o,
    arme: (k, b, t) => { const B = ball(t); return { arm: misch(arm(b, k.al), amBall(B, k, 1), k.v), armRe: misch(arm(b.re, k.ar), amBall(B, k, -1), k.v) }; },
  });
  const weg = takt.schnitt ? flug[flug.length - 1][1] : Infinity;
  return { ...s, bewegt: (t) => { const B = ball(Math.max(0, t)), g = t >= weg ? 0.001 : 1; return [[g, 0, 0, 0, 0, g, 0, 0, 0, 0, g, 0, ...B, 1]]; }, geraet: () => ({ ...s.geraet(), teile: [medizinball().done()] }) };
}
const W = 1.3, Z0 = -0.3; // Wand und Standort davor
const schritt = { li: [0.12, BODEN, Z0 + 0.17, 0], re: [0.13, BODEN, Z0 - 0.2, 14] };
const VORN = { f: [0, 0.25, 1], n: 0.55, p: [0.8, -0.75, -0.3], q: 0, v: 1 }, FANG = arme([-14, 26, 0.16, -0.06]);
export function brustpass() {
  const A = [0, 1.27, 0.5], C = [0, 1.2, W - MEDBALL], F = [0, 1.2, 0.46];
  return wurf([
    [0, { ...GRUND, ...schritt, ...VORN, ...FANG, h: [0.865, Z0], w: 84, kopf: 0, b: [0, 1.2, 0.03] }], [0.35, {}], [0.7, { h: [0.84, Z0 - 0.08], w: 85, b: [0, 1.2, -0.04] }],
    [0.95, { h: [0.86, Z0 + 0.07], w: 78, re: [0.13, BODEN, Z0 - 0.2, 34], b: A }], [1.08, { v: 0, b: C }], [1.3, { v: 0, h: [0.86, Z0 + 0.03], w: 81 }], [1.45, { v: 1, b: F }], [1.85, { h: [0.855, Z0 - 0.03], w: 85, re: schritt.re, b: [0, 1.2, 0.03] }], [2.4, { h: [0.865, Z0], w: 84 }],
  ], { T: 2.4, luft: [[0, 0.4], [0.7, 1], [1.05, 0], [1.4, 0.2], [2.4, 0.4]], last: [[0, 0.35], [0.7, 0.8], [0.93, 1], [1.2, 0.4], [1.55, 0.7], [2.4, 0.35]], phasen: [[0, 'ab'], [0.7, 'hoch'], [1.15, 'fangen']] },
  [[0.95, 1.16, A, C, 0.01], [1.16, 1.45, C, F, 0.03]], { geraet: (m) => wand(m, W, 0.6), KAMERA: { az: 24, ziel: [0, 0.98, 0.3], breite: 2.5, hoehe: 2.3 } });
}
export function ueberkopfwurf() {
  const A = [0, 1.84, 0.2], C = [0, 1.6, W - MEDBALL], F = [0, 1.14, 0.34];
  return wurf([
    [0, { ...GRUND, ...schritt, ...VORN, ...FANG, h: [0.87, Z0], w: 86, kopf: 0, b: [0, 1.16, 0.05] }], [0.45, { h: [0.87, Z0], b: [0, 1.62, 0.12], f: [0, 0.9, 0.3], n: 0.3, p: [0.7, -0.2, 1] }],
    [0.68, { b: [0, 2.0, -0.12], f: [0, 1, 0.1], n: 0.2, p: [0.6, 0.1, 1] }], // in einem Bogen ueber den Kopf, nicht hindurch
    [0.95, { h: [0.86, Z0 + 0.02], w: 98, beuge: -15, kopf: -4, b: [0, 1.83, -0.5], f: [0, 0.75, -0.6], n: 0.15, p: [0.45, 0.5, 1] }], [1.0, {}], [1.14, { h: [0.865, Z0 + 0.05], w: 91, beuge: 0, b: [0, 2.02, -0.14], f: [0, 1, 0], n: 0.25, p: [0.5, 0.3, 1] }],
    [1.27, { h: [0.87, Z0 + 0.08], w: 82, beuge: 10, kopf: 0, re: [0.13, BODEN, Z0 - 0.2, 40], b: A, f: [0, 0.85, 0.5], n: 0.4, p: [0.6, 0.1, 1] }], [1.42, { v: 0, w: 74, beuge: 16, b: C, ...arme([30, 14, 0.16, -0.04]) }], [1.68, { v: 0, ...FANG, f: VORN.f, n: VORN.n, p: VORN.p }], [1.86, { v: 1, h: [0.86, Z0 + 0.02], w: 82, beuge: 2, b: F }], [2.3, { h: [0.87, Z0], w: 86, beuge: 0, re: schritt.re, b: [0, 1.16, 0.05] }], [2.7, {}],
  ], { T: 2.7, luft: [[0, 0.3], [0.95, 1], [1.4, 0], [1.9, 0.2], [2.7, 0.3]], last: [[0, 0.3], [0.9, 0.85], [1.22, 1], [1.6, 0.4], [2.7, 0.3]], phasen: [[0, 'ab'], [1.0, 'hoch'], [1.5, 'fangen']] },
  [[1.27, 1.5, A, C, 0.03], [1.5, 1.86, C, F, 0.05]], { PLATZ: [0, 1], geraet: (m) => wand(m, W, 0.6), KAMERA: { az: 24, ziel: [0, 1.08, 0.3], breite: 2.5, hoehe: 2.5 } });
}
/** Der Ball wird auf den Boden geschmettert und wieder aufgehoben */
export function slam() {
  const zu = [0, 0.127, 0.4], TIEF = { h: [0.47, -0.25], w: 34, beuge: 20, kopf: -14, b: zu, f: [0, -0.75, 0.66], n: 0.1, p: [0.9, 0.2, -0.5] }, A = [0, 0.86, 0.46];
  return wurf([
    [0, { ...GRUND, ...beide(BODEN, 0, 0, 0.17), ...arme([-58, 16, 0.14, 0]), ...TIEF, q: 0, v: 1 }], [0.5, { h: [0.78, -0.13], w: 66, beuge: 6, b: [0, 0.98, 0.34], f: [0, 0.1, 1], n: 0.3, p: [0.8, -0.6, -0.4] }], [0.75, { h: [0.9, -0.05], w: 80, beuge: 0, b: [0, 1.56, 0.4], f: [0, 0.75, 0.8], n: 0.25, p: [0.8, -0.4, 0.3] }], // vor dem Gesicht hoch
    [1.0, { h: [0.965, 0.03], w: 92, beuge: -8, kopf: -2, ...beide(BODEN, 0, 36, 0.17), b: [0, 1.99, -0.08], f: [0, 1, -0.1], n: 0, p: [0.6, 0.3, 1] }], [1.1, {}], [1.23, { h: [0.86, -0.06], w: 78, beuge: 10, b: [0, 1.62, 0.44], f: [0, 0.6, 0.8], n: 0.2, p: [0.8, 0, 0.4] }],
    [1.34, { h: [0.72, -0.15], w: 62, beuge: 24, kopf: -6, ...beide(BODEN, 0, 0, 0.17), b: A, f: [0, -0.35, 0.9], n: 0.2, p: [0.9, -0.1, -0.4] }], [1.46, { v: 0, h: [0.62, -0.19], w: 52, b: zu }], [1.85, { v: 0, h: [0.52, -0.24], w: 38, beuge: 21 }], [2.1, { ...TIEF, v: 1 }], [2.4, {}],
  ], { T: 2.4, luft: [[0, 0.3], [1.0, 1], [1.4, 0], [2.4, 0.3]], last: [[0, 0.45], [0.9, 0.7], [1.28, 1], [1.7, 0.4], [2.4, 0.45]], phasen: [[0, 'heben'], [1.05, 'ab'], [1.5, 'fangen']] },
  [[1.34, 1.44, A, zu, 0], [1.44, 1.76, zu, zu, 0.17], [1.76, 1.94, zu, zu, 0.04]], { PLATZ: [0, 1], KAMERA: { az: 32, ziel: [0, 1.06, 0.08], breite: 2.3, hoehe: 2.45 } });
}
/** Seitlich zur Wand, der Wurf kommt aus Huefte und Rumpf. Die Wand steht links */
export function rotationswurf() {
  const XW = 1.22, A = [0.5, 1.12, 0.3], C = [XW - MEDBALL, 1.1, 0.34], F = [0.42, 1.05, 0.32], S = { li: [0.24, BODEN, 0, 0], re: [0.24, BODEN, 0, 0] };
  const o = wurf([
    [0, { ...GRUND, ...S, ...arme([-34, 40, 0.16, -0.1]), h: [0.82, -0.08], w: 76, kopf: -4, b: [0, 1.0, 0.32], f: [0, 0, 1], n: 0.25, p: [0.8, -0.6, -0.3], q: 0, v: 1 }],
    [0.7, { h: [0.78, -0.1], w: 72, hx: -0.07, wende: -14, dreh: -34, b: [-0.33, 0.9, 0.12], q: -52, li: [0.24, BODEN, 0, 26] }], [0.8, {}], [0.98, { hx: 0, wende: 6, dreh: -4, b: [0.1, 1.02, 0.43], q: 4 }], // der Ball schwingt vor dem Bauch herum
    [1.12, { h: [0.84, -0.03], w: 80, hx: 0.08, wende: 20, dreh: 26, b: A, q: 46, n: 0.4, li: [0.24, BODEN, 0, 0], re: [0.24, BODEN, 0, 44] }], [1.26, { v: 0, b: C, al: [-20, 20, 0.5, 0.5], ar: [-16, 24, -0.1, -0.5] }], [1.5, { v: 0 }], [1.68, { v: 1, wende: 16, dreh: 22, b: F }], [2.2, { ...S, h: [0.82, -0.08], w: 76, hx: 0, wende: 0, dreh: 0, b: [0, 1.0, 0.32], q: 0, n: 0.25 }], [2.5, {}],
  ], { T: 2.5, luft: [[0, 0.4], [0.75, 1], [1.2, 0], [1.7, 0.2], [2.5, 0.4]], last: [[0, 0.35], [0.75, 0.85], [1.08, 1], [1.4, 0.4], [1.8, 0.7], [2.5, 0.35]], phasen: [[0, 'ab'], [0.78, 'hoch'], [1.35, 'fangen']] },
  [[1.12, 1.34, A, C, 0.02], [1.34, 1.68, C, F, 0.05]], { geraet: (m) => seitenwand(m, XW, -0.6, 0.6), KAMERA: { az: 62, ziel: [0.25, 0.98, 0], breite: 2.5, hoehe: 2.3 } });
  return o;
}
/** Rueckwaerts ueber den Kopf. Der Ball fliegt aus dem Bild, dann beginnt es neu */
export function rueckwaertswurf() {
  const A = [0, 2.03, -0.3], S = (w) => beide(BODEN, 0, w, 0.27);
  return wurf([
    [0, { ...GRUND, ...S(0), ...arme([98, 8, 0.2, 0.05]), h: [0.9, -0.02], w: 88, kopf: 0, b: [0, 0.9, 0.27], f: [0, -0.9, 0.4], n: 0, p: [0.8, 0, -1], q: 0, v: 1 }], [0.35, {}],
    [1.1, { h: [0.6, -0.3], w: 40, kopf: -14, b: [0, 0.42, 0.1], f: [0, -0.95, -0.1] }], [1.36, { h: [0.84, -0.08], w: 70, kopf: -8, ...S(16), b: [0, 1.16, 0.5], f: [0, 0, 1], n: 0.1 }], [1.47, { h: [0.93, 0.02], w: 86, beuge: -6, b: [0, 1.8, 0.4], f: [0, 0.85, 0.6], p: [0.7, 0, 0.6] }],
    [1.56, { h: [0.99, 0.09], w: 98, beuge: -16, kopf: -12, ...S(48), b: A, f: [0, 0.85, -0.55], n: 0.1, p: [0.6, 0.4, 1] }], [1.7, { v: 0, h: [1.02, 0.06], ...S(52), li: [0.27, 0.02, 0, 52], re: [0.27, 0.02, 0, 52] }], [2.0, { h: [0.86, -0.04], w: 86, beuge: -4, ...S(6), ...arme([80, 20, 0.24, 0.05]) }], [2.7, { h: [0.9, -0.02], w: 88, beuge: 0, kopf: 0, ...S(0), ...arme([-90, 16, 0.14, 0.04]) }], [2.9, {}],
  ], { T: 2.9, schnitt: true, luft: [[0, 0.3], [1.1, 1], [1.7, 0], [2.9, 0.4]], last: [[0, 0.3], [1.0, 0.8], [1.45, 1], [2, 0.4], [2.9, 0.3]], phasen: [[0, 'ab'], [1.12, 'hoch'], [1.75, 'landen']] },
  [[1.56, 2.3, A, [0, 2.75, -3.4], 0.25]], { PLATZ: [0, 1], KAMERA: { az: 30, ziel: [0, 1.25, -0.1], breite: 2.5, hoehe: 2.85 } });
}
/** Burpee, dann ein weiter Sprung nach vorn */
export function burpeeWeit() {
  const G = 1.3, ZH = 0.36, u = (g) => g * Math.PI / 180, brett = (h) => { const w = Math.asin((h - 0.13) / 1.353); return { h: [h - 0.5 * Math.sin(w), ZH - 0.5 * Math.cos(w)], w: w / u(1), fuss: ZH - 1.353 * Math.cos(w) - 0.17 }; };
  const O = brett(0.5), U = brett(0.2), ZF = O.fuss, F = (z, w, y = BODEN) => beide(y, z, w, 0.12), H = { ha: [0.27, 0.021, ZH - 0.02] }, vz = (s) => ({ ...s, h: [s.h[0], s.h[1] + G], li: [s.li[0], s.li[1], s.li[2] + G, s.li[3]], re: [s.re[0], s.re[1], s.re[2] + G, s.re[3]] });
  const HOCKE = { h: [0.41, -0.12], w: 33, beuge: 38, kopf: -18, ...F(0, 38), v: 1 }; // so tief, dass die Haende den Boden wirklich erreichen
  const l = [
    [0, { ...GRUND, ...steht(), ...H, v: 0 }], [0.2, {}], [0.8, HOCKE], [0.92, {}], [1.12, { h: [0.47, -0.13], w: 6, beuge: 6, ...F(ZF * 0.55, 60, 0.1) }], [1.32, { h: O.h, w: O.w, beuge: 0, kopf: -10, ...F(ZF, 86) }], [1.45, {}],
    [1.95, { h: U.h, w: U.w, ...F(ZF, 80) }], [2.05, {}], [2.45, { h: O.h, w: O.w, ...F(ZF, 86) }], [2.7, { h: [0.49, -0.12], w: 4, beuge: 8, ...F(ZF * 0.45, 60, 0.12) }], [2.92, { ...HOCKE, ...F(0, 34) }], [3.0, { v: 1 }], [3.3, { ...holt(0, 0, 0.6), beuge: 0, w: 46, v: 0 }],
    [3.62, { h: [0.93, 0.27], w: 66, kopf: -14, ...arme([64, 14, 0.14, 0.03]), ...F(0, 62) }], [3.9, { h: [1.12, 0.27 + G * 0.36], w: 70, kopf: -6, ...F(G * 0.36 + 0.1, 40, 0.4) }], [4.1, { h: [1.0, 0.14 + G * 0.72], w: 62, ...F(G * 0.94, -4, 0.2), ...arme([10, 24, 0.16, 0.02]) }],
    [4.22, { h: [0.74, G - 0.28], w: 56, kopf: -14, ...F(G, 0), ...arme([-30, 26, 0.18, 0.02]) }], [4.5, vz(federt(0, 0, 0.58))], [4.65, {}], [5.3, vz(steht())], [5.5, {}],
  ];
  const T = 5.5, fahrt = (t) => ruhig(t, [[0, 0], [0.7, 0], [1.4, -0.28], [2.4, -0.28], [3.1, -0.02], [3.6, 0.2], [4.22, G - 0.18], [4.8, G - 0.06], [T, G]]);
  // Im Stuetz zeigt das Knie zum Boden
  const vorn = (t) => { const s = ruhig(t, [[0.9, 0], [1.3, 1], [2.45, 1], [2.9, 0]]) * (t > 0.9 && t < 2.9 ? 1 : 0), v = [mix(0.12, 0.02, s), -s, mix(1, 0.2, s)]; return { li: v, re: v }; };
  const auf = (s, b, t) => { const z = fahrt(t), e = (f) => misch(f, { ort: [s.ha[0], s.ha[1], s.ha[2] - z], oben: Y, finger: [-0.12, 0, 1], pol: [4, 1.5, -4] }, s.v); return { arm: e(arm(b, s.al)), armRe: e(arm(b.re, s.ar)) }; };
  return sprung(l, { T, luft: [[0, 0.4], [0.8, 0.9], [1.4, 0.3], [2, 1], [2.5, 0.1], [3.25, 0.9], [3.8, 0.1], [4.6, 0.8], [T, 0.4]], last: [[0, 0.3], [1, 0.6], [2, 1], [2.4, 0.9], [2.9, 0.6], [3.55, 1], [3.9, 0.5], [4.4, 0.95], [T, 0.3]], phasen: [[0, 'ab'], [1.4, 'stuetz'], [2.48, 'hoch'], [4.18, 'landen']] },
    { fahrt, vorn, arme: auf, linien: bodenlinien(fahrt, G / 3, { start: 0.2 }), PLATZ: [1, 0], KAMERA: { az: 24, ziel: [0, 1.02, 0], breite: 2.6, hoehe: 2.5 } });
}
/** Burpee auf der Stelle mit Liegestuetz und Strecksprung */
export function burpee() {
  const ZH = 0.36, u = Math.PI / 180, brett = (h) => { const w = Math.asin((h - 0.13) / 1.353); return { h: [h - 0.5 * Math.sin(w), ZH - 0.5 * Math.cos(w)], w: w / u, fuss: ZH - 1.353 * Math.cos(w) - 0.17 }; };
  const O = brett(0.5), U = brett(0.2), ZF = O.fuss, F = (z, w, y = BODEN) => beide(y, z, w, 0.12), T = 5.2, HOCKE = { h: [0.41, -0.12], w: 33, beuge: 38, kopf: -18, ...F(0, 38) }; // so tief, dass die Haende den Boden wirklich erreichen
  const l = [
    [0, { ...GRUND, ...steht() }], [0.2, {}], [0.8, HOCKE], [0.92, {}], [1.12, { h: [0.47, -0.13], w: 6, beuge: 6, ...F(ZF * 0.55, 60, 0.1) }], [1.32, { h: O.h, w: O.w, beuge: 0, kopf: -10, ...F(ZF, 86) }], [1.45, {}],
    [1.95, { h: U.h, w: U.w, ...F(ZF, 80) }], [2.05, {}], [2.45, { h: O.h, w: O.w, ...F(ZF, 86) }], [2.7, { h: [0.49, -0.12], w: 4, beuge: 8, ...F(ZF * 0.45, 60, 0.12) }], [2.92, { ...HOCKE, ...F(0, 34) }], [3.25, { ...holt(0, 0, 0.6), beuge: 0, w: 52, ...F(0, 0) }],
    [3.55, { h: [0.985, 0.05], w: 87, kopf: -4, ...arme([74, 14, 0.16, 0.04]), ...F(0, 52) }], [3.82, { h: [1.19, 0.02], w: 89, kopf: 0, ...F(-0.03, 58, 0.2), ...arme([84, 14, 0.16, 0.04]) }], [4.09, { h: [0.87, -0.03], w: 78, kopf: -6, ...F(0, 20), ...arme([0, 28, 0.2, 0.02]) }],
    [4.35, { ...federt(0, 0, 0.7), w: 60, ...F(0, 0) }], [4.45, {}], [5.0, { ...steht(), ...F(0, 0) }], [T, {}],
  ];
  const vorn = (t) => { const s = ruhig(t, [[0.9, 0], [1.3, 1], [2.45, 1], [2.9, 0]]) * (t > 0.9 && t < 2.9 ? 1 : 0), v = [mix(0.12, 0.02, s), -s, mix(1, 0.2, s)]; return { li: v, re: v }; };
  // Die Haende stuetzen sich frueh ab und loesen sich ueber den ganzen Weg nach oben
  const auf = (s, b, t) => { const v = ruhig(t, [[0.2, 0], [0.8, 1], [2.8, 1], [3.25, 0]]), e = (f) => misch(f, { ort: [0.27, 0.021, ZH - 0.02], oben: Y, finger: [-0.12, 0, 1], pol: [4, 1.5, -4] }, v); return { arm: e(arm(b, s.al)), armRe: e(arm(b.re, s.ar)) }; };
  return sprung(l, { T, luft: [[0, 0.4], [0.8, 0.9], [1.4, 0.3], [2, 1], [2.5, 0.1], [3.2, 0.9], [3.75, 0.1], [4.4, 0.8], [T, 0.4]], last: [[0, 0.3], [1, 0.6], [2, 1], [2.4, 0.9], [2.9, 0.6], [3.5, 1], [3.8, 0.5], [4.25, 0.95], [T, 0.3]], phasen: [[0, 'ab'], [1.4, 'stuetz'], [2.48, 'hoch'], [4.05, 'landen']] },
    { vorn, arme: auf, PLATZ: [1, 0], KAMERA: { az: 26, ziel: [0, 1.1, -0.26], breite: 2.5, hoehe: 2.75 } });
}
