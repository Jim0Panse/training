// Gewichtsschlitten schieben und ziehen, dazu der Baerengang.
import { add, sub, mul, mix, norm, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, ballen, strecke, Y, Z } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { mitRuhe } from './rumpf.js';
import { atmen, schubgang, rueckgang } from './laufen.js';
import { bodenlinien, haltungen, GRUND, BODEN } from './sprung.js';
import { schlitten, SCHLITTEN_X, zugseil } from './geraete.js';

const KAMERA = { az: 22, el: 9, ziel: [0, 0.72, 0.35], breite: 2.9, hoehe: 1.95 };
export function schieben() {
  const z = 1.0, a = { griff: [SCHLITTEN_X, 0.93, z], achse: Y, pol: [0.7, -1, -0.2], fest: true };
  return schubgang({ arme: () => ({ arm: a, armRe: a }), fest: (m) => schlitten(m, z), vorn: () => ({ li: [0.12, -0.3, 1], re: [0.12, -0.3, 1] }), ruhe: { hueft: 45, knie: 50, heb: 60, flach: false }, PLATZ: [1, 0], KAMERA: { ...KAMERA, ziel: [0, 0.7, 0.36] } });
}
/** Rueckwaerts gehen, das Seil an langen Armen */
export function rueckwaerts() {
  const zs = 1.05, HAND = [0.17, 0.98, 0.12], ende = [SCHLITTEN_X, 0.42, zs], zug = norm(sub(ende, HAND)), a = { griff: HAND, achse: [-0.25, 1, 0.3], pol: [0.7, -1, -0.3] };
  const o = rueckgang({ arme: () => ({ arm: a, armRe: a }), fest: (m) => schlitten(m, zs), ruhe: { hueft: 40, knie: 50, heb: 45, flach: false }, PLATZ: [1, 0], KAMERA: { ...KAMERA, ziel: [0, 0.8, 0.42], breite: 3.0, hoehe: 2.1 } });
  const seile = [1, -1].map((s) => { const p = (q) => [q[0] * s, q[1], q[2]]; return strecke(p(add(HAND, mul(zug, -0.09))), p(ende)); });
  return { ...o, bewegt: (t) => [...seile, ...o.bewegt(t)], geraet: () => { const g = o.geraet(); return { fest: g.fest, teile: [zugseil().done(), zugseil().done(), ...g.teile] }; } };
}
/** Im Stand das Seil Hand ueber Hand heranziehen. Am Ende steht der Schlitten vor den Fuessen, dann beginnt es neu */
export function mitSeil() {
  const D = 1.05, n = 4, T = D * n, VORN = [0.05, 0.81, 0.28], HINTEN = [0.2, 0.9, -0.12], WEG = Math.hypot(...sub(VORN, HINTEN));
  // Anteil einer Hand ueber zwei Zuege: erst zieht sie von vorn zur Huefte, dann greift sie aussen herum nach
  const hand = (u) => { u = ((u % 2) + 2) % 2; const zieht = u < 1.12, s = zieht ? smooth(0, 1.12, u) : 1 - smooth(1.12, 2, u), l = zieht ? 0 : Math.sin(Math.PI * (u - 1.12) / 0.88); return { s, p: add(VORN.map((v, i) => mix(v, HINTEN[i], s)), [0.05 * l, 0.07 * l, 0]) }; };
  const f = haltungen((t) => { const u = t / D, c = Math.cos(Math.PI * (u - 0.1)); return { ...GRUND, h: [0.7 - 0.012 * Math.cos(2 * Math.PI * u), -0.2], w: 86, kopf: 0, dreh: -11 * c, li: [0.2, BODEN, 0.06, 0], re: [0.2, BODEN, -0.02, 0], al: [0, 0, 0, 0], ar: [0, 0, 0, 0] }; });
  const arm = (u) => ({ griff: hand(u).p, achse: norm([-0.45, 0.35, 0.9]), pol: [0.9, -0.7, -0.6] }), pose = (t) => f.pose(t, () => ({ arm: arm(t / D), armRe: arm(t / D + 1) }));
  const zs = (t) => 2.05 - WEG * 0.85 * Array.from({ length: n }, (_, i) => smooth(i * D, (i + 1.12) * D, t)).reduce((a, b) => a + b, 0);
  return {
    ...eigenerTakt({ T, luft: Array.from({ length: 2 * n + 1 }, (_, i) => [D * i / 2, i % 2 ? 0 : 1]), last: [[0, 0.85], [T, 0.85]], phasen: Array.from({ length: 2 * n }, (_, i) => [D * i / 2, i % 2 ? 'ab' : 'hoch']), schnitt: true }),
    ...mitRuhe(pose, { hueft: 40, knie: 45, heb: 45, flach: false }), PLATZ: [1, 0],
    bewegt: (t) => {
      const u = Math.max(0, t) / D, links = u % 2 < 1, h = hand(links ? u : u + 1), s = links ? 1 : -1, z = zs(Math.max(0, t)), v = [h.p[0] * s, h.p[1], h.p[2]];
      // gespannt vom Schlitten zur ziehenden Hand, dann zur Huefte und zwischen den Fuessen auf den Boden
      const o = [HINTEN[0] * s * mix(-1, 1, h.s), HINTEN[1], HINTEN[2]], g = [0.02, 0.02, -0.02];
      return [[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1], strecke([0, 0.24, z], v), strecke(v, o), strecke(o, g), strecke(g, [0.12, 0.02, -0.5])];
    },
    geraet: () => { const m = new Mesh(); schlitten(m, 0); m.cyl([-SCHLITTEN_X, 0.24, 0], [SCHLITTEN_X, 0.24, 0], 0.012, 1); return { fest: new Mesh().done(), teile: [m, zugseil(), zugseil(), zugseil(), zugseil()].map((x) => x.done()) }; },
    KAMERA: { ...KAMERA, ziel: [0, 0.82, 0.88], breite: 3.5, hoehe: 2.1, az: 30 },
  };
}

/** Baerengang: Hand und Fuss gegenueber gehen zusammen vor, die Knie bleiben knapp ueber dem Boden */
export function baerengang() {
  const D = 0.8, n = 8, T = D * n, W = 0.24, HZ = -0.3, ST = 1.1;
  // Ort ueber zwei Schritte: steht und wandert nach hinten, dann hebt er ab und geht vor
  const lauf = (u, vorn, heb) => { u = ((u % 2) + 2) % 2; if (u < ST) return [vorn - W * u, 0]; const v = (u - ST) / (2 - ST); return [mix(vorn - W * ST, vorn, v * v * (3 - 2 * v)), heb * Math.sin(Math.PI * v)]; };
  const arm = (u) => { const [z, y] = lauf(u, 0.33, 0.05); return { ort: [0.19, 0.021 + y, z], oben: Y, finger: [-0.08, -1.5 * y, 1], pol: [0.7, 0.1, -1] }; };
  const bein = (u) => { const [z, y] = lauf(u, -0.33, 0.045), f = ballen([0.11, 0.018 + y, z], Y, Z, 58); return { ...f, vorn: [0.12, -0.6, 1] }; };
  const pose = (t) => { const u = t / D, s = Math.sin(Math.PI * (u - 0.5)); return figur({ huefte: [0.012 * s, 0.475, HZ], rumpf: 8, kopf: -20, dreh: 3 * s, bein: bein(u), beinRe: bein(u + 1), arm: arm(u + 1), armRe: arm(u), einseitig: false }); };
  const linien = bodenlinien((t) => W * t / D, W * n / 4);
  return {
    ...eigenerTakt({ ...atmen(T, 2), last: [[0, 0.85], [T, 0.85]] }), ...mitRuhe(pose, { hueft: 70, knie: 85, heb: 85 }), PLATZ: [0, 1],
    bewegt: (t) => linien.lage(t), geraet: () => ({ fest: new Mesh().done(), teile: linien.teile() }),
    KAMERA: { az: 34, el: 10, ziel: [0, 0.34, -0.04], breite: 1.9, hoehe: 1.3 },
  };
}
