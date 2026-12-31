// Tragen im Gehen und das Tuerkische Aufstehen mit der Kettlebell.
import { add, mul, mix, norm, ortho, cross, smooth, schluessel } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, amKoerper, rumpfLage, ballen, lage, RUMPF, Y, Z } from './haltung.js';
import { kreisen, eigenerTakt, TRAPEZ_VORN } from './uebung.js';
import { kettlebell, matte, MATTE, LIEGE } from './geraete.js';
import { mitHanteln, STEH } from './frei.js';
import { J } from './koerper.js';
import { mitRuhe } from './rumpf.js';
import { bodenlinien } from './sprung.js';

const BODENZEIT = 0.56, SCHRITT = 0.24; // Anteil am Boden; so weit vor und hinter der Huefte steht der Fuss
/** Bein beim Gehen, u von 0 bis 1: erst traegt es und wandert unter dem Koerper nach hinten, dann schwingt es vor */
function schritt(u) {
  u -= Math.floor(u); const S = BODENZEIT, W = SCHRITT;
  let z, y, w, wz; // die Ferse setzt zuerst auf (Zehen 14 Grad hoch), dann rollt der Fuss ab
  if (u < S) { const v = u / S, a = 1 - smooth(0, 0.2, v); z = mix(W, -W, v); y = 0.034 * a; wz = -14 * a; w = 44 * smooth(0.58, 1, v) + wz; } else { const v = (u - S) / (1 - S), l = Math.sin(Math.PI * v), a = smooth(0.5, 1, v), g = 44 * (1 - smooth(0, 0.7, v)); z = mix(-W, W, v * v * (3 - 2 * v)); y = 0.055 * l + 0.034 * a; w = g - 14 * a; wz = g * smooth(0, 0.3, l) - 14 * a; }
  const g = wz * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), f = ballen([0.09, y + 0.021, z + J.zehen[2]], [0, c, s], [0, -s, c], w - wz);
  return { knoechel: f.knoechel, vorn: [0.06, -0.1, 1], fuss: f.fuss, zehen: f.zehen };
}
const GEHEN = kreisen(2.8), GKAMERA = { az: 34, el: 8, ziel: [0, 0.88, 0], breite: 2.0, hoehe: 2.1 };
/** Vier Schritte je Runde. Ueber dem stehenden Bein ist der Koerper am hoechsten und etwas zu dessen Seite verlagert */
const gang = (k) => { const c = 2 * k, w = 2 * Math.PI * (c - 0.28); return { huefte: [0.014 * Math.cos(w), STEH + 0.006 + 0.008 * Math.cos(2 * w), 0], rumpf: 88.5, dreh: 3 * Math.cos(2 * Math.PI * c), bein: schritt(c), beinRe: schritt(c + 0.5), einseitig: false }; };
const WEG = 4 * SCHRITT / BODENZEIT, LINIEN = bodenlinien((k) => WEG * k, WEG / 3);
/** Der Boden zieht unter der Figur vorbei */
const unterwegs = (o) => ({ ...o, bewegt: (k) => [...o.bewegt(k), ...LINIEN.lage(k)], geraet: () => { const g = o.geraet(); return { ...g, teile: [...g.teile, ...LINIEN.teile()] }; } });
const seite = (H, x = 0.27, s = 1) => { const S = amRumpf(H, 88.5, RUMPF); return { griff: [x + s * H[0], S[1] - 0.555, S[2] + 0.01], achse: [-0.08, 0, 1], pol: [0.2, 0, -1] }; };
/** Zwei schwere Hanteln haengen neben dem Koerper */
export function farmer() {
  const pose = (k) => { const g = gang(k); return figur({ ...g, arm: seite(g.huefte), armRe: seite(g.huefte, 0.27, -1) }); };
  return unterwegs(mitHanteln({ ...GEHEN, ...mitRuhe(pose, { flach: false }), PLATZ: [1, 0], ORTE: TRAPEZ_VORN, KAMERA: GKAMERA }));
}
/** Freier Arm schwingt gegen das Bein seiner Seite */
const frei = (k) => { const s = Math.cos(4 * Math.PI * k); return { ort: [0.29, 0.955 + 0.015 * Math.abs(s), 0.02 + 0.13 * s], oben: [1, 0.1, 0], finger: [0, -1, 0.15 + 0.2 * s], pol: [0.3, 0, -1] }; };
export const glocke = (f, y) => { const x = norm(cross(y, cross(f.Z, y))); return lage(x, y, cross(x, y), add(f.o, mul(f.Y, J.faust[1] - J.handgelenk[1]))); };
/** Kettlebell in der linken Hand: haengend an der Seite (einseitig) oder gestreckt ueber dem Kopf */
export function kettlebellTragen(oben) {
  const pose = (k) => {
    const g = gang(k), S = amRumpf(g.huefte, 88.5, RUMPF);
    return figur({ ...g, arm: oben ? { griff: [0.215 + g.huefte[0], S[1] + 0.6, S[2] + 0.01], achse: [-1, 0, 0.15], pol: [0.9, 0, 0.5] } : seite(g.huefte, 0.29), armRe: frei(k) });
  };
  const o = { ...GEHEN, ...mitRuhe(pose, { flach: false, flachRe: true, heb: oben ? 140 : 0 }), PLATZ: oben ? 0 : 1, KAMERA: oben ? { ...GKAMERA, ziel: [0, 1.06, 0], hoehe: 2.5, breite: 2.1 } : GKAMERA };
  if (oben) o.pose = ((p) => (k) => { const q = p(k); return k < 0 ? { ...q, re: { ...q.re } } : q; })(o.pose);
  return unterwegs({ ...o, bewegt: (k) => [glocke(pose(k).griff, oben ? norm([0.05, 0.55, 0.83]) : Y)], geraet: () => ({ fest: new Mesh().done(), teile: [kettlebell().done()] }) });
}

/** Tuerkisches Aufstehen: k zaehlt die Schritte von 0 (liegend) bis 5 (stehend). Die linke Hand haelt die Kettlebell immer senkrecht ueber der Schulter */
export function aufstehen() {
  const y = MATTE, F = { knoechel: [0.17, 0.075 + y, 0.42], vorn: [0.18, 1, 0.3], sohle: Y, spitze: [0.18, 0, 1] };
  const bei = schluessel([
    [0, { huefte: [0, LIEGE, 0], rumpf: 180, wende: 0, kipp: 0, neige: 0, beuge: 0, kopf: { nick: 0, dreh: 0 }, bein: F, re: { b: [0.24, 0.175, 0.895], n: [0, 0.35, -0.94], t: [0.15, 0.94, 0.35], w: 0, vorn: [0.05, 1, 0] }, armRe: { ort: [0.58, 0.035 + y, -0.28], oben: Y, finger: [0.7, 0, 0.7], pol: [0.4, 0.3, -1] } }],
    [1, { huefte: [0, LIEGE, 0], rumpf: 151, wende: -42, beuge: 12, kopf: { nick: 4, dreh: 30 }, armRe: { ort: [0.42, 0.04 + y, -0.24], finger: [0.3, 0, 1], pol: [0.3, -0.7, -1] } }],
    [2, { huefte: [0, LIEGE + 0.004, 0], rumpf: 128, wende: -40, beuge: 6, armRe: { ort: [0.34, 0.021 + y, -0.42], finger: [0.6, 0, -0.6], pol: [0.5, 0, -1] } }],
    [3, { huefte: [0.02, 0.35, 0.0], rumpf: 148, wende: -38, kipp: -12, beuge: 0, re: { b: [0.16, 0.145, 0.665], n: [0, 0.6, -0.8], t: [0.15, 0.8, 0.6], vorn: [0.3, 1, 0] } }],
    [3.6, { huefte: [0.04, 0.44, -0.05], rumpf: 134, wende: -36, kipp: -40, neige: -10, re: { b: [0.12, 0.05, -0.12], n: [0, 0.95, -0.25], t: [0.1, 0.25, 0.95], w: 45, vorn: [0.6, -0.5, 0.8] } }],
    [4, { huefte: [0.01, 0.5, 0.0], rumpf: 91, wende: 0, kipp: 0, neige: 0, kopf: { nick: 0, dreh: 0 }, re: { b: [0.1, 0.018 + y, -0.45], n: Y, t: [0.05, 0, 1], w: 76, vorn: [0.05, -0.4, 1] }, armRe: { ort: [0.3, 0.56, 0.05], oben: [1, 0.2, 0], finger: [0.1, -1, 0.2], pol: [0.4, 0, -1] } }],
    [4.55, { huefte: [0.01, 0.68, 0.2], rumpf: 78, re: { b: [0.11, 0.035 + y, -0.06], w: 52 }, armRe: { ort: [0.31, 0.75, 0.22] } }],
    [5, { huefte: [0, STEH + y, 0.41], rumpf: 90, bein: { vorn: [0.18, 0, 1] }, re: { b: [0.147, 0.018 + y, 0.534], t: [0.15, 0, 1], w: 0, vorn: [0.1, 0, 1] }, armRe: { ort: [0.29, 0.965, 0.42] } }],
  ]);
  const pose = (k) => {
    const { re, ...s } = bei(k), S = amKoerper(rumpfLage(s).rumpf).p(J.schulter), n = norm(re.n), f = ballen(re.b, n, ortho(re.t, n), re.w);
    return figur({ ...s, beinRe: { ...f, vorn: re.vorn }, arm: { griff: add(S, [0, 0.595, 0]), achse: [-1, 0, 0.15], pol: [0.9, 0, 0.5] }, einseitig: false });
  };
  return {
    ...eigenerTakt({
      T: 19, k: [[0.3, 0], [1.6, 1], [1.9, 1], [2.9, 2], [3.2, 2], [4.1, 3], [7.1, 4], [7.6, 4], [9, 5], [9.9, 5], [11.3, 4], [11.7, 4], [14.7, 3], [15.6, 2], [15.8, 2], [16.8, 1], [17, 1], [18.6, 0]],
      luft: [[0, 1], [1.6, 0], [2.4, 1], [4.1, 0], [5.5, 1], [7.1, 0.1], [8, 1], [9.2, 0], [10.6, 1], [12.4, 0], [14.4, 1], [17, 0], [18.8, 1]],
      last: [[0, 0.55], [1.5, 0.9], [4, 0.95], [7.5, 0.7], [8.5, 0.95], [9.6, 0.7], [11, 0.85], [15.5, 0.8], [18.5, 0.55]],
      phasen: [[0, 'hoch'], [1.9, 'hand'], [3.2, 'becken'], [4.1, 'knie'], [7.6, 'stand'], [9.9, 'ab']],
    }),
    ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 120, flach: false, flachRe: true }), PLATZ: [0, 1],
    bewegt: (k) => [glocke(pose(k).griff, norm([0.05, 0.55, 0.83]))],
    geraet: () => { const m = new Mesh(); matte(m, -0.95, 0.95, 0.4); return { fest: m.done(), teile: [kettlebell().done()] }; },
    KAMERA: { az: 36, el: 10, ziel: [0, 0.92, 0], breite: 2.5, hoehe: 2.75 },
  };
}
