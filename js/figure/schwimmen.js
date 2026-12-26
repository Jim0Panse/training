// Schwimmen und Aquajogging. Die Figur bleibt auf der Buehne, Wasser und Leinen ziehen an ihr vorbei.
import { schluessel, smooth, ruhig } from './mathe.js';
import { Mesh } from './formen.js';
import { figur } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { mitRuhe } from './rumpf.js';
import { atmen, schwung } from './laufen.js';
import { haltungen, GRUND } from './sprung.js';
import { schwimmer } from './geraete.js';

const S = 0.66; // Hoehe der Wasseroberflaeche beim Schwimmen
/** Zwei Schwimmleinen an der Oberflaeche. fahrt(t): so weit ist die Figur geschwommen, je Runde ein Vielfaches von 2 * AB */
const AB = 0.15;
function leinen(fahrt, y, seiten = [-0.78], n = 20) {
  const ganz = n * AB;
  return {
    teile: () => { const r = []; for (let j = 0; j < seiten.length; j++) for (let i = 0; i < n; i++) r.push(schwimmer(i % 4 < 2).done()); return r; },
    lage: (t) => seiten.flatMap((x) => Array.from({ length: n }, (_, i) => { const z = ((i * AB - fahrt(t)) % ganz + ganz) % ganz - ganz / 2, s = Math.max(0.001, 1 - smooth(ganz / 2 - 0.35, ganz / 2 - 0.02, Math.abs(z))); return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, y, z, 1]; })),
  };
}
const imWasser = (o, l, y, KAMERA) => ({ ...o, WASSER: y, bewegt: (t) => l.lage(Math.max(0, t)), geraet: () => ({ fest: new Mesh().done(), teile: l.teile() }), KAMERA });
const KAMERA = { az: 34, el: 14, ziel: [0, 0.58, -0.06], breite: 2.5, hoehe: 1.6, schwenk: 9 };
/** Gestreckter Fuss eines Schwimmers in Bauchlage */
const LANG = { sohle: [0, -1, 0.25], spitze: [0, -0.25, -1] };

export function kraulen() {
  const D = 2.4, n = 2, T = D * n, HZ = -0.3, HY = S - 0.04, SZ = HZ + 0.51;
  // Ein Armzug von 0 bis 1: strecken, unter dem Koerper durchziehen, aus dem Wasser und mit hohem Ellbogen nach vorn. o: Handgelenk, h: Handruecken, f: Finger, p: Ellbogen
  const zug = (() => {
    const l = [
      [0, { o: [0.19, S - 0.07, SZ + 0.47], h: [0, 1, 0.1], f: [0, -0.1, 1], p: [0.8, 0.5, 0] }], [0.12, { o: [0.19, S - 0.12, SZ + 0.485], h: [0, 1, 0.15], f: [0, -0.15, 1] }], [0.26, { o: [0.22, S - 0.32, SZ + 0.36], h: [0, 0.5, 0.9], f: [-0.1, -1, 0.5], p: [1, 0.6, 0.2] }],
      [0.4, { o: [0.16, S - 0.47, SZ + 0.06], h: [0, 0, 1], f: [-0.15, -1, 0], p: [1, 0.3, 0.1] }], [0.52, { o: [0.21, S - 0.32, SZ - 0.29], h: [0.1, -0.4, 1], f: [0, -1, -0.4], p: [0.8, 0.5, -0.5] }], [0.61, { o: [0.29, S - 0.02, SZ - 0.38], h: [1, 0.1, 0.4], f: [0, -0.8, -0.8], p: [0.7, 1, -0.2] }],
      [0.77, { o: [0.42, S + 0.12, SZ - 0.02], h: [0.7, 0.4, 0.4], f: [0, -1, 0.15], p: [0.7, 1, 0] }], [0.9, { o: [0.27, S + 0.06, SZ + 0.36], h: [0.3, 1, 0.1], f: [0, -0.5, 1], p: [1, 0.8, 0] }],
    ];
    const vor = l.map(([k, v]) => [k - 1, v]), nach = l.map(([k, v]) => [k + 1, v]), voll = (() => { const r = []; let v = {}; for (const [k, h] of [...vor, ...l, ...nach]) { v = { ...v, ...h }; r.push([k, v]); } return r; })(), b = schluessel(voll);
    return (u) => b(((u % 1) + 1) % 1);
  })();
  const arm = (u) => { const z = zug(u); return { ort: z.o, oben: z.h, finger: z.f, pol: z.p }; };
  const bein = (w) => { const o = 186 + 8 * Math.sin(w); return { winkel: [o, o - 10 - 9 * Math.sin(w - 1.3), 55], x: 0.02 }; };
  const pose = (t) => {
    // Zum Atmen rollt der ganze Koerper weiter auf die Seite, und der Kopf geht so weit mit, dass der Mund ueber dem Wasser ist
    const u = t / D, v = ((u % 1) + 1) % 1, holt = ruhig(v, [[0, 0], [0.4, 0], [0.56, 1], [0.7, 1], [0.86, 0], [1, 0]]), r = (30 + 14 * holt) * Math.sin(2 * Math.PI * (u - 0.44)), w = 6 * Math.PI * u;
    return figur({ huefte: [0, HY, HZ], rumpf: 1, wende: r * 0.7, dreh: r * 0.3, kopf: { nick: -4 - 10 * holt, dreh: 68 * holt, neige: -18 * holt }, bein: bein(w), beinRe: bein(w + Math.PI), arm: arm(u), armRe: arm(u + 0.5), einseitig: false });
  };
  const zwei = (l) => [...l, ...l.slice(1).map(([t, q]) => [t + D, q])], a = (v) => v * D;
  return imWasser({
    ...eigenerTakt({ T, luft: zwei([[0, 0.55], [a(0.46), 0], [a(0.68), 1], [D, 0.55]]), last: [[0, 0.85], [T, 0.85]], phasen: [0, D].flatMap((d) => [[d, 'hoch'], [d + a(0.46), 'ab'], [d + a(0.74), 'hoch']]) }),
    ...mitRuhe(pose, { hueft: 0, knie: 12, heb: 110 }), PLATZ: 0,
  }, leinen((t) => 0.6 * t / D * 2, S), S, KAMERA);
}

export function brustschwimmen() {
  const T = 3.1, HZ = -0.28, y = (v) => S + v;
  const bei = schluessel([
    [0, { h: [y(-0.12), HZ], w: 0, kopf: -4, a: [0.055, y(-0.13), 0.71], ah: [0.1, 1, 0], af: [0, 0, 1], ap: [1, 0.2, 0], k: [0.07, y(-0.16), HZ - 0.845], kv: [0.1, -1, 0], ...LANG }], [0.45, {}],
    // Die Arme oeffnen sich weit, greifen mit hohen Ellbogen das Wasser und schliessen sich in einem Bogen vor der Brust
    [0.7, { w: 2, kopf: -8, a: [0.24, y(-0.15), 0.68], ah: [0.35, 1, 0.2], af: [0.35, -0.1, 1], ap: [1, 0.6, 0] }], [0.94, { h: [y(-0.14), HZ], w: 8, kopf: -16, a: [0.47, y(-0.21), 0.53], ah: [0.5, 1, 0.6], af: [0.5, -0.5, 1], ap: [1, 0.8, 0] }],
    [1.16, { h: [y(-0.18), HZ - 0.01], w: 18, kopf: -23, a: [0.38, y(-0.36), 0.36], ah: [0.8, 0.4, 0.7], af: [-0.15, -0.8, 0.9], ap: [1, 0.5, -0.3] }], [1.36, { h: [y(-0.2), HZ - 0.02], w: 26, kopf: -26, a: [0.1, y(-0.2), 0.4], ah: [1, 0.3, 0.1], af: [-0.3, 0.05, 1], ap: [1, -0.5, -0.5], k: [0.1, y(-0.24), HZ - 0.8] }],
    [1.65, { h: [y(-0.17), HZ], w: 12, kopf: -14, a: [0.06, y(-0.17), 0.6], ah: [0.6, 1, 0], af: [0, 0, 1], ap: [1, -0.4, -0.2], k: [0.17, y(-0.1), HZ - 0.34], kv: [0.55, -1, 0.1], sohle: [0.37, 0, 0.93], spitze: [0.8, -0.53, -0.32] }],
    [1.9, { w: 4, kopf: -6, a: [0.055, y(-0.13), 0.7], ah: [0.1, 1, 0], ap: [1, 0.2, 0], k: [0.42, y(-0.17), HZ - 0.58], kv: [0.6, -1, 0], sohle: [-0.3, 0.1, 1], spitze: [1, -0.4, 0] }], [2.25, { h: [y(-0.12), HZ], w: 0, kopf: -4, k: [0.16, y(-0.16), HZ - 0.82], kv: [0.2, -1, 0], sohle: [0.2, -0.7, 0.6], spitze: [0.3, -0.5, -0.8] }],
    [2.45, { k: [0.07, y(-0.16), HZ - 0.845], kv: [0.1, -1, 0], ...LANG }], [T, {}],
  ]);
  const pose = (t) => { const s = bei(t); return figur({ huefte: [0, ...s.h], rumpf: s.w, kopf: s.kopf, bein: { knoechel: s.k, vorn: s.kv, sohle: s.sohle, spitze: s.spitze }, arm: { ort: s.a, oben: s.ah, finger: s.af, pol: s.ap } }); };
  const fahrt = (t) => ruhig(t, [[0, 0], [0.5, 0.32], [1.3, 0.58], [1.85, 0.66], [2.4, 0.98], [T, 1.2]]);
  return imWasser({
    ...eigenerTakt({ T, luft: [[0, 0.5], [0.75, 0], [1.4, 1], [1.8, 0.9], [T, 0.5]], last: [[0, 0.35], [0.6, 0.6], [1.1, 1], [1.5, 0.7], [1.9, 1], [2.35, 0.9], [T, 0.35]], phasen: [[0, 'gleiten'], [0.5, 'ab'], [1.48, 'hoch'], [2.45, 'gleiten']] }),
    ...mitRuhe(pose, { hueft: 20, knie: 35, heb: 110 }), PLATZ: [1, 0],
  }, leinen(fahrt, S), S, { ...KAMERA, az: 46, el: 6, ziel: [0, 0.55, -0.1] });
}

export function aquajogging() {
  const D = 0.95, n = 6, T = D * n, Y0 = 0.2, WASSER = 1.6;
  // Fuss ueber zwei Schritte, ohne Boden: Knie hoch, Bein nach vorn unten strecken, nach hinten durchdruecken, Ferse hoch
  const f = [[0, { f: [0.1, Y0 + 0.12, 0.34, -4] }], [0.45, { f: [0.1, Y0 + 0.02, 0.12, 4] }], [0.95, { f: [0.1, Y0 + 0.09, -0.34, 34] }], [1.35, { f: [0.1, Y0 + 0.42, -0.28, 62] }], [1.7, { f: [0.1, Y0 + 0.46, 0.2, 16] }]];
  const fuss = schluessel([...f.slice(-2).map(([k, v]) => [k - 2, v]), ...f, ...f.slice(0, 2).map(([k, v]) => [k + 2, v])]);
  const bei = (t) => { const u = t / D, l = u % 2 < 1; return { ...GRUND, h: [Y0 + 0.93 + 0.012 * Math.cos(2 * Math.PI * u), 0], w: 82, kopf: 2, li: fuss(u % 2).f, re: fuss((u + 1) % 2).f, ...schwung(u % 1, l ? 'al' : 'ar', l ? 'ar' : 'al', l ? 1 : -1, [-48, -132], [74, 70], 7, -0.1) }; };
  const g = haltungen(bei, { unten: () => [-1, -1] });
  return imWasser({ ...eigenerTakt({ ...atmen(T, 2), last: [[0, 0.8], [T, 0.8]] }), ...mitRuhe((t) => g.pose(t), { hueft: 25, knie: 40, heb: 40 }), PLATZ: [1, 0] },
    leinen((t) => 0.1 * t / D, WASSER, [-0.95]), WASSER, { az: 30, el: 15, ziel: [0, 1.06, -0.05], breite: 2.4, hoehe: 2.4 });
}
