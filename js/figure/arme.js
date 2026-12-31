// Arme und Griffkraft: Curls in allen Varianten, Trizepsdruecken am Kabel, Handgelenkcurls und Halten auf Zeit.
import { add, sub, mix, mul, norm, dirDeg, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { blockturm, dreh, schiebe, KOPF } from './maschine.js';
import { figur, amRumpf, aufSchenkel, RUMPF, lage, X, Y, Z } from './haltung.js';
import { ziehen, halten } from './uebung.js';
import { bank, SZ, kurzstange, klimmzugstange, scheibenpaar, STANGE, dipbarren, HOLM, HOLM_X, KNIE_Y, MATTE, SPANN } from './geraete.js';
import { mitHanteln, mitStange, mitSZ, stand, STEH } from './frei.js';
import { kabelturm, amTurm, einhand, zugtau, zugstange } from './kabelturm.js';
import { sitzpolster, quer } from './rudersitz.js';
import { baeuchlings } from './rudern.js';
import { locker } from './schulter.js';
import { mitRuhe, matteVon } from './rumpf.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 };
const OA = 0.285, UA = 0.303; // Oberarm, Unterarm bis zur Faust
/**
 * Beugen im Ellbogen. S: Schultergelenk (y, z), o: Richtung des Oberarms, u: Richtung des Unterarms (Grad), x: Abstand der Hand zur Mitte.
 * Liefert den Griff und den Pol fuer figur(): der Ellbogen bleibt genau dort, wohin der Oberarm zeigt
 */
export function beuge(S, o, u, x, xe = J.schulter[0] + 0.02) {
  const E = add([xe, S[1], S[2]], mul(dirDeg(o), OA)), griff = add([x, E[1], E[2]], mul(dirDeg(u), Math.sqrt(UA * UA - Math.min(0.04, (x - xe) ** 2))));
  return { griff, pol: add(sub(E, mul(add([J.schulter[0], S[1], S[2]], griff), 0.5)), [0.002, 0, 0]), E };
}
/** Griffrichtung: 0 = Daumen oben (neutral), 90 = Handflaeche oben, -90 = Handflaeche unten. u: Richtung des Unterarms */
export const griffachse = (w, u) => { const r = w * Math.PI / 180; return add(mul(X, Math.sin(r)), mul(dirDeg(u + 90), Math.cos(r))); };

// ---------- Curls im Stehen ----------
const H = [0, STEH, -0.03], W = 89, STAND = { huefte: H, rumpf: W, kopf: -2, bein: stand(-0.02, 0.13) };
const KAMERA = { az: 50, el: 6, ziel: [0, 0.98, 0.02], breite: 2.05, hoehe: 2.05 };
const oben = (k) => mix(-90, -82, k), unten = (k) => mix(-66, 54, k); // Oberarm und Unterarm im Stehen
const S = () => amRumpf(H, W, RUMPF);
/** stange: 'lh' = Langhantel, 'sz' = SZ-Stange, 'reverse' = SZ-Stange im Obergriff */
export function curlStange(art) {
  const lh = art === 'lh', um = art === 'reverse', x = lh ? 0.235 : SZ.aussen.x, ende = um ? -4 : 0;
  const u = (k) => unten(k) + ende * k, g = (k) => beuge(S(), oben(k), u(k), x), mitte = (k) => [0, ...g(k).griff.slice(1)];
  const n = (k) => mul(dirDeg(u(k) + 90), um ? -1 : 1), achse = (k) => (lh ? X : mul(add(X, mul(n(k), SZ.aussen.neigung)), um ? -1 : 1));
  const pose = (k) => figur({ ...STAND, arm: { griff: g(k).griff, achse: achse(k), pol: g(k).pol, fest: true } });
  const o = { ...O, pose, KAMERA };
  return lh ? mitStange({ ...o, KAMERA: { ...KAMERA, breite: 2.3 } }, mitte) : mitSZ(o, mitte, n, SZ.aussen);
}
/** Kurzhanteln im Stehen. art: curl (die Hand dreht sich nach oben), hammer, zottman (hoch im Untergriff, runter im Obergriff) */
export function curlKH(art = 'curl') {
  const zott = art === 'zottman', start = zott ? 4 : 12;
  const pose = (k) => {
    const p = k > 1 ? 2 - k : k, u = mix(-80, 54, p), b = beuge(S(), oben(p), u, J.schulter[0] + mix(zott ? 0.065 : 0.045, 0.02, p));
    // Zottman: neutral am Koerper vorbei, auf dem Weg nach oben eindrehen, oben in Ruhe umdrehen, unten wieder neutral
    const w = art === 'hammer' ? 0 : k > 1 ? mix(mix(90, -72, smooth(1, 1.42, k)), start, smooth(1.68, 2, k)) : mix(start, 90, smooth(0.05, 0.6, p));
    return figur({ ...STAND, arm: { griff: b.griff, achse: griffachse(w, u), pol: b.pol } });
  };
  const ablauf = zott ? (t) => { const s = ziehen(t); return { ...s, k: s.phase === 'ab' ? 2 - s.k : s.k }; } : ziehen;
  return mitHanteln({ ...O, ablauf, pose, KAMERA });
}

// ---------- Curls auf der Bank ----------
export function curlSchraegbank() {
  const H = [0, 0.505, 0], w = 124, S = amRumpf(H, w, RUMPF);
  const pose = (k) => { const u = mix(-84, 46, k), b = beuge(S, mix(-95, -86, k), u, J.schulter[0] + mix(0.13, 0.07, smooth(0.55, 1, k)), J.schulter[0] + 0.06); return figur({ huefte: H, rumpf: w, kopf: 8, bein: { knoechel: [0.13, 0.075, 0.44], vorn: [0.02, 1, 0.5] }, arm: { griff: b.griff, achse: griffachse(mix(4, 90, smooth(0.4, 0.85, k)), u), pol: b.pol } }); }; // neutral an den Oberschenkeln vorbei
  return mitHanteln({ ...O, pose, KAMERA: { az: 42, el: 11, ziel: [0, 0.68, -0.04], breite: 2.0, hoehe: 1.75 } }, { dazu: (m) => bank(m, { huefte: H, lehne: w, sitz: 4 }) });
}
const VORNSITZ = [0, 0.565, 0], sitzbank = (m) => m.versetzt(lage(X, Y, Z, [0, 0, -0.2]), () => bank(m, { huefte: VORNSITZ }));
export function curlKonzentration() {
  // Der Oberarm lehnt kurz ueber dem Ellbogen oben innen am Oberschenkel, die Hantel haengt innen am Schienbein vorbei
  const w = 34, S = amRumpf(VORNSITZ, w, RUMPF);
  const pose = (k) => {
    const u = mix(-66, 40, k), xe = 0.192, b = beuge(S, -106, u, xe + mix(-0.1, -0.02, k), xe);
    const o = { huefte: VORNSITZ, rumpf: w, kopf: 12, bein: { knoechel: [0.31, 0.075, 0.43], vorn: [0.38, 1, 0.5] }, arm: { griff: b.griff, achse: griffachse(mix(74, 90, k), u), pol: b.pol } };
    return figur({ ...o, armRe: aufSchenkel(figur(o), { t: 0.17, quer: 0.05, pol: [1, 0.35, -0.45] }) });
  };
  return mitHanteln({ ...O, ...mitRuhe(pose, { hueft: 60, knie: 50, spreiz: 25, flach: false, flachRe: true }), KAMERA: { az: 72, el: 12, ziel: [0, 0.56, 0.14], breite: 1.75, hoehe: 1.5 } }, { nur: 'links', dazu: sitzbank });
}
export function curlSpider() {
  const B = baeuchlings(46);
  const pose = (k) => { const u = mix(-76, 40, k), b = beuge(B.S, -90, u, J.schulter[0] + 0.02); return figur({ huefte: B.H, rumpf: B.w, kopf: -10, bein: B.bein, arm: { griff: b.griff, achse: griffachse(90, u), pol: b.pol } }); };
  return mitHanteln({ ...O, pose, KAMERA: { ...B.KAMERA, az: 34, el: 9 } }, { dazu: B.dazu });
}

// ---------- Scott-Pult ----------
const PULT = -48, SH = [0, 0.52, -0.12], SW = 72, VOR = 0.035; // Neigung des Polsters, Sitz, Neigung des Rumpfs
const pultSchulter = () => add(amRumpf(SH, SW, RUMPF), mul(dirDeg(SW - 90), VOR));
const pultPose = (g, achse) => (k) => { const b = g(k); return figur({ huefte: SH, rumpf: SW, kopf: 4, bein: { knoechel: [0.24, 0.075, 0.16], vorn: [0.6, 1, 0.7] }, arm: { griff: b.griff, achse: achse(k), pol: b.pol, fest: true, schulter: [0, 0, VOR] } }); };
/** Sitz und schraeges Armpolster, bei beiden Scottcurls gleich */
function pult(m) {
  const d = dirDeg(PULT), n = dirDeg(PULT + 90), S = pultSchulter(), at = (s, t) => add([0, S[1], S[2]], add(mul(d, s), mul(n, t)));
  sitzpolster(m, SH); quer(m, SH[2] - 0.12); quer(m, 0.52);
  m.box([0, 0.05, 0.18], [0.03, 0.03, 0.36], 0.01, [X, Y, Z], 0);
  m.box(at(0.31, -0.092), [0.27, 0.17, 0.035], 0.028, [X, d, n], 2); m.box(at(0.31, -0.133), [0.22, 0.13, 0.008], 0.004, [X, d, n], 0);
  m.beam([0, 0.06, 0.4], at(0.31, -0.14), 0.03, 0);
}
export function scottSZ() {
  const u = (k) => mix(-35, 78, k), g = (k) => beuge(pultSchulter(), PULT, u(k), SZ.aussen.x, J.schulter[0] - 0.012), n = (k) => dirDeg(u(k) + 90);
  const pose = pultPose(g, (k) => add(X, mul(n(k), SZ.aussen.neigung)));
  return mitSZ({ ...O, pose, KAMERA: { az: 40, el: 13, ziel: [0, 0.7, 0.14], breite: 1.9, hoehe: 1.7 } }, (k) => [0, ...g(k).griff.slice(1)], n, SZ.aussen, { dazu: pult });
}
/** trizeps: dieselbe Maschine andersherum, die Haende druecken die Griffe nach unten */
export function scottMaschine(trizeps = false) {
  const x = 0.17, HX = 0.33, TZ = 0.98, AB = trizeps ? 76 : -35, AUF = trizeps ? -36 : 78, u = (k) => mix(AB, AUF, k), g = (k) => beuge(pultSchulter(), PULT, u(k), x, J.schulter[0] - 0.012);
  const P = () => [0, ...g(0).E.slice(1)];
  return {
    ...O, pose: pultPose(g, () => (trizeps ? [-1, 0, 0] : X)), LOGO: { ort: [0.15, KOPF, TZ], r: 0.05 },
    bewegt: (k) => [dreh(P(), X, -(AUF - AB) * k), schiebe([0, 0.32 * k, 0])],
    geraet: () => {
      const m = new Mesh(), stapel = new Mesh(), b = new Mesh(), p = P(), q = [0, ...g(0).griff.slice(1)], an = (o, x) => [x, o[1], o[2]];
      pult(m); blockturm(m, stapel, TZ, -1); quer(m, TZ); m.box([0, 0.05, 0.75], [0.03, 0.03, 0.25], 0.01, [X, Y, Z], 0);
      for (const s of [1, -1]) {
        b.beam(an(p, HX * s), an(q, HX * s), 0.019, 0);
        b.lathe(an(p, HX * s), X, [[-0.034, 0], [-0.034, 0.045], [-0.028, 0.05], [0.028, 0.05], [0.034, 0.045], [0.034, 0]], 0);
        b.cyl(an(q, 0.08 * s), an(q, 0.26 * s), 0.0175, 5);
        m.beam(an(p, (HX - 0.045) * s), [(HX - 0.045) * s, p[1] - 0.19, p[2] + 0.02], 0.016, 0); m.beam([(HX - 0.045) * s, p[1] - 0.18, p[2] + 0.02], [0, p[1] - 0.18, p[2] + 0.02], 0.018, 0);
      }
      b.cyl(an(q, -HX), an(q, HX), 0.013, 1);
      return { fest: m.done(), teile: [b.done(), stapel.done()] };
    },
    KAMERA: { az: 32, el: 13, ziel: [0, 0.7, 0.32], breite: 2.1, hoehe: 1.8 },
  };
}

// ---------- Am Kabel ----------
const KABEL = { az: 28, el: 7, ziel: [0, 1.03, 0.4], breite: 2.4, hoehe: 2.35, schwenk: 10 };
/** art: stange oder seil, der Turm steht vorn, die Rolle unten */
export function curlKabel(art) {
  const seil = art === 'seil', T = kabelturm({ ort: [0, 0.8], zu: [0, -1], hoehe: 0.3 }), u = (k) => mix(-62, 52, k);
  const g = (k) => beuge(S(), oben(k), u(k), seil ? 0.1 : 0.18);
  const pose = (k) => figur({ ...STAND, arm: { griff: g(k).griff, achse: seil ? griffachse(4, u(k)) : X, pol: g(k).pol, fest: !seil } });
  return { ...O, pose, ...amTurm(T, seil ? zugtau(pose, T.quelle, 1, 0.24) : zugstange(kurzstange, (k) => [0, ...g(k).griff.slice(1)], T.quelle)), KAMERA: { ...KABEL, ziel: [0, 1.03, 0.3] } };
}
/** Bayesian Curl: mit dem Ruecken zum Turm, der Arm beginnt hinter dem Koerper */
export function curlBayesian() {
  const H = [0, 0.895, 0.02], w = 83, S = amRumpf(H, w, RUMPF), T = kabelturm({ ort: [0.56, -1.12], zu: [0, 1], hoehe: 0.62 });
  const pose = (k) => {
    const u = mix(-108, 46, k), b = beuge(S, mix(-118, -101, k), u, J.schulter[0] + mix(0.04, 0.065, k));
    return figur({ huefte: H, rumpf: w, kopf: -4, bein: { knoechel: [0.12, 0.148, -0.26], vorn: [0.05, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, beinRe: { knoechel: [0.13, 0.075, 0.2], vorn: [0.1, 0, 1] }, arm: { griff: b.griff, achse: griffachse(90, u), pol: b.pol }, armRe: locker(S) });
  };
  return { ...O, pose, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 18, el: 8, ziel: [0.12, 1.03, -0.36], breite: 2.4, hoehe: 2.35, schwenk: 10 } };
}
/** Trizepsdruecken: die Ellbogen bleiben am Koerper, die Haende gehen nach unten. art: stange oder seil */
export function pressdown(art) {
  const seil = art === 'seil', T = kabelturm({ ort: [0, seil ? 0.58 : 0.66], zu: [0, -1], hoehe: 1.98 }), H = [0, 0.893, -0.12], w = 77, S = amRumpf(H, w, RUMPF), u = (k) => mix(seil ? 16 : 26, -76, k); // leicht vorgelehnt, so haben die Haende vor den Oberschenkeln Platz
  const g = (k) => beuge(S, mix(-86, -92, k), u(k), seil ? mix(0.07, 0.225, smooth(0.25, 1, k)) : 0.17);
  // Am Seil zeigt der Griff oben zur Rolle, das Tau bleibt gespannt. Nach unten hin gehen die Haende auseinander und drehen sich ein
  const tau = (k) => { const q = smooth(0.15, 1, k); return norm(add(mul(norm(sub(T.quelle, g(k).griff)), 1 - q), mul(griffachse(-60, u(k)), q))); };
  const pose = (k) => figur({ huefte: H, rumpf: w, kopf: -4, bein: stand(-0.09, 0.13), arm: { griff: g(k).griff, achse: seil ? tau(k) : [-1, 0, 0], pol: g(k).pol, fest: true } });
  return { ...O, pose, ...amTurm(T, seil ? zugtau(pose, T.quelle, -1, 0.27) : zugstange(kurzstange, (k) => [0, ...g(k).griff.slice(1)], T.quelle)), KAMERA: { ...KABEL, az: -20, ziel: [0, 1.06, 0.2] } };
}

// ---------- Unterarme und Griffkraft ----------
/** Handgelenkcurls im Sitzen, die Unterarme liegen auf den Oberschenkeln. oben: Handflaechen nach oben */
export function handgelenk(untergriff) {
  const pose = (k) => figur({
    huefte: VORNSITZ, rumpf: 40, kopf: 4, bein: { knoechel: [0.17, 0.075, 0.4], vorn: [0.15, 1, 0.8] },
    arm: { gelenk: [0.185, 0.632, 0.475], achse: untergriff ? X : [-1, 0, 0], pol: [0.15, -1, -1.2], knick: untergriff ? mix(-38, 48, k) : mix(48, -38, k) },
  });
  return mitHanteln({ ...O, pose, KAMERA: { az: 40, el: 14, ziel: [0, 0.56, 0.18], breite: 1.7, hoehe: 1.45 } }, { dazu: sitzbank });
}
export function aushaengen() {
  const pose = (k) => figur({ huefte: [0, mix(1.118, 1.128, k), 0.01], rumpf: 90, kopf: -2, bein: { winkel: [-88, -92, 34], x: 0.02 }, arm: { griff: [0.3, STANGE, 0], achse: [-1, 0, 0], pol: [0.8, -1, -0.15], fest: true } });
  return { pose, REST: 0.5, ablauf: halten, PLATZ: 0, bewegt: () => [], geraet: () => { const m = new Mesh(); klimmzugstange(m); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 42, el: 7, ziel: [0, 1.2, 0.02], breite: 2.4, hoehe: 2.75 } };
}
export function pinzette() {
  const pose = (k) => figur({ ...STAND, huefte: [0, H[1] + 0.003 * k, H[2]], arm: { griff: [J.schulter[0] + 0.085, S()[1] - 0.545 + 0.006 * k, 0.005], achse: [0, 0, 1], pol: [0.35, 0, -1], form: 'zange' } });
  const o = mitHanteln({ pose, REST: 0, ablauf: halten, PLATZ: 0, KAMERA: { ...KAMERA, az: 46 } });
  return { ...o, geraet: () => ({ fest: new Mesh().done(), teile: [scheibenpaar().done(), scheibenpaar().done()] }) };
}
/** Haengen zwischen den Holmen eines Dip-Barrens: das Gesaess knapp ueber dem Boden, die Fuesse stehen vorn auf und nehmen etwas Gewicht ab */
export function barrenhang() {
  const pose = (k) => figur({ huefte: [0, mix(0.176, 0.183, k), 0.195], rumpf: 115, kopf: 16, bein: { knoechel: [0.13, 0.075, 0.64], vorn: [0.08, 1, 0.3], spitze: [0.12, 0, 1] }, arm: { griff: [HOLM_X, HOLM, 0], achse: [0, 0, -1], pol: [1, -0.3, -0.4], fest: true } });
  return { ...mitRuhe(pose, { hueft: 60, knie: 50, heb: 140, flach: false }), ablauf: halten, PLATZ: 0, bewegt: () => [], geraet: () => { const m = new Mesh(); dipbarren(m); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 28, el: 9, ziel: [0, 0.66, 0.12], breite: 2.0, hoehe: 1.75 } };
}
/** Handgelenk-Liegestuetze auf den Knien: vom Handruecken (k 0) auf die Faust (k 1) rollen. Die Daumen zeigen nach vorn, die Knoechel bleiben am Ort */
export function handgelenkStuetz() {
  const H = [0, KNIE_Y + L.oberschenkel, -0.22], A = 0.1, B = 0.021, R = 0.012, XK = 0.13; // Knoechel vor dem Handgelenk, Dicke bis zum Handruecken, Rundung der Kante
  const hand = (k) => { const g = mix(82, 0, k) * Math.PI / 180, s = Math.sin(g), c = Math.cos(g); return { s, c, x: XK + s * (A - R) - c * (B - R), y: MATTE + (A - R) * c + (B - R) * s + R }; };
  const pose = (k) => {
    const h = hand(k), Sy = h.y + mix(0.488, 0.508, k), w = Math.asin((Sy - H[1]) / RUMPF) * 180 / Math.PI, S = amRumpf(H, w, RUMPF);
    return figur({ huefte: H, rumpf: w, kopf: -4, bein: { winkel: [-90, 180, SPANN] }, arm: { gelenk: [h.x, h.y, S[2] - 0.005], achse: Z, quer: [h.s, h.c, 0], pol: [1, 0.1, -0.35], form: 'box' } });
  };
  return { ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 60, flach: false, form: 'box' }), ablauf: ziehen, PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.85, 0.72), KAMERA: { az: 30, el: 12, ziel: [0, 0.34, 0], breite: 1.75, hoehe: 1.2 } };
}
