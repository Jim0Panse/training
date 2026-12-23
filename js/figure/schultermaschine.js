// Schultermaschinen im Sitzen: Schulterpresse und Seitheben. Sitz und Gewichtsblock kommen aus maschine.js.
import { add, mul, sub, dirDeg, mix } from './mathe.js';
import { J, L } from './koerper.js';
import { gestell, dreh, schiebe, LOGO, TURM } from './maschine.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';

const HOCH = 0.5, rahmen = (lehne, sitz) => ({ HIP: [0, HOCH, 0], back: dirDeg(lehne), front: dirDeg(lehne - 90), se: dirDeg(sitz), sn: dirDeg(sitz + 90) });
const BEIN = { knoechel: [0.17, 0.075, 0.42], vorn: [0.2, 1, 0.8] };
const PZ = -0.735; // Pfosten am Turm
const pfosten = (m, h) => { for (const q of [1, -1]) m.box([0.2 * q, h / 2, PZ], [0.022, h / 2, 0.022], 0.008, [X, Y, Z], 0); m.box([0, h - 0.024, PZ], [0.2, 0.024, 0.024], 0.01, [X, Y, Z], 0); };

export function schulterpresse() {
  const lehne = 98, S = rahmen(lehne, 6), s = amRumpf(S.HIP, lehne, RUMPF), x = 0.32, HX = 0.5;
  const U = s[1] + 0.075, OB = s[1] + 0.555, zg = s[2] + 0.075, P = [0, (U + OB) / 2, PZ], r = Math.hypot(zg - PZ, (OB - U) / 2), w = Math.asin((OB - U) / 2 / r) * 180 / Math.PI;
  const griff = (k) => { const g = mix(-w, w, k) * Math.PI / 180; return [x, P[1] + r * Math.sin(g), P[2] + r * Math.cos(g)]; };
  const pose = (k) => figur({ huefte: S.HIP, rumpf: lehne, kopf: 2, bein: BEIN, arm: { griff: griff(k), achse: [-1, 0, 0], pol: [0.75, -1, 0.1], fest: true } });
  return {
    pose, REST: 0.5, ablauf: ziehen, LOGO, bewegt: (k) => [dreh(P, X, -2 * w * k), schiebe([0, 0.3 * k, 0])],
    geraet: () => {
      const { fest, stapel } = gestell(S, { griffe: false, vorn: 0.34 }), b = new Mesh(), g = griff(0);
      pfosten(fest, P[1] + 0.06); b.cyl([-HX, P[1], P[2]], [HX, P[1], P[2]], 0.018, 1);
      for (const q of [1, -1]) {
        const o = [HX * q, g[1], g[2]];
        b.beam([HX * q, P[1], P[2]], add(o, [0, 0, 0.02]), 0.022, 0);
        b.cyl(o, [(x - 0.085) * q, g[1], g[2]], 0.014, 1); b.cyl([(x + 0.075) * q, g[1], g[2]], [(x - 0.09) * q, g[1], g[2]], 0.0185, 5);
        b.lathe([HX * q, P[1], P[2]], X, [[-0.034, 0], [-0.034, 0.045], [-0.028, 0.05], [0.028, 0.05], [0.034, 0.045], [0.034, 0]], 0);
        fest.box([0.2 * q, P[1], P[2]], [0.03, 0.045, 0.04], 0.01, [X, Y, Z], 0);
      }
      return { fest: fest.done(), teile: [b.done(), stapel.done()] };
    },
    PLATZ: 0, KAMERA: { az: 42, el: 10, ziel: [0, 0.84, -0.1], breite: 2.1, hoehe: 2.05 },
  };
}

/** Seitheben: die Unterarme liegen an Rollen, die sich um die Schulter drehen */
export function seithebenMaschine() {
  const lehne = 94, S = rahmen(lehne, 4), s = amRumpf(S.HIP, lehne, RUMPF), AB = 12, AUF = 88, ZA = -0.3;
  const D = () => [J.schulter[0], s[1], s[2]], u = (k) => { const g = mix(AB, AUF, k) * Math.PI / 180; return [Math.sin(g), -Math.cos(g), 0]; };
  const pose = (k) => {
    const d = u(k), E = add(D(), mul(d, L.oberarm)), h = add(E, [0, 0, 0.303]);
    return figur({ huefte: S.HIP, rumpf: lehne, bein: BEIN, arm: { griff: h, achse: mul(d, -1), pol: sub(E, mul(add(D(), h), 0.5)) } });
  };
  return {
    pose, REST: 0.5, ablauf: ziehen, LOGO,
    bewegt: (k) => { const w = (AUF - AB) * k, p = D(); return [dreh(p, Z, w), dreh([-p[0], p[1], p[2]], Z, -w), schiebe([0, 0.3 * k, 0])]; },
    geraet: () => {
      const { fest, stapel } = gestell(S, { griffe: false, vorn: 0.34 }), p = D(), d = u(0), n = [-d[1], d[0], 0], E = add(p, mul(d, L.oberarm + 0.01));
      pfosten(fest, p[1] + 0.05);
      const hebel = (q) => {
        const m = new Mesh(), sp = (v) => [v[0] * q, v[1], v[2]], at = (a, b, z) => sp([E[0] + d[0] * a + n[0] * b, E[1] + d[1] * a + n[1] * b, p[2] + z]);
        m.lathe(sp([p[0], p[1], ZA]), Z, [[-0.034, 0], [-0.034, 0.045], [-0.028, 0.05], [0.028, 0.05], [0.034, 0.045], [0.034, 0]], 0);
        m.beam(sp([p[0], p[1], ZA]), at(0.02, 0.095, ZA - p[2]), 0.02, 0);
        m.cyl(at(0.0, 0.095, ZA - p[2]), at(0, 0.095, 0.31), 0.013, 1);
        m.rolle(at(0, 0.095, -0.05), at(0, 0.095, 0.2), 0.045, 2);
        m.cyl(at(0, 0.095, 0.303), at(0, 0, 0.303), 0.011, 1); // Griff, laengs zur Schulter
        m.cyl(at(0.05, 0, 0.303), at(-0.075, 0, 0.303), 0.0165, 5);
        return m.done();
      };
      for (const q of [1, -1]) fest.beam([0.2 * q, p[1], PZ], [p[0] * q, p[1], ZA - 0.03], 0.024, 0);
      return { fest: fest.done(), teile: [hebel(1), hebel(-1), stapel.done()] };
    },
    PLATZ: 0, KAMERA: { az: 56, el: 19, ziel: [0, 0.74, -0.02], breite: 2.05, hoehe: 1.8 },
  };
}
