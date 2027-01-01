// Explosiv mit der Landmine: Stoss, Ausstossen, Umsetzen und Druecken mit Drehung, Thruster, Kniebeugensprung und Rotation.
// Jede Uebung ist eine Reihe von Schluesselhaltungen wie bei den Spruengen. Das Ende der Stange liegt immer auf einer Kugel um ihr Lager.
import { add, sub, mul, norm, cross, clamp } from './mathe.js';
import { Mesh } from './formen.js';
import { amRumpf, lage, RUMPF } from './haltung.js';
import { landminestange, landminefuss, LANDMINE } from './geraete.js';
import { eigenerTakt } from './uebung.js';
import { haltungen, GRUND, BODEN, beide } from './sprung.js';
import { mitRuhe } from './rumpf.js';
import { J } from './koerper.js';

const ZWEITE = 0.098; // so weit vor der linken greift die rechte Hand
const rad = (g) => g * Math.PI / 180;
/** Ganzer Koerper um g Grad nach links gedreht: Ort in der Welt -> am Koerper */
const zumKoerper = (g, [x, y, z]) => { const c = Math.cos(rad(g)), n = Math.sin(rad(g)); return [c * x - n * z, y, n * x + c * z]; };
/** Das Ende der Stange haengt an gestreckten Armen: der Punkt auf der Kugel um P, der so weit von den Schultern weg ist, wie die Arme reichen */
function anDenArmen(s, P, l = 0.455) {
  const S = amRumpf([0, s.h[0], s.h[1]], s.w, RUMPF), bei = (g) => [0, S[1] - l * Math.cos(rad(g)), S[2] + l * Math.sin(rad(g))], weit = (g) => Math.hypot(...sub(bei(g), P));
  let a = -30, b = 85; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (weit(m) > LANDMINE) a = m; else b = m; }
  return bei((a + b) / 2);
}
/**
 * liste wie bei haltungen(), dazu b: dorthin soll das Ende der Stange (es rutscht auf die Kugel um das Lager P), pl, pr: dorthin zeigen die Ellbogen,
 * fl, fr: Fussballen fest am Boden [x, z, Richtung der Zehen nach links (Grad), Ferse angehoben (Grad)], auch wenn sich der Koerper mit g dreht.
 * haende: 1 = nur links, der rechte Arm bewegt sich wie ar. daumen: 1 = zum Ende der Stange hin, -1 = zum Lager hin
 */
function amEnde(liste, { P, haende = 2, daumen = 1, takt, ruhe, leicht = false, haengt = false, ...rest }) {
  const richtung = (s) => norm(sub(s.b, P)), voll = [[liste[0][0], { ...GRUND, pl: [0.5, -1, 0], pr: [0.5, -1, 0], ar: [-90, 20, 0.14, 0], al: [-90, 20, 0.14, 0], ...(liste[0][1].fl ? beide(BODEN, 0, 0) : {}), ...liste[0][1] }], ...liste.slice(1)];
  const aus = {}, fuss = (g, [x, z, w, ferse], m) => { const q = zumKoerper(g, [x, 0, z]), r = clamp(m * (w - g), -40, 65); return [[m * q[0], BODEN, q[2] - J.zehen[2], ferse], Math.tan(rad(r))]; };
  const H = haltungen(voll, {
    rund: (s) => {
      const r = { ...s, kopf: { nick: s.kopf, dreh: clamp(-(s.wende + s.dreh) * 0.8 - clamp(s.g, -50, 50) * 0.8, -60, 60) } };
      if (haengt) r.b = anDenArmen(s, P);
      if (s.fl) { const [l, al] = fuss(s.g, s.fl, 1), [q, ar] = fuss(s.g, s.fr, -1); r.li = l; r.re = q; r.aus = [al, ar]; aus.jetzt = r.aus; }
      return r;
    },
    ...(liste[0][1].fl ? { vorn: () => ({ aus: aus.jetzt, li: norm([aus.jetzt[0], 0, 1]), re: norm([aus.jetzt[1], 0, 1]) }) } : {}),
    ...rest.haltung,
  });
  const pose = (t) => H.pose(t, (s) => {
    const d = richtung(s), hand = (weg, m, pol) => { const g = zumKoerper(s.g, add(P, mul(d, LANDMINE - weg))), a = zumKoerper(s.g, mul(d, daumen)); return { griff: [m * g[0], g[1], g[2]], achse: [m * a[0], a[1], a[2]], pol, fest: true, blatt: true, schief: 38 }; };
    return { arm: hand(0, 1, s.pl), ...(haende === 2 ? { armRe: hand(ZWEITE, -1, s.pr) } : {}) };
  });
  return {
    ...takt, ...mitRuhe(pose, { hueft: 30, knie: 35, heb: 60, flach: false, ...(haende === 1 ? { flachRe: true } : {}), ...ruhe }),
    bewegt: (t) => { const d = richtung(H.bei(t)), x = norm(cross([0, 1, 0], d)); return [lage(x, cross(d, x), d, P)]; },
    geraet: () => { const m = new Mesh(); landminefuss(m, P); return { fest: m.done(), teile: [landminestange(leicht).done()] }; },
    ...rest.mehr,
  };
}
const F = (x, z, w = 0) => [x, BODEN, z, w];

/** Stoss mit einer Hand: aus dem hinteren Bein ueber Huefte und Rumpf in den Arm, wie ein Schlag */
export function landmineStoss() {
  const A = { h: [0.835, -0.09], w: 86, wende: 20, dreh: 12, kopf: 2, li: F(0.15, -0.44, 22), re: F(0.13, 0.12), b: [0.24, 1.27, 0.1], pl: [0.45, -1, -0.35], ar: [-58, 112, 0.18, -0.25] };
  return amEnde([
    [0, A], [0.45, { h: [0.8, -0.12], wende: 27, dreh: 17, b: [0.26, 1.24, 0.06], ar: [-46, 106, 0.16, -0.25] }],
    [0.76, { h: [0.865, 0.06], w: 79, wende: -14, dreh: -15, li: F(0.15, -0.44, 50), b: [0.07, 1.56, 0.56], pl: [0.7, -1, 0], ar: [-104, 104, 0.2, -0.1] }], [1.15, {}], [2.5, A], [3, A],
  ], {
    P: [0.12, 0.06, 1.46], haende: 1,
    takt: eigenerTakt({ T: 3, luft: [[0, 0.9], [0.4, 1], [0.8, 0], [1.2, 0], [2.6, 0.9]], last: [[0, 0.5], [0.4, 0.75], [0.65, 1], [1.15, 0.85], [2.3, 0.5], [3, 0.5]], phasen: [[0, 'aus'], [0.45, 'hoch'], [1.15, 'ab']] }),
    mehr: { PLATZ: 1, KAMERA: { az: 40, el: 9, ziel: [0.05, 0.9, 0.42], breite: 2.6, hoehe: 2.15, schwenk: 10 } },
  });
}
/** Ausstossen: kurz in die Knie, hochstossen und im Ausfallschritt unter der Stange landen */
export function landmineAusstossen() {
  const S = { h: [0.9, -0.03], w: 88, kopf: 0, li: F(0.14, -0.04), re: F(0.14, -0.04), b: [0.21, 1.33, 0.21], pl: [0.45, -1, 0.1], ar: [-88, 30, 0.2, 0.05] };
  return amEnde([
    [0, S], [0.25, {}], [0.65, { h: [0.825, -0.05], w: 87 }], [0.9, { h: [0.955, 0.02], w: 87, li: F(0.14, -0.04, 32), re: F(0.14, -0.04, 32), b: [0.2, 1.45, 0.27], ar: [-70, 40, 0.25, 0.1] }],
    [1.02, { li: [0.14, 0.05, -0.2, 40], re: [0.13, 0.07, 0.16, 8] }], [1.18, { h: [0.79, 0.1], w: 76, li: F(0.13, -0.4, 46), re: F(0.12, 0.36), b: [0.16, 1.66, 0.6], pl: [0.8, -1, 0], ar: [-112, 42, 0.34, 0.15] }], [1.75, { h: [0.785, 0.1] }],
    [2.1, { re: [0.12, 0.05, 0.2, 10] }], [2.35, { h: [0.86, 0.05], w: 80, re: F(0.13, -0.04), b: [0.17, 1.58, 0.5], ar: [-96, 30, 0.24, 0.05] }], [2.6, { li: [0.14, 0.05, -0.2, 28] }], [2.85, { h: [0.895, 0], w: 84, li: F(0.14, -0.04), b: [0.18, 1.56, 0.45] }], [3.9, S], [4.2, S],
  ], {
    P: [0.14, 0.06, 1.45], haende: 1,
    takt: eigenerTakt({ T: 4.2, luft: [[0, 0.8], [0.6, 1], [1.2, 0], [1.8, 0.2], [2.8, 0.9], [3.9, 0.3], [4.2, 0.8]], last: [[0, 0.45], [0.6, 0.7], [0.95, 1], [1.8, 0.85], [2.9, 0.65], [4.2, 0.45]], phasen: [[0, 'beugen'], [0.65, 'stoss'], [1.75, 'fuesse'], [2.9, 'ab']] }),
    mehr: { PLATZ: [1, 0], KAMERA: { az: 40, el: 9, ziel: [0.05, 0.92, 0.42], breite: 2.6, hoehe: 2.2, schwenk: 10 } },
  });
}
/** Umsetzen und Druecken mit Drehung: seitlich zur Stange tief anfassen, aufdrehen und schraeg nach oben druecken */
export function landmineDrehen() {
  const U = { g: 74, h: [0.66, -0.15], hx: 0.02, w: 62, dreh: 9, kopf: -8, fl: [0.1, -0.3, 82, 0], fr: [-0.1, 0.2, 62, 0], b: [0.33, 0.7, -0.1], pl: [0.9, -0.2, -0.8], pr: [0.8, 0.1, -0.8] };
  return amEnde([
    [0, U], [0.35, { h: [0.635, -0.155], w: 60 }], [0.75, { g: 48, h: [0.84, -0.03], w: 82, dreh: -2, kopf: -4, fl: [0.1, -0.3, 62, 24], fr: [-0.1, 0.2, 40, 0], b: [0.27, 1.05, 0.02], pl: [0.6, -0.7, -0.5], pr: [0.9, -0.5, -0.3] }],
    [1.1, { g: 2, h: [0.87, 0.08], w: 79, dreh: -7, hx: 0, kopf: -2, fl: [0.1, -0.3, 12, 48], fr: [-0.1, 0.2, 6, 0], b: [0.03, 1.57, 0.58], pl: [0.9, -1, 0], pr: [0.9, -1, 0] }], [1.5, {}],
    [2.5, { g: 44, h: [0.84, -0.03], w: 82, dreh: 0, fl: [0.1, -0.3, 58, 22], fr: [-0.1, 0.2, 38, 0], b: [0.25, 1.08, 0.05], pl: [0.6, -0.7, -0.5], pr: [0.9, -0.5, -0.3] }], [3.5, U], [3.8, U],
  ], {
    P: [0.08, 0.06, 1.52],
    takt: eigenerTakt({ T: 3.8, luft: [[0, 0.9], [0.35, 1], [1.1, 0], [1.5, 0], [3.5, 0.9]], last: [[0, 0.5], [0.35, 0.8], [0.8, 1], [1.5, 0.85], [2.6, 0.5], [3.8, 0.5]], phasen: [[0, 'zug'], [0.72, 'druck'], [1.5, 'ab']] }),
    mehr: { PLATZ: [1, 0], KAMERA: { az: 38, el: 9, ziel: [0.05, 0.88, 0.4], breite: 2.7, hoehe: 2.15, schwenk: 10 } },
  });
}
/** Thruster: Kniebeuge mit dem Ende der Stange vor der Brust, aus dem Schwung druecken */
export function landmineThruster() {
  const S = { h: [0.9, -0.03], w: 87, kopf: 0, ...beide(BODEN, -0.03, 0, 0.18), b: [0.05, 1.3, 0.34], pl: [0.55, -1, 0], pr: [0.55, -1, 0] };
  return amEnde([
    [0, S], [0.2, {}], [1.5, { h: [0.53, -0.25], w: 71, kopf: -10, b: [0.05, 0.96, 0.1] }], [1.65, {}], [2.15, { h: [0.9, 0], w: 80, kopf: -4, b: [0.05, 1.36, 0.4] }],
    [2.42, { h: [0.945, 0.04], w: 76, kopf: -2, ...beide(BODEN, -0.03, 26, 0.18), b: [0.05, 1.53, 0.58], pl: [0.9, -1, 0], pr: [0.9, -1, 0] }], [2.85, { h: [0.915, 0.02], ...beide(BODEN, -0.03, 4, 0.18) }], [3.9, S], [4.1, S],
  ], {
    P: [0.05, 0.06, 1.62], haltung: { vorn: () => ({ li: [0.42, 0, 1], re: [0.42, 0, 1], aus: [0.3, 0.3] }) }, ruhe: { spreiz: 12 },
    takt: eigenerTakt({ T: 4.1, luft: [[0, 0.5], [1.5, 1], [1.8, 1], [2.5, 0], [3, 0.1], [4.1, 0.5]], last: [[0, 0.4], [1.4, 0.8], [2, 1], [2.6, 0.95], [3.2, 0.6], [4.1, 0.4]], phasen: [[0, 'ab'], [1.6, 'hoch'], [2.9, 'zurueck']] }),
    mehr: { PLATZ: [1, 0, 2], KAMERA: { az: 40, el: 9, ziel: [0.02, 0.88, 0.42], breite: 2.6, hoehe: 2.15, schwenk: 10 } },
  });
}
/** Kniebeugensprung: das Ende der Stange haengt an gestreckten Armen zwischen den Beinen */
export function landmineSprung() {
  const B = (y, w = 0) => beide(y, -0.03, w, 0.235), S = { h: [0.895, -0.03], w: 86, kopf: 0, ...B(BODEN), b: [0.0, 0.8, 0.13], pl: [1, 0, -0.6], pr: [1, 0, -0.6] };
  return amEnde([
    [0, S], [0.15, {}], [0.85, { h: [0.57, -0.24], w: 58, kopf: -18, b: [0, 0.43, 0.02] }], [0.93, {}], [1.2, { h: [0.965, 0.0], w: 87, kopf: -2, ...B(BODEN, 40), b: [0, 0.86, 0.16] }],
    [1.36, { h: [1.07, 0.0], ...B(0.095, 46), b: [0, 1.0, 0.26] }], [1.53, { h: [0.94, -0.01], w: 84, ...B(BODEN, 26), b: [0, 0.84, 0.15] }], [1.87, { h: [0.66, -0.19], w: 64, kopf: -14, ...B(BODEN), b: [0, 0.53, 0.04] }], [2.8, S], [3.2, S],
  ], {
    P: [0, 0.06, 1.56], daumen: -1, leicht: true, haengt: true, haltung: { vorn: () => ({ li: [0.55, 0, 1], re: [0.55, 0, 1], aus: [0.42, 0.42] }) }, ruhe: { spreiz: 16, heb: 25 },
    takt: eigenerTakt({ T: 3.2, luft: [[0, 0.5], [0.85, 1], [1.3, 0], [1.7, 0.1], [2.8, 0.6], [3.2, 0.5]], last: [[0, 0.4], [0.8, 0.8], [1.1, 1], [1.4, 0.5], [1.8, 0.9], [2.8, 0.45], [3.2, 0.4]], phasen: [[0, 'ab'], [0.9, 'hoch'], [1.58, 'landen'], [2.1, 'stand']] }),
    mehr: { PLATZ: [1, 0], KAMERA: { az: 40, el: 9, ziel: [0.02, 0.84, 0.46], breite: 2.7, hoehe: 2.15, schwenk: 10 } },
  });
}
/** Rotation: mit fast gestreckten Armen schnell von einer Huefte ueber vorn oben zur anderen */
export function landmineRotation() {
  const seite = (m) => ({ h: [0.8, -0.06], hx: 0.05 * m, w: 80, wende: 24 * m, dreh: 24 * m, kopf: -2, li: F(0.24, -0.02, m < 0 ? 34 : 0), re: F(0.24, -0.02, m > 0 ? 34 : 0), b: [0.25 * m, 1.03, 0.14], pl: [0.9, -0.5, -0.3], pr: [0.9, -0.5, -0.3] });
  const mitte = { h: [0.885, 0], hx: 0, w: 82, wende: 0, dreh: 0, li: F(0.24, -0.02, 8), re: F(0.24, -0.02, 8), b: [0, 1.44, 0.48] };
  return amEnde([[0, seite(1)], [0.3, {}], [0.68, mitte], [1.08, seite(-1)], [1.9, {}], [2.28, mitte], [2.68, seite(1)], [3.2, {}]], {
    P: [0, 0.06, 1.6], haltung: { vorn: () => ({ li: [0.35, 0, 1], re: [0.35, 0, 1], aus: [0.3, 0.3] }) }, ruhe: { spreiz: 12 },
    takt: eigenerTakt({ T: 3.2, luft: [[0, 0.8], [0.3, 1], [0.8, 0], [1.7, 1], [1.9, 1], [2.4, 0], [3.1, 0.8]], last: [[0, 0.8], [0.3, 0.9], [0.6, 1], [1.1, 0.95], [1.6, 0.7], [2, 0.95], [2.3, 1], [2.8, 0.9], [3.2, 0.8]], phasen: [[0, 'hoch'], [0.95, 'ab'], [1.75, 'hoch'], [2.55, 'ab']] }),
    mehr: { PLATZ: 1, KAMERA: { az: 30, el: 11, ziel: [0, 0.88, 0.42], breite: 2.7, hoehe: 2.15, schwenk: 10 } },
  });
}
