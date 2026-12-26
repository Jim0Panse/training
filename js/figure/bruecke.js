// Huefte heben aus der Ruecklage (Beckenheben, Hip Thrust, Beinbeuger am Ball) und Nordic Curls aus dem Knien.
import { add, sub, mul, mix, norm, smooth, dirDeg } from './mathe.js';
import { Mesh } from './formen.js';
import { L, art } from './koerper.js';
import { figur, amRumpf, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen, eigenerTakt } from './uebung.js';
import { querbank, BANK, matte, MATTE, LIEGE, KNIE_Y, HAND_Y, polster, polsterstange, gymnastikball, BALL, LOGO_LANGHANTEL } from './geraete.js';
import { blockturm, dreh, drehe, schiebe, KOPF } from './maschine.js';

/** Huefte, wenn der Punkt (s, f) am Ruecken bei P aufliegt und der Rumpf die Neigung w hat */
const auf = (P, w, s, f) => sub(P, add(mul(dirDeg(w), s), mul(dirDeg(w - 90), f)));

// ---------- Hip Thrust ----------
/** maschine: Polsterrolle an einem Hebel statt der Langhantel */
export function hipThrust(maschine = false) {
  const P = [0, BANK, -0.36], s = 0.385, w = (k) => mix(146, 181, k), H = (k) => auf(P, w(k), s, -polster());
  // Die Rolle liegt in der Leiste auf Bauch und Oberschenkeln. Unten klemmt sie in der Beuge, deshalb wandert sie dort etwas nach oben. r: ihr Radius
  const r = maschine ? 0.055 : 0.045, rolle = (k) => amRumpf(H(k), w(k), mix(maschine ? 0.072 : 0.06, -0.025, k), r + (art === 'w' ? 0.075 : 0.083) + mix(0.017, 0, k));
  // Maschine: der Hebel dreht sich um Q, so gelegt, dass die Rolle oben wie unten am Koerper liegt
  const achse = () => { const a = rolle(0), b = rolle(1), z = P[2] - 0.08; return [0, (b[1] ** 2 - a[1] ** 2 + (b[2] - z) ** 2 - (a[2] - z) ** 2) / (2 * (b[1] - a[1])), z]; };
  const winkel = (k) => { const q = achse(), g = (p) => Math.atan2(p[1] - q[1], p[2] - q[2]) * 180 / Math.PI; return -k * (g(rolle(1)) - g(rolle(0))); };
  const amHebel = (p, k) => { const q = achse(); return add(q, drehe(sub(p, q), X, winkel(k))); };
  const last = (k) => (maschine ? amHebel(rolle(0), k) : rolle(k)), GX = maschine ? 0.3 : 0.36;
  const FY = maschine ? 0.05 : 0, bein = { knoechel: [0.17, 0.075 + FY, 0.43], vorn: [0.12, 1, 0.3], spitze: [0.18, 0, 1] };
  const griff = (k) => add([GX, 0, 0], maschine ? amHebel(add(rolle(0), add(mul(dirDeg(w(0)), 0.09), mul(dirDeg(w(0) - 90), 0.02))), k) : last(k));
  const pose = (k) => figur({ huefte: H(k), rumpf: w(k), kopf: mix(2, 38, k), bein, arm: { griff: griff(k), achse: [-1, 0, 0], pol: [0.7, -0.9, -0.3], fest: true } });
  const o = { pose, REST: 0.8, ablauf: ziehen, PLATZ: 1 };
  if (!maschine) return { ...o, LOGO: LOGO_LANGHANTEL, bewegt: (k) => [schiebe(last(k))], geraet: () => { const m = new Mesh(); querbank(m, P[2] - 0.115); return { fest: m.done(), teile: [polsterstange().done()] }; }, KAMERA: { az: 34, el: 13, ziel: [0, 0.5, -0.05], breite: 2.35, hoehe: 1.6 } };
  const TZ = -1.0;
  return {
    ...o, LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 }, bewegt: (k) => [dreh(achse(), X, winkel(k)), schiebe([0, 0.3 * k, 0])],
    geraet: () => {
      const m = new Mesh(), hebel = new Mesh(), stapel = new Mesh(), r = last(0), g = griff(0), Q = achse(), bei = (p, x) => [x, p[1], p[2]];
      // Rueckenpolster, Rahmen und Fussplatte
      m.box([0, BANK - 0.09, P[2] - 0.08], [0.24, 0.09, 0.075], 0.04, [X, Y, Z], 2); m.box([0, BANK - 0.19, P[2] - 0.08], [0.18, 0.012, 0.055], 0.005, [X, Y, Z], 0);
      m.beam([0, 0.05, P[2] - 0.08], [0, BANK - 0.19, P[2] - 0.08], 0.032, 0); m.beam([0, 0.05, TZ], [0, 0.05, 0.4], 0.03, 0);
      m.box([0, FY - 0.004, 0.5], [0.33, 0.012, 0.2], 0.008, [X, Y, Z], 3); for (let i = 0; i < 6; i++) m.box([0, FY + 0.0085, 0.36 + i * 0.055], [0.29, 0.0015, 0.006], 0.001, [X, Y, Z], 5);
      for (const z of [0.36, 0.64]) m.box([0, 0.02, z], [0.3, 0.02, 0.025], 0.008, [X, Y, Z], 0);
      m.box([0, 0.036, TZ], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0); blockturm(m, stapel, TZ);
      m.beam([-0.36, BANK - 0.14, P[2] - 0.08], [0.36, BANK - 0.14, P[2] - 0.08], 0.022, 0);
      for (const v of [1, -1]) {
        m.beam([0.36 * v, 0.05, P[2] - 0.08], [0.36 * v, P[1] - 0.02, P[2] - 0.0], 0.024, 0); m.box([0.36 * v, 0.036, P[2] - 0.08], [0.035, 0.026, 0.12], 0.01, [X, Y, Z], 0);
        hebel.lathe(bei(Q, 0.36 * v), X, [[-0.028, 0], [-0.028, 0.055], [0.028, 0.055], [0.028, 0]], 0); hebel.beam(bei(Q, 0.36 * v), bei(r, 0.36 * v), 0.02, 0);
        hebel.cyl(bei(g, 0.235 * v), bei(g, 0.37 * v), 0.0185, 5); hebel.cyl(bei(g, 0.355 * v), add(bei(g, 0.36 * v), mul(dirDeg(w(0) - 90), -0.06)), 0.012, 1);
      }
      hebel.cyl(bei(r, -0.36), bei(r, 0.36), 0.016, 1); hebel.rolle(bei(r, -0.2), bei(r, 0.2), 0.055, 2);
      return { fest: m.done(), teile: [hebel.done(), stapel.done()] };
    },
    KAMERA: { az: 34, el: 14, ziel: [0, 0.6, -0.22], breite: 2.3, hoehe: 1.75 },
  };
}

// ---------- Am Boden ----------
export const flachArm = (S, x = 0.3) => ({ ort: [x, MATTE + 0.028, S[2] + 0.45], oben: Y, finger: [0.05, 0, 1], pol: [1, 0.1, 0] });
/** Beckenheben: die Schultern bleiben am Boden. einbeinig: das rechte Bein bleibt gestreckt in der Luft */
export function beckenheben(einbeinig = false) {
  const P = [0, MATTE, -0.52], s = 0.53, w = (k) => mix(180, 206, k), H = (k) => auf(P, w(k), s, 0.014 - LIEGE), S = amRumpf(H(0), 180, RUMPF);
  const bein = { knoechel: [einbeinig ? 0.09 : 0.13, 0.075 + MATTE, 0.37], vorn: [0.08, 1, 0.2], spitze: [0.1, 0, 1] };
  const pose = (k) => { const g = mix(48, 30, k); return figur({ huefte: H(k), rumpf: w(k), liegt: true, kopf: { nick: mix(0, 32, k), vor: 0.018 * k }, bein, ...(einbeinig ? { beinRe: { winkel: [g, g - 6, 10] } } : {}), arm: flachArm(S), einseitig: einbeinig }); };
  return {
    pose, REST: 0.8, ablauf: ziehen, PLATZ: 1, bewegt: () => [], geraet: () => { const m = new Mesh(); matte(m, -0.92, 0.62, 0.38); return { fest: m.done(), teile: [] }; },
    KAMERA: { az: 30, el: 13, ziel: [0, einbeinig ? 0.42 : 0.3, -0.1], breite: 2.0, hoehe: einbeinig ? 1.45 : 1.2 },
  };
}
/** Beinbeugen mit dem Ball: die Fersen ziehen ihn zum Koerper, das Becken bleibt oben */
export function beugerBall() {
  const P = [0, MATTE, -0.7], s = 0.53, w = (k) => mix(200, 211, k), H = (k) => auf(P, w(k), s, 0.014 - LIEGE), S = amRumpf(auf(P, 180, s, 0.014 - LIEGE), 180, RUMPF), M = BALL + 0.002;
  // Mitte des Balls und Stelle, an der die Fersen aufliegen (Grad auf dem Ball). Er rollt: Weg = Drehung * Radius
  const zb = (k) => mix(0.475, 0.19, k), drehung = (k) => (zb(k) - zb(0)) / BALL * 180 / Math.PI, stelle = (k) => 84 - drehung(k);
  const pose = (k) => {
    const g = stelle(k), n = dirDeg(g), auflage = add([0.1, M, zb(k)], mul(n, BALL)), a = mix(70, 8, smooth(0, 1, k)); // a: Fuss aufgestellt (auf der Ferse) oder flach
    const oben = dirDeg(g + a), vorn = dirDeg(g + a - 90);
    return figur({ huefte: H(k), rumpf: w(k), liegt: true, kopf: { nick: mix(27, 39, k), vor: 0.015 }, bein: { knoechel: add(auflage, mul(n, mix(0.055, 0.075, k))), vorn: [0.05, 1, 0.1], sohle: oben, spitze: vorn }, arm: flachArm(add(S, [0, 0, -0.04]), 0.34) });
  };
  return {
    pose, REST: 0.5, ablauf: ziehen, PLATZ: 0,
    bewegt: (k) => { const m = dreh([0, 0, 0], X, drehung(k)); m[13] = M; m[14] = zb(k); return [m]; },
    geraet: () => { const m = new Mesh(); matte(m, -1.1, -0.1, 0.38); return { fest: m.done(), teile: [gymnastikball().done()] }; },
    KAMERA: { az: 28, el: 12, ziel: [0, 0.4, -0.05], breite: 2.25, hoehe: 1.35 },
  };
}
/** Nordic Curls: die Fuesse sind unter der Rolle fest, der gerade Koerper senkt sich nach vorn. Ab k = 1 haelt der Beinbeuger nicht mehr:
 *  der Koerper faellt das letzte Stueck in die Haende, die druecken ihn wieder ab */
export function nordic() {
  const K = [0, KNIE_Y, -0.12], a = (k) => (k < 1 ? mix(91, 27, k) : mix(27, 8, (k - 1) / 0.3)), H = (k) => add(K, mul(dirDeg(a(k)), L.oberschenkel)), FZ = K[2] - 0.36;
  const w = (k) => a(k) - 3 * Math.min(1, k), BODEN = [0.27, HAND_Y, amRumpf(H(1.12), w(1.12), RUMPF)[2] + 0.02];
  const pose = (k) => {
    const h = H(k), n = w(k), S = amRumpf(h, n, RUMPF), v = dirDeg(n - 90), o = dirDeg(n), g = smooth(0.1, 0.9, k), b = smooth(0.8, 1.02, k);
    // Haende erst vor der Brust, dann bereit zum Abfangen, unten stehen sie fest auf der Matte
    const ort = add([mix(0.16, 0.25, g), S[1], S[2]], add(mul(o, mix(-0.13, -0.04, g)), mul(v, mix(0.24, 0.3, g)))), mische = (p, q) => p.map((x, i) => mix(x, q[i], b));
    return figur({ huefte: h, rumpf: n, kopf: mix(0, -18, Math.min(1, k)), bein: { winkel: [a(k) + 180, 180, 70] }, arm: { ort: mische(ort, BODEN), oben: norm(mische(add([mix(0.75, 0.1, g), 0, 0], mul(v, -1)), Y)), finger: norm(mische(o, Z)), pol: add([mix(0.5, 0.8, g), 0, 0], mul(o, -1)) } });
  };
  return {
    pose, REST: 0.2, PLATZ: 0,
    ...eigenerTakt({ T: 6.2, k: [[0.3, 0], [2.9, 0.98], [3.3, 1.3], [3.6, 1.3], [4.3, 0.82], [5.8, 0]], luft: [[0, 0], [2.9, 1], [3.6, 1], [5.8, 0]], last: [[0.3, 0.35], [2.8, 1], [3.3, 0.35], [3.7, 0.45], [4.4, 1], [5.9, 0.35]], phasen: [[0, 'ab'], [3.45, 'hoch']] }), bewegt: () => [],
    geraet: () => {
      const m = new Mesh(), y = MATTE + 0.155; matte(m, -0.72, 0.95, 0.36);
      m.rolle([-0.2, y, FZ], [0.2, y, FZ], 0.05, 2); m.cyl([-0.3, y, FZ], [0.3, y, FZ], 0.014, 1);
      for (const s of [1, -1]) { m.beam([0.29 * s, 0.04, FZ - 0.02], [0.29 * s, y + 0.02, FZ], 0.022, 0); m.box([0.29 * s, 0.03, FZ], [0.03, 0.022, 0.2], 0.01, [X, Y, Z], 0); }
      m.box([0, 0.03, FZ - 0.19], [0.3, 0.022, 0.025], 0.01, [X, Y, Z], 0);
      return { fest: m.done(), teile: [] };
    },
    KAMERA: { az: 24, el: 10, ziel: [0, 0.6, 0.1], breite: 2.1, hoehe: 1.6 },
  };
}
