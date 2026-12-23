// Maschine fuer Hip Abduction (Knie nach aussen) und Hip Adduction (Knie zusammen). Beide sind bis auf die Seite der
// Kniepolster und die Richtung gleich: Jedes Bein dreht mit seinem Hebel um eine senkrechte Achse unter der Huefte.
import { mul, dirDeg, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { sitz, gestell, dreh, drehe, schiebe, X, Y, Z } from './maschine.js';

/** aussen: Polster aussen am Knie (Abduction). start, ende: Oeffnung je Bein in Grad */
export function hueftmaschine({ aussen, start, ende }) {
  const S = sitz({ hoehe: 0.57, lehne: 106, sitz: 3, griff: [0.33, 0.69, 0.1] }), D = dirDeg(-86), F = dirDeg(4);
  const auf = (k) => mix(start, ende, k);
  const pose = (k) => { const r = (v) => drehe(v, Y, auf(k)); return S.bein(r(S.se), r(S.sn), r(D), r(F), Y, r(Z)); };
  const H = S.hw, P = [H[0], 0, H[2]];
  const bewegt = (k) => [dreh(P, Y, auf(k)), dreh([-P[0], 0, P[2]], Y, -auf(k)), schiebe([0, 0.3 * k, 0])];
  function geraet() {
    const { fest, stapel } = gestell(S, { vorn: 0.2, sitzLang: 0.165, sitzMitte: 0.125, stiel: -0.17 }), kn = S.knie, fussZ = kn[2] + 0.03;
    // Hebel bei gerade nach vorn zeigendem Bein; die Bewegung dreht ihn auf die Oeffnung
    const hebel = (s) => {
      const m = new Mesh(), x = (d) => (H[0] + d) * s, y = 0.24, px = aussen ? 0.105 : -0.092, sx = aussen ? 0.15 : -0.092;
      m.cyl([x(0), 0.1, 0], [x(0), 0.33, 0], 0.024, 1);
      m.beam([x(0), y, 0], [x(aussen ? sx : 0), y, 0.16], 0.02, 0);
      m.beam([x(aussen ? sx : 0), y, 0.15], [x(sx), y, 0.36], 0.02, 0);
      m.beam([x(sx), y - 0.02, 0.35], [x(sx), kn[1] + 0.02, 0.35], 0.018, 0);
      m.box([x(px), kn[1] + 0.005, 0.35], [0.028, 0.07, 0.095], 0.024, [X, Y, Z], 2);
      if (aussen) m.cyl([x(px), kn[1], 0.35], [x(sx), kn[1], 0.35], 0.016, 1);
      // Fussstuetze
      m.beam([x(sx), y, 0.35], [x(sx), 0.055, 0.4], 0.016, 0);
      m.beam([x(sx), 0.055, 0.4], [x(0.02), 0.055, 0.4], 0.016, 0);
      m.box([x(0.005), 0.068, fussZ + 0.05], [0.06, 0.009, 0.15], 0.006, [X, Y, Z], 3);
      return m.done();
    };
    // Lager der beiden Achsen unter dem Sitz
    fest.box([0, 0.1, 0], [0.13, 0.02, 0.04], 0.01, [X, Y, Z], 0);
    fest.box([0, 0.33, 0], [0.13, 0.02, 0.04], 0.01, [X, Y, Z], 0);
    return { fest: fest.done(), teile: [hebel(1), hebel(-1), stapel.done()] };
  }
  return { pose, bewegt, geraet };
}
