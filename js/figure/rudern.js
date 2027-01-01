// Rudern mit freien Gewichten und Stangen: vorgebeugt, einarmig auf der Bank, brustgestuetzt, T-Bar, Meadows und umgekehrt.
import { add, sub, mix, mul, norm, cross, dirDeg } from './mathe.js';
import { Mesh } from './formen.js';
import { dreh } from './maschine.js';
import { figur, amRumpf, aufSchenkel, RUMPF, lage, umgedreht, X, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';
import { bank, multipresse, multistange, landminestange, landminefuss, LANDMINE, BANK, polster, niedrigestange } from './geraete.js';
import { mitHanteln, mitStange, stand } from './frei.js';
import { schiebe } from './maschine.js';
import { mitRuhe } from './rumpf.js';

const O = { REST: 0.4, ablauf: ziehen, PLATZ: [1, 0] }; // von hinten gesehen: Oberer Ruecken oben, Latissimus unten

/** Vorgebeugt mit der Langhantel. art: ober, unter, pendlay (vom Boden, Ruecken fast waagerecht) */
export function vorgebeugt(art) {
  const P = {
    ober: { w: 33, H: [0, 0.775, -0.33], unten: [0.525, 0.125], ziel: [0.22, 0.145], x: 0.33, achse: [-1, 0, 0], pol: [0.55, 1, -0.35] },
    unter: { w: 38, H: [0, 0.79, -0.31], unten: [0.545, 0.125], ziel: [0.17, 0.14], x: 0.24, achse: [1, 0, 0], pol: [0.1, 1, -0.6] },
    pendlay: { w: 9, H: [0, 0.72, -0.39], unten: [0.232, 0.13], ziel: [0.31, 0.15], x: 0.33, achse: [-1, 0, 0], pol: [0.7, 1, -0.2] },
  }[art];
  const auf = amRumpf(P.H, P.w + 2, ...P.ziel), mitte = (k) => [0, mix(P.unten[0], auf[1], k), mix(P.unten[1], auf[2], k) + 0.035 * Math.sin(k * Math.PI)];
  const pose = (k) => figur({
    huefte: P.H, rumpf: P.w + 2 * k, kopf: art === 'pendlay' ? -14 : -20, bein: stand(-0.02, 0.16),
    arm: { griff: [P.x, ...mitte(k).slice(1)], achse: P.achse, pol: P.pol, fest: true, schulter: [0, 0, 0.022 * (1 - 2 * k)] },
  });
  return mitStange({ ...O, ...(art === 'pendlay' ? mitRuhe(pose, { hueft: 80, knie: 45, heb: 60, flach: false, po: 0.78 }) : { pose }), KAMERA: { az: -34, el: 13, ziel: [0, 0.6, -0.06], breite: 2.25, hoehe: 1.6 } }, mitte);
}

/** Einarmig mit der Kurzhantel, rechtes Knie und rechte Hand auf der Bank */
export function einarmig() {
  const H = [0, BANK + 0.475, -0.28], w = 4, S = amRumpf(H, w, RUMPF);
  const pose = (k) => figur({
    huefte: H, rumpf: w, kopf: -12,
    bein: { knoechel: [0.2, 0.075, -0.2], vorn: [0.15, 0, 1] }, beinRe: { winkel: [-87, -178, 60], x: 0.12, xu: 0 },
    arm: { griff: [mix(0.25, 0.235, k), mix(S[1] - 0.57, H[1] - 0.13, k), mix(S[2], S[2] - 0.27, k)], achse: [-0.15, 0, 1], pol: [0.25, 1, -0.6], schulter: [0, 0, 0.02 * (1 - 2 * k)] },
    armRe: { ort: [0.2, BANK + 0.026, S[2] + 0.05], oben: Y, finger: [0, 0, 1], pol: [0.6, 0, -0.9] },
  });
  return mitHanteln({ ...O, pose, KAMERA: { az: -30, el: 14, ziel: [0, 0.6, 0.04], breite: 2.05, hoehe: 1.5 } }, { nur: 'links', dazu: (m) => m.versetzt(lage(X, Y, Z, [-0.2, 0, 0.33]), () => bank(m, { huefte: [0, BANK + polster(), 0] })) });
}

/** Baeuchlings auf der Schraegbank: Haltung und Bank, auch fuer den Spider Curl */
export function baeuchlings(w = 42) {
  const HB = [0, 0.57, 0], hoch = 0.43, H = add(HB, mul(dirDeg(w), hoch));
  return {
    H, w, S: amRumpf(H, w, RUMPF), bein: { knoechel: [0.31, 0.075, w > 44 ? 0.075 : 0.055], vorn: [0.3, 0, 1] },
    dazu: (m) => m.versetzt(umgedreht(), () => bank(m, { huefte: HB, lehne: 180 - w, sitz: 4 })),
    KAMERA: { az: -34, el: 13, ziel: [0, 0.74, 0.22], breite: 2.0, hoehe: 1.75 },
  };
}
export function brustgestuetzt() {
  const B = baeuchlings(), pose = (k) => figur({
    huefte: B.H, rumpf: B.w, kopf: -16, bein: B.bein,
    arm: { griff: [mix(0.24, 0.27, k), mix(B.S[1] - 0.57, B.S[1] - 0.29, k), mix(B.S[2] - 0.01, B.S[2] - 0.23, k)], achse: [-0.25, 0, 1], pol: [0.35, 1, -0.6], schulter: [0, 0, 0.02 * (1 - 2 * k)] },
  });
  return mitHanteln({ ...O, pose, KAMERA: B.KAMERA }, { dazu: B.dazu });
}

/** T-Bar: die Stange dreht sich hinter den Fuessen, die Scheiben liegen vorn */
export function tbar() {
  const P = [0, 0.11, -0.95], R = 1.08, AB = 25, AUF = 39, H = [0, 0.8, -0.3], w = 36;
  const pose = (k) => {
    const g = mix(AB, AUF, k), d = dirDeg(g);
    return figur({ huefte: H, rumpf: w + 2 * k, kopf: -20, bein: { knoechel: [0.2, 0.117, -0.02], vorn: [0.25, 0, 1] }, arm: { griff: add([0.1, P[1], P[2]], mul(d, R)), achse: d, pol: [0.35, 1, -0.5], fest: true, schulter: [0, 0, 0.022 * (1 - 2 * k)] } });
  };
  return {
    ...O, pose, bewegt: (k) => [dreh(P, X, -mix(0, AUF - AB, k))],
    geraet: () => {
      const m = new Mesh(), b = new Mesh(), d = dirDeg(AB), n = dirDeg(AB + 90), at = (r, x = 0, h = 0) => add([x, P[1], P[2]], add(mul(d, r), mul(n, h)));
      m.box([0, 0.021, -0.02], [0.32, 0.021, 0.2], 0.008, [X, Y, Z], 3);
      m.box([0, 0.03, -0.55], [0.035, 0.024, 0.45], 0.01, [X, Y, Z], 0);
      m.box([0, 0.03, P[2]], [0.26, 0.024, 0.035], 0.01, [X, Y, Z], 0);
      for (const s of [1, -1]) { m.box([0.05 * s, 0.09, P[2]], [0.01, 0.06, 0.035], 0.005, [X, Y, Z], 0); m.box([0.24 * s, 0.006, P[2]], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
      m.cyl([-0.065, P[1], P[2]], [0.065, P[1], P[2]], 0.016, 1);
      b.beam(at(0), at(1.3), 0.02, 0); b.cyl(at(1.28), at(1.62), 0.025, 1);
      b.plate(at(1.4), d, 0.185, 0.045, 4, 6); b.plate(at(1.448), d, 0.185, 0.045, 4, 6); b.aufScheibe(at(1.448), d, 0.185, 0.045, { oben: n }); b.aufScheibe(at(1.4), mul(d, -1), 0.185, 0.045, { oben: n }); b.cyl(at(1.475), at(1.5), 0.042, 1);
      for (const s of [1, -1]) b.cyl(at(R - 0.075, 0.1 * s), at(R + 0.075, 0.1 * s), 0.0175, 5);
      for (const q of [0.085, -0.085]) b.cyl(at(R + q, -0.112), at(R + q, 0.112), 0.012, 1);
      return { fest: m.done(), teile: [b.done()] };
    },
    KAMERA: { az: -34, el: 14, ziel: [0, 0.62, -0.1], breite: 2.1, hoehe: 1.65 },
  };
}

/** Meadows: seitlich neben der Landmine, eine Hand am Ende der Stange */
export function meadows() {
  const P = [2.0, 0.06, 0.16], AB = 14, AUF = 25.5, H = [0, 0.8, -0.24], w = 24;
  // Die Stange schwenkt nur um ihr Lager am Boden, die Scheiben drehen sich nicht mit
  const richtung = (k) => { const g = mix(AB, AUF, k) * Math.PI / 180, z = mix(0.045, -0.055, k); return norm([-Math.cos(g), Math.sin(g), z]); };
  const pose = (k) => {
    const d = richtung(k), G = add(P, mul(d, LANDMINE)), o = {
      huefte: H, rumpf: w + 2 * k, kopf: -16,
      bein: { knoechel: [0.16, 0.148, -0.68], vorn: [0, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, beinRe: { knoechel: [0.13, 0.075, 0.12], vorn: [0.1, 0, 1] },
      arm: { griff: G, achse: d, pol: [0.55, 1, -0.45], fest: true, schulter: [0, 0, 0.022 * (1 - 2 * k)] },
    };
    return figur({ ...o, armRe: aufSchenkel(figur(o).re, { t: 0.15, x: 0 }) });
  };
  return {
    ...O, pose, bewegt: (k) => { const d = richtung(k), y = norm(cross(d, Z)); return [lage(cross(y, d), y, d, P)]; },
    geraet: () => { const m = new Mesh(); landminefuss(m, P); return { fest: m.done(), teile: [landminestange().done()] }; },
    KAMERA: { az: -38, el: 15, ziel: [0.62, 0.55, -0.05], breite: 2.75, hoehe: 1.75, schwenk: 9 },
  };
}

/** Umgekehrt: gestreckt unter der Stange der Multipresse haengen und die Brust hochziehen */
export function umgekehrt() {
  const L = 0.853 + RUMPF, A = [0, 0.087, 0.78], hier = (w) => add(A, mul(dirDeg(180 - w), 0.853)), W0 = 9.5, W1 = 27;
  const oben = amRumpf(hier(W1), 180 - W1, 0.43, 0.145), bar = [0, oben[1], oben[2]];
  const pose = (k) => {
    const w = mix(W0, W1, k);
    return figur({ huefte: hier(w), rumpf: 180 - w, kopf: 6, bein: { winkel: [-w, -w, 12] }, arm: { griff: [0.36, bar[1], bar[2]], achse: [-1, 0, 0], pol: [0.7, -0.9, -0.2], fest: true, schulter: [0, 0, 0.022 * (1 - 2 * k)] } });
  };
  return {
    ...O, pose, bewegt: () => [schiebe(bar)],
    geraet: () => { const m = new Mesh(); multipresse(m, bar[2]); return { fest: m.done(), teile: [multistange(true).done()] }; },
    KAMERA: { az: 34, el: 11, ziel: [0, 0.82, 0.05], breite: 2.5, hoehe: 2.3 },
  };
}

/** Face Pull unter der niedrigen Stange: der Koerper bleibt eine Linie, die Ellbogen gehen hoch und weit nach aussen, die Stange kommt zum Gesicht */
export function facePullStange() {
  const A = [0, 0.087, 0.8], hier = (w) => add(A, mul(dirDeg(180 - w), 0.853)), W1 = 47, bar = amRumpf(hier(W1), 180 - W1, RUMPF + 0.165, 0.175), WEIT = 0.576;
  const abstand = (w) => { const S = amRumpf(hier(w), 180 - w, RUMPF); return Math.hypot(bar[1] - S[1], bar[2] - S[2]); };
  let W0 = 20, b = W1; for (let i = 0; i < 26; i++) { const m = (W0 + b) / 2; if (abstand(m) > WEIT) W0 = m; else b = m; } // so schraeg haengt der Koerper, wenn die Arme lang sind
  const pose = (k) => { const w = mix(W0, W1, k); return figur({ huefte: hier(w), rumpf: 180 - w, kopf: mix(4, 0, k), bein: { winkel: [-w, -w, 12] }, arm: { griff: [0.33, bar[1], bar[2]], achse: [-1, 0, 0], pol: add([mix(0.9, 1, k), 0, 0], mul(dirDeg(180 - w), mix(-0.35, 0.05, k))), fest: true, blatt: true } }); };
  return { ...O, PLATZ: 0, pose, bewegt: () => [], geraet: () => { const m = new Mesh(); niedrigestange(m, bar[1], bar[2]); return { fest: m.done(), teile: [] }; }, KAMERA: { az: -58, el: 10, ziel: [0, 0.76, 0.12], breite: 2.4, hoehe: 1.95 } };
}
