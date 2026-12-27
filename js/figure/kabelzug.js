// Fliegende am Kabelzug: zwei Tuerme mit verstellbarer Rolle, je Hand ein Griff.
import { add, mul, mix, sub, norm, ortho, cross, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { block, KOPF, schiebe } from './maschine.js';
import { figur, strecke, rechts, amRumpf, RUMPF, X, Y, Z } from './haltung.js';
import { handgriff, RING, rolle, seil } from './geraete.js';
import { ziehen } from './uebung.js';

export const T = 1.02, HT = 2.12, R = T - 0.115;   // Abstand der Tuerme zur Mitte, ihre Hoehe, Ort der Umlenkrolle
export function turm(m, stapel, s, hoehe) {
  const x = T * s;
  for (const z of [0.2, -0.2]) { m.box([x, HT / 2, z], [0.024, HT / 2, 0.024], 0.008, [X, Y, Z], 0); m.box([x, 0.006, z * 1.6], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
  for (const z of [0.1, -0.1]) m.cyl([x, 0.06, z], [x, HT - 0.03, z], 0.009, 1);
  m.box([x, 0.036, 0], [0.032, 0.028, 0.36], 0.012, [X, Y, Z], 0);
  m.box([x, HT, 0], [0.04, 0.03, 0.226], 0.012, [X, Y, Z], 0);
  block(m, stapel, { x, z: 0, quer: true, stift: -s });
  // Schiene mit Laufwagen und Rolle, zur Mitte hin
  m.box([x - 0.07 * s, HT / 2 + 0.02, 0], [0.013, HT / 2 - 0.03, 0.02], 0.005, [X, Y, Z], 1);
  m.box([x - 0.075 * s, hoehe, 0], [0.026, 0.055, 0.036], 0.01, [X, Y, Z], 0);
  rolle(m, [R * s, hoehe, 0], Z);
}
const WEGE = { // Rolle, Griff aussen und vorn: [x, y, z], tief: so weit zeigen die Ellbogen dabei nach unten
  mitte: { rolle: 1.36, aussen: [0.63, 1.34, 0.13], vorn: [0.045, 1.26, 0.565], tief: 0.12 },
  oben: { rolle: 1.98, aussen: [0.61, 1.5, 0.12], vorn: [0.05, 0.99, 0.415], tief: 0 },
  unten: { rolle: 0.3, aussen: [0.47, 0.98, 0.03], vorn: [0.06, 1.42, 0.59], tief: 0.35 },
};
export function kabelzug(weg) {
  const W = WEGE[weg], H = [0, 0.885, -0.04], neigung = 83, S = amRumpf(H, neigung, RUMPF);
  const griff = (k) => { // Bogen um die Schulter: Richtung drehen, Abstand mischen
    const a = sub(W.aussen, [0.19, S[1], S[2]]), b = sub(W.vorn, [0.19, S[1], S[2]]), la = Math.hypot(...a), lb = Math.hypot(...b);
    const w = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb))), p = Math.sin((1 - k) * w) / Math.sin(w), q = Math.sin(k * w) / Math.sin(w);
    const d = add(mul(a, p / la), mul(b, q / lb));
    return add([0.19, S[1], S[2]], mul(d, mix(la, lb, k)));
  };
  // Die Ellbogen zeigen quer zum Arm nach hinten und aussen, statt nach unten abzuknicken
  const pol = (k) => { const g = griff(k), d = norm([g[0] - 0.19, 0, g[2] - S[2]]); return [d[2], -W.tief, -d[0]]; };
  // Aussen ziehen die Schulterblaetter leicht zueinander, vorn gehen sie mit den Armen auseinander
  const schulter = (k) => { const v = smooth(0, 1, k); return [mix(-0.022, -0.004, v), 0, mix(-0.034, 0.012, v)]; };
  // Schrittstellung: das linke Bein steht vorn, hinten steht der Ballen
  const pose = (k) => figur({ huefte: H, rumpf: neigung, kopf: -4, einseitig: false, bein: { knoechel: [0.12, 0.075, 0.2], vorn: [0.1, 0, 1] }, beinRe: { knoechel: [0.12, 0.148, -0.34], vorn: [0.05, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, arm: { griff: griff(k), achse: weg === 'oben' ? [-0.2, 1, 0.55] : [-0.1, 1, 0.1], pol: pol(k), schulter: schulter(k) } });
  const quelle = [R - 0.04, W.rolle, 0];
  const lage = (k) => {
    const f = pose(k).griff, o = add(f.o, mul(f.Y, -0.075)), y = norm(sub(quelle, o)), z = ortho(f.Z, y), x = cross(y, z);
    return { o, m: [...x, 0, ...y, 0, ...z, 0, ...o, 1], ring: add(o, mul(y, RING)) };
  };
  const lang = (k) => Math.hypot(...sub(quelle, lage(k).ring));
  return {
    pose, REST: 0.4, ablauf: ziehen, LOGO: undefined,
    bewegt: (k) => {
      const l = lage(k), hub = (lang(k) - lang(0)) * 0.5, s = strecke(l.ring, quelle), v = strecke([T, KOPF + hub, 0], [T, HT - 0.03, 0]);
      return [l.m, rechts(l.m), s, rechts(s), schiebe([0, hub, 0]), v, rechts(v)];
    },
    geraet: () => {
      const m = new Mesh(), stapel = new Mesh();
      for (const s of [1, -1]) turm(m, stapel, s, W.rolle);
      m.box([0, HT + 0.0, 0], [T, 0.024, 0.024], 0.01, [X, Y, Z], 0);
      return { fest: m.done(), teile: [handgriff(), handgriff(), seil(), seil(), stapel, seil(), seil()].map((t) => t.done()) };
    },
    PLATZ: 0, KAMERA: { az: 62, el: 8, ziel: [0, 1.06, 0.04], breite: 2.7, hoehe: 2.65, schwenk: 11 },
  };
}
