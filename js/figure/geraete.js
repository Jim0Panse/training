// Geraete, die in vielen Uebungen vorkommen. Jedes gibt es genau einmal, damit es ueberall gleich aussieht.
// Werkstoffe: 0 Rahmen, 1 Stahl, 2 Polster, 3 Fussplatte, 4 Gewicht, 5 Gummi, 6 Nabe
import { add, mul, dirDeg } from './mathe.js';
import { J } from './koerper.js';
import { Mesh } from './formen.js';
import { X, Y, Z } from './haltung.js';

const SEITEN = [1, -1];
export const POLSTER = 0.123; // Abstand der Polsterflaeche von der Koerperachse
const fuesse = (m, x, z) => { for (const s of SEITEN) m.box([x * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); };

// ---------- Freie Gewichte ----------
/** Langhantel um den Ursprung, laengs x */
export function langhantel(m = new Mesh()) {
  m.cyl([-0.6, 0, 0], [0.6, 0, 0], 0.014, 1);
  for (const s of SEITEN) {
    const x = (v) => [v * s, 0, 0];
    m.cyl(x(0.585), x(0.605), 0.036, 1); m.cyl(x(0.6), x(0.92), 0.025, 1);
    m.plate(x(0.632), X, 0.225, 0.045, 4, 6); m.plate(x(0.678), X, 0.185, 0.038, 4, 6);
    m.cyl(x(0.7), x(0.725), 0.042, 1);
  }
  return m;
}
export const LOGO_LANGHANTEL = { ort: [0.69, -0.112, 0], r: 0.05 }; // Faultier auf den aeusseren Scheiben
/** Kurzhantel in der linken Faust, mit an(pose.griff) mitgefuehrt */
export function kurzhantel(m = new Mesh()) {
  const [x, y] = J.faust, p = (z) => [x, y, z];
  m.cyl(p(-0.075), p(0.075), 0.0155, 1);
  for (const s of SEITEN) {
    m.lathe(p(0.062 * s), mul(Z, s), [[0, 0.015], [0, 0.05], [0.006, 0.058], [0.036, 0.058], [0.041, 0.054], [0.041, 0.047], [0.046, 0.047], [0.046, 0.05], [0.07, 0.05], [0.076, 0.043], [0.076, 0]], 4);
    m.cyl(p(0.136 * s), p(0.142 * s), 0.02, 1);
  }
  return m;
}

// ---------- Baenke ----------
/** Verstellbare Bank. huefte: Hueftgelenk des Liegenden, lehne und sitz in Grad (flach: 180 und 0) */
export function bank(m, { huefte: H, lehne = 180, sitz = 0, kopf = 0.93, sitzLang = 0.32 }) {
  const back = dirDeg(lehne), front = dirDeg(lehne - 90), se = dirDeg(sitz), sn = dirDeg(sitz + 90), d = POLSTER + 0.035;
  const ab = 0.008 - d * Math.tan((180 - lehne + sitz) * Math.PI / 360); // beide Polster treffen sich in der Falte
  const pad = (a, b, von, bis, br = 0.145) => {
    const at = (s, t) => add(H, add(mul(a, s), mul(b, t))), l = (bis - von) / 2;
    m.box(at((von + bis) / 2, -d), [br, l, 0.035], 0.028, [X, a, b], 2);
    m.box(at((von + bis) / 2, -d - 0.041), [br - 0.045, l - 0.03, 0.008], 0.004, [X, a, b], 0);
    return at;
  };
  const r = pad(back, front, ab, kopf), s = pad(se, sn, ab, sitzLang);
  const vorn = [0, 0.05, 0.2], hinten = [0, 0.05, Math.max(r(kopf - 0.12, 0)[2], -0.72)];
  m.beam(vorn, hinten, 0.03, 0);
  m.beam([0, 0.05, 0.08], s(0.1, -d - 0.045), 0.03, 0);
  m.beam([0, 0.05, hinten[2] + 0.06], r(kopf - 0.24, -d - 0.045), 0.026, 0);
  for (const z of [vorn[2], hinten[2]]) { m.box([0, 0.036, z], [0.24, 0.026, 0.032], 0.012, [X, Y, Z], 0); fuesse(m, 0.21, z); }
}
/** Rollen der Negativbank: Kniekehle und Spann, an der Bank befestigt. Punkte [y, z] */
export function beinrollen(m, H, knie, spann) {
  for (const [y, z] of [knie, spann]) { m.rolle([-0.21, y, z], [0.21, y, z], 0.048, 2); m.cyl([-0.225, y, z], [0.225, y, z], 0.013, 1); }
  const fuss = [0, 0.05, 0.2];
  m.beam(fuss, [0, knie[0] - 0.03, knie[1]], 0.026, 0);
  m.beam([0, knie[0] - 0.05, knie[1] - 0.004], [0, spann[0], spann[1]], 0.02, 0);
}
/** Hantelablage hinter dem Kopf: hoehe und z der abgelegten Stange */
export function ablage(m, hoehe, z) {
  const zp = z - 0.075;
  for (const s of SEITEN) {
    const x = 0.5 * s;
    m.box([x, (hoehe + 0.1) / 2, zp], [0.028, (hoehe + 0.1) / 2, 0.028], 0.01, [X, Y, Z], 0);
    m.box([x, 0.036, zp], [0.03, 0.028, 0.24], 0.012, [X, Y, Z], 0);
    for (const q of [0.2, -0.2]) m.box([x, 0.006, zp + q], [0.045, 0.006, 0.04], 0.004, [X, Y, Z], 5);
    m.box([x, hoehe - 0.03, z], [0.02, 0.012, 0.055], 0.005, [X, Y, Z], 1); // Haken
    m.box([x, hoehe - 0.008, z + 0.047], [0.02, 0.03, 0.008], 0.004, [X, Y, Z], 1);
  }
  m.box([0, 0.3, zp], [0.5, 0.024, 0.024], 0.01, [X, Y, Z], 0);
}
/** Multipresse: Rahmen mit zwei senkrechten Fuehrungen in der Ebene z */
export function multipresse(m, z) {
  const H = 2.02, zp = z - 0.14;
  for (const s of SEITEN) {
    const x = 0.53 * s;
    m.cyl([x, 0.07, z], [x, H - 0.02, z], 0.015, 1);
    m.box([x, H / 2, zp], [0.03, H / 2, 0.03], 0.01, [X, Y, Z], 0);
    m.box([x, 0.036, z], [0.03, 0.03, 0.42], 0.012, [X, Y, Z], 0);
    m.box([x, H - 0.02, z - 0.06], [0.03, 0.03, 0.11], 0.012, [X, Y, Z], 0);
    for (const q of [0.36, -0.36]) m.box([x, 0.006, z + q], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
    for (let i = 0; i < 9; i++) m.cyl([x, 0.45 + i * 0.16, zp + 0.026], [x, 0.45 + i * 0.16, zp + 0.052], 0.011, 1); // Rasten der Sicherung
  }
  for (const y of [H - 0.02, 0.2]) m.box([0, y, zp], [0.53, 0.026, 0.026], 0.01, [X, Y, Z], 0);
}
/** Stange der Multipresse: dieselbe Langhantel, mit Laufbuchsen auf den Fuehrungen */
export function multistange() {
  const m = langhantel();
  for (const s of SEITEN) { m.cyl([0.53 * s, -0.05, 0], [0.53 * s, 0.05, 0], 0.028, 0); m.box([0.53 * s, 0, -0.045], [0.016, 0.014, 0.04], 0.005, [X, Y, Z], 1); }
  return m;
}
/** Trainingsmatte, Oberflaeche bei MATTE */
export const MATTE = 0.014;
export function matte(m, von, bis, breit = 0.34) { m.box([0, MATTE / 2, (von + bis) / 2], [breit, MATTE / 2, (bis - von) / 2], 0.006, [X, Y, Z], 2); }

// ---------- Stangen ----------
export const STANGE = 2.25, HOLM = 1.24, HOLM_X = 0.29, NEUTRAL_X = 0.28; // Hoehe der Klimmzugstange, Hoehe und Abstand der Dip-Holme
/** Klimmzugstange im Gestell, mit zwei Griffen laengs nach vorn fuer den neutralen Griff */
export function klimmzugstange(m) {
  for (const s of SEITEN) {
    const x = 0.66 * s;
    m.box([x, 1.16, -0.02], [0.03, 1.16, 0.03], 0.01, [X, Y, Z], 0);
    m.box([x, 0.036, 0], [0.032, 0.03, 0.46], 0.012, [X, Y, Z], 0);
    m.beam([x, 0.06, 0.36], [x, 0.5, 0.0], 0.018, 0);
    for (const z of [-0.4, 0.4]) m.box([x, 0.006, z], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
  }
  m.box([0, 0.036, -0.4], [0.66, 0.026, 0.026], 0.012, [X, Y, Z], 0);
  stange(m, 0.645);
}
/** Stange mit neutralen Griffen, am Gestell und an der Maschine zum Unterstuetzen gleich */
export function stange(m, halb) {
  m.cyl([-halb, STANGE, 0], [halb, STANGE, 0], 0.016, 1);
  for (const s of SEITEN) { m.cyl([NEUTRAL_X * s, STANGE, 0], [NEUTRAL_X * s, STANGE, 0.3], 0.014, 1); m.cyl([NEUTRAL_X * s, STANGE, 0.12], [NEUTRAL_X * s, STANGE, 0.3], 0.0165, 5); }
}
/** Ein Holm zum Stuetzen */
export function holm(m, s, von, bis) {
  m.cyl([HOLM_X * s, HOLM, von], [HOLM_X * s, HOLM, bis], 0.017, 1);
  m.cyl([HOLM_X * s, HOLM, -0.09], [HOLM_X * s, HOLM, 0.09], 0.0195, 5);
}
export function dipbarren(m) {
  for (const s of SEITEN) {
    const x = HOLM_X * s, a = 0.42 * s;
    holm(m, s, -0.36, 0.36);
    for (const z of [-0.34, 0.34]) { m.beam([a, 0.05, z], [x, HOLM - 0.015, z], 0.022, 0); m.box([a, 0.006, z], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5); }
    m.box([a, 0.036, 0], [0.028, 0.026, 0.42], 0.012, [X, Y, Z], 0);
  }
  m.box([0, 0.036, 0.4], [0.42, 0.026, 0.026], 0.012, [X, Y, Z], 0);
}

// ---------- Kabelzug ----------
/** Seil als Einheitszylinder, strecke(a, b) spannt es */
export function seil() { const m = new Mesh(); m.lathe([0, 0, 0], Y, [[0, 0.0045], [1, 0.0045]], 5, 10); return m; }
/** Umlenkrolle mit Halterung, Achse a */
export function rolle(m, p, a = X) { m.lathe(p, a, [[-0.012, 0], [-0.012, 0.042], [-0.004, 0.034], [0.004, 0.034], [0.012, 0.042], [0.012, 0]], 5, 28); m.cyl(add(p, mul(a, -0.022)), add(p, mul(a, 0.022)), 0.012, 1); }
/** Einhandgriff: Ursprung in der Faust, Griff laengs z, das Seil haengt bei RING in Richtung y */
export const RING = 0.135;
export function handgriff() {
  const m = new Mesh();
  m.cyl([0, 0, -0.06], [0, 0, 0.06], 0.0165, 5);
  for (const s of SEITEN) { m.cyl([0, 0, 0.056 * s], [0, 0.03, 0.058 * s], 0.0055, 1); m.cyl([0, 0.027, 0.058 * s], [0, RING - 0.01, 0.008 * s], 0.0055, 1); }
  m.cyl([0, RING - 0.022, 0], [0, RING + 0.008, 0], 0.009, 1);
  return m;
}
