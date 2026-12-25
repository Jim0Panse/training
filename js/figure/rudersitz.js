// Rudern im Sitzen: am Kabelzug (enger Griff, breite Stange, einarmig) und an der Maschine mit Brustpolster.
import { add, mix, mul, norm, sub } from './mathe.js';
import { Mesh } from './formen.js';
import { art } from './koerper.js';
import { blockturm, dreh, schiebe, KOPF } from './maschine.js';
import { figur, amRumpf, X, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';
import { breiteStange, engerGriff, STANGE_BREIT, polster } from './geraete.js';
import { kabelturm, amTurm, einhand, zugstange } from './kabelturm.js';

const H = [0, 0.5, -0.12];
/** pfosten: false, wenn der Sitz rollt */
export const sitzpolster = (m, h = H, pfosten = true) => {
  m.box([0, h[1] - polster() - 0.04, h[2] + 0.04], [0.2, 0.04, 0.2], 0.03, [X, Y, Z], 2);
  m.box([0, h[1] - polster() - 0.087, h[2] + 0.04], [0.15, 0.008, 0.17], 0.004, [X, Y, Z], 0);
  if (pfosten) m.beam([0, 0.05, h[2]], [0, h[1] - polster() - 0.09, h[2]], 0.032, 0);
};
export const quer = (m, z, b = 0.27) => { m.box([0, 0.036, z], [b, 0.026, 0.034], 0.012, [X, Y, Z], 0); for (const s of [1, -1]) m.box([(b - 0.03) * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); };

/** art: eng, weit, einarmig */
export function kabelrudern(art) {
  const P = {
    eng: { x: 0.058, vor: 0.56, y: 0.83, ziel: [0.22, 0.2], achse: Y, pol: [0.3, -1, -0.5], ab: 0.15 },
    weit: { x: STANGE_BREIT.x, vor: 0.47, y: 0.9, ziel: [0.33, 0.165], pol: [0.9, -0.55, -0.45], ab: STANGE_BREIT.tiefer },
    einarmig: { x: 0.17, vor: 0.56, y: 0.83, ziel: [0.22, 0.16], achse: [-0.1, 1, 0], pol: [0.3, -1, -0.5], ab: 0 },
  }[art], ein = art === 'einarmig';
  const T = kabelturm({ ort: [0, 1.42], zu: [0, -1], hoehe: 0.72 }), nah = amRumpf(H, 94, ...P.ziel), S0 = amRumpf(H, 80, 0.51);
  const griffMitte = (k) => [0, mix(P.y, nah[1], k), mix(S0[2] + P.vor, nah[2], k)], zug = (k) => norm(sub(T.quelle, griffMitte(k)));
  const fuss = norm([0, 0.62, -0.78]), kn = [0.14, 0.31, 0.66];
  const pose = (k) => {
    const d = zug(k), g = griffMitte(k);
    return figur({
      huefte: H, rumpf: mix(80, 94, k), kopf: mix(-2, 0, k), bein: { knoechel: kn, vorn: [0.12, 1, 0], sohle: fuss, spitze: [0.12, 0.78, 0.62] },
      arm: { griff: [P.x, g[1], g[2]], achse: P.achse || add([-1, 0, 0], mul(d, STANGE_BREIT.neigung)), pol: P.pol, fest: !ein, schulter: [0, 0, 0.025 * (1 - 2 * k)] },
      ...(ein ? { armRe: { ort: [0.15, 0.638, 0.1], oben: [0, 1, -0.2], finger: [-0.1, 0.2, 1], pol: [0.8, 0, -1] } } : {}),
    });
  };
  const anbau = ein ? einhand(pose, T.quelle) : zugstange(art === 'eng' ? engerGriff : breiteStange, (k) => add(griffMitte(k), mul(zug(k), P.ab)), T.quelle);
  return {
    pose, REST: 0.4, ablauf: ziehen,
    ...amTurm(T, anbau, (m) => {
      sitzpolster(m); quer(m, H[2] - 0.1);
      m.box([0, 0.05, 0.6], [0.03, 0.03, 0.74], 0.01, [X, Y, Z], 0);
      const N = fuss, o = sub(kn, mul(N, 0.075)), V = [0, 0.78, 0.62];
      for (const s of [1, -1]) m.box(add([0.15 * s, o[1], o[2]], add(mul(N, -0.016), mul(V, 0.045))), [0.075, 0.15, 0.014], 0.008, [X, V, N], 3);
      m.box(add([0, o[1], o[2]], add(mul(N, -0.05), mul(V, -0.02))), [0.21, 0.022, 0.022], 0.008, [X, V, N], 0);
      m.beam([0, 0.06, o[2] + 0.02], add([0, o[1], o[2]], mul(N, -0.05)), 0.026, 0);
    }),
    KAMERA: { az: -32, el: 12, ziel: [0, 0.82, 0.5], breite: 2.5, hoehe: 2.45, schwenk: 9 },
  };
}

/** Maschine: die Brust liegt am Polster, zwei Hebel ziehen den Gewichtsblock */
export function rudermaschine() {
  const h = [0, 0.52, -0.05], w = 88, S = amRumpf(h, w, 0.51), x = 0.25, HX = 0.4, P = [0.27, 0.5], G0 = [S[1] - 0.09, S[2] + 0.535], TZ = 0.86;
  const vec = [G0[0] - P[0], G0[1] - P[1]], r = Math.hypot(...vec), w0 = Math.atan2(vec[0], vec[1]) * 180 / Math.PI, WEG = 30;
  const griff = (k) => { const g = (w0 + WEG * k) * Math.PI / 180; return [x, P[0] + r * Math.sin(g), P[1] + r * Math.cos(g)]; };
  const pose = (k) => figur({
    huefte: h, rumpf: w, kopf: -2, bein: { knoechel: [0.21, 0.075, 0.32], vorn: [0.3, 1, 0.8] },
    arm: { griff: griff(k), achse: [-0.1, 1, 0], pol: [0.45, -1, -0.4], fest: true, schulter: [0, 0, 0.025 * (1 - 2 * k)] },
  });
  return {
    pose, REST: 0.4, ablauf: ziehen, PLATZ: [1, 0], LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 },
    bewegt: (k) => [dreh([0, ...P], X, -WEG * k), schiebe([0, 0.3 * k, 0])],
    geraet: () => {
      const m = new Mesh(), stapel = new Mesh(), b = new Mesh(), g = griff(0);
      sitzpolster(m, h); quer(m, h[2] - 0.12); quer(m, TZ);
      m.box([0, 0.05, 0.37], [0.03, 0.03, 0.55], 0.01, [X, Y, Z], 0);
      const c = [0, S[1] - 0.17, S[2] + (art === 'w' ? 0.12 : 0.102) + 0.04];
      m.box(c, [0.13, 0.17, 0.04], 0.03, [X, Y, Z], 2); m.box(add(c, [0, 0, 0.046]), [0.09, 0.13, 0.008], 0.004, [X, Y, Z], 0);
      m.beam([0, 0.06, 0.42], add(c, [0, -0.02, 0.055]), 0.028, 0);
      blockturm(m, stapel, TZ, -1);
      m.box([0, P[0], P[1] + 0.06], [HX - 0.06, 0.024, 0.024], 0.01, [X, Y, Z], 0); m.beam([0, P[0], P[1] + 0.06], [0, P[0], TZ - 0.02], 0.022, 0);
      for (const s of [1, -1]) {
        const p = [HX * s, ...P], o = [HX * s, g[1] - 0.09, g[2] + 0.02];
        b.beam(p, o, 0.02, 0); b.cyl(o, [x * s, g[1] - 0.09, g[2]], 0.014, 1);
        b.cyl([x * s, g[1] - 0.1, g[2]], [x * s, g[1] + 0.08, g[2]], 0.0185, 5);
        b.lathe(p, X, [[-0.034, 0], [-0.034, 0.045], [-0.028, 0.05], [0.028, 0.05], [0.034, 0.045], [0.034, 0]], 0);
        m.box([(HX - 0.05) * s, P[0], P[1] + 0.03], [0.012, 0.045, 0.05], 0.006, [X, Y, Z], 0);
      }
      return { fest: m.done(), teile: [b.done(), stapel.done()] };
    },
    KAMERA: { az: -30, el: 12, ziel: [0, 0.68, 0.28], breite: 1.95, hoehe: 1.75 },
  };
}
