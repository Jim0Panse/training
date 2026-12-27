// Beinmaschinen in weiteren Fassungen: Beinpresse und Beinstrecker mit einem Bein, Beinbeuger im Liegen, Wadenheben im Sitzen.
import { add, sub, mul, mix, dirDeg, toWorld } from './mathe.js';
import { J, L } from './koerper.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, beine, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';
import { blockturm, dreh, schiebe, KOPF } from './maschine.js';
import { stufe, STUFE, polster } from './geraete.js';
import { fuss } from './wade.js';
import * as presse from './beinpresse.js';
import * as strecker from './leg-extension.js';

/** Rechtes Bein in eigener Haltung, alles andere wie links */
const rechtsAnders = (p, b) => ({ ...p, re: { ...p, ...b }, einseitig: true });
const nurSeite = ({ rumpf, gesaess, kopf, ...s }) => s;

/** Beinpresse mit dem linken Bein, der rechte Fuss steht vor dem Sitz am Boden */
export function presseEinbeinig() {
  const pose = (k) => { const p = presse.pose(k); return { ...p, re: { ...nurSeite(p), ...beine(toWorld(p.rumpf, J.huefte), { knoechel: [0.17, 0.075, 0.4], vorn: [0.25, 1, 0.3], spitze: [0.15, 0, 1] }) }, einseitig: true }; };
  return { ...presse, pose, KAMERA: { ...presse.KAMERA, az: 30 } };
}
export function streckerEinbeinig() {
  const pose = (k) => { const { ober, unter, fuss: f } = strecker.pose(0); const p = strecker.pose(k), r = rechtsAnders(p, { ober, unter, fuss: f }); return { ...r, re: nurSeite(r.re) }; };
  return { ...strecker, pose, PLATZ: 1 };
}

/** Beinbeuger im Liegen: baeuchlings auf der Bank, die Rolle liegt ueber den Fersen */
export function beugerLiegend() {
  const H = [0, 0.66, -0.1], AUS = 178, AN = 72, w = 0, SEITE = -0.25, TZ = 1.12;
  const g = (k) => mix(AUS, AN, k), S = amRumpf(H, w, RUMPF), hw = [J.huefte[0], H[1], H[2]], OB = 176, K = add([0, hw[1], hw[2]], mul(dirDeg(OB), L.oberschenkel));
  const griff = [0.235, H[1] - 0.235, S[2] - 0.09];
  const pose = (k) => figur({ huefte: H, rumpf: w, kopf: -14, bein: { winkel: [OB, g(k), 2] }, arm: { griff, achse: [0, 0.25, 1], pol: [0.25, 0.3, -1], fest: true } }); // Fuesse im rechten Winkel, Ellbogen nah am Koerper
  const bei = (p, x) => [x, p[1], p[2]];
  return {
    pose, REST: 0.4, ablauf: ziehen, PLATZ: 0, LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 },
    bewegt: (k) => [dreh(K, X, AUS - g(k)), schiebe([0, 0.32 * k, 0])],
    geraet: () => {
      const m = new Mesh(), hebel = new Mesh(), stapel = new Mesh(), o = H[1] - polster() - 0.002, d = dirDeg(AUS), r = add(K, add(mul(d, 0.36), mul(dirDeg(AUS - 90), 0.094)));
      // Liegepolster in zwei Teilen, die Knie stehen ueber
      const zv = S[2] + 0.02, zh = K[2] + 0.085;
      m.box([0, o - 0.037, (zv + H[2] + 0.02) / 2 + 0.01], [0.2, 0.037, (zv - H[2] - 0.02) / 2], 0.028, [X, Y, Z], 2);
      m.box([0, o - 0.04, (zh + H[2]) / 2], [0.2, 0.037, (H[2] - zh) / 2], 0.028, [X, Y, Z], 2);
      m.box([0, o - 0.085, (zv + zh) / 2], [0.12, 0.012, (zv - zh) / 2 - 0.05], 0.005, [X, Y, Z], 0);
      for (const z of [zh + 0.12, zv - 0.14]) { m.beam([0, 0.05, z], [0, o - 0.09, z], 0.03, 0); m.box([0, 0.036, z], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0); for (const s of [1, -1]) m.box([0.24 * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
      m.beam([0, 0.05, zh + 0.1], [0, 0.05, TZ], 0.03, 0);
      // Griffe unter dem Polster
      for (const s of [1, -1]) { const p = [griff[0] * s, griff[1], griff[2]]; m.cyl(add(p, [0, -0.02, -0.08]), add(p, [0, 0.02, 0.08]), 0.0185, 5); m.cyl(add(p, [0, -0.02, -0.08]), [0.1 * s, o - 0.085, p[2] - 0.12], 0.014, 1); m.cyl(add(p, [0, 0.02, 0.08]), [0.1 * s, o - 0.085, p[2] + 0.04], 0.014, 1); }
      m.box([0, 0.036, TZ], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0);
      blockturm(m, stapel, TZ, -1);
      // Hebel mit Rolle, wie an den anderen Beinmaschinen
      hebel.cyl(bei(r, SEITE), bei(r, 0.215), 0.014, 1); hebel.rolle(bei(r, -0.2), bei(r, 0.2), 0.055, 2); hebel.beam(bei(K, SEITE), bei(r, SEITE), 0.02, 0);
      hebel.lathe(bei(K, SEITE), X, [[-0.028, 0], [-0.028, 0.07], [-0.022, 0.078], [0.022, 0.078], [0.028, 0.07], [0.028, 0]], 0);
      hebel.cyl(bei(K, SEITE - 0.04), bei(K, SEITE + 0.04), 0.026, 1);
      m.beam([0, o - 0.1, zh + 0.12], [SEITE + 0.05, o - 0.1, zh + 0.08], 0.022, 0); m.beam([SEITE + 0.05, o - 0.1, zh + 0.09], bei(K, SEITE + 0.05), 0.022, 0);
      return { fest: m.done(), teile: [hebel.done(), stapel.done()] };
    },
    KAMERA: { az: 28, el: 15, ziel: [0, 0.68, 0.12], breite: 2.5, hoehe: 1.7 },
  };
}

/** Wadenheben im Sitzen: das Polster liegt auf den Oberschenkeln, die Fussballen stehen auf der Stufe */
export function wadeSitzend() {
  const H = [0, 0.62, -0.2], B = [0.1, STUFE + 0.018, 0.335], w = 94, S = amRumpf(H, w, RUMPF), A = [0, 0.44, 0.86], SEITE = 0.24;
  const f = (k) => fuss(k, B, Y, Z);
  const bein = (k) => { const q = f(k); return { knoechel: q.knoechel, vorn: [0.02, 1, 0.4], fuss: q.fuss, zehen: q.zehen }; };
  // Rolle auf den Oberschenkeln, kurz vor dem Knie
  const rolle = (k) => { const p = beine([J.huefte[0], H[1], H[2]], bein(k)).ober, r = toWorld(p, [0.095, J.knie[1] + 0.1, 0.112]); return [0, r[1], r[2]]; };
  const grad = (k) => { const r = sub(rolle(k), A); return Math.atan2(r[1], -r[2]) * 180 / Math.PI; }, g0 = () => grad(0);
  const lang = () => Math.hypot(...sub(rolle(0.5), A));
  // Die Scheiben stecken zwischen Drehpunkt und Polster am Hebel, sie steigen also mit den Fersen
  const scheiben = () => { const a = g0() * Math.PI / 180; return add(A, mul([0, Math.sin(a), -Math.cos(a)], lang() * 0.62)); };
  const griff = (k) => { const a = grad(k) * Math.PI / 180; return add(A, [0.17, Math.sin(a) * (lang() - 0.12) + 0.09, -Math.cos(a) * (lang() - 0.12)]); };
  const pose = (k) => figur({ huefte: H, rumpf: w, kopf: 0, bein: bein(k), arm: { griff: griff(k), achse: [-1, 0, 0], pol: [0.5, -1, -0.4] } });
  return {
    pose, REST: 17 / 52, ablauf: ziehen, PLATZ: 1, bewegt: (k) => [dreh(A, X, grad(k) - g0())],
    LOGO: { ort: add(scheiben(), [SEITE + 0.147, -0.08, 0]), r: 0.045 },
    geraet: () => {
      const m = new Mesh(), hebel = new Mesh(), a = g0() * Math.PI / 180, d = [0, Math.sin(a), -Math.cos(a)], n = lang(), r = add(A, mul(d, n)), bei = (p, x) => [x, p[1], p[2]];
      stufe(m, B[2] - 0.055);
      const y = H[1] - polster(); m.box([0, y - 0.035, H[2] + 0.02], [0.2, 0.035, 0.17], 0.028, [X, Y, Z], 2); m.box([0, y - 0.076, H[2] + 0.02], [0.15, 0.008, 0.14], 0.004, [X, Y, Z], 0);
      m.beam([0, 0.05, H[2]], [0, y - 0.08, H[2]], 0.032, 0); m.beam([0, 0.05, H[2] - 0.15], [0, 0.05, A[2]], 0.03, 0);
      for (const z of [H[2] - 0.12, A[2]]) { m.box([0, 0.036, z], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0); for (const s of [1, -1]) m.box([0.24 * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
      m.beam([0, 0.05, A[2]], [0, A[1] - 0.02, A[2]], 0.032, 0); m.cyl(bei(A, -SEITE - 0.02), bei(A, SEITE + 0.02), 0.022, 1);
      for (const s of [1, -1]) {
        hebel.beam(bei(A, SEITE * s), bei(r, SEITE * s), 0.02, 0);
        hebel.lathe(bei(A, SEITE * s), X, [[-0.028, 0], [-0.028, 0.05], [0.028, 0.05], [0.028, 0]], 0);
        const q = scheiben(); hebel.cyl(bei(q, SEITE * s), bei(q, (SEITE + 0.2) * s), 0.025, 1); for (const x of [0.07, 0.115]) hebel.plate(bei(q, (SEITE + x) * s), X, 0.16, 0.04, 4, 6);
        hebel.rolle(bei(r, 0.03 * s), bei(r, 0.19 * s), 0.055, 2);
      }
      hebel.cyl(bei(r, -SEITE), bei(r, SEITE), 0.014, 1);
      const h = add(A, mul(d, n - 0.12)); hebel.cyl(bei(add(h, [0, 0.09, 0]), -0.23), bei(add(h, [0, 0.09, 0]), 0.23), 0.0165, 5); for (const s of [1, -1]) hebel.cyl(bei(add(h, [0, 0.09, 0]), 0.23 * s), bei(h, SEITE * s), 0.013, 1);
      return { fest: m.done(), teile: [hebel.done()] };
    },
    KAMERA: { az: 66, el: 11, ziel: [0, 0.72, 0.2], breite: 1.95, hoehe: 1.8 },
  };
}
