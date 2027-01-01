// Treppen und Geraete, auf denen man im Stand geht: Treppe, Treppensteiger, Crosstrainer, Klettermaschine.
import { add, sub, mul, mix, norm, len, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, ballen, lage, X, Y, Z } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { dreh } from './maschine.js';
import { quer } from './rudersitz.js';
import { mitRuhe } from './rumpf.js';
import { atmen, schwung } from './laufen.js';
import { haltungen, GRUND, BODEN } from './sprung.js';
import { bildschirm, gehaeuse, stufenblock, stufenkante } from './geraete.js';

// ---------- Treppe: die Figur bleibt auf der Buehne, die Stufen laufen unter ihr nach hinten unten ----------
const HOCH = 0.17, TIEF = 0.29, N = 8, VOR = 0.2; // Stufe, Zahl der Stufen, so weit setzt der Fuss vor der Huefte auf
/** y0: Hoehe der Stufe, auf die der Fuss tritt. von, bis: dort beginnt und endet die Treppe */
function stufen(y0, D, { von = -1.2, bis = 0.92, unten = 0, breit = 0.42 } = {}) {
  const ganz = N * TIEF, weg = 1e-3;
  return {
    teile: () => Array.from({ length: N }, () => [stufenblock(breit).done(), stufenkante(breit).done()]).flat(),
    lagen: (t) => Array.from({ length: N }, (_, i) => {
      const z = (((i * TIEF - t / D * TIEF + VOR - 0.085 - von) % ganz) + ganz) % ganz + von, y = y0 + (z - VOR + 0.085) * HOCH / TIEF;
      const a = Math.max(z, von), b = Math.min(z + TIEF, bis), da = b - a > 0.004 && y - unten > 0.004, k = da && z >= von;
      return [da ? [1, 0, 0, 0, 0, y - unten, 0, 0, 0, 0, b - a, 0, 0, unten, a, 1] : [weg, 0, 0, 0, 0, weg, 0, 0, 0, 0, weg, 0, 0, 0.01, 0, 1], k ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, Math.min(1, (b - z) / 0.04), 0, 0, y, z, 1] : [weg, 0, 0, 0, 0, weg, 0, 0, 0, 0, weg, 0, 0, 0.01, 0, 1]];
    }).flat(),
  };
}
/** Fuss ueber zwei Schritte, u = 0: setzt auf. st: so lange steht er, heb: Ferse beim Nachziehen, knie: Hoehe ueber der Stufe */
function fuss(u, y0, { st, heb, knie }) {
  u = ((u % 2) + 2) % 2;
  const auf = (v) => [y0 - v * HOCH, VOR - v * TIEF];
  if (u < st) { const [y, z] = auf(u); return { f: [0.1, y + BODEN, z, 44 * smooth(st * 0.55, st, u)], unten: y }; }
  // Schwung: hinten hoch, ueber die naechste Stufe, von oben aufsetzen
  const v = (u - st) / (2 - st), [ya, za] = auf(st), s = v * v * (3 - 2 * v), h = Math.sin(Math.PI * Math.min(1, v * 1.08)), y = mix(ya, y0, smooth(0, 0.62, v)) + knie * h * h ** 0.2, ziel = y0 + (2 - u) * HOCH;
  return { f: [0.1, Math.max(y, v > 0.6 ? ziel + 0.05 * (1 - v) * 2.5 + BODEN * smooth(0.7, 1, v) : y), mix(za, VOR, s) - heb * h, mix(44, 0, smooth(0.35, 0.95, v)) + 22 * Math.sin(Math.PI * Math.min(1, v * 1.8))], unten: v < 0.6 ? Math.min(ya - v * HOCH, y) : ziel - 0.002 };
}
function steigen({ D, n, st, heb, knie, y0, h, w, arme, armFrei, bauen, breit, bis, unten, von, luft, KAMERA, PLATZ }) {
  const treppe = stufen(y0, D, { breit, bis, unten, von }), beide = (t) => [fuss(t / D, y0, { st, heb, knie }), fuss(t / D + 1, y0, { st, heb, knie })];
  const bei = (t) => { const [l, r] = beide(t), u = t / D, links = u % 2 < 1; return { ...GRUND, h: [y0 + h + 0.022 * Math.cos(2 * Math.PI * (u - 0.72)), 0], w, kopf: 2, li: l.f, re: r.f, ...schwung(u % 1, links ? 'al' : 'ar', links ? 'ar' : 'al', links ? 1 : -1, ...arme) }; };
  const f = haltungen(bei, { unten: (t) => beide(t).map((q) => q.unten), vorn: () => ({ li: [0.1, 0.25, 1], re: [0.1, 0.25, 1] }) }), T = n * D;
  return {
    ...eigenerTakt(atmen(T, luft)), ...mitRuhe((t) => f.pose(t, armFrei), { hueft: 35, knie: 45, heb: 40, flach: !armFrei }), PLATZ,
    bewegt: (t) => treppe.lagen(t), geraet: () => { const m = new Mesh(); if (bauen) bauen(m); return { fest: m.done(), teile: treppe.teile() }; },
    KAMERA,
  };
}
export const treppenlaufen = () => steigen({ D: 0.42, n: 12, luft: 2, st: 0.86, heb: 0.07, knie: 0.15, y0: 0.5, h: 0.79, w: 80, arme: [[-52, -132], [84, 80], 8, -0.1], KAMERA: { az: 22, el: 9, ziel: [0, 1.1, 0], breite: 2.4, hoehe: 2.55 }, PLATZ: [1, 0] });
export function treppensteiger() {
  const y0 = 0.62, GX = 0.36, G = [GX, 1.44, 0.27];
  const griff = { griff: G, achse: norm([0, 0.12, 1]), pol: [0.6, -0.6, -1], fest: true };
  return steigen({
    D: 0.8, n: 10, luft: 3, st: 1.12, heb: 0.04, knie: 0.1, y0, h: 0.775, w: 84, arme: [[-60, -110], [30, 20], 3, -0.03], armFrei: () => ({ arm: griff, armRe: griff }), breit: 0.27, bis: 0.62, von: -0.72, unten: 0.12,
    bauen: (m) => {
      const w = Math.atan2(HOCH, TIEF), d = [0, Math.sin(w), Math.cos(w)], q = [0, d[2], -d[1]];
      for (const s of [1, -1]) {
        // Seitenwand entlang der Stufen, Gelaender und Pfosten
        m.box([0.31 * s, 0.44, 0.16], [0.03, 0.155, 0.54], 0.02, [X, q, d], 0); m.faultier([0.34 * s, 0.44, 0.16], [s, 0, 0], 0.11, { w: 0 });
        m.beam([0.31 * s, 0.05, -0.62], [0.31 * s, 0.05, 0.72], 0.035, 0);
        m.beam([0.33 * s, 0.06, 0.66], [0.33 * s, 1.62, 0.7], 0.026, 0);
        m.cyl([GX * s, 1.38, -0.3], [GX * s, 1.5, 0.7], 0.0185, 5); m.beam([0.32 * s, 0.05, -0.42], [0.355 * s, 1.37, -0.28], 0.018, 0);
      }
      m.box([0, 0.4, 0.7], [0.3, 0.36, 0.05], 0.02, [X, Y, Z], 0); m.box([0, 1.0, 0.72], [0.3, 0.3, 0.02], 0.012, [X, Y, Z], 0);
      m.beam([-0.33, 1.6, 0.7], [0.33, 1.6, 0.7], 0.024, 0); bildschirm(m, [0, 1.68, 0.66], 0.19); quer(m, -0.64, 0.36);
    },
    KAMERA: { az: 20, el: 10, ziel: [0, 1.18, 0.02], breite: 2.4, hoehe: 2.65 }, PLATZ: [1, 0],
  });
}

// ---------- Crosstrainer: Kurbel hinten, Schwinge vorn, dazwischen die Stange mit der Trittflaeche ----------
export function crosstrainer() {
  const A = [0, 0.32, -0.66], r = 0.2, B = [0, 1.0, 0.46], U = 0.68, O = 0.5, D = 1.2, n = 4, T = D * n, xs = 0.115, xh = 0.26, F = 0.62, NEIG = -0.2;
  const S = Math.hypot(B[2] - A[2], B[1] - U - A[1]);
  /** Eine Seite beim Winkel w: Kurbelzapfen P, unteres Ende der Schwinge Q, Griff G */
  const seite = (w) => {
    const P = [0, A[1] + r * Math.cos(w), A[2] + r * Math.sin(w)], bp = sub(P, B), d = len(bp), a = (d * d + U * U - S * S) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), e = mul(bp, 1 / d);
    const Q = add(B, add(mul(e, a), mul([0, e[2], -e[1]], h))), Q2 = add(B, sub(mul(e, a), mul([0, e[2], -e[1]], h))), q = Q[2] > Q2[2] ? Q : Q2, v = mul(norm(sub(q, B)), -1), g = NEIG, o = [0, v[1] * Math.cos(g) - v[2] * Math.sin(g), v[2] * Math.cos(g) + v[1] * Math.sin(g)];
    return { P, Q: q, G: add(B, mul(o, O)), o, v };
  };
  const tritt = (w) => { const { P, Q } = seite(w), d = norm(sub(Q, P)), y = [0, d[2], -d[1]]; return { p: add(add(P, mul(sub(Q, P), F)), mul(y, 0.052)), y, d }; };
  const bein = (w) => { const { p, y, d } = tritt(w), f = ballen(add([xs, p[1], p[2]], add(mul(y, 0.018), mul(d, 0.075))), y, d, 9 + 9 * Math.sin(w + Math.PI)); return { ...f, vorn: [0.08, 0.1, 1] }; };
  const arm = (w) => { const { G, o } = seite(w); return { griff: [xh, G[1], G[2]], achse: o, pol: [0.6, -1, -0.5] }; };
  const w = (t) => 2 * Math.PI * t / D, pose = (t) => figur({ huefte: [0, 1.19 + 0.012 * Math.cos(2 * w(t)), -0.04], rumpf: 87, kopf: 0, dreh: 7 * Math.sin(w(t)), bein: bein(w(t)), beinRe: bein(w(t) + Math.PI), arm: arm(w(t)), armRe: arm(w(t) + Math.PI), einseitig: false });
  const stab = (a, b, x) => { const z = norm(sub(b, a)); return lage(X, [0, z[2], -z[1]], z, [x, a[1], a[2]]); };
  return {
    ...eigenerTakt(atmen(T, 1)), ...mitRuhe(pose, { hueft: 25, knie: 30, heb: 40, flach: false }), PLATZ: 1,
    bewegt: (t) => [dreh(A, X, w(t) * 180 / Math.PI), ...[[w(t), 1], [w(t) + Math.PI, -1]].flatMap(([a, s]) => { const q = seite(a), z = [0, -q.v[2], q.v[1]], k = q.o; return [stab(q.P, q.Q, xs * s), lage(X, q.v, z, [xh * s, B[1], B[2]]), lage(X, k, [0, -k[2], k[1]], [xh * s, B[1], B[2]])]; })],
    geraet: () => {
      const m = new Mesh(), kurbel = new Mesh();
      quer(m, -0.92, 0.3); quer(m, 0.74, 0.3); m.box([0, 0.062, -0.09], [0.035, 0.026, 0.83], 0.01, [X, Y, Z], 0);
      gehaeuse(m, A, 0.27, 0.045); m.beam([0, 0.07, 0.62], [0, 1.44, 0.54], 0.032, 0); bildschirm(m, [0, 1.54, 0.52], 0.13);
      m.cyl([-xh, ...B.slice(1)], [xh, ...B.slice(1)], 0.02, 0);
      for (const s of [1, -1]) { kurbel.box(add(A, [0.066 * s, r * s / 2, 0]), [0.01, r / 2 + 0.02, 0.022], 0.006, [X, Y, Z], 1); kurbel.cyl(add(A, [0.06 * s, r * s, 0]), add(A, [(xs + 0.01) * s, r * s, 0]), 0.014, 1); }
      const teile = [1, -1].flatMap((s) => {
        const st = new Mesh(), un = new Mesh(), ob = new Mesh();
        st.beam([0, 0, 0], [0, 0, S], 0.018, 0); st.box([0, 0.036, S * F], [0.062, 0.014, 0.19], 0.012, [X, Y, Z], 3); st.box([0, 0.052, S * F + 0.185], [0.062, 0.02, 0.01], 0.006, [X, Y, Z], 3);
        un.beam([0, 0, 0], [0, -U, 0], 0.017, 0); un.cyl([0, -U, 0], [(xs - xh) * s - 0.02 * s, -U, 0], 0.014, 1); un.cyl([-0.028, 0, 0], [0.028, 0, 0], 0.036, 1);
        ob.cyl([0, 0, 0], [0, O - 0.08, 0], 0.017, 0); ob.cyl([0, O - 0.1, 0], [0, O + 0.12, 0], 0.0185, 5);
        return [st, un, ob];
      });
      return { fest: m.done(), teile: [kurbel, ...teile].map((q) => q.done()) };
    },
    KAMERA: { az: 24, el: 8, ziel: [0, 1.03, -0.06], breite: 2.4, hoehe: 2.35 },
  };
}

// ---------- Klettermaschine: Griff und Tritt jeder Seite laufen an einer schraegen Saeule ----------
export function klettermaschine() {
  const d = norm([0, 1, 0.17]), z = [0, -d[2], d[1]], FUSS = [0, 0.05, 0.36], D = 1.5, n = 4, T = D * n, HA = 0.17, HB = 0.16, VH = 0.19, VF = 0.17;
  const auf = (h) => add(FUSS, mul(d, h)), w = (t) => 2 * Math.PI * t / D, hand = (a) => 1.67 + HA * Math.sin(a), tritt = (a) => 0.33 - HB * Math.sin(a);
  const seite = (a) => {
    const h = add(auf(hand(a)), mul(z, -VH)), p = add(auf(tritt(a)), mul(z, -VF)), f = ballen([0.115, p[1] + 0.018, p[2] + 0.02], Y, Z, 12);
    return [{ ...f, vorn: [0.12, 0.15, 1] }, { griff: [0.2, h[1], h[2]], achse: [-1, 0, 0], pol: [0.8, -1, -0.3], fest: true }];
  };
  const pose = (t) => { const [b, a] = seite(w(t)), [br, ar] = seite(w(t) + Math.PI); return figur({ huefte: [0, 1.13, -0.09], rumpf: 85, kopf: -6, neige: 5 * Math.sin(w(t)), bein: b, beinRe: br, arm: a, armRe: ar, einseitig: false }); };
  const M = (h, s) => { const o = auf(h); return lage(X, d, z, [0.075 * s, o[1], o[2]]); };
  return {
    ...eigenerTakt(atmen(T, 2)), ...mitRuhe(pose, { hueft: 30, knie: 40, heb: 90, flach: false }), PLATZ: [1, 0],
    bewegt: (t) => [[w(t), 1], [w(t) + Math.PI, -1]].flatMap(([a, s]) => [M(hand(a), s), M(tritt(a), s)]),
    geraet: () => {
      const m = new Mesh();
      quer(m, -0.5, 0.3); quer(m, 0.72, 0.3); m.box([0, 0.062, 0.11], [0.035, 0.026, 0.6], 0.01, [X, Y, Z], 0);
      m.box(auf(1.05), [0.045, 1.05, 0.035], 0.012, [X, d, z], 0); for (const s of [1, -1]) m.cyl(add(auf(0.08), [0.075 * s, 0, 0]), add(auf(2.02), [0.075 * s, 0, 0]), 0.012, 1);
      m.box(auf(2.06), [0.1, 0.03, 0.045], 0.012, [X, d, z], 0); m.beam([0, 0.08, 0.7], auf(1.0), 0.024, 0); for (const s of [1, -1]) m.plakette([0.045 * s, auf(0.95)[1], auf(0.95)[2] + 0.005], [s, 0, 0], 0.05); m.beam(auf(1.38), add(auf(1.38), mul(z, -0.06)), 0.018, 0); bildschirm(m, add(auf(1.38), mul(z, -0.075)), 0.075);
      const teile = [1, -1].flatMap((s) => {
        const h = new Mesh(), p = new Mesh();
        for (const q of [h, p]) q.box([0, 0, 0], [0.024, 0.05, 0.026], 0.008, [X, Y, Z], 1);
        h.cyl([0.01 * s, 0, 0], [0.055 * s, 0, -VH], 0.012, 1); h.cyl([0.05 * s, 0, -VH], [0.2 * s, 0, -VH], 0.0175, 5);
        p.beam([0.02 * s, 0, 0], [0.04 * s, -0.012, -VF], 0.013, 1); p.versetzt(lage(X, [0, d[1], -d[2]], [0, d[2], d[1]], [0.04 * s, 0, -VF]), () => { p.box([0, -0.014, 0], [0.056, 0.014, 0.1], 0.008, [X, Y, Z], 3); p.box([0, 0.075, 0.055], [0.052, 0.006, 0.02], 0.005, [X, Y, Z], 5); for (const e of [1, -1]) p.box([0.052 * e, 0.035, 0.055], [0.005, 0.045, 0.02], 0.004, [X, Y, Z], 5); });
        return [h, p];
      });
      return { fest: m.done(), teile: teile.map((q) => q.done()) };
    },
    KAMERA: { az: 18, el: 8, ziel: [0, 1.12, 0.08], breite: 2.3, hoehe: 2.45 },
  };
}
