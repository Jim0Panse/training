// Latzug: Sitz mit Beinrolle vor dem Turm, die Stange haengt am Seil. Drei Griffe, immer dieselbe Station.
import { add, mix, sub } from './mathe.js';
import { Mesh } from './formen.js';
import { block, KOPF, schiebe } from './maschine.js';
import { figur, amRumpf, strecke, X, Y, Z } from './haltung.js';
import { seil, rolle, handgriff, breiteStange, engerGriff, STANGE_BREIT, polster } from './geraete.js';
import { ziehen } from './uebung.js';
import { einhand } from './kabelturm.js';

const H = [0, 0.52, -0.06], TZ = 0.8, OBEN = 2.12, PZ = 0.08;  // Huefte, Turm, Hoehe des Auslegers, Umlenkrolle ueber der Stange
// oben: Hoehe der Haende bei langen Armen. ziel: Ort am Rumpf (entlang des Rueckens, davor), zu dem der Griff kommt: dicht an die obere Brust
const GRIFFE = {
  weit: { x: STANGE_BREIT.x, achse: [-1, STANGE_BREIT.neigung, 0], pol: [0.75, -1, -0.3], oben: 1.525, ziel: [0.47, 0.155], tiefer: STANGE_BREIT.tiefer },
  eng: { x: 0.058, achse: [0, 0, -1], pol: [0.5, -1, -0.1], oben: 1.56, ziel: [0.41, 0.2], tiefer: 0.15 },
  unter: { x: 0.2, achse: [1, 0, 0], pol: [0.06, -1, -0.1], oben: 1.585, ziel: [0.44, 0.165], tiefer: 0 },
  einarmig: { x: 0.2, achse: [0.3, 0, -1], pol: [0.4, -1, 0], oben: 1.56, ziel: [0.45, 0.17], tiefer: 0 },
};
const NEIGUNG = [92, 110]; // der Oberkoerper lehnt sich beim Ziehen leicht zurueck
export function latzug(art) {
  const g = GRIFFE[art], ein = art === 'einarmig', ruecken = (k) => mix(NEIGUNG[0], ein ? 100 : NEIGUNG[1], k);
  const unten = amRumpf(H, ruecken(1), ...g.ziel);
  // Der Weg fuehrt vor dem Gesicht nach unten und zieht am Ende zur Brust
  const griffOrt = (k) => [g.x, mix(g.oben, unten[1] - (art === 'weit' ? g.tiefer : 0), k), mix(0.1, unten[2], k) + 0.05 * Math.sin(k * Math.PI)];
  const haken = (k) => { const p = griffOrt(k); return [0, p[1] + g.tiefer, p[2]]; };
  const pose = (k) => figur({
    huefte: H, rumpf: ruecken(k), kopf: mix(-6, 4, k), bein: { knoechel: [0.15, 0.075, 0.36], vorn: [0.15, 1, 1] },
    arm: { griff: griffOrt(k), achse: g.achse, pol: g.pol, fest: !ein },
    ...(ein ? { armRe: { ort: [0.16, 0.622, 0.13], oben: [0, 1, 0.05], finger: [-0.15, -0.05, 1], pol: [0.8, 0, -1] } } : {}),
  });
  const rollen = [0, OBEN - 0.09, PZ], hand = ein ? einhand(pose, rollen) : null, am = (k) => (ein ? hand.lage(k).ring : add(haken(k), [0, 0.06, 0])), lang = (k) => { const d = sub(rollen, am(k)); return Math.hypot(...d); };
  const hub = (k) => lang(k) - lang(0);
  return {
    pose, REST: 0.5, ablauf: ziehen, LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 },
    bewegt: (k) => [ein ? hand.lage(k).m[0] : schiebe(haken(k)), schiebe([0, hub(k), 0]), strecke(am(k), rollen), strecke([0, KOPF + hub(k), TZ], [0, OBEN - 0.09, TZ])],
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
      m.box([0, H[1] - polster() - 0.035, H[2] + 0.08], [0.19, 0.035, 0.19], 0.028, [X, Y, Z], 2);
      m.box([0, H[1] - polster() - 0.076, H[2] + 0.08], [0.145, 0.008, 0.16], 0.004, [X, Y, Z], 0);
      m.beam([0, 0.05, H[2] + 0.06], [0, H[1] - polster() - 0.08, H[2] + 0.06], 0.03, 0);
      m.beam([0, 0.05, 0.3], [0, H[1] + 0.128, 0.27], 0.022, 0);
      m.cyl([-0.225, H[1] + 0.128, 0.27], [0.225, H[1] + 0.128, 0.27], 0.013, 1);
      return { fest: m.done(), teile: [(ein ? handgriff() : art === 'eng' ? engerGriff() : breiteStange()).done(), stapel.done(), seil().done(), seil().done()] };
    },
    KAMERA: { az: -36, el: 9, ziel: [0, 1.06, 0.25], breite: 2.15, hoehe: 2.5 },
  };
}
