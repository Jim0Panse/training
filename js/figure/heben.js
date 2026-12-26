// Huefte beugen und strecken im Stand: Kreuzheben in allen Fassungen, Good Mornings, Pull-Throughs, Kettlebell Swings und der Kickback am Kabel.
import { add, mul, mix, cross, smooth, dirDeg, folge } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, lage, an, RUMPF, X, Z } from './haltung.js';
import { ziehen, senken } from './uebung.js';
import { trapbar, TRAPGRIFF, kettlebell, schlaufe, SCHLAUFE } from './geraete.js';
import { mitHanteln, mitStange, stand, STEH } from './frei.js';
import { kabelturm, amTurm, zugtau } from './kabelturm.js';
import { NACKEN, armNacken } from './kniebeuge.js';
import { J } from './koerper.js';

const ARM = 0.562; // Schulter bis Griffmitte bei gestrecktem Arm
/** Stange an gestreckten Armen: Hoehe aus Schulter und Abstand z */
const haengt = (S, z, x = 0) => [0, S[1] - Math.sqrt(ARM ** 2 - (z - S[2]) ** 2 - x * x), z];
const armStange = (m, x) => ({ griff: [x, m[1], m[2]], achse: [-1, 0, 0], pol: [0.8, 0, -1], fest: true });
const KAMERA = { az: 34, el: 9, ziel: [0, 0.88, -0.05], breite: 2.3, hoehe: 2.1 };

/** art: lh, sumo oder trap. Vom Boden bis in den Stand (k = 1) */
export function kreuzheben(art = 'lh') {
  const W = {
    lh: { y: [[0, 0.585], [0.5, 0.755], [1, STEH + 0.008]], z: [[0, -0.365], [0.5, -0.3], [1, -0.03]], w: [[0, 26], [0.5, 38], [1, 90]], b: [0.115, 0.1], x: 0.27, bein: { knoechel: [0.12, 0.075, -0.02], vorn: [0.14, 0, 1] } },
    sumo: { y: [[0, 0.5], [0.5, 0.67], [1, 0.835]], z: [[0, -0.23], [0.5, -0.19], [1, -0.02]], w: [[0, 46], [0.5, 56], [1, 90]], b: [0.09, 0.1], x: 0.17, bein: { knoechel: [0.44, 0.075, -0.01], vorn: [1, 0, 0.85], spitze: [0.8, 0, 1] } },
    trap: { y: [[0, 0.53], [0.5, 0.71], [1, STEH + 0.008]], z: [[0, -0.27], [0.5, -0.2], [1, -0.02]], w: [[0, 46], [0.5, 57], [1, 90]], b: [0.03, 0.01], x: TRAPGRIFF, bein: { knoechel: [0.12, 0.075, -0.02], vorn: [0.14, 0, 1] } },
  }[art];
  const H = (k) => [0, folge(k, W.y), folge(k, W.z)], w = (k) => folge(k, W.w), dx = W.x - J.schulter[0];
  // Unten liegt das Gewicht am Boden: die Huefte wird dort genau passend gesetzt
  const roh = (k) => haengt(amRumpf(H(k), w(k), RUMPF), mix(W.b[0], W.b[1], k), dx), tief = () => 0.225 - roh(0)[1];
  const hoch = (k) => tief() * (1 - smooth(0, 0.6, k)), h = (k) => add(H(k), [0, hoch(k), 0]), mitte = (k) => add(roh(k), [0, hoch(k), 0]);
  const pose = (k) => { const m = mitte(k); return figur({ huefte: h(k), rumpf: w(k), kopf: mix(-24, -2, k), bein: W.bein, arm: art === 'trap' ? { griff: [W.x, m[1], m[2]], achse: Z, pol: [0.3, 0, -1], fest: true } : armStange(m, W.x) }); };
  return mitStange({ pose, REST: 0.8, ablauf: ziehen, ...(art === 'trap' ? { PLATZ: [1, 0] } : {}), KAMERA: art === 'sumo' ? { ...KAMERA, az: 48 } : KAMERA }, mitte, art === 'trap' ? { bau: trapbar } : {});
}
/** Rumaenisch: die Knie bleiben fast gestreckt, das Gewicht gleitet an den Beinen entlang. art: lh oder kh */
export function rumaenisch(art = 'lh') {
  const H = (k) => [0, mix(STEH, 0.815, k), mix(-0.02, -0.3, k)], w = (k) => mix(89, 14, k), x = art === 'kh' ? 0.2 : 0.27;
  const mitte = (k) => haengt(amRumpf(H(k), w(k), RUMPF), art === 'kh' ? mix(0.145, 0.12, k) : mix(0.115, 0.085, k), x - J.schulter[0]);
  const pose = (k) => figur({ huefte: H(k), rumpf: w(k), kopf: mix(-2, -18, k), bein: stand(-0.02, 0.12), arm: armStange(mitte(k), x) });
  const o = { pose, REST: 0.3, ablauf: senken, PLATZ: [1, 0], KAMERA: { ...KAMERA, az: 28 } };
  return art === 'kh' ? mitHanteln(o) : mitStange(o, mitte);
}
/** Einbeinig: Rumpf und rechtes Bein bilden eine Linie und kippen zusammen nach vorn */
export function rumaenischEinbeinig() {
  const H = (k) => [0, mix(0.912, 0.86, k), mix(-0.01, -0.13, k)], w = (k) => mix(89, 12, k);
  const pose = (k) => {
    if (k < 0) return figur({ huefte: H(0), rumpf: 89, bein: stand(0, 0.12), beinRe: stand(0, 0.12), arm: armStange(haengt(amRumpf(H(0), 89, RUMPF), 0.14), 0.2), einseitig: true }); // Ruhehaltung fuer das Netz: die Fuesse duerfen sich nicht beruehren
    const m = haengt(amRumpf(H(k), w(k), RUMPF), mix(0.14, 0.22, k));
    return figur({ huefte: H(k), rumpf: w(k), kopf: mix(-2, -14, k), bein: { knoechel: [0.05, 0.075, 0], vorn: [0.05, 0, 1], spitze: [0.05, 0, 1] }, beinRe: { winkel: [mix(-82, -170, k), mix(-113, -176, k), mix(-23, 14, k)] }, arm: armStange(m, 0.2), einseitig: true });
  };
  return mitHanteln({ pose, REST: -1, ablauf: senken, PLATZ: [1, 0], KAMERA: { ...KAMERA, az: 22, ziel: [0, 0.86, -0.1], breite: 2.4 } });
}
export function goodMorning() {
  const H = (k) => [0, mix(STEH, 0.83, k), mix(-0.02, -0.29, k)], w = (k) => mix(87, 20, k), mitte = (k) => amRumpf(H(k), w(k), NACKEN.s, NACKEN.f);
  const pose = (k) => figur({ huefte: H(k), rumpf: w(k), kopf: mix(-2, -16, k), bein: stand(-0.02, 0.14), arm: armNacken(mitte(k), w(k)) });
  return mitStange({ pose, REST: 0.3, ablauf: senken, PLATZ: [1, 0], KAMERA: { ...KAMERA, az: 28, ziel: [0, 0.9, 0] } }, mitte);
}
/** Pull-Through: das Seil laeuft zwischen den Beinen nach hinten zum Turm */
export function pullThrough() {
  const T = kabelturm({ ort: [0, -1.28], zu: [0, 1], hoehe: 0.42 }), H = (k) => [0, mix(0.79, STEH, k), mix(-0.27, 0.02, k)], w = (k) => mix(24, 89, k);
  const pose = (k) => {
    const S = amRumpf(H(k), w(k), RUMPF), d = dirDeg(mix(-128, -84, smooth(0, 1, k))), g = add([0, S[1], S[2]], mul(d, 0.545));
    return figur({ huefte: H(k), rumpf: w(k), kopf: mix(-18, -2, k), bein: { knoechel: [0.23, 0.075, 0], vorn: [0.28, 0, 1], spitze: [0.25, 0, 1] }, arm: { griff: [0.045, g[1], g[2]], achse: mul(d, -1), pol: [1, 0, -0.2] } });
  };
  return { pose, REST: 0.7, ablauf: ziehen, PLATZ: 0, ...amTurm(T, zugtau(pose, T.quelle, -1, 0.12)), KAMERA: { az: 26, el: 9, ziel: [0, 0.92, -0.45], breite: 2.6, hoehe: 2.4, schwenk: 10 } };
}
/** Swing: der Schwung kommt aus der Huefte, die Arme fuehren nur. k = 0 zwischen den Beinen, 1 = Brusthoehe */
export function swing() {
  const D = 2.6, H = (k) => { const s = smooth(0, 0.62, k); return [0, mix(0.79, STEH, s), mix(-0.27, 0.02, s)]; }, w = (k) => mix(30, 91, smooth(0, 0.65, k));
  const arm = (k) => dirDeg(folge(k, [[0, -122], [0.35, -92], [0.65, -52], [1, -2]]));
  const faust = (k) => { const S = amRumpf(H(k), w(k), RUMPF); return add([0, S[1], S[2]], mul(arm(k), 0.535)); };
  const pose = (k) => { const g = faust(k); return figur({ huefte: H(k), rumpf: w(k), kopf: mix(-16, 0, smooth(0, 0.7, k)), bein: { knoechel: [0.23, 0.075, 0], vorn: [0.28, 0, 1], spitze: [0.25, 0, 1] }, arm: { griff: [0.036, g[1], g[2]], achse: [-1, 0, 0], pol: [1, -0.4, -0.2], fest: true } }); };
  const ablauf = (t) => {
    t = ((t % D) + D) % D; const hoch = t < 1.15, k = hoch ? smooth(0, 1.15, t) : 1 - smooth(1.25, D, t), stoss = hoch ? Math.sin(Math.PI * Math.min(1, t / 1.0)) : 0, a = mix(0.42 + 0.3 * (1 - k), 1, stoss);
    return { t, k, act: [a, a, a * 0.7], kurz: [k, k, k], luft: 1 - k, phase: t < 1.2 ? 'hoch' : 'ab', anteil: t / D };
  };
  return {
    pose, ablauf, DAUER: D, REST: 1, PLATZ: 0,
    bewegt: (k) => { const y = mul(arm(k), -1); return [lage(X, y, cross(X, y), faust(k))]; },
    geraet: () => ({ fest: new Mesh().done(), teile: [kettlebell().done()] }),
    KAMERA: { az: 24, el: 8, ziel: [0, 0.88, 0.1], breite: 2.2, hoehe: 2.05 },
  };
}
/** Kickback am Kabel: die Schlaufe sitzt am linken Knoechel, die Haende halten sich am Turm fest */
export function kickbackKabel() {
  const T = kabelturm({ ort: [0, 0.72], zu: [0, -1], hoehe: 0.2 }), H = [0, 0.924, -0.022], w = 66;
  const pose = (k) => figur({
    huefte: H, rumpf: w, kopf: -8, bein: { winkel: [mix(-68, -124, k), mix(-102, -134, k), mix(-16, -4, k)], x: 0.02 }, beinRe: { knoechel: [0.09, 0.075, 0.048], vorn: [0.1, 0, 1], spitze: [0.12, 0, 1] },
    arm: { griff: [0.2, 1.17, 0.72], achse: [0, 1, 0], pol: [0.7, -1, -0.1], fest: true }, einseitig: true,
  });
  const ring = (k) => { const m = an(pose(k).unter), p = SCHLAUFE; return [0, 1, 2].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); };
  const anbau = { teile: () => [schlaufe()], lage: (k) => ({ m: [an(pose(k).unter)], ring: ring(k) }) };
  return { pose, REST: 0.3, ablauf: ziehen, PLATZ: 0, ...amTurm(T, anbau), KAMERA: { az: 20, el: 8, ziel: [0, 1.02, 0.05], breite: 2.4, hoehe: 2.35, schwenk: 10 } };
}
