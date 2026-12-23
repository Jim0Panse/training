// Latzug: Sitz mit Beinrolle vor dem Turm, die Stange haengt am Seil. Drei Griffe, immer dieselbe Station.
import { add, mix, mul, sub } from './mathe.js';
import { Mesh } from './formen.js';
import { block, KOPF, schiebe } from './maschine.js';
import { figur, strecke, X, Y, Z } from './haltung.js';
import { seil, rolle, POLSTER } from './geraete.js';
import { ziehen } from './uebung.js';

const H = [0, 0.52, -0.06], TZ = 0.8, OBEN = 2.12, PZ = 0.08;  // Huefte, Turm, Hoehe des Auslegers, Umlenkrolle ueber der Stange
const KNICK = 0.36, ENDE = 0.6, FALL = 0.1;                    // breite Stange: ab KNICK nach unten gebogen
const GRIFFE = {
  weit: { x: 0.45, achse: [-1, FALL / (ENDE - KNICK), 0], pol: [0.75, -1, -0.1], oben: 1.525, unten: 1.105, z: 0.17, tiefer: 0.0375 },
  eng: { x: 0.058, achse: [0, 0, -1], pol: [0.55, -1, 0.45], oben: 1.56, unten: 1.08, z: 0.19, tiefer: 0.15 },
  unter: { x: 0.2, achse: [1, 0, 0], pol: [0.12, -1, 0.2], oben: 1.585, unten: 1.08, z: 0.2, tiefer: 0 },
};
function breiteStange() {
  const m = new Mesh();
  m.cyl([-KNICK, 0, 0], [KNICK, 0, 0], 0.014, 1);
  for (const s of [1, -1]) {
    const p = (x) => [x * s, -FALL * (x - KNICK) / (ENDE - KNICK), 0];
    m.cyl(p(KNICK - 0.006), p(ENDE), 0.014, 1); m.cyl(p(KNICK + 0.03), p(ENDE + 0.004), 0.0175, 5);
    m.cyl([0.13 * s, 0, 0], [0.27 * s, 0, 0], 0.0165, 5);
  }
  m.cyl([0, 0, 0], [0, 0.06, 0], 0.012, 1);
  return m;
}
function engerGriff() { // V-Griff: zwei parallele Griffe unter einem Buegel
  const m = new Mesh();
  for (const s of [1, -1]) {
    const x = 0.058 * s;
    m.cyl([x, -0.15, -0.062], [x, -0.15, 0.062], 0.0165, 5);
    for (const z of [0.062, -0.062]) m.cyl([x, -0.15, z], [0.012 * s, 0, z * 0.25], 0.007, 1);
  }
  m.box([0, 0, 0], [0.022, 0.016, 0.024], 0.006, [X, Y, Z], 1);
  m.cyl([0, 0, 0], [0, 0.06, 0], 0.012, 1);
  return m;
}
export function latzug(art) {
  const g = GRIFFE[art], haken = (k) => [0, mix(g.oben, g.unten, k) + g.tiefer, mix(0.1, g.z, k)];
  const pose = (k) => {
    const h = haken(k);
    return figur({ huefte: H, rumpf: mix(92, 104, k), kopf: mix(-6, 0, k), bein: { knoechel: [0.15, 0.075, 0.36], vorn: [0.15, 1, 1] }, arm: { griff: [g.x, h[1] - g.tiefer, h[2]], achse: g.achse, pol: g.pol, fest: true } });
  };
  const rollen = [0, OBEN - 0.09, PZ], am = (k) => add(haken(k), [0, 0.06, 0]), lang = (k) => { const d = sub(rollen, am(k)); return Math.hypot(...d); };
  const hub = (k) => lang(k) - lang(0);
  return {
    pose, REST: 0.5, ablauf: ziehen, LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 },
    bewegt: (k) => [schiebe(haken(k)), schiebe([0, hub(k), 0]), strecke(am(k), rollen), strecke([0, KOPF + hub(k), TZ], [0, OBEN - 0.09, TZ])],
    geraet: () => {
      const m = new Mesh(), stapel = new Mesh();
      for (const s of [1, -1]) {
        m.box([0.2 * s, OBEN / 2, TZ + 0.08], [0.024, OBEN / 2, 0.024], 0.008, [X, Y, Z], 0);
        m.cyl([0.1 * s, 0.06, TZ], [0.1 * s, OBEN - 0.04, TZ], 0.009, 1);
        m.box([0.27 * s, 0.006, TZ + 0.08], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
        m.box([0.2 * s, 0.006, H[2] - 0.2], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5);
        m.rolle([0.03 * s, H[1] + 0.128, 0.27], [0.23 * s, H[1] + 0.128, 0.27], 0.05, 2); // Beinrolle
      }
      m.box([0, 0.036, TZ + 0.08], [0.3, 0.028, 0.03], 0.012, [X, Y, Z], 0);
      m.box([0, 0.036, H[2] - 0.2], [0.23, 0.028, 0.03], 0.012, [X, Y, Z], 0);
      m.box([0, OBEN, TZ + 0.04], [0.226, 0.035, 0.066], 0.014, [X, Y, Z], 0);
      m.beam([0, 0.05, H[2] - 0.2], [0, 0.05, TZ + 0.06], 0.03, 0);
      m.beam([0, OBEN, TZ], [0, OBEN, PZ - 0.06], 0.028, 0);
      block(m, stapel, { z: TZ, stift: -1 });
      for (const z of [TZ, PZ]) { rolle(m, [0, OBEN - 0.07, z + (z === TZ ? -0.042 : 0.042)]); m.box([0, OBEN - 0.045, z + (z === TZ ? -0.042 : 0.042)], [0.018, 0.035, 0.012], 0.004, [X, Y, Z], 0); }
      // Sitz mit Stuetze, Stiel der Beinrolle zwischen den Knien
      m.box([0, H[1] - POLSTER - 0.035, H[2] + 0.08], [0.19, 0.035, 0.19], 0.028, [X, Y, Z], 2);
      m.box([0, H[1] - POLSTER - 0.076, H[2] + 0.08], [0.145, 0.008, 0.16], 0.004, [X, Y, Z], 0);
      m.beam([0, 0.05, H[2] + 0.06], [0, H[1] - POLSTER - 0.08, H[2] + 0.06], 0.03, 0);
      m.beam([0, 0.05, 0.3], [0, H[1] + 0.128, 0.27], 0.022, 0);
      m.cyl([-0.225, H[1] + 0.128, 0.27], [0.225, H[1] + 0.128, 0.27], 0.013, 1);
      return { fest: m.done(), teile: [(art === 'eng' ? engerGriff() : breiteStange()).done(), stapel.done(), seil().done(), seil().done()] };
    },
    KAMERA: { az: -36, el: 9, ziel: [0, 1.06, 0.25], breite: 2.15, hoehe: 2.5 },
  };
}
