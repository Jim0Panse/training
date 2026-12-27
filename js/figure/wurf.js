// Wuerfe mit dem Medizinball, gebaut wie die Spruenge (sprung.js): Schluesselhaltungen, k ist die Zeit.
// b: Ort des Balls, solange er in den Haenden ist, v: 1 = die Haende halten den Ball, 0 = die Arme gehen frei (al, ar).
// f: Richtung der Finger, n: so weit liegen die Haende hinter dem Ball, p: dorthin zeigen die Ellbogen (pr: rechts anders), q: Haende nach links gedreht (Grad)
// o: 1 = die rechte Hand liegt oben auf dem Ball, die linke traegt ihn von unten, 0 = beide seitlich
import { add, mul, sub, mix, len, norm, smooth, drehV, schluessel, ruhig, weichStrecken } from './mathe.js';
import { J } from './koerper.js';
import { sprung, arm, arme, beide, GRUND, BODEN, holt, steht, federt, bodenlinien } from './sprung.js';
import { MEDBALL, medizinball, wand, seitenwand } from './geraete.js';
import { X, Y } from './haltung.js';

const m3 = (a, b, v) => a.map((q, i) => mix(q, b[i], v));
/** Zwei Armhaltungen mischen: v = 0 ist a, 1 ist b */
const misch = (a, b, v) => Object.fromEntries(['ort', 'oben', 'finger', 'pol'].map((n) => [n, m3(a[n], b[n], v)]));
/** Hand auf dem Weg zum Boden und zurueck: der Arm wird nie ganz gerade, sonst knickt der Ellbogen ruckartig ein. s: 1 = gilt, 0 = Hand bleibt genau am Ziel */
function weich(a, b, s) { const S = b.p(J.schulter), d = sub(a.ort, S), l = len(d), k = weichStrecken(l, 0.42, 0.508); return s && l > k ? { ...a, ort: add(S, mul(d, mix(1, k / l, s))) } : a; }
const amWeg = (t) => 1 - smooth(0.86, 1.05, t) + smooth(2.72, 2.88, t);
const R = MEDBALL + 0.02;
/** Hand am Ball. s: -1 = rechte Hand, Ergebnis dann gespiegelt wie bei armRe */
function amBall(B, k, s) {
  const f = drehV(norm(k.f), Y, k.q), u = k.o || 0, n = norm(sub(add(mul(drehV(X, Y, k.q), s * (1 - Math.abs(u))), mul(Y, -s * u)), mul(f, k.n))), o = add(B, sub(mul(n, R), mul(f, 0.085))), r = (v) => (s < 0 ? [-v[0], v[1], v[2]] : v);
  return { ort: r(o), oben: r(n), finger: r(f), pol: mul(r(drehV(r(s < 0 && k.pr || k.p), Y, k.q)), 6) };
}
/** Freier Arm, der sich mit dem Brustkorb dreht: vorn ist dort, wohin die Brust zeigt */
function gedreht(a, b) { const z = b.v([0, 0, 1]), g = Math.atan2(z[0], z[2]) * 180 / Math.PI, S = b.p(J.schulter), d = (v) => drehV(v, Y, g); return { ...a, ort: add(S, d(sub(a.ort, S))), oben: d(a.oben), finger: d(a.finger), pol: d(a.pol) }; }
/** flug: [[von, bis, Start, Ziel, Bogen], ...] der Ball fliegt frei. mitdreh: freie Arme drehen sich mit dem Brustkorb */
function wurf(liste, takt, flug, o) {
  const bei = schluessel(liste);
  const ball = (t) => { for (const [a, b, p, q, h] of flug) if (t >= a && t < b) { const u = (t - a) / (b - a); return add(m3(p, q, u), [0, 4 * h * u * (1 - u), 0]); } return bei(t).b; };
  const s = sprung(liste, takt, {
    PLATZ: [1, 0], ...o,
    arme: (k, b, t) => { const B = ball(t); const a = (q, w, h) => (o.mitdreh ? gedreht(arm(q, w, h), q) : arm(q, w, h)); return { arm: { ...misch(a(b, k.al, k.alh), amBall(B, k, 1), k.v), blatt: true }, armRe: { ...misch(a(b.re, k.ar, k.arh), amBall(B, k, -1), k.v), blatt: true } }; },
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
  const A = [0, 1.83, 0.28], C = [0, 1.66, W - MEDBALL], F = [0, 1.14, 0.34];
  return wurf([
    [0, { ...GRUND, ...schritt, ...VORN, ...FANG, h: [0.87, Z0], w: 86, kopf: 0, b: [0, 1.16, 0.05] }], [0.45, { h: [0.87, Z0], b: [0, 1.62, 0.12], f: [0, 0.9, 0.3], n: 0.3, p: [0.7, -0.2, 1] }],
    [0.68, { b: [0, 1.95, -0.2], f: [0, 1, -0.05], n: 0.2, p: [0.6, 0.1, 1] }], // in einem Bogen ueber den Kopf bis hinter den Nacken, nicht hindurch
    // Erst schiebt die Huefte vor, dann folgen Rumpf und Arme. Der Ball verlaesst die Haende erst, wenn die Arme schon weit vorn sind
    [0.95, { h: [0.85, Z0], w: 99, beuge: -18, kopf: -4, b: [0, 1.71, -0.7], f: [0, 0.45, -0.9], n: 0.1, p: [0.45, 0.5, 1] }], [1.0, {}], [1.15, { h: [0.86, Z0 + 0.07], w: 94, beuge: -8, b: [0, 1.93, -0.42], f: [0, 0.95, -0.35], n: 0.2, p: [0.5, 0.3, 1] }],
    [1.26, { h: [0.87, Z0 + 0.11], w: 84, beuge: 6, kopf: 0, re: [0.13, BODEN, Z0 - 0.2, 40], b: [0, 1.97, -0.02], f: [0, 1, 0.12], n: 0.3, p: [0.6, 0.1, 1] }], [1.35, { h: [0.87, Z0 + 0.13], w: 75, beuge: 14, b: A, f: [0, 0.85, 0.55], n: 0.45, p: [0.7, -0.1, 0.6] }],
    [1.5, { v: 0, h: [0.855, Z0 + 0.12], w: 68, beuge: 20, kopf: -6, re: [0.13, BODEN, Z0 - 0.2, 48], b: C, ...arme([4, 12, 0.14, -0.04]) }], [1.74, { v: 0, w: 74, beuge: 10, ...FANG, f: VORN.f, n: VORN.n, p: VORN.p }], [1.92, { v: 1, h: [0.86, Z0 + 0.02], w: 82, beuge: 2, b: F }], [2.35, { h: [0.87, Z0], w: 86, beuge: 0, re: schritt.re, b: [0, 1.16, 0.05] }], [2.7, {}],
  ], { T: 2.7, luft: [[0, 0.3], [0.95, 1], [1.4, 0], [1.9, 0.2], [2.7, 0.3]], last: [[0, 0.3], [0.9, 0.85], [1.22, 1], [1.6, 0.4], [2.7, 0.3]], phasen: [[0, 'ab'], [1.0, 'hoch'], [1.5, 'fangen']] },
  [[1.35, 1.55, A, C, 0.02], [1.55, 1.92, C, F, 0.05]], { PLATZ: [0, 1], geraet: (m) => wand(m, W, 0.6), KAMERA: { az: 24, ziel: [0, 1.08, 0.3], breite: 2.5, hoehe: 2.5 } });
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
  const XW = 1.3, A = [0.62, 1.14, 0.28], C = [XW - MEDBALL, 1.14, 0.42], F = [0.54, 1.06, 0.26], S = { li: [0.24, BODEN, 0, 0], re: [0.24, BODEN, 0, 0] };
  const o = wurf([
    [0, { ...GRUND, ...S, ...arme([-34, 40, 0.16, -0.1]), h: [0.82, -0.08], w: 76, kopf: -4, b: [0, 1.0, 0.32], f: [0, 0, 1], n: 0.25, p: [0.3, -1, -0.3], pr: [0.8, -0.7, -0.3], o: 0.77, q: 0, v: 1 }],
    [0.72, { h: [0.77, -0.09], w: 73, hx: -0.09, wende: -36, dreh: -34, b: [-0.47, 0.9, 0.06], q: -68, li: [0.24, BODEN, 0, 34] }], [0.8, {}], [0.9, { h: [0.78, -0.08], hx: -0.03, wende: -10, dreh: -36, b: [-0.32, 0.96, 0.3], q: -42 }], // die Huefte dreht zuerst, der Ball schwingt vor dem Bauch herum
    [1.02, { h: [0.81, -0.05], w: 77, hx: 0.05, wende: 24, dreh: -14, b: [0.12, 1.05, 0.45], q: 10, li: [0.24, BODEN, 0, 4], re: [0.24, BODEN, 0, 30] }], [1.14, { h: [0.84, -0.02], w: 80, hx: 0.11, wende: 48, dreh: 14, b: A, q: 60, n: 0.4, li: [0.24, BODEN, 0, 0], re: [0.24, BODEN, 0, 52] }],
    [1.3, { v: 0, wende: 54, dreh: 28, b: C, al: [-6, 8, 0.12, 0.02], ar: [-4, 10, 0.12, 0.02] }], [1.54, { v: 0, wende: 48, dreh: 20, al: [-16, 28, 0.14, -0.02], ar: [-16, 28, 0.14, -0.02] }], [1.72, { v: 1, wende: 40, dreh: 18, b: F, q: 54 }], [2.25, { ...S, h: [0.82, -0.08], w: 76, hx: 0, wende: 0, dreh: 0, b: [0, 1.0, 0.32], q: 0, n: 0.25 }], [2.5, {}],
  ], { T: 2.5, luft: [[0, 0.4], [0.75, 1], [1.2, 0], [1.7, 0.2], [2.5, 0.4]], last: [[0, 0.35], [0.75, 0.85], [1.08, 1], [1.4, 0.4], [1.8, 0.7], [2.5, 0.35]], phasen: [[0, 'ab'], [0.78, 'hoch'], [1.35, 'fangen']] },
  [[1.14, 1.34, A, C, 0.02], [1.34, 1.72, C, F, 0.05]], { mitdreh: true,
    // Der hintere Fuss dreht sich auf dem Ballen mit zur Wand, beim Ausholen der vordere
    vorn: (t) => { const l = ruhig(t, [[0, 0.12], [0.72, -0.55], [0.85, -0.5], [1.08, 0.5], [1.7, 0.45], [2.25, 0.12]]), r = ruhig(t, [[0, 0.12], [0.72, 0.4], [0.86, 0.3], [1.14, -1.15], [1.72, -1.1], [2.25, 0.12]]); return { li: [l, 0, 1], re: [r, 0, 1], aus: [l, r] }; },
    geraet: (m) => seitenwand(m, XW, -0.6, 0.6), KAMERA: { az: 62, ziel: [0.25, 0.98, 0], breite: 2.5, hoehe: 2.3 } });
  return o;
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
  const auf = (s, b, t) => { const z = fahrt(t), e = (f) => misch(f, { ort: [s.ha[0], s.ha[1], s.ha[2] - z], oben: Y, finger: [-0.12, 0, 1], pol: [4, 1.5, -4] }, s.v), h = amWeg(t); return { arm: weich(e(arm(b, s.al, s.alh)), b, h), armRe: weich(e(arm(b.re, s.ar, s.arh)), b.re, h) }; };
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
  const auf = (s, b, t) => { const v = ruhig(t, [[0.2, 0], [0.8, 1], [2.8, 1], [3.25, 0]]), e = (f) => misch(f, { ort: [0.27, 0.021, ZH - 0.02], oben: Y, finger: [-0.12, 0, 1], pol: [4, 1.5, -4] }, v), h = amWeg(t); return { arm: weich(e(arm(b, s.al, s.alh)), b, h), armRe: weich(e(arm(b.re, s.ar, s.arh)), b.re, h) }; };
  return sprung(l, { T, luft: [[0, 0.4], [0.8, 0.9], [1.4, 0.3], [2, 1], [2.5, 0.1], [3.2, 0.9], [3.75, 0.1], [4.4, 0.8], [T, 0.4]], last: [[0, 0.3], [1, 0.6], [2, 1], [2.4, 0.9], [2.9, 0.6], [3.5, 1], [3.8, 0.5], [4.25, 0.95], [T, 0.3]], phasen: [[0, 'ab'], [1.4, 'stuetz'], [2.48, 'hoch'], [4.05, 'landen']] },
    { vorn, arme: auf, PLATZ: [1, 0], KAMERA: { az: 26, ziel: [0, 1.1, -0.26], breite: 2.5, hoehe: 2.75 } });
}
