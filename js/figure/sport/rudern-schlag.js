// Ruderschlag im Skiff: Auslage, Beinstoss, Ruecken, Arme, dann ruhig wieder vorrollen. Der Bug liegt hinter dem Ruderer.
import { add, sub, mul, norm, cross, schluessel, ruhig } from '../mathe.js';
import { figur, lage } from '../haltung.js';
import { bewegung } from '../sport.js';
import { schiebe } from '../maschine.js';
import { sitzpolster } from '../rudersitz.js';
import { Mesh } from '../formen.js';
import { ruder, ruderboot, schwimmer, RUDER } from '../geraete.js';

const HY = 0.49, WASSER = 0.33, T = 2.5, ZF = 0.6, DOLLE = [0.8, 0.585, 0.26], KN = [0.1, 0.3, ZF], N = norm([0, 0.62, -0.78]), V = [0, 0.78, 0.62], WEG = 2.4;
// z: Rollsitz, w: Ruecken, a: Winkel des Ruders (Grad, + = Haende vorn), y: Hoehe der Haende, d: Blatt senkrecht (1) oder flach (0)
const bei = schluessel([
  [0, { z: 0.13, w: 62, a: 57, y: 0.72, d: 1, b: 12, k: -14 }], [0.1, { y: 0.765 }], [0.52, { z: -0.12, w: 68, a: 18, b: 10 }], [0.72, { z: -0.19, w: 90, a: -8, b: 6, k: -4 }], [0.92, { z: -0.2, w: 106, a: -36, y: 0.765, b: 4, k: 2 }],
  [1.02, { y: 0.665, d: 0.6 }], [1.12, { a: -33, d: 0, y: 0.655 }], [1.4, { w: 92, a: 4, y: 0.665 }], [1.65, { z: -0.18, w: 70, a: 24, b: 10, k: -10 }], [2.32, { z: 0.12, w: 62, a: 56, y: 0.675, d: 0.2, b: 12, k: -14 }], [T, { z: 0.13, a: 57, y: 0.72, d: 1 }],
]);
/** Richtung des Ruders vom Griff nach aussen (linke Seite) und Lage */
function lagen(s) {
  const w = s.a * Math.PI / 180, dy = s.y - DOLLE[1], h = Math.sqrt(RUDER.innen ** 2 - dy * dy), G = add(DOLLE, [-h * Math.cos(w), dy, h * Math.sin(w)]), y = norm(sub(DOLLE, G));
  const senk = norm(cross(y, [0, 1, 0])), hoch = cross(senk, y), z = norm(add(mul(senk, s.d), mul(hoch, 1 - s.d)));
  return { G, y, z, x: cross(y, z) };
}
const pose = (t) => {
  const s = bei(t), g = lagen(s), H = [0, HY, s.z];
  const arm = (r) => ({ griff: add(g.G, [0, r ? 0.012 : -0.0, r ? 0.02 : 0]), achse: mul(g.y, -1), pol: [0.8, -0.5, -0.7], fest: true, blatt: true, schief: 28 });
  const bein = { knoechel: KN, vorn: [0.1, 1, 0], sohle: N, spitze: V };
  return figur({ huefte: H, rumpf: s.w, beuge: s.b, kopf: s.k, bein, beinRe: bein, arm: arm(false), armRe: arm(true), einseitig: false });
};
const fahrt = (t) => ruhig(t, [[0, 0], [0.3, 0.16], [0.95, 0.72], [1.5, 1.42], [2.2, 2.14], [T, WEG]]), AB = 0.6, n = 6;
const reihe = (t) => Array.from({ length: n }, (_, i) => { const ganz = n * AB, z = ((i * AB + fahrt(t) + ganz / 2) % ganz + ganz) % ganz - ganz / 2, s = Math.max(0.001, Math.min(1, (ganz / 2 - Math.abs(z)) / 0.25)) * 1.5; return [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, -2.05, WASSER, z, 1]; });

export default bewegung({
  T, pose, tempo: 1, zeitlupe: 0.35, name: 'Ruderschlag', ausruestung: 'Ruderboot', wasser: WASSER,
  geraet: (m) => {
    ruderboot(m, WASSER, DOLLE); const o = sub(KN, mul(N, 0.075));
    for (const s of [1, -1]) { m.box(add([0.1 * s, o[1], o[2]], add(mul(N, -0.016), mul(V, 0.045))), [0.052, 0.15, 0.012], 0.008, [[1, 0, 0], V, N], 3); m.box(add([0.1 * s, o[1], o[2]], add(mul(N, 0.07), mul(V, 0.075))), [0.05, 0.02, 0.005], 0.004, [[1, 0, 0], V, N], 5); }
  },
  teile: () => { const s = new Mesh(); sitzpolster(s, [0, HY, 0], false); return [ruder(), ruder(), s, ...Array.from({ length: n }, (_, i) => schwimmer(i % 2 === 0))]; },
  bewegt: (t) => { const s = bei(t), g = lagen(s), m = (v) => [-v[0], v[1], v[2]], y2 = m(g.y), z2 = m(g.z); return [lage(g.x, g.y, g.z, DOLLE), lage(cross(y2, z2), y2, z2, m(DOLLE)), schiebe([0, 0, s.z]), ...reihe(t)]; },
  ruhe: { hueft: 60, knie: 50, heb: 45, flach: false }, kamera: { az: 40, el: 14, ziel: [0.05, 0.62, 0.1], breite: 3.5, hoehe: 1.9, schwenk: 9, wasser: [3.5, 3] },
  phasen: [
    { id: 'beine', ab: 0, titel: 'Beinstoß', text: 'Das Blatt fasst Wasser, die Beine drücken zuerst. Rücken und Arme halten nur dagegen.', last: { quadrizeps: 1, gesaess: 0.85, waden: 0.55, beinbeuger: 0.45, unterer_ruecken: 0.7, latissimus: 0.6, trapez: 0.55, unterarme: 0.65 }, uebungen: ['beinpresse', 'kniebeuge', 'rudergeraet', 'frontkniebeuge', 'kreuzheben'] },
    { id: 'ruecken', ab: 0.5, titel: 'Rücken aufrichten', text: 'Sind die Beine fast gestreckt, schwingt der Oberkörper nach hinten. Der Rücken bleibt dabei fest.', last: { unterer_ruecken: 1, gesaess: 0.95, beinbeuger: 0.8, latissimus: 0.8, trapez: 0.75, quadrizeps: 0.5, unterarme: 0.7, schulter_hinten: 0.5 }, uebungen: ['kreuzheben', 'rdl', 'hyperextensions', 'good-mornings', 'kettlebell-swings'] },
    { id: 'arme', ab: 0.72, titel: 'Arme ziehen', text: 'Zum Schluss ziehen die Arme die Griffe zum Körper. Die Schulterblätter kommen zusammen.', last: { latissimus: 1, trapez: 0.95, bizeps: 0.85, schulter_hinten: 0.85, unterarme: 0.75, unterer_ruecken: 0.6, bauch_oben: 0.35, quadrizeps: 0.25 }, uebungen: ['rudern-eng', 'langhantelrudern', 'kh-rudern-einarmig', 'latzug-eng', 'bizepscurls'] },
    { id: 'vorrollen', ab: 1.0, titel: 'Vorrollen', text: 'Erst die Arme lang, dann der Oberkörper vor, zuletzt die Knie. In dieser Pause erholst du dich.', last: { bauch_oben: 0.5, bauch_unten: 0.55, schienbein: 0.4, beinbeuger: 0.4, trizeps: 0.3, schulter_vorne: 0.3, unterarme: 0.25 }, uebungen: ['crunches', 'knieheben-haengend', 'plank', 'hollow-hold'] },
  ],
});
