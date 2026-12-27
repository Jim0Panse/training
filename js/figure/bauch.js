// Bauch: Unterarmstuetz, Seitstuetz, Copenhagen Plank und die Crunches mit gebeugter Wirbelsaeule.
import { add, sub, mul, mix, smooth, dirDeg } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { figur, amRumpf, amKoerper, anSchlaefe, ballen, brustkorb, beckenVon, kippe, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen, halten } from './uebung.js';
import { matte, MATTE, LIEGE, KNIE_Y, SPANN, querbank, BANK, polster } from './geraete.js';
import { kabelturm, amTurm, nackentau } from './kabelturm.js';
import { blockturm, dreh, schiebe, KOPF } from './maschine.js';
import { flachArm } from './bruecke.js';
import { mitRuhe } from './rumpf.js';

const boden = (z0, z1, breit = 0.38) => () => { const m = new Mesh(); matte(m, z0, z1, breit); return { fest: m.done(), teile: [] }; };
const EL = 0.018; // Ellbogengelenk ueber der Matte

// ---------- Halten ----------
export function plank() {
  const l = RUMPF + 0.853, S = [0, MATTE + EL + 0.282, 0.52], f = ballen([0.09, MATTE + 0.018, -0.863], Y, Z, 76), A = f.knoechel;
  const w = Math.asin((S[1] - A[1]) / l) * 180 / Math.PI + 0.6, H = sub(S, mul(dirDeg(w), RUMPF));
  const pose = (k) => figur({ huefte: add(H, [0, 0.004 * k, 0]), rumpf: w, kopf: -6, bein: { knoechel: A, vorn: [0, -1, 0.2], fuss: f.fuss, zehen: f.zehen }, arm: { gelenk: [0.165, MATTE + 0.036, S[2] + 0.243], griff: [0.158, MATTE + 0.036, S[2] + 0.318], achse: [0, 1, 0], pol: [0.15, -1, 0], fest: true } });
  return { pose, REST: 0, ablauf: halten, bewegt: () => [], geraet: boden(-1.12, 1.02, 0.34), KAMERA: { az: 32, el: 8, ziel: [0, 0.28, 0], breite: 2.3, hoehe: 1.2 } };
}
/** Auf die Seite gelegt: die rechte Seite des Koerpers ist unten, die Vorderseite zeigt zum Licht. ort: Huefte in der Welt, grad: Neigung der Laengsachse (0 = waagerecht, Kopf vorn) */
const seitlage = (p, H, grad, ort) => { const u = dirDeg(grad), a = [dirDeg(grad + 90), u, X]; return kippe(p, a, sub(ort, add(mul(u, H[1]), mul(X, H[2])))); };
/** Umgekehrt: Ort in der Welt -> Ort am aufrechten Koerper, gespiegelt fuer die rechte Seite */
const zurueck = (H, grad, ort) => (q) => { const d = sub(q, ort), dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]; return [dot(dirDeg(grad - 90)), H[1] + dot(dirDeg(grad)), H[2] + d[0]]; };
const SH = [0, 0.93, 0];
const ruheSeite = () => { const p = figur({ huefte: SH, rumpf: 90, bein: { knoechel: [0.1, 0.08, 0], vorn: [0.05, 0, 1], spitze: [0.05, 0, 1] }, beinRe: { knoechel: [0.1, 0.08, 0], vorn: [0.05, 0, 1], spitze: [0.05, 0, 1] }, arm: { griff: [0.3, 0.92, 0.02], achse: Z, pol: [0.2, 0, -1] }, einseitig: false }); return { ...p, flach: true, re: { ...p.re, flach: false } }; }; // oben die flache Hand, unten die Faust
/** Hand auf der oberen Huefte: am aufrechten Koerper gemessen */
const aufHuefte = { ort: [0.185, 0.985, 0.03], oben: [1, 0.1, 0], finger: [-0.1, -0.55, 1], pol: [1, 0.35, -0.75] };
export function seitstuetz() {
  const EY = MATTE + EL, l = L.oberarm - 0.004;
  // Schulter senkrecht ueber dem Ellbogen, je nach Schulterbreite
  const schulter = [0, EY + l, 0.5], ort = (g) => sub(sub(schulter, mul(dirDeg(g - 90), J.schulter[0])), mul(dirDeg(g), RUMPF));
  const pose = (k) => {
    if (k < 0) return ruheSeite();
    const g = 17.5 - (0.203 - J.schulter[0]) * 41, o = add(ort(g), [0, 0.004 * k, 0]), q = zurueck(SH, g, o), richtung = (v) => sub(q(add(o, v)), q(o));
    return seitlage(figur({
      huefte: SH, rumpf: 90, beinRe: { knoechel: [0.035, 0.085, 0], vorn: [0, 0, 1], spitze: [0, 0, 1] }, bein: { knoechel: [0.045, 0.085, 0], vorn: [0, 0, 1], spitze: [0, 0, 1] },
      armRe: { gelenk: q([0.3, MATTE + 0.036, 0.52]), griff: q([0.375, MATTE + 0.036, 0.53]), achse: richtung([0, 1, 0]), pol: richtung([-0.3, -1, 0]), fest: true }, arm: aufHuefte, einseitig: false,
    }), SH, g, o);
  };
  return { pose, REST: -1, ablauf: halten, PLATZ: 0, bewegt: () => [], geraet: boden(-0.95, 0.85, 0.42), KAMERA: { az: 24, el: 9, ziel: [0, 0.38, -0.08], breite: 2.2, hoehe: 1.35 } };
}
/** Copenhagen Plank: das obere (linke) Bein liegt auf der Bank und haelt den Koerper, das untere bleibt darunter */
export function copenhagen() {
  const g = 2, EY = MATTE + EL, u = dirDeg(g), n = dirDeg(g - 90), schulter = [0, EY + L.oberarm - 0.004, 0.62], ort = () => sub(sub(schulter, mul(n, J.schulter[0])), mul(u, RUMPF));
  const BZ = -0.798;
  const pose = (k) => {
    if (k < 0) return ruheSeite();
    const o = add(ort(), [0, 0.004 * k, 0]), q = zurueck(SH, g, o), richtung = (v) => sub(q(add(o, v)), q(o)), oben = q([0, BANK + 0.045, BZ + 0.05]);
    return seitlage(figur({
      huefte: SH, rumpf: 90, beinRe: { knoechel: q([0, BANK - 0.2, -0.5]), vorn: [0, 0, 1], spitze: [0, 0, 1] }, bein: { knoechel: [-oben[0], oben[1], oben[2]], vorn: [0, 0, 1], spitze: [0, 0, 1] },
      armRe: { gelenk: q([0.3, MATTE + 0.036, 0.64]), griff: q([0.375, MATTE + 0.036, 0.65]), achse: richtung([0, 1, 0]), pol: richtung([-0.3, -1, 0]), fest: true }, arm: aufHuefte, einseitig: false,
    }), SH, g, o);
  };
  return { pose, REST: -1, ablauf: halten, PLATZ: 1, bewegt: () => [], geraet: () => { const m = new Mesh(); matte(m, -0.45, 0.98, 0.42); querbank(m, BZ); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 24, el: 10, ziel: [0, 0.4, -0.12], breite: 2.35, hoehe: 1.45 } };
}

// ---------- Crunches ----------
/** Haende an den Schlaefen, vom Kopf aus gemessen */
const schlaefen = (H, w, beuge, nick) => {
  const p = figur({ huefte: H, liegt: true, rumpf: w, beuge, kopf: nick, bein: { winkel: [0, -90, 0] }, arm: { ort: [0.3, 1, 0], oben: Y, finger: Z, pol: Y } });
  return anSchlaefe(amKoerper(p.kopf));
};
export function crunches() {
  const H = [0, LIEGE, 0], b = (k) => 42 * k;
  const pose = (k) => { const n = mix(0, 16, k); return figur({ huefte: H, liegt: true, rumpf: 180, beuge: b(k), kopf: n, bein: { knoechel: [0.13, 0.075 + MATTE, 0.42], vorn: [0.08, 1, 0.2], spitze: [0.1, 0, 1] }, arm: schlaefen(H, 180, b(k), n) }); };
  return { pose, REST: 0, ablauf: ziehen, PLATZ: 0, bewegt: () => [], geraet: boden(-0.92, 0.66), KAMERA: { az: 30, el: 12, ziel: [0, 0.28, -0.12], breite: 2.0, hoehe: 1.15 } };
}
/** Reverse Crunches: der Brustkorb bleibt liegen, das Becken rollt sich vom Boden */
export function reverseCrunches() {
  const B = [0, LIEGE, 0], S = amRumpf(B, 180, RUMPF), b = (k) => 46 * smooth(0.25, 1, k);
  const pose = (k) => { const [H, w] = beckenVon(B, 180, b(k)), o = mix(82, 128, k); return figur({ huefte: H, liegt: true, rumpf: w, beuge: b(k), kopf: 0, bein: { winkel: [o, o - mix(88, 104, k), 20], x: 0.02 }, arm: flachArm(S, 0.32) }); };
  return { pose, REST: 0, ablauf: ziehen, PLATZ: 0, bewegt: () => [], geraet: boden(-0.92, 0.5), KAMERA: { az: 30, el: 12, ziel: [0, 0.38, -0.12], breite: 2.0, hoehe: 1.3 } };
}
/** Crunches am Kabel: kniend vor dem Turm, das Seil neben dem Kopf, die Huefte bleibt stehen */
export function crunchesKabel() {
  // Der Turm steht nah: das Seil kommt steil von oben, am Hinterkopf vorbei zum Nacken
  const T = kabelturm({ ort: [0, 0.74], zu: [0, -1], hoehe: 1.98 }), K = [0, KNIE_Y, 0], a = (k) => mix(108, 116, k), H = (k) => add(K, mul(dirDeg(a(k)), L.oberschenkel)), w = (k) => mix(62, 52, k), b = (k) => mix(30, 64, k), n = (k) => mix(12, 18, k); // auch oben bleibt der Ruecken deutlich rund, so ist der Bauch die ganze Zeit angespannt
  const pose = (k) => {
    const p = figur({ huefte: H(k), rumpf: w(k), beuge: b(k), kopf: n(k), bein: { winkel: [a(k) + 180, 180, SPANN] }, arm: { ort: [0.3, 1, 0], oben: Y, finger: Z, pol: Y } }).rumpf, q = amKoerper(p);
    return figur({ huefte: H(k), rumpf: w(k), beuge: b(k), kopf: n(k), bein: { winkel: [a(k) + 180, 180, SPANN] }, arm: { griff: q.p([0.115, 1.455, 0.2]), achse: q.v([-0.15, 1, -0.5]), pol: q.v([0.9, -0.8, 0.35]) } }); // Daumen oben, das Tau laeuft von dort am Hals vorbei
  };
  return { ...mitRuhe(pose, { hueft: 25, knie: 50, heb: 60, flach: false }), ablauf: ziehen, PLATZ: 0, ...amTurm(T, nackentau(pose, T.quelle), (m) => matte(m, -0.62, 0.6, 0.36)), KAMERA: { az: -24, el: 8, ziel: [0, 0.98, 0.2], breite: 2.4, hoehe: 2.3, schwenk: 10 } };
}
/** Bauchmaschine: sitzend, die Griffe sitzen an einem Hebel, der sich um die Taille dreht */
export function bauchmaschine() {
  const H = [0, 0.6, 0], w = 98, TZ = -0.66, b = (k) => 44 * k, n = (k) => mix(2, 12, k), P = amRumpf(H, w, 0.19, 0.0);
  // Griffe neben den Schultern, am Brustkorb gemessen
  const griff = (k) => { const [hb, wb] = brustkorb(H, w, b(k)); return amRumpf(hb, wb, RUMPF + 0.075, 0.16, 0.235); }, G0 = griff(0);
  const lage = (k) => { const d = sub(griff(k), P); return Math.atan2(d[1], d[2]) * 180 / Math.PI; }, richtung = (k) => { const [, wb] = brustkorb(H, w, b(k)); return dirDeg(wb); };
  const an = (k) => { const g = lage(k) * Math.PI / 180, r = Math.hypot(G0[1] - P[1], G0[2] - P[2]); return [G0[0], P[1] + Math.sin(g) * r, P[2] + Math.cos(g) * r]; };
  const pose = (k) => figur({ huefte: H, rumpf: w, beuge: b(k), kopf: n(k), bein: { knoechel: [0.15, 0.075 + 0.05, 0.4], vorn: [0.12, 1, 0.4], spitze: [0.12, 0, 1] }, arm: { griff: an(k), achse: richtung(k), pol: add([0.5, 0, 0], mul(richtung(k), -1)) } });
  const SX = 0.33;
  return {
    pose, REST: 0, ablauf: ziehen, PLATZ: 0, LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 }, bewegt: (k) => [dreh(P, X, lage(0) - lage(k)), schiebe([0, 0.3 * k, 0])],
    geraet: () => {
      const m = new Mesh(), hebel = new Mesh(), stapel = new Mesh(), y = H[1] - polster(), d = dirDeg(w);
      m.box([0, y - 0.037, 0.12], [0.2, 0.037, 0.2], 0.028, [X, Y, Z], 2); m.box([0, y - 0.08, 0.12], [0.15, 0.008, 0.17], 0.004, [X, Y, Z], 0);
      const l = amRumpf(H, w, 0.12, -polster() - 0.057); m.box(l, [0.17, 0.13, 0.037], 0.028, [X, d, dirDeg(w - 90)], 2); m.beam([0, 0.05, -0.3], amRumpf(H, w, 0.12, -0.2), 0.028, 0);
      m.beam([0, 0.05, 0.08], [0, y - 0.085, 0.1], 0.032, 0); m.beam([0, 0.05, TZ], [0, 0.05, 0.46], 0.03, 0);
      for (const z of [0.46, TZ]) { m.box([0, 0.036, z], [0.27, 0.026, 0.034], 0.012, [X, Y, Z], 0); for (const s of [1, -1]) m.box([0.24 * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
      m.box([0, 0.038, 0.46], [0.3, 0.012, 0.12], 0.008, [X, Y, Z], 3);
      m.beam([-SX, y - 0.1, 0.02], [SX, y - 0.1, 0.02], 0.022, 0); blockturm(m, stapel, TZ);
      const bei = (p, x) => [x, p[1], p[2]], e = add(G0, mul(d, -0.09)), f = add(G0, mul(d, 0.09)), h = add(P, mul(sub(f, P), 1.0));
      for (const s of [1, -1]) {
        m.beam([SX * s, y - 0.1, 0.02], bei(P, SX * s), 0.022, 0);
        hebel.lathe(bei(P, (SX + 0.035) * s), X, [[-0.024, 0], [-0.024, 0.055], [0.024, 0.055], [0.024, 0]], 0);
        const o = add(bei(P, 0), mul(d, 0.52)); hebel.beam(bei(P, (SX + 0.035) * s), bei(o, (SX + 0.035) * s), 0.02, 0); hebel.beam(bei(o, (SX + 0.035) * s), bei(h, (SX + 0.02) * s), 0.018, 0);
        hebel.cyl(bei(h, (SX + 0.03) * s), bei(f, G0[0] * s), 0.013, 1); hebel.cyl(bei(f, G0[0] * s), bei(e, G0[0] * s), 0.0185, 5);
      }
      return { fest: m.done(), teile: [hebel.done(), stapel.done()] };
    },
    KAMERA: { az: 30, el: 11, ziel: [0, 0.75, -0.04], breite: 2.0, hoehe: 1.8 },
  };
}
