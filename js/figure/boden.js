// Beweglichkeit fuer Ruecken und Huefte, meist auf der Matte: Katze-Kuh, Kobra, Drehungen, Hueftbeuger, Gesaess und Adduktoren.
import { add, sub, mul, mix, norm, smooth, dirDeg, schluessel } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { figur, amKoerper, beckenVon, rumpfLage, ballen, auflage, entlang, X, Y, Z } from './haltung.js';
import { DEHNEN, WECHSELN, kreisen, ziehen, halten } from './uebung.js';
import { matte, MATTE, LIEGE, SITZ, SITZ_KNIE, SEITE, KNIE_Y, HAND_Y, SPANN, wand, seitenwand, faszienrolle, FASZIE } from './geraete.js';
import { STEH } from './frei.js';
import { mitRuhe, OHNE, VIER, schlaefen, matteVon } from './rumpf.js';
import { anHuefte } from './schulter.js';

const N = (x, y, z) => [-x, y, z];
const fest = (bau) => ({ bewegt: () => [], geraet: () => { const m = new Mesh(); bau(m); return { fest: m.done(), teile: [] }; } });
const aufMatte = (z0, z1, breit) => ({ bewegt: () => [], geraet: matteVon(z0, z1, breit) });
/** Nullstelle einer steigenden Funktion zwischen a und b */
const loese = (f, a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
/** Ort des linken (s = 1), rechten (-1) Schultergelenks oder der Mitte (0) */
const schulter = (o, s = 1) => amKoerper(rumpfLage(o).rumpf).p([J.schulter[0] * s, J.schulter[1], J.schulter[2]]);
/** Rumpf so neigen, dass die Schulter in Hoehe y liegt */
const aufHoehe = (o, y, von = -60, bis = 90, s = 0) => ({ ...o, rumpf: loese((w) => schulter({ ...o, rumpf: w }, s)[1] - y, von, bis) });
/** Arm ueber den Ellbogen E zum Handgelenk W */
const ueber = (S, E, W, hand) => ({ ort: W, pol: sub(E, mul(add(S, W), 0.5)), ...hand });
/** Knie liegt bei K auf der Matte, der Unterschenkel flach nach hinten */
const kniet = (K, H, unter = [0, 0, -1], streck = SPANN) => ({ ober: sub(K, [J.huefte[0], H[1], H[2]]), unter, streck, vorn: [0, -0.2, 1] });
/** Hueftmitte ueber dem Knie K, der Oberschenkel um g Grad aus der Senkrechten nach vorn geneigt */
const ueberKnie = (K, g) => [0, K[1] + L.oberschenkel * Math.cos(g * Math.PI / 180), K[2] + L.oberschenkel * Math.sin(g * Math.PI / 180)];

// ---------- Ruecken ----------
/** Vierfuesslerstand: k 0 = Kuh (Ruecken gestreckt), 1 = Katze (rund) */
export function katzeKuh() {
  const V = VIER(), K = [0.095, KNIE_Y, V.H[2]];
  const pose = (k) => {
    let o = { huefte: V.H, rumpf: 0, beuge: mix(-24, 46, k), kopf: mix(-26, 34, k) };
    for (let i = 0; i < 3; i++) { o = aufHoehe(o, V.S[1]); o.huefte = [0, V.H[1], o.huefte[2] + (V.S[2] - schulter(o)[2]) * 0.6]; }
    return figur({ ...o, bein: kniet(K, o.huefte), arm: V.arm });
  };
  return { ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 60 }), ablauf: ziehen, PLATZ: 0, ...aufMatte(-0.75, 0.62), KAMERA: { az: 20, el: 12, ziel: [0, 0.34, 0], breite: 1.7, hoehe: 1.15 } };
}
/** Vom Vierfuesslerstand auf die Fersen setzen, die Arme bleiben lang */
export function kind() {
  const K = [0.17, KNIE_Y, 0.02], HZ = 0.68;
  const pose = (k) => {
    const H = ueberKnie(K, mix(0, -66, k)), o = aufHoehe({ huefte: H, beuge: mix(0, 34, k), kopf: mix(-4, 4, k) }, mix(0.505, 0.203, k)), S = schulter(o);
    return figur({ ...o, bein: { ...kniet(K, H, [mix(0, -0.16, k), 0, -1]) }, arm: { ort: [0.2, HAND_Y, HZ], oben: Y, finger: [-0.05, 0, 1], pol: [0.7, mix(0.1, -0.3, k), -0.6], blatt: true } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 50, knie: 45, heb: 130 }), PLATZ: [0, 1], ...aufMatte(-0.62, 0.9), KAMERA: { az: 22, el: 14, ziel: [0, 0.27, 0.1], breite: 1.9, hoehe: 1.1 } };
}
/** Bauchlage, die Arme druecken den Oberkoerper hoch, das Becken bleibt liegen */
export function kobra() {
  const H = [0, MATTE + 0.1, -0.1], lageVon = (k) => ({ huefte: [0, H[1] + 0.012 * k, H[2]], liegt: true, rumpf: mix(0, 13, k), beuge: -49 * k, kopf: mix(6, -10, k) });
  // Die Haende liegen so weit vorn, dass die Arme oben ganz gestreckt sind
  const O = schulter(lageVon(1)), A = [0.225, HAND_Y, O[2] + Math.sqrt(Math.max(0.0025, 0.514 ** 2 - (O[1] - HAND_Y) ** 2 - (0.225 - O[0]) ** 2))];
  const pose = (k) => {
    const o = lageVon(k);
    return figur({ ...o, bein: { winkel: [mix(183, 184.5, k), 183.5, 70], x: 0.03, xu: 0.03 }, arm: { ort: A, oben: Y, finger: [-0.05, 0, 1], pol: [0.35, 0.6, -1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 50 }), PLATZ: 0, ...aufMatte(-1.02, 0.72), KAMERA: { az: 28, el: 12, ziel: [0, 0.3, -0.12], breite: 2.2, hoehe: 1.15 } };
}
/** Der linke Arm fuehrt unter dem Koerper hindurch, bis die Schulter aufliegt */
export function nadel() {
  const V = VIER(), K = [0.095, KNIE_Y, V.H[2]];
  const pose = (k) => {
    const H = ueberKnie(K, -6 * k), o = aufHoehe({ huefte: H, beuge: 10 * k, dreh: mix(8, -58, k), wende: -14 * k, kopf: { nick: mix(-4, 4, k), neige: 25 * k, dreh: 0 } }, mix(V.S[1], 0.135, k), -60, 60, mix(0, 1, k)), S = schulter(o);
    const u = smooth(0, 1, k), W = [mix(0.2, -0.37, u), HAND_Y + 0.012 + 0.09 * Math.sin(Math.PI * u) * (1 - 0.5 * u), mix(V.arm.ort[2], S[2] - 0.09, u)];
    return figur({ ...o, einseitig: true, bein: kniet(K, H), arm: { ort: W, oben: [0.6 * Math.sin(Math.PI * u), Math.cos(Math.PI * u), 0], finger: [-Math.sin(u * Math.PI / 2), 0, Math.cos(u * Math.PI / 2)], pol: [0.3, 0.6, -0.8] }, armRe: { ort: [mix(0.205, 0.26, k), HAND_Y, V.arm.ort[2] + 0.03 * k], oben: Y, finger: [-0.05, 0, 1], pol: [1, 0.6, -0.4] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 75, einseitig: true }), PLATZ: [0, 1], ...aufMatte(-0.75, 0.72, 0.46), KAMERA: { az: 88, el: 18, ziel: [0, 0.3, 0.04], breite: 1.8, hoehe: 1.2 } };
}
/** Seitlage auf der rechten Seite: der linke Arm oeffnet sich nach hinten, der Brustkorb dreht mit */
export function buch() {
  const H = [0.02, SEITE, 0], V = [-0.06, 0, 0.02];
  const pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: 2, wende: mix(90, 95, k), dreh: 62 * k, kopf: { neige: mix(-22, -10, k), dreh: 22 * k } }, b = amKoerper(rumpfLage(o).rumpf), S = b.p(J.schulter), w = mix(-35, 172, k) * Math.PI / 180, d = norm([Math.cos(w), Math.sin(w) , 0.05 + 0.2 * Math.sin(w)]);
    const R = b.p([-J.schulter[0] - V[0], J.schulter[1], V[2]]);
    return figur({
      ...o, einseitig: true, bein: { ober: [1, -0.13, 0.05], unter: [-0.12, -0.05, -1], streck: 15 }, beinRe: { ober: [-1, -0.06, 0.05], unter: [0.12, -0.02, -1], streck: 15 },
      arm: { ort: add(S, mul(d, 0.508)), oben: [Math.sin(w), -Math.cos(w), 0].map((v) => -v), finger: d, pol: [Math.sin(w), -Math.cos(w), -0.3] }, armRe: { ort: auflage(N(...R), N(R[0] + 0.5, HAND_Y + 0.012, R[2] + 0.04)), oben: [0, -1, 0], finger: [-1, 0, 0], pol: [0, 0, -1], schulter: V },
    });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 80, einseitig: true }), PLATZ: 0, ...aufMatte(-0.62, 0.95, 0.62), KAMERA: { az: 38, el: 26, ziel: [0, 0.26, 0.1], breite: 2.1, hoehe: 1.45 } };
}
/** Ruecken ueber der Faszienrolle strecken: der Brustkorb rollt um die Auflage, das Gesaess bleibt am Boden */
export function rolle() {
  const R = [0, MATTE + FASZIE, -0.34], s = 0.37, tief = FASZIE + 0.1;
  const pose = (k) => {
    const g = mix(151, 172, k), B = sub(add(R, mul(dirDeg(g - 90), tief)), mul(dirDeg(g), s)), beuge = loese((b) => beckenVon(B, g, b)[0][1] - LIEGE + 0.012, -60, 45), [H, w] = beckenVon(B, g, beuge);
    const o = { huefte: H, rumpf: w, beuge, kopf: mix(16, 2, k) };
    return figur({ ...o, ...schlaefen(o), einseitig: false, bein: { knoechel: [0.13, MATTE + 0.075, 0.42], vorn: [0.05, 1, 0.2], spitze: [0.12, 0, 1] } });
  };
  return { ...mitRuhe(pose, { hueft: 40, knie: 40, heb: 120 }), ablauf: ziehen, PLATZ: 0, ...fest((m) => { matte(m, -0.95, 0.7); faszienrolle(m, R[2]); }), KAMERA: { az: 24, el: 11, ziel: [0, 0.3, -0.12], breite: 2.0, hoehe: 1.15 } };
}
/** Rueckenlage: beide Knie sinken nach rechts, die Schultern bleiben liegen */
export function drehLiegend() {
  const pose = (k) => {
    const w = mix(0, 74, k), o = { huefte: [0, mix(LIEGE, SEITE, k), 0], liegt: true, rumpf: 180, wende: -w, dreh: w - 4 * k, kopf: { dreh: 44 * k } }, b = amKoerper(rumpfLage(o).becken), S = schulter(o), T = schulter(o, -1);
    const arm = (P, m) => ({ ort: auflage([m * P[0], P[1], P[2]], [m * P[0] + 0.5, HAND_Y + 0.012, P[2] - 0.02]), oben: [0, -1, 0], finger: X, pol: [0, -1, -0.3] });
    return figur({ ...o, bein: { ober: b.v([-0.16 * k, 0.12, 1]), unter: b.v([-0.03 * k, -1, 0.06]), streck: 25 }, beinRe: { ober: b.re.v([0, 0.12, 1]), unter: b.re.v([0, -1, 0.06]), streck: 25 }, arm: arm(S, 1), armRe: arm(T, -1), einseitig: true });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 60, einseitig: true }), PLATZ: [0, 1], ...aufMatte(-0.95, 0.72, 0.72), KAMERA: { az: 58, el: 30, ziel: [-0.02, 0.2, -0.1], breite: 2.0, hoehe: 1.55 } };
}
/** Sitz, das linke Bein steht ueber dem rechten: Drehung nach links, der rechte Ellbogen haelt am Knie dagegen */
export function drehSitzend() {
  const H = [0, SITZ, -0.12];
  const pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: 95, wende: 6 * k, dreh: mix(4, 42, k), beuge: 6, kopf: { dreh: 26 * k }, einseitig: true };
    const bein = { knoechel: [-0.19, MATTE + 0.075, 0.24], vorn: [0.3, 1, 0], spitze: [-0.1, 0, 1] }, beinRe = { winkel: [-1.5, -2.4, 8], x: 0.02, xu: 0.02 }, S = schulter(o), T = schulter(o, -1);
    const knie = figur({ ...o, bein, beinRe, arm: { ort: X, oben: Y, finger: Z, pol: X } }).unter.o, E = add(knie, [0.1, 0.0, 0.03]), W = add(E, mul(norm([0.05, 1, 0.12]), 0.23));
    return figur({ ...o, bein, beinRe, arm: { ort: [S[0] + 0.05, HAND_Y + 0.115, S[2] - 0.09], oben: norm([0.2, 0.62, 0.75]), finger: [0.12, -0.75, -0.62], pol: [0.5, 0, -1] }, armRe: ueber(N(...T), N(...E), N(...W), { oben: N(-1, 0, 0.2), finger: N(0.05, 1, 0.1) }) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 32, knie: 40, heb: 40, einseitig: true }), ARMRUHE: false, PLATZ: [1, 0], ...aufMatte(-0.66, 0.92), KAMERA: { az: 52, el: 13, ziel: [0, 0.42, 0.06], breite: 1.7, hoehe: 1.3 } };
}
/** Stand: der linke Arm geht ueber den Kopf nach rechts */
export function seitbeuge() {
  const F = { knoechel: [0.14, 0.075, 0], vorn: [0.12, 0, 1], spitze: [0.18, 0, 1] };
  const pose = (k) => {
    const o = { huefte: [0.045 * k, STEH - 0.004 * k, 0], rumpf: 90, kipp: -9 * k, neige: -27 * k, kopf: { neige: -6 * k }, einseitig: true }, b = amKoerper(rumpfLage(o).rumpf), S = b.p(add(J.schulter, [-0.014, 0.045, 0])), d = b.v(norm([-0.26 * k + 0.05, 1, 0.03]));
    const T = schulter(o, -1);
    return figur({ ...o, bein: F, beinRe: F, arm: { ort: add(S, mul(d, 0.508)), oben: b.v([1, 0.2, 0]), finger: d, pol: b.v([1, 0, -0.2]) }, armRe: { ort: [-T[0] + mix(0.05, 0.03, k), T[1] - mix(0.49, 0.5, k), 0.03], oben: [1, 0.1, 0], finger: [0, -1, 0.05], pol: [0.4, 0, -1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 150, einseitig: true }), PLATZ: 0, ...OHNE, KAMERA: { az: 66, el: 6, ziel: [-0.05, 1.08, 0], breite: 1.9, hoehe: 2.5 } };
}

// ---------- Huefte ----------
/** Rueckenlage: beide Haende ziehen das linke Knie heran */
export function knieBrust() {
  const H = [0, LIEGE, 0];
  const pose = (k) => {
    // Die Haende halten das Schienbein die ganze Zeit. Am Anfang sind die Arme lang und die Schultern etwas vorgezogen
    const g = mix(133, 150, k), u = g - mix(134, 138, k), kn = add([J.huefte[0], H[1], H[2]], mul(dirDeg(g), L.oberschenkel)), n = dirDeg(u + 90), auf = (t) => add(add(kn, mul(dirDeg(u), t)), mul(n, 0.086));
    const l = auf(0.05), r = auf(0.105), v = [0, 0, mix(0.03, 0, k)];
    return figur({ huefte: H, liegt: true, rumpf: 180, beuge: mix(7, 3, k), kopf: mix(3, 5, k), einseitig: true, bein: { winkel: [g, u, 25] }, beinRe: { winkel: [-1.4, -1.8, 14], x: 0.02, xu: 0.02 }, arm: { ort: add(l, [0.075, 0, 0]), oben: n, finger: [-1, 0, 0.1], pol: [1, -0.4, -0.2], schulter: v }, armRe: { ort: N(...add(r, [-0.06, 0, 0])), oben: n, finger: [-1, 0, 0.1], pol: [1, -0.4, -0.2], schulter: v } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 55, knie: 50, heb: 45, einseitig: true }), PLATZ: [1, 0], ...aufMatte(-0.9, 0.95), KAMERA: { az: 28, el: 14, ziel: [0, 0.27, 0.02], breite: 2.2, hoehe: 1.2 } };
}
const kniestand = (K, g, z) => { const H = ueberKnie(K, g); return { H, bein: kniet(K, H), beinRe: { knoechel: [0.11, MATTE + 0.075, z], vorn: [0.08, 0.3, 1], spitze: [0.12, 0, 1] } }; };
/** Halber Kniestand: die Huefte schiebt nach vorn, links wird der Hueftbeuger lang */
export function hueftbeuger() {
  const K = [0.095, KNIE_Y, -0.22];
  const pose = (k) => { const s = kniestand(K, mix(4, 34, k), 0.33), a = anHuefte(s.H); return figur({ huefte: s.H, rumpf: mix(88, 93, k), kopf: 0, bein: s.bein, beinRe: s.beinRe, arm: a, einseitig: true }); };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 20, knie: 45, einseitig: true }), PLATZ: 0, ...aufMatte(-0.78, 0.62), KAMERA: { az: 24, el: 9, ziel: [0, 0.56, 0], breite: 1.7, hoehe: 1.5 } };
}
/** Hinteres Knie an der Wand, der Unterschenkel steht senkrecht daran. Der Oberkoerper richtet sich auf */
export function couch() {
  const WZ = -0.42, K = [0.095, MATTE + 0.038, WZ + 0.075];
  const pose = (k) => {
    const s = kniestand(K, mix(46, 25, k), 0.28), H = s.H, b = { ober: sub(K, [J.huefte[0], H[1], H[2]]), unter: [0, 1, -0.05], streck: 62, vorn: [0, -1, 0.4] }, o = { huefte: H, rumpf: mix(68, 91, k), kopf: mix(-14, 0, k) }, { ober, unter } = figur({ ...o, bein: b, beinRe: s.beinRe, arm: anHuefte(H) }).re;
    // Die Haende liegen flach auf dem Oberschenkel ueber dem Knie und kippen mit ihm
    const h = (x, t, quer) => ({ ort: add([x, unter.o[1], unter.o[2]], add(mul(ober.Y, t), mul(ober.Z, 0.07))), oben: ober.Z, finger: add(mul(ober.Y, -1), [quer, 0, 0]), pol: [1, mix(0.45, 0.2, k), mix(-0.3, -0.5, k)] });
    return figur({ ...o, bein: b, beinRe: s.beinRe, arm: h(-0.045, mix(0.13, 0.2, k), -0.4), armRe: h(0.12, mix(0.12, 0.15, k), 0), einseitig: true });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 15, knie: 50, heb: 40, einseitig: true }), PLATZ: 0, ...fest((m) => { matte(m, WZ + 0.01, 0.62); wand(m, WZ - 0.06); }), KAMERA: { az: 22, el: 9, ziel: [0, 0.62, -0.02], breite: 1.7, hoehe: 1.6 } };
}
/** Taube: das linke Schienbein liegt quer vor dem Koerper, das rechte Bein ist nach hinten gestreckt */
export function taube() {
  const H = [0, MATTE + 0.14, -0.08];
  const pose = (k) => {
    const o = aufHoehe({ huefte: H, liegt: true, beuge: mix(2, 26, k), kopf: mix(-8, 6, k) }, mix(0.525, 0.24, k), -40, 70), S = schulter(o);
    return figur({ ...o, bein: { ober: [0.42, -0.2, 0.9], unter: [-1, 0.015, 0.22], streck: 20, vorn: [0.6, 0.6, 1] }, beinRe: { ober: [0.03, -0.2, -1], unter: [0, -0.015, -1], streck: SPANN, vorn: [0, -1, 0.1] }, arm: { ort: [0.215, HAND_Y, mix(S[2] + 0.13, S[2] + 0.46, smooth(0, 0.9, k))], oben: Y, finger: [-0.05, 0, 1], pol: [1, 0.35, -0.6], blatt: true },
      armRe: { ort: [mix(0.215, 0.36, smooth(0, 0.7, k)), HAND_Y, mix(S[2] + 0.13, S[2] + 0.42, smooth(0, 0.9, k))], oben: Y, finger: [0.12 * k, 0, 1], pol: [1, 0.35, -0.6], blatt: true }, einseitig: true }); // rechts weiter aussen, am linken Fuss vorbei
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 40, knie: 40, heb: 70, einseitig: true }), PLATZ: 1, ...aufMatte(-1.02, 0.92), KAMERA: { az: 20, el: 14, ziel: [0, 0.27, -0.04], breite: 2.2, hoehe: 1.15 } };
}
/** Rueckenlage: der linke Knoechel liegt auf dem rechten Oberschenkel, die Haende ziehen diesen heran */
export function vierer() {
  const H = [0, LIEGE, 0];
  const pose = (k) => {
    const g = mix(117, 131, k), d = dirDeg(g), vorn = dirDeg(g + 90), hr = [-J.huefte[0], H[1], 0], P = (t, f) => add(add(hr, mul(d, t)), mul(vorn, f)), A = add(P(0.345, 0.105), [-0.03, 0, 0]);
    const G = P(0.215, -0.1), o = { huefte: H, liegt: true, rumpf: 180, beuge: mix(15, 8, k), kopf: 6 }, v = [0, 0, mix(0.03, 0, k)]; // Schultern vorgezogen, damit beide Haende den Oberschenkel halten
    return figur({ ...o, einseitig: true, bein: { knoechel: A, vorn: [1, 0.05, 0.05], sohle: [1, 0, 0.1], spitze: vorn }, beinRe: { winkel: [g, g - 108, 12] }, arm: { ort: add(G, [0.085, 0.01, 0]), oben: mul(vorn, -1), finger: [-1, 0, 0], pol: [1, -0.6, 0], schulter: v }, armRe: { ort: N(...add(G, [-0.085, -0.03, 0.012])), oben: mul(vorn, -1), finger: [-1, 0, 0], pol: [1, -0.6, 0], schulter: v } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 55, knie: 45, heb: 45, einseitig: true }), PLATZ: 1, ...aufMatte(-0.9, 0.66), KAMERA: { az: 74, el: 24, ziel: [0.03, 0.3, -0.1], breite: 1.7, hoehe: 1.25 } };
}
/** 90/90: das linke Bein liegt vorn, das rechte seitlich, beide Knie rechtwinklig. Der Oberkoerper neigt sich ueber das vordere Schienbein */
export function neunzig() {
  const H = [0, MATTE + 0.12, -0.14];
  // Erst liegen die Haende auf dem vorderen Schienbein und folgen dem Unterarm, dann gleiten sie davor flach auf die Matte
  const hand = (x, k) => { const w = mix(38, 0, smooth(0.1, 0.9, k)); return { ort: [x, mix(0.215, HAND_Y, smooth(0.1, 0.95, k)), mix(0.235, x > 0.2 ? 0.51 : 0.55, k)], oben: dirDeg(90 - w), finger: add([-0.08, 0, 0], dirDeg(-w)), pol: [1, 0.1, -0.5] }; };
  const pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: mix(73, 43, k), wende: 6, beuge: mix(2, 8, k), kopf: -6 }, S = schulter(o), T = schulter(o, -1);
    return figur({
      ...o, einseitig: true, bein: { ober: [0.28, -0.15, 1], unter: [-1, -0.02, 0.12], streck: 5, vorn: [0.4, 0.5, 1] }, beinRe: { ober: [1, -0.145, 0.12], unter: [0.05, -0.005, -1], streck: 20, vorn: [1, 0.3, 1] },
      arm: hand(0.24, k), armRe: hand(0.13, k),
    });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 60, einseitig: true }), PLATZ: 1, ...aufMatte(-0.72, 0.72, 0.62), KAMERA: { az: 44, el: 16, ziel: [0, 0.34, 0.04], breite: 1.8, hoehe: 1.3 } };
}
/** Die Fuesse stehen breit, beide Knie sinken abwechselnd nach links und rechts */
export function neunzigWechsel() {
  // Die Haende stuetzen immer an derselben Stelle hinter dem Koerper
  const sitz = (s) => aufHoehe({ huefte: [0, SITZ_KNIE + 0.014, -0.14], liegt: true, beuge: 12, dreh: 8 * s, wende: 5 * s, kopf: { nick: 4, dreh: 6 * s } }, 0.475, 150, 91);
  const pose = (k) => {
    const s = k - 1, w = 84 * s * Math.PI / 180, o = sitz(s), M = schulter(sitz(0));
    const bein = (m) => ({ knoechel: [0.25, MATTE + mix(0.075, 0.072, Math.abs(s)), 0.28], vorn: [m * Math.sin(w), Math.cos(w), 0.12], sohle: [m * 0.86 * Math.sin(w), mix(0.4, 1, Math.cos(w)), 0], spitze: [0.12, 0, 1] });
    const arm = { ort: [M[0] + 0.05, HAND_Y, M[2] - 0.12], oben: Y, finger: [0.75, 0, -0.65], pol: [0.6, 0, -1] };
    return figur({ ...o, bein: bein(1), beinRe: bein(-1), arm, armRe: arm, einseitig: false });
  };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 30 }), PLATZ: 0, ...aufMatte(-0.78, 0.62, 0.62), KAMERA: { az: 60, el: 16, ziel: [0, 0.34, -0.06], breite: 1.8, hoehe: 1.25 } };
}
/** Sitz mit den Fusssohlen aneinander, die Knie sinken nach aussen */
export function schmetterling() {
  const H = [0, SITZ_KNIE, -0.16], A = [0.05, MATTE + 0.047, 0.125];
  const pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: mix(84, 66, k), beuge: mix(6, 12, k), kopf: mix(0, 6, k) };
    return figur({ ...o, bein: { knoechel: A, vorn: [1, mix(0.62, 0.17, k), 0.12], sohle: [1, 0.12, 0], spitze: [0, 0.1, 1] }, arm: { ort: [0.122, 0.158, 0.088], oben: [0.55, 1, 0.5], finger: [-0.6, -0.42, 0.8], pol: [1, 0.1, -0.5] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 35 }), PLATZ: 0, ...aufMatte(-0.6, 0.6, 0.56), KAMERA: { az: 62, el: 15, ziel: [0, 0.36, -0.02], breite: 1.5, hoehe: 1.2 } };
}
/** Auf Knien und Unterarmen, die Knie weit auseinander: die Huefte schiebt nach hinten */
export function frosch() {
  const K = [0.4, KNIE_Y, -0.16], E = [0.2, MATTE + 0.055, 0.31];
  const pose = (k) => {
    const dz = mix(0.05, -0.15, k), dx = K[0] - J.huefte[0], H = [0, K[1] + Math.sqrt(L.oberschenkel ** 2 - dx * dx - dz * dz), K[2] + dz];
    let o = { huefte: H, beuge: 4, kopf: -6 }, y = 0.33;
    for (let i = 0; i < 4; i++) { o = aufHoehe(o, y, -40, 40); const S = schulter(o); y = E[1] + Math.sqrt(Math.max(0.01, 0.283 ** 2 - (S[2] - E[2]) ** 2)); }
    const S = schulter(o);
    return figur({ ...o, bein: { ober: sub(K, [J.huefte[0], H[1], H[2]]), unter: [0.12, 0, -1], streck: 52, vorn: [0.4, -0.5, 1] }, arm: ueber(S, E, [0.14, HAND_Y, E[2] + 0.222], { oben: Y, finger: [-0.2, 0, 1] }) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 60, spreiz: 35 }), PLATZ: 0, ...aufMatte(-0.72, 0.72, 0.62), KAMERA: { az: -38, el: 15, ziel: [0, 0.24, -0.02], breite: 1.8, hoehe: 1.1 } };
}
/** Rueckenlage: die Knie sinken neben den Brustkorb, die Haende halten die Fuesse aussen */
export function baby() {
  const H = [0, LIEGE, 0];
  const pose = (k) => {
    // Das Becken rollt sich ein und die Knie sinken tief, sonst reichen die Haende nicht bis zu den Fuessen
    const b = mix(10, 15, k), [B, w] = beckenVon(H, 180, b), ober = norm([mix(0.5, 0.64, k), mix(0.45, 0.29, k), mix(-0.72, -0.8, k)]), unter = norm([mix(-0.04, 0.02, k), 1, mix(-0.16, -0.2, k)]), kn = add([J.huefte[0], B[1], B[2]], mul(ober, L.oberschenkel)), o = { huefte: B, liegt: true, rumpf: w, beuge: b, kopf: 4 };
    const ort = entlang(add(schulter(o), [0, 0.03, 0]), (t) => add(add(kn, mul(unter, t)), [0.06, 0, -0.03]), 0.3, 0.12);
    return figur({ ...o, bein: { ober, unter, streck: 0, vorn: [0.1, 0.2, -1] }, arm: { ort, oben: [1, 0.1, -0.2], finger: [-0.15, 1, 0.3], pol: [1, -0.5, -0.4], schulter: [0, 0, 0.03] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 75, knie: 45, heb: 70, spreiz: 32 }), PLATZ: [1, 0], ...aufMatte(-0.95, 0.5), KAMERA: { az: 48, el: 16, ziel: [0, 0.36, -0.12], breite: 1.7, hoehe: 1.25 } };
}
/** Langer Ausfallschritt: erst sinkt der linke Ellbogen neben den Fuss, dann oeffnet sich der Arm nach oben */
export function groesste() {
  const H = [0, 0.32, -0.12], F = [0.27, MATTE + 0.075, 0.5]; // der Fuss steht aussen, sonst steckt der Oberkoerper im Knie
  const pose = (k) => {
    const re = ballen([0.1, MATTE + 0.018, H[2] - 0.8], Y, Z, 66);
    const o = aufHoehe({ huefte: H, beuge: mix(32, 20, k), dreh: mix(0, 58, k), wende: 6 * k, kopf: { nick: -4, dreh: 34 * k } }, HAND_Y + mix(0.485, 0.47, k), -30, 80, -1), S = schulter(o), T = schulter(o, -1), RH = [-0.2, HAND_Y, 0.37];
    const w = mix(-112, 84, k) * Math.PI / 180, d = norm([Math.cos(w), Math.sin(w), 0.1 * Math.sin(Math.PI * smooth(0, 0.75, k)) + 0.05]), r = mix(0.4, 0.508, smooth(0.45, 0.85, k)) - 0.15 * Math.sin(Math.PI * smooth(0, 0.8, k)); // dicht an der Brust vorbei, sonst streift der Arm das Schienbein
    return figur({ ...o, einseitig: false, bein: { knoechel: F, vorn: [0.5, 0.3, 1], spitze: [0.32, 0, 1] }, beinRe: { knoechel: re.knoechel, vorn: [0.05, -1, 0.2], fuss: re.fuss, zehen: re.zehen }, arm: { ort: add(S, mul(d, r)), oben: [Math.sin(w), -Math.cos(w), 0].map((v) => -v), finger: d, pol: [mix(0.8, 0.3, k), mix(0.2, 0, k), -1] }, armRe: { ort: N(...RH), oben: Y, finger: [-0.05, 0, 1], pol: [1, 0.1, -0.6] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 40, knie: 30, heb: 90 }), PLATZ: [0, 1, 2], ...aufMatte(-1.06, 0.72, 0.46), KAMERA: { az: 36, el: 10, ziel: [0.02, 0.5, -0.1], breite: 2.1, hoehe: 1.55 } };
}
/** Tiefe Hocke, die Ellbogen druecken die Knie nach aussen */
export function hocke() {
  const F = { knoechel: [0.21, 0.075, 0], vorn: [0.62, 0.2, 1], spitze: [0.42, 0, 1] };
  const pose = (k) => {
    const H = [0, mix(0.335, 0.295, k), -0.2], bein = { ...F, vorn: [mix(0.5, 0.75, k), 0.2, 1] }, o = { huefte: H, rumpf: mix(66, 72, k), beuge: mix(16, 10, k), kopf: -6 }, S = schulter(o);
    const kn = figur({ ...o, bein, arm: { ort: X, oben: Y, finger: Z, pol: X } }).unter.o, E = add(kn, [-0.085, 0.015, -0.05]), W = [0.024, S[1] - 0.12, S[2] + 0.27];
    return figur({ ...o, bein, arm: ueber(S, E, W, { oben: [1, 0, 0], finger: [0, 1, 0.12] }) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 50, knie: 45, heb: 45 }), PLATZ: [0, 1], ...OHNE, KAMERA: { az: 50, el: 9, ziel: [0, 0.52, -0.03], breite: 1.5, hoehe: 1.4 } };
}
/** Stand auf dem rechten Bein: das linke Knie faehrt vorn hoch, nach aussen, nach hinten und zurueck */
export function hueftkreis() {
  const H = [-0.02, STEH + 0.012, 0], bei = schluessel([
    [0, { o: [0.02, -1, 0.2], u: [0, -1, -0.42], v: [0, 0, 1], s: -14 }], [0.27, { s: 24, o: [0.02, 0.1, 1], u: [0, -1, -0.02], v: [0, 1, 0.1] }], [0.42, { o: [0.72, -0.02, 0.72], u: [0.05, -1, -0.06], v: [0, 1, 0.1] }], [0.56, { o: [0.92, -0.5, 0.16], u: [0.08, -1, -0.2], v: [0.2, 0.8, 0.4] }],
    [0.74, { o: [0.42, -0.95, -0.3], u: [0.16, -0.5, -1], v: [0.35, 0.1, 1] }], [0.88, { s: -8, o: [0.1, -1, -0.16], u: [0.02, -1, -0.55], v: [0.05, 0, 1] }], [1, { o: [0.02, -1, 0.2], u: [0, -1, -0.42], v: [0, 0, 1], s: -14 }],
  ]);
  const pose = (k) => {
    const s = bei(k), a = anHuefte([0, H[1], 0]);
    return figur({ huefte: H, rumpf: 90, kopf: 0, einseitig: true, bein: { ober: s.o, unter: s.u, vorn: s.v, streck: s.s }, beinRe: { knoechel: [0.075, 0.075, 0], vorn: [0.05, 0, 1], spitze: [0.12, 0, 1] }, arm: a, armRe: { ort: [0.56, 1.2, 0.14], oben: [-1, 0, 0], finger: [0, 1, 0.3], pol: [0.2, -1, -0.4] } });
  };
  return { ...kreisen(8), ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 45, einseitig: true }), PLATZ: [1, 0], ...fest((m) => seitenwand(m, -0.581, -0.4, 0.55)), KAMERA: { az: 48, el: 9, ziel: [0, 0.98, 0], breite: 1.9, hoehe: 2.25 } };
}
/** Hueftkreisen im Stand: die Huefte wandert im Kreis, Kopf und Fuesse bleiben ungefaehr, wo sie sind */
export function hueftkreisStand() {
  const F = { knoechel: [0.18, 0.075, 0], vorn: [0.14, 0, 1], spitze: [0.2, 0, 1] }, neig = (d) => Math.asin(d * 0.85 / 0.5) * 180 / Math.PI;
  const pose = (k) => {
    const c = 2 * Math.PI * k, x = 0.13 * Math.sin(c), z = 0.105 * Math.cos(c), o = { huefte: [x, STEH - 0.03, z], rumpf: 90 + neig(z), kipp: -neig(x), kopf: { nick: neig(z) * 0.6, neige: neig(x) * 0.6 }, einseitig: false }, q = amKoerper(rumpfLage(o).becken), a = anHuefte([0, J.huefte[1], 0]);
    const hand = (q) => ({ ort: q.p(a.ort), oben: q.v(a.oben), finger: q.v(a.finger), pol: q.v(a.pol) });
    return figur({ ...o, bein: F, beinRe: F, arm: hand(q), armRe: hand(q.re) });
  };
  return { ...kreisen(5), ...mitRuhe(pose, { heb: 40 }), PLATZ: 0, ...OHNE, KAMERA: { az: -38, el: 8, ziel: [0, 0.98, 0], breite: 1.9, hoehe: 2.1 } };
}
