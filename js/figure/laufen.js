// Gehen und Laufen, auf dem Laufband und draussen. Die Figur bleibt auf der Stelle, Band oder Boden ziehen unter ihr nach hinten.
import { mix, stufen, matMul, clamp, smooth, schluessel, fliessend } from './mathe.js';
import { Mesh } from './formen.js';
import { mitRuhe } from './rumpf.js';
import { eigenerTakt } from './uebung.js';
import { haltungen, bodenlinien, runde, rundlauf, BODEN, GRUND } from './sprung.js';
import { kippe, X } from './haltung.js';
import { laufband, bandlage, BAND, hang, hanglage } from './geraete.js';

/** Zwei Schritte als Schluesselhaltungen, ein Schritt dauert 1. halb(t, z, a, b, l, r): a = Fuss vorn, b = der andere, l und r = Arm auf derselben Seite. W: Schrittweite */
function gang(W, halb) {
  const l = [...halb(0, 0, 'li', 're', 'al', 'ar', 1), ...halb(1, W, 're', 'li', 'ar', 'al', -1)];
  l[0][1] = { ...GRUND, ...l[0][1] };
  const a = l[0][1], ende = { ...a, h: [a.h[0], a.h[1] + 2 * W], li: [a.li[0], a.li[1], a.li[2] + 2 * W, a.li[3]], re: [a.re[0], a.re[1], a.re[2] + 2 * W, a.re[3]] };
  const bei = schluessel(runde([...l, [2, ende]], 2, 2 * W), fliessend);
  // Orte im Verhaeltnis zur gleichmaessigen Fahrt: so lassen sich zwei Gangarten mischen
  return { W, bei: (f) => { f = ((f % 2) + 2) % 2; const s = bei(f), z = W * f, r = (q) => [q[0], q[1], q[2] - z, q[3]]; return { ...s, h: [s.h[0], s.h[1] - z], li: r(s.li), re: r(s.re) }; } };
}
/** Laufen. st: Anteil mit Bodenkontakt, vorn: so weit setzt der Fuss vor der Huefte auf, heb: Ferse zum Gesaess, knie: Hoehe des vorderen Fusses beim Abdruck */
/** Schwung der Arme und des Rumpfs an der Stelle f eines Schritts, gleichmaessig wie ein Pendel. l: Arm auf der Seite des aufsetzenden Fusses. arm: Oberarm [vorn, hinten], e: Ellbogen [vorn, hinten], neben der Huefte geht er um den Anteil auf etwas auf */
export const schwung = (f, l, r, s, arm, e, dreh, aus, auf = 0.16) => { const c = 0.5 + 0.5 * Math.cos(Math.PI * f), a = (v) => [mix(arm[0], arm[1], v), mix(e[0], e[1], v) - auf * e[0] * Math.sin(Math.PI * v), mix(0.1, 0.16, v), mix(aus, 0.02, v)]; return { [l]: a(c), [r]: a(1 - c), dreh: s * dreh * (2 * c - 1) }; };
function laufschritt({ W, st = 0.5, vorn = 0.17, h = 0.9, w = 83, heb = 0.4, knie = 0.3, arm = [-68, -123], auf = 0.05, dreh = 7, ellAuf }) {
  return gang(W, (t, z, a, b, l, r, s) => { const H = (f) => z - vorn + W * f, A = (f) => schwung(f, l, r, s, arm, [98, 82], dreh, -0.2, ellAuf); return [
    [t, { h: [h - 0.015, H(0)], w, kopf: -3, ...A(0), [a]: [0.075, 0.008, z, -10], [b]: [0.08, heb * 0.92, H(0) - 0.42, 66] }],
    // Der Fuss rollt ab: Ferse, ganze Sohle, dann hebt sich die Ferse ueber den Ballen, bis nur noch die Zehen druecken
    [t + st * 0.24, { h: [h - 0.033, H(st * 0.24)], ...A(st * 0.24), [a]: [0.075, BODEN, z, 0], [b]: [0.08, heb * 0.99, H(st * 0.24) - 0.31, 57] }],
    [t + st * 0.5, { h: [h - 0.04, H(st * 0.5)], ...A(st * 0.5), [a]: [0.075, BODEN, z, 5], [b]: [0.08, heb, H(st * 0.5) - 0.2, 46] }],
    [t + st * 0.77, { h: [h - 0.006, H(st * 0.77)], ...A(st * 0.77), [a]: [0.075, BODEN, z, 27], [b]: [0.08, mix(heb, knie, 0.42), H(st * 0.77) + 0.03, 29] }],
    [t + st, { h: [h + 0.025, H(st)], ...A(st), [a]: [0.075, BODEN, z, 56], [b]: [0.08, knie, H(st) + 0.24, 14] }],
    [t + (1 + st) / 2, { h: [h + auf, H((1 + st) / 2)], ...A((1 + st) / 2), [a]: [0.08, heb * 0.62, H((1 + st) / 2) - 0.46, 74], [b]: [0.08, knie * 0.5, H((1 + st) / 2) + 0.3, -6] }],
  ]; });
}
/** Gehen: ein Fuss ist immer am Boden, die Ferse setzt zuerst auf */
function gehschritt({ W, h = 0.9, w = 88, arm = [-64, -114], ell = 20, heb = 0.1 }) {
  const v = W * 0.47;
  return gang(W, (t, z, a, b, l, r, s) => { const H = (f) => z - v + W * f, A = (f) => schwung(f, l, r, s, arm, [ell * 1.3, ell * 0.7], 5, -0.03); return [
    [t, { h: [h - 0.022, H(0)], w, kopf: 0, ...A(0), [a]: [0.085, 0.053, z, -16], [b]: [0.085, BODEN, z - W, 36] }],
    [t + 0.17, { h: [h - 0.015, H(0.17)], ...A(0.17), [a]: [0.085, 0.004, z, 0], [b]: [0.085, BODEN, z - W, 58] }], [t + 0.36, { ...A(0.36), [b]: [0.085, heb + 0.02, H(0.36) - 0.3, 50] }],
    [t + 0.56, { h: [h + 0.005, H(0.56)], ...A(0.56), [b]: [0.085, heb * 0.9, H(0.56) + 0.02, 14] }], [t + 0.82, { h: [h - 0.008, H(0.82)], ...A(0.82), [a]: [0.085, BODEN, z, 12], [b]: [0.085, heb * 0.8, H(0.82) + 0.34, -10] }],
  ]; });
}
// Fersen zum Gesaess: kurze Schritte nach vorn, das Knie des freien Beins zeigt zum Boden
const FERSEN = gang(0.52, (t, z, a, b, l, r, s) => { const v = 0.1, H = (f) => z - v + 0.52 * f, A = (f) => schwung(f, l, r, s, [-66, -116], [92, 80], 5, -0.16); return [
  [t, { h: [0.895, H(0)], w: 86, kopf: -2, ...A(0), [a]: [0.085, BODEN, z, 16], [b]: [0.09, 0.36, H(0) - 0.52, 92] }], [t + 0.26, { h: [0.878, H(0.26)], ...A(0.26), [a]: [0.085, BODEN, z, 10], [b]: [0.09, 0.7, H(0.26) - 0.39, 142] }],
  [t + 0.42, { h: [0.895, H(0.42)], ...A(0.42), [a]: [0.085, BODEN, z, 24], [b]: [0.09, 0.69, H(0.42) - 0.35, 138] }], [t + 0.62, { h: [0.93, H(0.62)], ...A(0.62), [a]: [0.085, BODEN, z, 52], [b]: [0.09, 0.3, H(0.62) - 0.36, 78] }],
  [t + 0.82, { h: [0.93, H(0.82)], ...A(0.82), [a]: [0.085, 0.13, H(0.82) - 0.44, 72], [b]: [0.09, 0.08, H(0.82) - 0.02, 26] }],
]; });
const JOGGEN = laufschritt({ W: 0.92 }), SCHNELL = laufschritt({ W: 1.35, st: 0.42, vorn: 0.18, h: 0.905, w: 79, heb: 0.51, knie: 0.44, arm: [-56, -134], auf: 0.06, dreh: 8 }), GEHEN = gehschritt({ W: 0.68 });
/** Ruhiges Gehen bergauf, Haltung stetig aus Kurven statt aus Schluesselhaltungen: so ruckt nichts. Ein Fuss steht 1,26 Schritte lang und schwingt dann 0,74.
 *  v: so weit setzt der Fuss vor der Huefte auf. Bergauf ist das weniger als in der Ebene, sonst haengt der Koerper hinter den Fuessen */
function berggang({ W, h, w, v, arm, e }) {
  const ST = 1.26, takt = (l) => schluessel([...l.map(([t, x]) => [t - 2, { x }]), ...l.map(([t, x]) => [t, { x }]), ...l.map(([t, x]) => [t + 2, { x }])], fliessend);
  // Fuss ueber zwei Schritte: Neigung (Ferse hoch +) und Hoehe des Ballens
  const neigt = takt([[0, -11], [0.16, 1], [0.62, 4], [0.95, 22], [ST, 53], [1.38, 56], [1.68, 14], [1.88, -10]]), hebt = takt([[0, 0.034], [0.15, BODEN], [1.14, BODEN], [ST, -0.005], [1.42, 0.07], [1.66, 0.07], [1.86, 0.06]]);
  const fuss = (f) => { const u = ((f % 2) + 2) % 2, s = clamp((u - ST + 0.06) / (2 - ST + 0.06)), weg = s * s * s * (10 - 15 * s + 6 * s * s); return [0.085, hebt(u).x, v - W * u + 2 * W * weg, neigt(u).x, smooth(ST - 0.06, 1.58, u)]; };
  return { W, bei: (f) => ({ ...GRUND, h: [h - 0.016 * Math.cos(2 * Math.PI * (f - 0.17)), 0], w, kopf: 0, li: fuss(f), re: fuss(f + 1), ...schwung(f, 'al', 'ar', 1, arm, e, 4, -0.03) }) };
}
const BERG = berggang({ W: 0.5, h: 0.888, w: 82, v: 0.17, arm: [-73, -110], e: [31, 20] });

/** art(t): Mischung [Gang a, Gang b, v]. D(v): Dauer eines Schritts. steigung: Laufband in Grad, sonst Boden */
function lauf({ a, b = a, v = () => 0, D, T, luft, last, phasen, band, berg, steigung = 0, rund = {}, arme, hand = 1, fest, vorn, ruhe, PLATZ = [1, 0], KAMERA }) {
  // Schrittfolge und Weg aufsummieren, der Weg geht am Ende genau auf
  const n = 400, dt = T / n, F = [0], G = [0]; for (let i = 0; i < n; i++) { const m = v((i + 0.5) * dt), d = dt / D(m); F.push(F[i] + d); G.push(G[i] + d * mix(a.W, b.W, m)); }
  const f0 = 2 * Math.max(1, Math.round(F[n] / 2)) / F[n], lies = (l, t) => { const u = Math.min(n - 1e-6, Math.max(0, t / dt)), i = Math.floor(u); return mix(l[i], l[i + 1], u - i); }, f = (t) => lies(F, t) * f0, fahrt = (t) => lies(G, t) * f0;
  const mi = (p, q, m) => (typeof p === 'number' ? mix(p, q, m) : Array.isArray(p) ? p.map((x, i) => mi(x, q[i], m)) : Object.fromEntries(Object.keys(p).map((k) => [k, mi(p[k], q[k], m)])));
  const vor = band ? (steigung ? 0.26 : -0.06) : 0, roh = (t) => { const m = v(t), s = m > 0 ? mi(a.bei(f(t)), b.bei(f(t)), m) : a.bei(f(t)), r = (q) => [q[0], q[1], q[2] + vor, ...q.slice(3)]; return { ...s, w: s.w - steigung, h: [s.h[0], s.h[1] + vor], li: r(s.li), re: r(s.re) }; };
  // Die Haende haengen dem Unterarm locker nach, hand: so stark
  const nach = (k, s, q) => hand * clamp(q[k][0] + q[k][1] - s[k][0] - s[k][1], -26, 26), bei = (t) => { const s = roh(t), q = roh(((t - 0.055) % T + T) % T); return rundlauf({ ...s, alh: nach('al', s, q), arh: nach('ar', s, q) }, f(t), rund); };
  const M = berg ? hanglage(steigung) : bandlage(steigung), h = haltungen(bei, { vorn }), HB = berg ? 0 : BAND, O = [0, M[5] * HB + M[13], M[6] * HB + M[14]], schief = band || berg;
  const weg = fahrt(T), linien = bodenlinien(fahrt, weg / Math.round(weg / (band ? 0.55 : 0.6)), band ? { rand: 0.8, blende: 0.05, halb: 0.235, lage: (q) => matMul(M, matMul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, BAND - 0.002, 0, 1], q)) } : berg ? { rand: 1.1, lage: (q) => matMul(M, q) } : {});
  return {
    ...eigenerTakt({ T, luft, last, phasen }), PLATZ,
    ...mitRuhe((t) => (schief ? kippe(h.pose(t, arme), [X, M.slice(4, 7), M.slice(8, 11)], O) : h.pose(t, arme)), { hueft: 20, knie: 30, heb: 40, form: arme ? undefined : 'locker', ...ruhe }),
    bewegt: (t) => linien.lage(t), geraet: () => { const m = new Mesh(); if (band) laufband(m, steigung); if (berg) hang(m, steigung); if (fest) fest(m); return { fest: m.done(), teile: linien.teile() }; },
    KAMERA: { az: 26, el: 7, ziel: [0, band ? 0.98 + steigung * 0.012 : berg ? 1.06 : 0.94, 0], breite: schief ? 2.6 : 2.4, hoehe: schief ? 2.45 : 2.2, ...KAMERA },
  };
}
/** Der Atem geht ueber mehrere Schritte: n Atemzuege in T Sekunden */
export const atmen = (T, n) => ({ T, luft: Array.from({ length: 2 * n + 1 }, (_, i) => [T * i / (2 * n), i % 2]), phasen: Array.from({ length: 2 * n }, (_, i) => [T * i / (2 * n), i % 2 ? 'hoch' : 'ab']), last: [[0, 0.8], [T, 0.8]] });
const joggen = { a: JOGGEN, D: () => 0.4, ...atmen(4.8, 2) };
export const laufen = () => lauf(joggen);
/** Ein Doppelschritt im Sprint, fuer die zerlegte Bewegung (js/figure/sport/). Der linke Fuss setzt bei 0 auf */
const SCHNELLSCHRITT = laufschritt({ W: 1.5, st: 0.42, vorn: 0.18, h: 0.905, w: 81, heb: 0.52, knie: 0.47, arm: [-55, -132], auf: 0.034, dreh: 8 });
export const sprintzyklus = (D) => lauf({ a: SCHNELLSCHRITT, D: () => D, ...atmen(2 * D, 1) });
export const laufbandLaufen = () => lauf({ ...joggen, band: true });
const SCHLENDERN = { wende: 4, kipp: 2.6, seit: 0.02, nick: 0.6, st: 0.8 };
export const anfersen = () => lauf({ a: FERSEN, D: () => 0.38, ...atmen(4.56, 2), last: [[0, 0.85], [4.56, 0.85]], vorn: () => ({ li: [0.04, -0.3, 1], re: [0.04, -0.3, 1] }), rund: { wende: 4, kipp: 2.5 }, PLATZ: [0, 1], KAMERA: { az: 16, ziel: [0, 0.95, -0.05] } });
export const gehen = () => lauf({ a: GEHEN, rund: SCHLENDERN, D: () => 0.58, ...atmen(6.96, 2), last: [[0, 0.65], [6.96, 0.65]] });
export const bergauf = () => lauf({ a: BERG, rund: SCHLENDERN, D: () => 0.7, ...atmen(8.4, 3), band: true, steigung: 7, PLATZ: [0, 1] });
/** Abwechselnd schnell und locker */
export function intervalle() {
  const T = 11, v = (t) => stufen(t, [[0, 0], [0.8, 1], [5, 1], [6, 0], [T, 0]]);
  return lauf({ a: JOGGEN, b: SCHNELL, v, D: (m) => mix(0.42, 0.37, m), T, luft: Array.from({ length: 13 }, (_, i) => [T * i / 12, i % 2]), last: [[0, 0.5], [0.8, 1], [5, 1], [6.2, 0.45], [T, 0.5]], phasen: [[0, 'schnell'], [5.4, 'locker']], band: true });
}
// ---------- Draussen bergauf und schnell ----------

const SPRINT = laufschritt({ W: 1.5, st: 0.4, vorn: 0.16, h: 0.915, w: 80, heb: 0.5, knie: 0.45, arm: [-48, -138], auf: 0.06, dreh: 9 });
const BERGAN = laufschritt({ W: 1.0, st: 0.48, vorn: 0.12, h: 0.89, w: 68, heb: 0.42, knie: 0.46, arm: [-58, -124], auf: 0.035, dreh: 7, ellAuf: 0.03 });

export const bergsprints = () => lauf({ a: BERGAN, hand: 0.25, D: () => 0.36, ...atmen(4.32, 3), last: [[0, 0.95], [4.32, 0.95]], berg: true, steigung: 11, PLATZ: [0, 1] });
export function sprintintervalle() {
  const T = 10, v = (t) => stufen(t, [[0, 0], [0.9, 1], [4.8, 1], [6, 0], [T, 0]]);
  return lauf({ a: JOGGEN, b: SPRINT, v, D: (m) => mix(0.42, 0.36, m), T, luft: Array.from({ length: 13 }, (_, i) => [T * i / 12, i % 2]), last: [[0, 0.5], [0.9, 1], [4.8, 1], [6.2, 0.45], [T, 0.5]], phasen: [[0, 'schnell'], [5.4, 'locker']], PLATZ: [0, 1] });
}

// ---------- Auf der Stelle ----------
/** Laufen am Ort. oben: Fuss [zur Seite, Hoehe, vor, Ferse] im hoechsten Punkt, weg: Fuss auf halbem Weg hinauf und hinunter, st: Anteil mit Bodenkontakt, eilt: so viele Schritte laufen die Arme voraus */
function amOrt({ D, n, oben, weg = [], st = 0.8, h, w, arm, e, vorn, last, eilt = 0, PLATZ, KAMERA }) {
  const fuss = schluessel([[0, { f: [0.09, BODEN, 0.01, 22] }], [st * 0.4, { f: [0.09, BODEN, 0.01, 12] }], [st, { f: [0.09, BODEN, 0.01, 46] }], ...(weg.length ? [[1.08, { f: weg[0] }]] : []), [(st + 2) / 2, { f: oben }], ...(weg.length ? [[1.74, { f: weg[1] }]] : []), [2, { f: [0.09, BODEN, 0.01, 22] }]]), T = n * D;
  const roh = (u) => schwung(u + eilt, 'al', 'ar', 1, arm, e, 5, -0.16), bei = (t) => { const u = t / D, f = u % 1, s = roh(u), q = roh(u - 0.055 / D), nach = (k) => clamp(q[k][0] + q[k][1] - s[k][0] - s[k][1], -26, 26); return rundlauf({ ...GRUND, h: [h + 0.028 * Math.sin(2 * Math.PI * (f - 0.52)), 0], w, kopf: 0, li: fuss(u % 2).f, re: fuss((u + 1) % 2).f, ...s, alh: nach('al'), arh: nach('ar') }, u, { wende: 4, kipp: 3, seit: 0.014, st }); };
  const g = haltungen(bei, { vorn: vorn && (() => ({ li: vorn, re: vorn })) });
  return { ...eigenerTakt({ ...atmen(T, 2), last: [[0, last], [T, last]] }), ...mitRuhe((t) => g.pose(t), { hueft: 30, knie: 45, heb: 40, form: 'locker' }), PLATZ, bewegt: () => [], geraet: () => ({ fest: new Mesh().done(), teile: [] }), KAMERA: { az: 30, el: 7, ziel: [0, 0.95, 0.03], breite: 2.0, hoehe: 2.15, ...KAMERA } };
}
// Der linke Arm ist genau dann vorn, wenn das rechte Knie oben ist, und umgekehrt
export const kniehebelauf = () => amOrt({ D: 0.38, n: 12, oben: [0.1, 0.44, 0.33, 14], h: 0.93, w: 88, arm: [-34, -128], e: [96, 78], last: 0.9, eilt: 0.6, PLATZ: [1, 0] });

/** Vor dem Gewichtsschlitten (schlitten.js): schieben mit langen Armen oder rueckwaerts ziehen */
const SCHIEBEN = gang(0.5, (t, z, a, b) => { const v = -0.06, H = (f) => z - v + 0.5 * f, y = 0.72; return [
  [t, { h: [y, H(0)], w: 38, kopf: -34, al: [-60, 20, 0.1, 0], ar: [-60, 20, 0.1, 0], [a]: [0.1, BODEN, z, 20], [b]: [0.1, BODEN, z - 0.5, 52] }], [t + 0.12, { h: [y - 0.008, H(0.12)], [b]: [0.1, BODEN, z - 0.5, 60] }], [t + 0.5, { h: [y, H(0.5)], [a]: [0.1, BODEN, z, 26], [b]: [0.1, 0.13, z - 0.2, 40] }], [t + 0.84, { h: [y + 0.006, H(0.84)], [a]: [0.1, BODEN, z, 38], [b]: [0.1, 0.1, z + 0.4, 22] }],
]; });
const ZIEHEN = gang(0.36, (t, z, a, b) => { const v = 0.3, H = (f) => z - v + 0.36 * f, y = 0.7; return [
  [t, { h: [y, H(0)], w: 103, kopf: 6, al: [-60, 20, 0.1, 0], ar: [-60, 20, 0.1, 0], [a]: [0.12, BODEN, z, 0], [b]: [0.12, BODEN, z - 0.36, 12] }], [t + 0.2, { h: [y - 0.006, H(0.2)], [b]: [0.12, BODEN, z - 0.36, 26] }], [t + 0.6, { h: [y + 0.006, H(0.6)], [a]: [0.12, BODEN, z, 0], [b]: [0.12, 0.06, z - 0.02, 14] }], [t + 0.85, { h: [y, H(0.85)], [a]: [0.12, BODEN, z, 2], [b]: [0.12, 0.05, z + 0.28, 0] }],
]; });
export const schubgang = (o) => lauf({ a: SCHIEBEN, D: () => 0.62, ...atmen(7.44, 3), last: [[0, 0.9], [7.44, 0.9]], ...o });
/** Rueckwaerts gehen ist vorwaerts gehen rueckwaerts abgespielt */
export function rueckgang(o) {
  const l = lauf({ a: ZIEHEN, D: () => 0.6, ...atmen(7.2, 3), last: [[0, 0.85], [7.2, 0.85]], ...o }), r = (t) => (l.DAUER - t) % l.DAUER;
  return { ...l, pose: (t) => (t < 0 ? l.pose(t) : l.pose(r(t))), bewegt: (t) => l.bewegt(r(Math.max(0, t))) };
}
