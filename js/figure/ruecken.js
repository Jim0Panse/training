// Oberer und unterer Ruecken: Ueberzuege, Shrugs, Rueckenstrecker, Superman und Kreuzheben ab Ablage.
import { add, mix, mul, sub, dirDeg, toWorld, dot, cross } from './mathe.js';
import { Mesh } from './formen.js';
import { J } from './koerper.js';
import { figur, amRumpf, RUMPF, lage, umgedreht, X, Y, Z } from './haltung.js';
import { ziehen, senken } from './uebung.js';
import { ablage, bank, kurzhantel, kurzstange, matte, MATTE } from './geraete.js';
import { kabelturm, amTurm, zugstange } from './kabelturm.js';
import { mitHanteln, mitStange, stand, STEH } from './frei.js';

/** Ueberzug am Kabel: die Arme bleiben fast gestreckt und schwingen von oben zu den Oberschenkeln */
export function ueberzugKabel() {
  const T = kabelturm({ ort: [0, 1.05], zu: [0, -1], hoehe: 1.98 }), H = [0, 0.865, -0.45], rumpf = (k) => mix(60, 65, k);
  const mitte = (k) => { const S = amRumpf(H, rumpf(k), RUMPF); return add([0, S[1], S[2]], mul(dirDeg(mix(38, -82, k)), mix(0.555, 0.54, k))); };
  const pose = (k) => figur({ huefte: H, rumpf: rumpf(k), kopf: -12, bein: stand(-0.36, 0.13), arm: { griff: [0.18, ...mitte(k).slice(1)], achse: [-1, 0, 0], pol: [1, mix(-0.45, 0, k), mix(-0.3, -0.5, k)], fest: true } });
  return { pose, REST: 0.45, ablauf: ziehen, ...amTurm(T, zugstange(kurzstange, mitte, T.quelle)), KAMERA: { az: -28, el: 8, ziel: [0, 1.06, 0.12], breite: 2.3, hoehe: 2.4, schwenk: 10 } };
}

/** Ueberzug mit einer Kurzhantel, die flachen Haende halten die obere Scheibe */
export function ueberzugKH() {
  const H = [0, 0.565, 0], S = amRumpf(H, 180, RUMPF);
  const w = (k) => mix(84, 172, k), palme = (k) => add([0, S[1], S[2]], mul(dirDeg(w(k)), mix(0.5, 0.51, k)));
  // Die Haende tragen die obere Scheibe von unten, die Hantel haengt immer senkrecht zwischen den Unterarmen
  const pose = (k) => {
    const c = palme(k);
    return figur({ huefte: H, rumpf: 180, kopf: 0, bein: { knoechel: [0.2, 0.075, 0.42], vorn: [0.25, 1, 0.5] }, arm: { ort: [0.075, c[1], c[2]], oben: [0, -1, 0], finger: [-0.8, 0, -0.45], pol: add([1, 0, 0], mul(dirDeg(w(k) - 90), 0.5)) } });
  };
  return {
    pose, REST: 0.5, ablauf: senken,
    bewegt: (k) => { const p = palme(k), f = J.faust; return [lage(X, Z, [0, -1, 0], [-f[0], p[1] - 0.041, p[2] - 0.045 - f[1]])]; },
    geraet: () => { const m = new Mesh(); bank(m, { huefte: H }); return { fest: m.done(), teile: [kurzhantel().done()] }; },
    KAMERA: { az: 42, el: 16, ziel: [0, 0.62, -0.24], breite: 2.15, hoehe: 1.75 },
  };
}

const HUB = 0.062; // so weit gehen die Schultern beim Shrug nach oben
/** Schulterheben mit Kurzhanteln (kh) oder Langhantel (lh) */
export function shrugs(mit) {
  const lh = mit === 'lh', H = [0, STEH, -0.03], S = amRumpf(H, 88, RUMPF);
  const g = (k) => [lh ? 0.29 : 0.27, S[1] - 0.56 + HUB * k, S[2] + (lh ? 0.115 : 0.015)];
  const pose = (k) => figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(), arm: { griff: g(k), achse: lh ? [-1, 0, 0] : [-0.12, 0, 1], pol: lh ? [0.8, 0, -1] : [0.2, 0, -1], fest: lh, schulter: [-0.006 * k, HUB * k, 0] } });
  const o = { pose, REST: 0.3, ablauf: ziehen, KAMERA: { az: lh ? -42 : -48, el: 7, ziel: [0, 0.95, 0], breite: lh ? 2.2 : 1.9, hoehe: 2.0 } };
  return lh ? mitStange(o, (k) => [0, ...g(k).slice(1)]) : mitHanteln(o);
}

/** Rueckenstrecker an der schraegen Bank */
export function strecker() {
  const W = 45, A = [0.09, 0.33, -0.56], H = add([0, A[1], A[2]], mul(dirDeg(W), 0.853)), n = dirDeg(W - 90);
  const rumpf = (k) => mix(-38, W + 1, k);
  const pose = (k) => {
    const r = rumpf(k), g = amRumpf(H, r, RUMPF - 0.07, 0.165, 0.085);
    return figur({ huefte: H, rumpf: r, kopf: -4, bein: { winkel: [W + 180, W + 180, 8] }, arm: { griff: g, achse: add(add([-0.75, 0, 0], mul(dirDeg(r), 0.75)), [0, 0, 0]), pol: add([0.55, 0, 0], mul(dirDeg(r), -1)) } });
  };
  return {
    pose, REST: 0.75, ablauf: ziehen, bewegt: () => [],
    geraet: () => {
      const m = new Mesh(), at = (s, t, x = 0) => add([x, H[1], H[2]], add(mul(dirDeg(W), s), mul(n, t)));
      for (const s of [1, -1]) { m.box(at(-0.15, 0.135, 0.1 * s), [0.085, 0.115, 0.035], 0.028, [X, dirDeg(W), n], 2); m.box(at(-0.15, 0.176, 0.1 * s), [0.06, 0.09, 0.008], 0.004, [X, dirDeg(W), n], 0); }
      m.beam(at(-0.15, 0.2, -0.17), at(-0.15, 0.2, 0.17), 0.022, 0);
      m.beam(at(-0.15, 0.21), at(-0.86, 0.21), 0.028, 0);
      const f = at(-0.853 - 0.09, 0.03); m.box(f, [0.2, 0.014, 0.12], 0.008, [X, dirDeg(W), n], 3); m.beam(at(-0.86, 0.21), at(-0.955, 0.03), 0.024, 0);
      m.rolle(at(-0.79, -0.092, -0.21), at(-0.79, -0.092, 0.21), 0.045, 2); m.cyl(at(-0.79, -0.092, -0.225), at(-0.79, -0.092, 0.225), 0.013, 1);
      for (const s of [1, -1]) m.beam(at(-0.79, -0.092, 0.222 * s), at(-0.86, 0.2, 0.222 * s), 0.014, 0);
      m.beam(at(-0.86, 0.21, -0.23), at(-0.86, 0.21, 0.23), 0.018, 0);
      const v = at(-0.3, 0.22), h = at(-0.8, 0.22);
      m.beam([0, 0.05, v[2] + 0.12], v, 0.028, 0); for (const s of [1, -1]) m.plakette([0.028 * s, 0.05 + (v[1] - 0.05) * 0.5, v[2] + 0.06], [s, 0, 0], 0.05); m.beam([0, 0.05, h[2] - 0.1], h, 0.026, 0); m.beam([0, 0.05, v[2] + 0.3], [0, 0.05, h[2] - 0.2], 0.03, 0);
      for (const z of [v[2] + 0.3, h[2] - 0.2]) { m.box([0, 0.036, z], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0); for (const s of [1, -1]) m.box([0.24 * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
      return { fest: m.done(), teile: [] };
    },
    KAMERA: { az: -24, el: 10, ziel: [0, 0.78, 0.08], breite: 2.1, hoehe: 1.75 },
  };
}

export function superman() {
  const H = [0, MATTE + 0.1, 0];
  const pose = (k) => {
    const w = mix(1, 15, k), S = amRumpf(H, w, RUMPF), d = dirDeg(mix(0, 15, k)), b = mix(183, 165, k);
    return figur({ huefte: [0, H[1] - 0.018 * k, 0], liegt: true, rumpf: w, kopf: mix(-4, -10, k), bein: { winkel: [b, b, 62], x: 0.09, xu: 0.09 }, arm: { ort: add([0.24, S[1] - 0.066 * (1 - k), S[2]], mul(d, 0.5)), oben: dirDeg(mix(90, 105, k)), finger: d, pol: [1, 0.3, 0] } });
  };
  return { pose, REST: 0.4, ablauf: ziehen, bewegt: () => [], geraet: () => { const m = new Mesh(); matte(m, -1.05, 1.25); return { fest: m.done(), teile: [] }; }, KAMERA: { az: -28, el: 16, ziel: [0, 0.18, 0.1], breite: 2.35, hoehe: 1.3 } };
}

/** Kreuzheben ab Ablage: die Stange startet auf Kniehoehe */
export function rackpull() {
  const H = (k) => [0, mix(0.8, STEH + 0.008, k), mix(-0.31, -0.035, k)], rumpf = (k) => mix(42, 90, k), Z0 = 0.125;
  const mitte = (k) => { const S = amRumpf(H(k), rumpf(k), RUMPF), z = mix(Z0, 0.1, k); return [0, S[1] - Math.sqrt(0.565 ** 2 - (z - S[2]) ** 2), z]; };
  const pose = (k) => figur({ huefte: H(k), rumpf: rumpf(k), kopf: mix(-22, -2, k), bein: stand(-0.02, 0.12), arm: { griff: [0.27, ...mitte(k).slice(1)], achse: [-1, 0, 0], pol: [0.8, 0, -1], fest: true } });
  return mitStange({ pose, REST: 0.4, ablauf: ziehen, KAMERA: { az: -38, el: 9, ziel: [0, 0.86, 0], breite: 2.25, hoehe: 1.95 } }, mitte, { dazu: (m) => m.versetzt(umgedreht([0, 0, 0]), () => ablage(m, mitte(0)[1] - 0.014 + 0.012, -Z0)) });
}
