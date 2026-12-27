// Seilspringen, Hampelmann und Schwungseile.
import { add, mul, mix, norm, schluessel, smooth, toWorld } from './mathe.js';
import { Mesh } from './formen.js';
import { J } from './koerper.js';
import { an, rechts, strecke } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { mitRuhe, OHNE } from './rumpf.js';
import { atmen } from './laufen.js';
import { haltungen, arme, GRUND, BODEN, beide } from './sprung.js';
import { springseil, seilgriff, schwungseil, anker } from './geraete.js';

const N = 26; // Stuecke, aus denen ein Seil besteht
/** Springen mit dem Seil. D: Dauer eines Sprungs, h: Hoehe, dreh: Umdrehungen je Sprung, st: Anteil am Boden */
function springen({ D, n, h, dreh: U, st, atem, KAMERA }) {
  const T = D * n, luft = 1 - st, H = [0.4, 1.0, 0.1], A = norm([0.92, -0.12, 0.38]);
  const bei = (t) => {
    const u = ((t / D) % 1 + 1) % 1, v = u < st ? 0 : (u - st) / luft, y = 4 * h * v * (1 - v), b = u < st ? Math.sin(Math.PI * u / st) : 0, w = mix(16, 46, u < st ? smooth(0.45, 1, u / st) : 1 - smooth(0.55, 1, v));
    return { ...GRUND, h: [0.94 + y - 0.045 * b - 0.01 * (1 - b), 0], w: 88, kopf: 2, ...beide(y > 0.004 ? y : BODEN, 0, w, 0.075), ...arme([-90, 60, 0.2, 0.2]) };
  };
  const f = haltungen(bei), seil = (t) => 2 * Math.PI * U * (t / D - (st + luft / 2)) + (U - 1) * Math.PI; // 0: das Seil ist unten. Einmal mitten im Flug, beim doppelten Sprung kurz nach dem Abheben und kurz vor der Landung
  const hand = (t) => { const w = seil(t); return add(H, [0, 0.014 * -Math.cos(w) + (bei(t).h[0] - 0.93) * 0.85, -0.014 * Math.sin(w)]); };
  const pose = (t) => f.pose(t, () => { const a = { griff: hand(t), achse: A, pol: [0.45, -0.3, -1] }; return { arm: a, armRe: a }; });

  return {
    ...eigenerTakt({ ...atmen(T, atem), last: [[0, 0.85], [T, 0.85]] }), ...mitRuhe(pose, { hueft: 8, knie: 12, heb: 25, flach: false }), PLATZ: 0,
    bewegt: (t) => {
      t = Math.max(0, t); const p = pose(t), m = an(p.griff), w = seil(t), s = toWorld(p.griff, [J.faust[0], J.faust[1], 0.128]), d = [0, -Math.cos(w), -Math.sin(w)], R = s[1] - 0.012; // vorn herunter, unter den Fuessen nach hinten. Unten streift das Seil fast den Boden, auch wenn die Haende im Sprung steigen
      const q = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI, r = R * Math.sin(a) ** 0.62, x = s[0] * Math.cos(a) * (1 + 0.12 * Math.sin(a)); return [x, Math.max(0.006, s[1] + d[1] * r), s[2] * (1 - Math.sin(a)) + d[2] * r]; });
      return [m, rechts(an((p.re || p).griff)), ...q.slice(1).map((e, i) => strecke(q[i], e))];
    },
    geraet: () => ({ fest: new Mesh().done(), teile: [seilgriff(), seilgriff(), ...Array.from({ length: N }, springseil)].map((m) => m.done()) }),
    KAMERA: { az: 38, el: 7, ziel: [0, 1.0, 0], breite: 2.3, hoehe: 2.35, ...KAMERA },
  };
}
export const seilspringen = () => springen({ D: 0.6, n: 8, h: 0.105, dreh: 1, st: 0.5, atem: 2 });
export const doppelt = () => springen({ D: 0.64, n: 6, h: 0.26, dreh: 2, st: 0.27, atem: 1, KAMERA: { ziel: [0, 1.08, 0], hoehe: 2.55 } });

export function hampelmann() {
  const T = 1.3, KLATSCH = 109, zu = { li: [0.07, BODEN, 0, 14], re: [0.07, BODEN, 0, 14] }, auf = { li: [0.36, BODEN, 0, 14], re: [0.36, BODEN, 0, 14] };
  const bei = schluessel([
    [0, { ...GRUND, ...zu, ...arme([0, 0, 0, 0]), h: [0.925, 0], w: 89, kopf: 0, a: -78 }], [0.12, { h: [0.89, 0] }], [0.22, { h: [0.93, 0], li: [0.07, BODEN, 0, 44], re: [0.07, BODEN, 0, 44], a: -58 }], [0.4, { h: [0.96, 0], li: [0.24, 0.07, 0, 38], re: [0.24, 0.07, 0, 38], a: 20 }],
    [0.58, { h: [0.875, 0], ...auf, a: 90 }], [0.68, { h: [0.83, 0], li: [0.36, BODEN, 0, 6], re: [0.36, BODEN, 0, 6], a: KLATSCH }], [0.84, { h: [0.88, 0], li: [0.36, BODEN, 0, 40], re: [0.36, BODEN, 0, 40], a: 72 }], [1.03, { h: [0.95, 0], li: [0.21, 0.07, 0, 38], re: [0.21, 0.07, 0, 38], a: 0 }], [1.2, { h: [0.93, 0], ...zu, a: -66 }], [T, { h: [0.925, 0], a: -78 }],
  ]);
  const f = haltungen(bei, { vorn: () => ({ li: [0.35, 0, 1], re: [0.35, 0, 1] }) });
  // Arme fast gestreckt zur Seite. Der Oberarm dreht sich dabei nach aussen (v): haengend zeigt der Ellbogen nach hinten, ueber dem Kopf zur Seite, sonst stiesse die Schulter an.
  // Das Schulterblatt geht mit. Nach oben hin beugen sich die Ellbogen immer mehr (beugt), und ueber dem Kopf (z) kommen die Haende zusammen: sie klatschen: die Handflaechen zeigen zueinander, die Finger nach oben
  const arm = (b, a) => {
    const g = a * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), d = norm([c, s, 0.1]), z = smooth(62, KLATSCH, a), beugt = smooth(20, KLATSCH, a), q = mix(1.75 * smooth(-62, 76, a), 3.05, z), v = mix(-14, 118, smooth(-72, 96, a)) * Math.PI / 180, h = smooth(-40, 85, a), S = b.p(add(J.schulter, [-0.016 * h, 0.055 * h, 0]));
    const f = norm(add(mul(d, 1 - z), mul([0.1, 1, 0.06], z))), n = [-f[1], f[0], 0], W = add(S, mul(d, mix(0.497, 0.42, beugt)));
    return { ort: [mix(W[0], 0.031, z), W[1], W[2]], oben: add(mul(n, Math.cos(q)), [0, 0, -Math.sin(q)]), finger: f, form: 'locker', pol: mul(add(mul([s, -c, 0], Math.sin(v)), [0, 0, -Math.cos(v)]), 4) };
  };
  return {
    ...eigenerTakt({ T, luft: [[0, 0], [0.7, 1], [T, 0]], last: [[0, 0.7], [0.2, 0.95], [0.45, 0.75], [0.8, 0.95], [1.1, 0.75], [T, 0.7]], phasen: [[0, 'hoch'], [0.72, 'ab']] }),
    ...mitRuhe((t) => f.pose(t, (s, b) => ({ arm: arm(b, s.a), armRe: arm(b.re, s.a) })), { hueft: 5, knie: 8, heb: 40, form: 'locker' }), PLATZ: [1, 0], ...OHNE,
    KAMERA: { az: 66, el: 6, ziel: [0, 1.06, 0], breite: 2.1, hoehe: 2.5 },
  };
}

export function battleRopes() {
  const D = 0.62, n = 8, T = D * n, ENDE = [0.05, 0.07, 1.95], M = 30, HOCH = 0.17, ZH = 0.08;
  // Welle, die von der Hand zum Anker laeuft und dabei kleiner wird. s: 0 = Hand, 1 = Anker
  const f = haltungen((t) => { const w = 2 * Math.PI * t / D; return { ...GRUND, h: [0.7 + 0.008 * Math.cos(2 * w), -0.56], w: 66, kopf: -14, dreh: 4 * Math.sin(w), ...beide(BODEN, -0.4, 0, 0.21), ...arme([0, 0, 0, 0]) }; });
  const hoehe = (s, w) => { const e = (1 - s) ** 0.75, grund = 0.03 + 0.9 * (1 - s) ** 3.2; return Math.max(0.022, grund + HOCH * e * Math.sin(w - 2 * Math.PI * 2.1 * s)); };
  const hand = (w) => [0.21, hoehe(0, w), ZH + 0.03 * Math.cos(w)], AX = norm([-0.8, -0.12, 0.58]), arm = (w) => ({ griff: hand(w), achse: AX, pol: [0.9, -0.5, -0.7], blatt: true }); // von oben gegriffen: die Handflaechen zeigen nach unten, das Seil kommt auf der Daumenseite heraus
  const pose = (t) => { const w = 2 * Math.PI * t / D; return f.pose(t, () => ({ arm: arm(w), armRe: arm(w + Math.PI) })); };
  return {
    ...eigenerTakt({ ...atmen(T, 2), last: [[0, 0.92], [T, 0.92]] }), ...mitRuhe(pose, { hueft: 35, knie: 40, heb: 45, flach: false }), PLATZ: [1, 0],
    bewegt: (t) => {
      const w = 2 * Math.PI * Math.max(0, t) / D;
      return [[w, 1], [w + Math.PI, -1]].flatMap(([v, s]) => {
        const h = hand(v), q = Array.from({ length: M + 1 }, (_, i) => { const u = i / M, a = 0.09 * (u / 0.06) * Math.exp(1 - u / 0.06); return [(mix(h[0], ENDE[0], u) + AX[0] * a) * s, mix(hoehe(u, v), ENDE[1], smooth(0.9, 1, u)) + AX[1] * a, mix(h[2], ENDE[2], u) + AX[2] * a]; });
        q.unshift([(h[0] - AX[0] * 0.09) * s, h[1] - AX[1] * 0.09, h[2] - AX[2] * 0.09]);
        return q.slice(1).map((e, i) => strecke(q[i], e));
      });
    },
    geraet: () => { const m = new Mesh(); anker(m, ENDE); return { fest: m.done(), teile: Array.from({ length: 2 * (M + 1) }, () => schwungseil().done()) }; },
    KAMERA: { az: 30, el: 11, ziel: [0, 0.78, 0.55], breite: 3.2, hoehe: 2.15 },
  };
}
