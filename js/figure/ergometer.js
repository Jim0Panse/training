// Rudergeraet und Ski-Ergometer: Zug am Seil gegen ein Windrad.
import { add, sub, mul, mix, norm, schluessel } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, an, rechts, strecke, X, Y, Z } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { schiebe } from './maschine.js';
import { sitzpolster, quer } from './rudersitz.js';
import { mitRuhe } from './rumpf.js';
import { haltungen, GRUND, BODEN, beide } from './sprung.js';
import { kurzstange, seil, gehaeuse, bildschirm, zuggriff } from './geraete.js';

export function rudergeraet() {
  const HY = 0.49, ZF = 0.6, T = 3.4, kn = [0.11, 0.27, ZF], N = norm([0, 0.62, -0.78]), V = [0, 0.78, 0.62], QUELLE = [0, 0.62, 0.98];
  // z: Rollsitz, w: Rumpf, a: Weg der Haende vom gestreckten Arm (0) bis zum Koerper (1), g: Griffhoehe
  const bei = schluessel([
    [0, { z: 0.13, w: 64, a: 0, g: 0.74 }], [0.12, {}], [0.6, { z: -0.12, w: 70, a: 0, g: 0.76 }], [0.82, { z: -0.19, w: 92, a: 0.3 }], [1.05, { z: -0.205, w: 104, a: 1, g: 0.78 }], [1.25, {}],
    [1.6, { w: 98, a: 0, g: 0.75 }], [2.05, { z: -0.185, w: 72, g: 0.76 }], [3.3, { z: 0.13, w: 64, g: 0.74 }], [T, {}],
  ]);
  const griff = (s) => { const H = [0, HY, s.z], S = amRumpf(H, s.w, 0.51), lang = S[2] + Math.sqrt(Math.max(0.01, 0.585 ** 2 - (S[1] - s.g) ** 2)), nah = amRumpf(H, s.w, 0.27, 0.165)[2]; return [0, s.g, mix(lang, nah, s.a)]; };
  const pose = (t) => { const s = bei(t), g = griff(s); return figur({ huefte: [0, HY, s.z], rumpf: s.w, kopf: mix(-12, 2, (s.w - 64) / 40), bein: { knoechel: kn, vorn: [0.12, 1, 0], sohle: N, spitze: V }, arm: { griff: [0.17, g[1], g[2]], achse: [-1, 0, 0], pol: [0.7, -0.75, -0.6], fest: true } }); };
  return {
    ...eigenerTakt({ T, luft: [[0, 1], [1.15, 0], [T, 1]], last: [[0, 0.6], [0.2, 1], [0.9, 0.95], [1.3, 0.55], [2, 0.35], [T, 0.6]], phasen: [[0, 'hoch'], [1.2, 'ab']] }),
    ...mitRuhe(pose, { hueft: 60, knie: 50, heb: 45, flach: false }), PLATZ: [1, 0],
    bewegt: (t) => { const s = bei(t), g = griff(s), e = add(g, [0, 0, 0.06]); return [[1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, ...g, 1], strecke(e, QUELLE), schiebe([0, 0, s.z])]; },
    geraet: () => {
      const m = new Mesh(), sitz = new Mesh();
      m.box([0, 0.27, -0.08], [0.028, 0.028, 0.92], 0.008, [X, Y, Z], 1); quer(m, -0.92, 0.2); m.beam([0, 0.06, -0.92], [0, 0.26, -0.9], 0.026, 0); quer(m, 1.18, 0.26); m.beam([0, 0.06, 1.18], [0, 0.42, 1.12], 0.03, 0);
      gehaeuse(m, [0, 0.46, 1.12], 0.25, 0.07); m.box([0, 0.6, 1.0], [0.04, 0.05, 0.06], 0.014, [X, Y, Z], 0);
      const o = sub(kn, mul(N, 0.075));
      for (const s of [1, -1]) { m.box(add([0.11 * s, o[1], o[2]], add(mul(N, -0.016), mul(V, 0.045))), [0.066, 0.15, 0.014], 0.008, [X, V, N], 3); m.box(add([0.11 * s, o[1], o[2]], add(mul(N, 0.07), mul(V, 0.075))), [0.056, 0.02, 0.005], 0.004, [X, V, N], 5); for (const e of [1, -1]) m.box(add([(0.11 + 0.058 * e) * s, o[1], o[2]], add(mul(N, 0.028), mul(V, 0.075))), [0.004, 0.02, 0.045], 0.003, [X, V, N], 5); }
      m.beam([-0.16, 0.24, o[2] + 0.03], [0.16, 0.24, o[2] + 0.03], 0.02, 0);
      m.beam([0, 0.6, 1.1], [0, 1.02, 0.96], 0.016, 0); bildschirm(m, [0, 1.08, 0.94], 0.1);
      // Rollsitz auf der Schiene
      rollsitz(sitz, [0, HY, 0]);
      return { fest: m.done(), teile: [kurzstange(), seil(), sitz].map((q) => q.done()) };
    },
    KAMERA: { az: 20, el: 10, ziel: [0, 0.66, 0.08], breite: 2.75, hoehe: 1.75 },
  };
}
/** Sitz wie beim Rudern am Kabelzug, hier auf Rollen statt auf einem Pfosten */
function rollsitz(m, h) {
  sitzpolster(m, h, false);
  for (const z of [-0.09, 0.13]) m.cyl([-0.05, 0.305, z], [0.05, 0.305, z], 0.018, 5);
}

export function skiErgometer() {
  const T = 2.6, ZT = 0.8, OBEN = [0.13, 2.12, ZT - 0.1];
  // Die Handflaechen zeigen die ganze Zeit zueinander, der Griff dreht sich in der Hand nicht
  const f = haltungen([
    [0, { ...GRUND, ...beide(BODEN, 0, 14, 0.12), h: [0.915, 0.03], w: 87, kopf: -6, beuge: 0, al: [0, 0, 0, 0], ar: [0, 0, 0, 0], ha: [0.17, 1.86, 0.38], ax: [-0.2, 0.45, -0.87], po: [0.6, -0.7, -0.1] }], [0.12, {}],
    [0.45, { ...beide(BODEN, 0, 0, 0.12), h: [0.85, -0.07], w: 70, beuge: 8, ha: [0.19, 1.34, 0.44], ax: [-0.25, 0.96, -0.05], po: [0.75, -0.5, -0.5] }], [0.78, { h: [0.77, -0.17], w: 50, beuge: 12, kopf: -14, ha: [0.24, 0.8, 0.2], ax: [-0.35, 0.45, 0.82], po: [0.7, 0.2, -1] }],
    [1.02, { h: [0.75, -0.19], w: 44, beuge: 12, ha: [0.28, 0.66, -0.12], ax: [-0.4, -0.2, 0.9], po: [0.6, 0.6, -1] }], [1.12, {}], [1.6, { h: [0.86, -0.06], w: 70, beuge: 4, kopf: -6, ha: [0.24, 1.16, 0.42], ax: [-0.28, 0.9, 0.35], po: [0.75, -0.4, -0.6] }],
    [2.4, { ...beide(BODEN, 0, 14, 0.12), h: [0.915, 0.03], w: 87, beuge: 0, ha: [0.17, 1.86, 0.38], ax: [-0.2, 0.45, -0.87], po: [0.6, -0.7, -0.1] }], [T, {}],
  ]);
  const arm = (t) => { const s = f.bei(t); return { griff: s.ha, achse: s.ax, pol: s.po }; }, pose = (t) => f.pose(t, () => ({ arm: arm(t), armRe: arm(t) }));
  return {
    ...eigenerTakt({ T, luft: [[0, 1], [1.05, 0], [T, 1]], last: [[0, 0.45], [0.3, 1], [0.9, 0.95], [1.3, 0.45], [T, 0.45]], phasen: [[0, 'hoch'], [1.08, 'ab']] }),
    ...mitRuhe(pose, { hueft: 25, knie: 20, heb: 80, flach: false }), PLATZ: [1, 0],
    bewegt: (t) => { const p = pose(t), m = an(p.griff), g = arm(t).griff, l = add(g, mul(norm(sub(OBEN, g)), 0.02)); return [m, rechts(an((p.re || p).griff)), strecke(l, OBEN), strecke([-l[0], l[1], l[2]], [-OBEN[0], OBEN[1], OBEN[2]])]; },
    geraet: () => {
      const m = new Mesh();
      m.box([0, 0, 0.17], [0.32, 0.006, 0.69], 0.004, [X, Y, Z], 3); m.box([0, 1.08, ZT + 0.03], [0.055, 1.06, 0.04], 0.012, [X, Y, Z], 0);
      gehaeuse(m, [0, 0.62, ZT + 0.03], 0.25, 0.075); m.box([0, 2.14, ZT - 0.02], [0.18, 0.04, 0.11], 0.016, [X, Y, Z], 0);
      for (const s of [1, -1]) m.cyl([OBEN[0] * s, OBEN[1] - 0.03, OBEN[2]], [OBEN[0] * s, OBEN[1] + 0.02, OBEN[2]], 0.02, 1);
      m.beam([0, 1.32, ZT], [0, 1.36, ZT - 0.08], 0.016, 0); bildschirm(m, [0, 1.38, ZT - 0.1], 0.1);
      return { fest: m.done(), teile: [zuggriff(), zuggriff(), seil(), seil()].map((q) => q.done()) };
    },
    KAMERA: { az: 22, el: 8, ziel: [0, 1.08, 0.2], breite: 2.4, hoehe: 2.45 },
  };
}
