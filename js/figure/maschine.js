// Bausteine fuer Maschinen, an denen man sitzt: Sitzhaltung, Gestell, Gewichtsblock und der Takt einer Wiederholung.
// Genutzt von leg-extension.js, leg-curl.js und hueftmaschine.js.
import { add, sub, mul, dirDeg, frame, frameYZ, toWorld, ik, mix, smooth, norm, cross, dot } from './mathe.js';
import { J, L, art } from './koerper.js';
import { Mesh } from './formen.js';
import { polster } from './geraete.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

// ---------- Bewegung der Geraeteteile: Matrizen (spaltenweise) ----------
export const schiebe = (o) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, o[0], o[1], o[2], 1];
/** Vektor um eine Achse drehen (Grad, rechte Hand) */
export function drehe(p, achse, grad) {
  const w = grad * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
  return add(add(mul(p, c), mul(cross(achse, p), s)), mul(achse, dot(achse, p) * (1 - c)));
}
/** Drehung um eine Achse durch den Punkt */
export function dreh(punkt, achse, grad) {
  const [a, b, c] = [X, Y, Z].map((e) => drehe(e, achse, grad)), t = sub(punkt, drehe(punkt, achse, grad));
  return [...a, 0, ...b, 0, ...c, 0, ...t, 1];
}

// ---------- Sitzhaltung ----------
/** hoehe: Hueftgelenk ueber dem Boden, lehne: Neigung der Lehne, sitz: Neigung des Sitzes (Grad), griff: linke Hand */
export function sitz(o) {
  let fuer = '', S = null; // Mann und Frau haben verschieden breite Schultern: bei einem Wechsel neu rechnen
  return new Proxy({}, { get(_, k) { if (fuer !== art) { fuer = art; S = haltung(o); } return S[k]; } });
}
function haltung({ hoehe, lehne = 106, sitz: neigung = 6, griff = [0.3, hoehe - 0.005, 0.1], griffDir = dirDeg(12) }) {
  const HIP = [0, hoehe, 0], back = dirDeg(lehne), front = dirDeg(lehne - 90), se = dirDeg(neigung), sn = dirDeg(neigung + 90);
  const rumpf = frame(X, back, front, [0, J.huefte[1], 0], HIP), hw = toWorld(rumpf, J.huefte), sw = toWorld(rumpf, J.schulter);
  const arm = ik(sw, griff, L.oberarm, L.unterarm, [0.7, -0.3, -0.8]);
  const n = (lehne - 92) * Math.PI / 180, hy = add(mul(back, Math.cos(n)), mul(front, Math.sin(n))); // Kopf fast aufrecht
  const fest = {
    rumpf, gesaess: rumpf, kopf: frameYZ(hy, front, J.kopf, toWorld(rumpf, J.hals)),
    arm: frameYZ(sub(sw, arm.mid), [0, 0.4, 1], J.schulter, sw),
    hand: frameYZ(sub(arm.mid, griff), griffDir, J.ellbogen, arm.mid),
  };
  /** Bein aus Richtungen: Oberschenkel und Unterschenkel (nach unten zeigend) mit ihrer Vorderseite, Fussspitze */
  const bein = (o, oVorn, un, uVorn, sohle = mul(un, -1), spitze = uVorn) => {
    const knie = add(hw, mul(o, L.oberschenkel)), kn = add(knie, mul(un, L.unterschenkel));
    return { ...fest, ober: frameYZ(mul(o, -1), oVorn, J.huefte, hw), unter: frameYZ(mul(un, -1), uVorn, J.knie, knie), fuss: frameYZ(sohle, spitze, J.knoechel, kn) };
  };
  return { HIP, hw, back, front, se, sn, griff, griffDir, bein, kopf: fest.kopf, knie: add(hw, mul(se, L.oberschenkel)) };
}

// ---------- Gestell ----------
export const TURM = -0.66;           // Gewichtsblock steht hinter der Lehne
const PL = 0.0275, FEST = 6;         // Abstand der Platten, so viele bleiben liegen
/** Polster von Sitz und Lehne */
export function sitzUndLehne(fest, { HIP, back, front, se, sn }, { sitzLang = 0.185, sitzMitte = 0.145 } = {}) {
  const at = (a, s, b, t) => add(HIP, add(mul(a, s), mul(b, t)));
  const s = polster() + 0.027, l = polster() + 0.04; // Mitte der Polster
  fest.box(at(se, sitzMitte, sn, -s), [0.2, sitzLang, 0.04], 0.03, [X, se, sn], 2);
  fest.box(at(se, sitzMitte, sn, -s - 0.047), [0.15, sitzLang - 0.03, 0.008], 0.004, [X, se, sn], 0);
  fest.box(at(back, 0.31, front, -l), [0.19, 0.32, 0.04], 0.03, [X, back, front], 2);
  fest.box(at(back, 0.31, front, -l - 0.048), [0.14, 0.28, 0.008], 0.004, [X, back, front], 0);
}
/** Sitz, Lehne, Griffe, Rahmen und Gewichtsblock. Liefert zwei Netze: fest und stapel (faehrt hoch) */
export function gestell(S, { sitzLang = 0.185, sitzMitte = 0.145, vorn = 0.3, stiel = -0.02, griffe = true } = {}) {
  const fest = new Mesh(), stapel = new Mesh(), { HIP, back, front, se, sn, griff, griffDir } = S;
  const at = (a, s, b, t) => add(HIP, add(mul(a, s), mul(b, t)));
  sitzUndLehne(fest, S, { sitzLang, sitzMitte });
  // Rahmen
  const unten = [0, 0.05, 0.06], lp = at(back, 0.36, front, -0.216);
  fest.beam([0, 0.05, TURM], [0, 0.05, vorn], 0.03, 0);
  fest.beam(unten, at(se, 0.08, sn, -0.175), 0.032, 0);
  fest.beam([0, 0.05, -0.36], lp, 0.028, 0);
  fest.beam([0, HIP[1] - 0.215, 0.05], [0, HIP[1] - 0.215, -0.31], 0.022, 0);
  for (const [z, b] of [[vorn, 0.27], [TURM, 0.27]]) {
    fest.box([0, 0.036, z], [b, 0.026, 0.034], 0.012, [X, Y, Z], 0);
    for (const s of [1, -1]) fest.box([(b - 0.03) * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5);
  }
  // Griffe neben dem Sitz
  if (griffe) for (const s of [1, -1]) {
    const g = [griff[0] * s, griff[1], griff[2]], a = add(g, mul(griffDir, -0.1)), b = add(g, mul(griffDir, 0.085)), c = [g[0], HIP[1] - 0.2, a[2] + stiel];
    fest.cyl(a, b, 0.0185, 5); fest.cyl(a, c, 0.014, 1); fest.cyl([0.1 * s, c[1], c[2]], add(c, [0.014 * s, 0, 0]), 0.016, 0);
  }
  blockturm(fest, stapel);
  return { fest, stapel };
}
/** Turm mit Gewichtsblock: die obere Haelfte haengt am Seil. seite 1: steht hinter dem Sitzenden, -1: vor ihm */
export function blockturm(fest, stapel, z = TURM, seite = 1) {
  for (const s of [1, -1]) {
    fest.box([0.2 * s, 0.65, z - 0.075 * seite], [0.022, 0.61, 0.022], 0.008, [X, Y, Z], 0);
    fest.cyl([0.1 * s, 0.06, z], [0.1 * s, 1.22, z], 0.009, 1);
  }
  fest.box([0, 1.24, z - 0.03 * seite], [0.222, 0.04, 0.07], 0.014, [X, Y, Z], 0);
  fest.cyl([0, KOPF + 0.36, z], [0, 1.21, z], 0.0045, 5);
  stapel.cyl([0, KOPF, z], [0, KOPF + 0.38, z], 0.0045, 5);
  block(fest, stapel, { z, stift: seite });
}
/** Gewichtsblock: die unteren Platten bleiben liegen (fest), die oberen fahren hoch. quer: lange Seite nach vorn, stift: Seite des Steckers */
export function block(fest, stapel, { x = 0, z = TURM, quer = false, stift = 1 } = {}) {
  const h = (a, b, c) => (quer ? [c, b, a] : [a, b, c]);
  const pl = (m, i) => m.box([x, 0.078 + PL * i, z], h(0.155, 0.0125, 0.058), 0.003, [X, Y, Z], 4);
  for (let i = 0; i < FEST; i++) pl(fest, i);
  for (let i = FEST; i < FEST * 2; i++) pl(stapel, i);
  stapel.box([x, KOPF, z], h(0.155, 0.05, 0.058), 0.006, [X, Y, Z], 4);
  stapel.cyl([x, KOPF + 0.048, z], [x, KOPF + 0.085, z], 0.02, 1);
  const s = (d) => add([x, 0.078 + PL * FEST, z], h(0, 0, d * stift));
  stapel.cyl(s(0.055), s(0.095), 0.008, 1);
}
export const KOPF = 0.078 + PL * (FEST * 2 - 1) + 0.0645;
/** Easteregg: das Faultier (faultier.js) seitlich auf dem Kopf des Gewichtsblocks, es faehrt mit hoch */
export const LOGO = { ort: [0.15, KOPF, TURM], r: 0.05 };

// ---------- Takt: erst anspannen (k 0 -> 1, ausatmen), kurz halten, langsam zurueck (einatmen) ----------
export const DAUER = 5;
export function takt(t) {
  t = ((t % DAUER) + DAUER) % DAUER;
  const k = t < 2.2 ? smooth(0.3, 1.75, t) : 1 - smooth(2.3, 4.75, t);
  const druck = smooth(0.05, 0.45, t) * (1 - smooth(2.1, 2.6, t)); // 1 = Gewicht heben, 0 = bremsen
  const a = mix(0.28 + 0.36 * k, 0.6 + 0.4 * k, druck);
  return { t, k, act: [a, a, a * 0.7], kurz: [k, k, k], luft: 1 - k, phase: t < 2.25 ? 'hoch' : 'ab', anteil: t / DAUER };
}
export { X, Y, Z, norm };
