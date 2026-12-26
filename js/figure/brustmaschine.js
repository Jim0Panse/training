// Maschinen fuer die Brust, im Sitzen: Brustpresse, schraege Brustpresse und Butterfly. Sitz und Gewichtsblock kommen aus maschine.js.
import { add, mul, sub, dirDeg, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { gestell, dreh, schiebe, LOGO } from './maschine.js';
import { figur, amRumpf, RUMPF, umgedreht, X, Y } from './haltung.js';
import { ziehen } from './uebung.js';

const HOCH = 0.5;
const rahmen = (lehne, sitz) => ({ HIP: [0, HOCH, 0], back: dirDeg(lehne), front: dirDeg(lehne - 90), se: dirDeg(sitz), sn: dirDeg(sitz + 90) });
const BEIN = { knoechel: [0.17, 0.075, 0.46], vorn: [0.2, 1, 0.8] };

/** Presse: zwei Hebel drehen sich um eine Achse unten vor dem Sitz */
export function presse({ lehne, sitz, start, ende, achse, kamera }) {
  const S = rahmen(lehne, sitz), s = amRumpf(S.HIP, lehne, RUMPF), P = [0, ...achse], x = 0.33, HX = 0.47;
  const g0 = add([x, s[1], s[2]], [0, ...start]), r = Math.hypot(g0[1] - P[1], g0[2] - P[2]), w0 = Math.atan2(g0[1] - P[1], g0[2] - P[2]) * 180 / Math.PI;
  const winkel = (k) => mix(0, ende, k), griff = (k) => { const w = (w0 - winkel(k)) * Math.PI / 180; return [x, P[1] + r * Math.sin(w), P[2] + r * Math.cos(w)]; };
  const pose = (k) => figur({ huefte: S.HIP, rumpf: lehne, kopf: (lehne - 92) * 0.5, bein: BEIN, arm: { griff: griff(k), achse: [-1, 0, 0], pol: add(add(mul(X, 0.75), mul(S.front, -0.75)), mul(S.back, -0.35)), fest: true } });
  return {
    pose, REST: 0.45, ablauf: ziehen, LOGO,
    bewegt: (k) => [dreh(P, X, winkel(k)), schiebe([0, 0.3 * k, 0])],
    geraet: () => {
      const { fest, stapel } = gestell(S, { griffe: false, vorn: Math.max(0.34, P[2]) }), hebel = new Mesh();
      for (const q of [1, -1]) {
        const g = [x * q, g0[1], g0[2]], p = [HX * q, P[1], P[2]], o = [HX * q, g0[1], g0[2]];
        hebel.beam(p, add(o, [0, 0.03, 0]), 0.022, 0);
        hebel.cyl([(HX + 0.01) * q, g[1], g[2]], [(x - 0.085) * q, g[1], g[2]], 0.014, 1);
        hebel.cyl([(x + 0.075) * q, g[1], g[2]], [(x - 0.09) * q, g[1], g[2]], 0.0185, 5);
        hebel.lathe(p, X, [[-0.034, 0], [-0.034, 0.05], [-0.028, 0.056], [0.028, 0.056], [0.034, 0.05], [0.034, 0]], 0);
        fest.beam([(HX - 0.0) * q, 0.05, P[2]], [HX * q, P[1] - 0.02, P[2]], 0.026, 0);
        fest.box([HX * q, 0.006, P[2]], [0.045, 0.006, 0.05], 0.004, [X, Y, [0, 0, 1]], 5);
      }
      fest.box([0, 0.036, P[2]], [HX, 0.026, 0.03], 0.012, [X, Y, [0, 0, 1]], 0);
      hebel.cyl([-HX, P[1], P[2]], [HX, P[1], P[2]], 0.016, 1);
      return { fest: fest.done(), teile: [hebel.done(), stapel.done()] };
    },
    PLATZ: 0, KAMERA: { az: 42, el: 10, ziel: [0, 0.72, -0.02], breite: 2.05, hoehe: 1.85, ...kamera },
  };
}

/** Butterfly: die Arme schwingen im Bogen zusammen, jeder Griff haengt an einem Hebel ueber der Schulter.
 *  hinten: Reverse Butterfly, dieselbe Maschine andersherum: die Brust liegt am Polster, die Arme gehen nach hinten auf */
export function butterfly({ hinten = false } = {}) {
  const lehne = hinten ? 88 : 95, S = rahmen(95, 4), s = amRumpf(S.HIP, lehne, RUMPF), D = [0.19, 1.45, s[2] + (hinten ? 0.005 : 0.085)], r = hinten ? 0.54 : 0.468, y = s[1] - 0.03, AUF = hinten ? 76 : -8, ZU = hinten ? -8 : 106, M = hinten ? umgedreht([0, 0, 0.0]) : schiebe([0, 0, 0]);
  const griff = (k) => { const w = mix(AUF, ZU, k) * Math.PI / 180; return [D[0] + r * Math.cos(w), y, D[2] + r * Math.sin(w)]; };
  // Vorn beugen sich die Arme nach hinten hin leicht. Hinten zeigen die Ellbogen immer nach aussen und hinten, auf Hoehe der Schultern
  const pol = (k) => { if (!hinten) return [0.8, -0.6, -0.45]; const w = mix(AUF, ZU, k) * Math.PI / 180; return [Math.sin(w), -0.2, -Math.cos(w)]; };
  const pose = (k) => figur({ huefte: S.HIP, rumpf: lehne, bein: hinten ? { knoechel: [0.33, 0.075, 0.2], vorn: [1, 0.7, 0.9] } : BEIN, arm: { griff: griff(k), achse: Y, pol: pol(k), fest: true } });
  return {
    pose, REST: 0.4, ablauf: ziehen, LOGO: hinten ? { ...LOGO, ort: [LOGO.ort[0], LOGO.ort[1], M[14] - LOGO.ort[2]] } : LOGO,
    bewegt: (k) => { const w = mix(0, ZU - AUF, k); return [dreh(D, Y, -w), dreh([-D[0], D[1], D[2]], Y, w), schiebe([0, 0.3 * k, 0])]; },
    geraet: () => {
      const fest = new Mesh(), g = griff(0), DM = hinten ? [D[0], D[1], M[14] - D[2]] : D; let stapel;
      fest.versetzt(M, () => {
        const b = gestell(S, { griffe: false, vorn: 0.34 }); fest.dazu(b.fest);
        // Traeger ueber dem Kopf, am Turm befestigt
        for (const q of [1, -1]) { fest.box([0.2 * q, 0.77, -0.735], [0.022, 0.77, 0.022], 0.008, [X, Y, [0, 0, 1]], 0); fest.beam([0.2 * q, D[1] + 0.07, -0.735], [D[0] * q, D[1] + 0.07, DM[2]], 0.024, 0); fest.cyl([D[0] * q, D[1] - 0.05, DM[2]], [D[0] * q, D[1] + 0.08, DM[2]], 0.018, 1); }
        fest.box([0, D[1] + 0.07, -0.735], [0.2, 0.024, 0.024], 0.01, [X, Y, [0, 0, 1]], 0);
        stapel = new Mesh().versetzt(M, (m) => m.dazu(b.stapel));
      });
      const hebel = (q) => {
        const m = new Mesh(), d = [D[0] * q, D[1], D[2]], a = [g[0] * q, D[1], g[2]];
        m.beam(d, a, 0.02, 0);
        m.cyl(add(a, [0, 0.018, 0]), [a[0], y - 0.09, a[2]], 0.014, 1);
        m.cyl([a[0], y + 0.085, a[2]], [a[0], y - 0.095, a[2]], 0.0185, 5);
        m.lathe(d, Y, [[-0.04, 0], [-0.04, 0.045], [-0.034, 0.052], [0.034, 0.052], [0.04, 0.045], [0.04, 0]], 0);
        return m.done();
      };
      return { fest: fest.done(), teile: [hebel(1), hebel(-1), stapel.done()] };
    },
    PLATZ: hinten ? 1 : 0, KAMERA: hinten ? { az: -38, el: 13, ziel: [0, 0.78, 0.16], breite: 2.05, hoehe: 1.95 } : { az: 52, el: 13, ziel: [0, 0.78, -0.02], breite: 2.05, hoehe: 1.95 },
  };
}
