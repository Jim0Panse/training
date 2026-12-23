// Boxen in die Luft und am Sack: linke Gerade, rechte Gerade, linker Haken.
import { smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { an, rechts, X } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { dreh } from './maschine.js';
import { mitRuhe, OHNE } from './rumpf.js';
import { haltungen, arme, GRUND, BODEN } from './sprung.js';
import { boxsack, handschuh, SACK } from './geraete.js';

/** l, r: Fausthaltungen [Ort], la, ra: Achse der Faust (zum Daumen), lp, rp: Ellbogen. Rechts gespiegelt angegeben (x positiv = rechts) */
export function boxen(sack = false) {
  const T = 4.2, TIEF = 0.78;
  const S = { li: [0.13, BODEN, 0.2, 4], re: [0.16, BODEN, -0.26, 24] }, W = -34;
  const wache = { ...S, h: [0.845, -0.02], w: 85, kopf: 6, wende: W, kd: -W * 0.9, l: [0.12, 1.47, 0.34], la: [-0.72, 0.1, -0.7], lp: [0.55, -1, 0], r: [0.1, 1.46, 0.2], ra: [-0.72, 0.1, -0.7], rp: [0.6, -1, -0.1] };
  const jab = { h: [0.84, 0.03], w: 83, wende: -46, kd: 40, l: [0.02, 1.43, TIEF], la: [-1, 0.02, 0.05], lp: [0.6, -1, 0] };
  const cross = { h: [0.835, 0.06], w: 80, wende: 26, kd: -20, r: [0.0, 1.41, TIEF], ra: [-1, 0.02, 0.05], rp: [0.6, -1, 0], re: [0.16, BODEN, -0.26, 48], l: [0.12, 1.47, 0.22], la: [-0.72, 0.1, -0.7], lp: [0.55, -1, 0] };
  const haken = { h: [0.835, sack ? 0.17 : 0.06], w: 83, wende: -42, kd: 36, l: [sack ? 0.13 : 0.0, 1.41, sack ? 0.81 : 0.58], la: [0, 1, 0.12], lp: [1.2, 0.1, 0.1], re: [0.16, BODEN, -0.26, 26], li: [0.13, BODEN, 0.2, 30] };
  const f = haltungen([
    [0, { ...GRUND, ...arme([0, 0, 0, 0]), ...wache }], [0.32, { h: [0.83, -0.03] }], [0.56, jab], [0.82, wache], [1.15, { h: [0.83, -0.02] }], [1.38, cross], [1.68, wache], [2.0, { h: [0.83, -0.03] }],
    [2.24, { ...jab }], [2.46, { ...wache }], [2.68, cross], [2.92, { ...wache, wende: 4, kd: 0, h: [0.825, 0], l: [0.2, 1.4, 0.24], la: [-0.4, 0.8, -0.4], lp: [1, -0.4, -0.1] }], [3.12, haken], [3.4, wache], [3.8, { h: [0.83, -0.03] }], [T, wache],
  ]);
  const pose = (t) => { const s = f.bei(t), q = f.pose(t, () => ({ kopf: { nick: s.kopf, dreh: s.kd }, arm: { griff: s.l, achse: s.la, pol: s.lp }, armRe: { griff: s.r, achse: s.ra, pol: s.rp } })); return q; };
  const TREFFER = [0.56, 1.38, 2.24, 2.68, 3.12];
  const takt = { T, luft: [[0, 0.5], [0.35, 1], [0.6, 0.3], [1.15, 0.9], [1.45, 0.2], [2.0, 1], [3.2, 0], [T, 0.5]], last: [[0, 0.45], [0.4, 0.55], [0.55, 1], [0.85, 0.5], [1.2, 0.55], [1.38, 1], [1.7, 0.5], [2.1, 0.6], [2.24, 1], [3.15, 1], [3.5, 0.5], [T, 0.45]], phasen: [[0, 'deckung'], [0.38, 'jab'], [0.86, 'deckung'], [1.2, 'cross'], [1.72, 'deckung'], [2.06, 'jab'], [2.5, 'cross'], [2.96, 'haken'], [3.44, 'deckung']] };
  const o = { ...eigenerTakt(takt), ...mitRuhe(pose, { hueft: 20, knie: 25, heb: 60, flach: false }), PLATZ: sack ? [1, 0] : 1, KAMERA: { az: 48, el: 6, ziel: [0, 0.98, 0.1], breite: 2.1, hoehe: 2.1 } };
  if (!sack) return { ...o, ...OHNE };
  // Der Sack haengt so, dass ihn die gestreckte Faust gerade trifft, und pendelt nach jedem Treffer aus
  const P = [0.02, 2.68, TIEF + 0.075 + SACK[0]];
  const pendel = (t) => [0, T].reduce((a, zurueck) => a + TREFFER.reduce((b, h, i) => { const d = t + zurueck - h; return d <= 0 ? b : b + (i === 4 ? 0.7 : 1) * 2.1 * Math.exp(-1.5 * d) * Math.sin(2.7 * d) * smooth(0, 0.08, d); }, 0), 0);
  return {
    ...o, bewegt: (t) => { const p = pose(t), m = dreh([0, 0, 0], X, -pendel(Math.max(0, t))); return [an(p.griff), rechts(an((p.re || p).griff)), [...m.slice(0, 12), ...P, 1]]; },
    geraet: () => ({ fest: new Mesh().done(), teile: [handschuh(), handschuh(), boxsack()].map((m) => m.done()) }),
    KAMERA: { az: 34, el: 6, ziel: [0, 1.1, 0.3], breite: 2.5, hoehe: 2.45 },
  };
}
