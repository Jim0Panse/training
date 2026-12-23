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
/** Langhantel um den Ursprung, laengs x. leer: ohne Scheiben */
export function langhantel(m = new Mesh(), leer = false) {
  m.cyl([-0.6, 0, 0], [0.6, 0, 0], 0.014, 1);
  for (const s of SEITEN) {
    const x = (v) => [v * s, 0, 0];
    m.cyl(x(0.585), x(0.605), 0.036, 1); m.cyl(x(0.6), x(0.92), 0.025, 1);
    if (leer) continue;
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
export function multistange(leer = false) {
  const m = langhantel(new Mesh(), leer);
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
/** Breite Zugstange fuer Latzug und Rudern: laengs x, haengt bei y 0.06. Aussen ab KNICK nach unten gebogen */
const KNICK = 0.36, ENDE = 0.6, FALL = 0.1;
export const STANGE_BREIT = { x: 0.45, tiefer: FALL * (0.45 - KNICK) / (ENDE - KNICK), neigung: FALL / (ENDE - KNICK) }; // Griffstelle aussen
export function breiteStange() {
  const m = new Mesh();
  m.cyl([-KNICK, 0, 0], [KNICK, 0, 0], 0.014, 1);
  for (const s of [1, -1]) {
    const p = (x) => [x * s, -FALL * (x - KNICK) / (ENDE - KNICK), 0];
    m.cyl(p(KNICK - 0.006), p(ENDE), 0.014, 1); m.cyl(p(KNICK + 0.03), p(ENDE + 0.004), 0.0175, 5);
    m.cyl([0.13 * s, 0, 0], [0.27 * s, 0, 0], 0.0165, 5);
  }
  m.cyl([0, 0, 0], [0, 0.06, 0], 0.012, 1);
  return m;
}
/** V-Griff: zwei parallele Griffe unter einem Buegel, die Griffe liegen 0.15 unter dem Ursprung */
export function engerGriff() { // V-Griff: zwei parallele Griffe unter einem Buegel
  const m = new Mesh();
  for (const s of [1, -1]) {
    const x = 0.058 * s;
    m.cyl([x, -0.15, -0.062], [x, -0.15, 0.062], 0.0165, 5);
    for (const z of [0.062, -0.062]) m.cyl([x, -0.15, z], [0.012 * s, 0, z * 0.25], 0.007, 1);
  }
  m.box([0, 0, 0], [0.022, 0.016, 0.024], 0.006, [X, Y, Z], 1);
  m.cyl([0, 0, 0], [0, 0.06, 0], 0.012, 1);
  return m;
}
/** Kurze gerade Stange: laengs x, haengt bei y 0.06 */
export function kurzstange() {
  const m = new Mesh();
  m.cyl([-0.26, 0, 0], [0.26, 0, 0], 0.013, 1);
  for (const s of SEITEN) { m.cyl([0.1 * s, 0, 0], [0.245 * s, 0, 0], 0.0165, 5); m.cyl([0.258 * s, 0, 0], [0.268 * s, 0, 0], 0.02, 1); }
  m.cyl([0, 0, 0], [0, 0.06, 0], 0.012, 1);
  return m;
}
/** Ende des Zugseils in der linken Faust, mit an(pose.griff) mitgefuehrt. knopf: Daumenseite (1) oder Kleinfingerseite (-1) */
export function seilende(knopf) {
  const m = new Mesh(), [x, y] = J.faust, p = (z) => [x, y, z * knopf];
  m.cyl(p(-0.055), p(0.05), 0.0125, 5); m.cyl(p(0.045), p(0.082), 0.024, 5);
  return m;
}
/** Dickes Tau als Einheitszylinder */
export function tau() { const m = new Mesh(); m.lathe([0, 0, 0], Y, [[0, 0.0125], [1, 0.0125]], 5, 14); return m; }

// ---------- Weitere freie Gewichte ----------
/** Griffstellen der SZ-Stange: aussen schraeg (Daumen aussen oben) und innen (Daumen innen oben), y = Lage in der Stange */
export const SZ = { aussen: { x: 0.155, y: -0.0153, neigung: 0.461 }, innen: { x: 0.07, y: -0.018, neigung: 0.45 } };
/** SZ-Stange laengs x, der Knick liegt in der Ebene x-y */
export function szstange() {
  const m = new Mesh(), w = [[0, 0], [0.03, 0], [0.11, -0.036], [0.2, 0.0055], [0.23, 0], [0.38, 0]];
  for (const s of SEITEN) {
    for (let i = 1; i < w.length; i++) m.cyl([w[i - 1][0] * s, w[i - 1][1], 0], [(w[i][0] + 0.003) * s, w[i][1], 0], 0.0135, 1);
    const x = (v) => [v * s, 0, 0];
    m.cyl(x(0.365), x(0.385), 0.034, 1); m.cyl(x(0.38), x(0.6), 0.025, 1);
    m.plate(x(0.41), X, 0.15, 0.04, 4, 6); m.plate(x(0.449), X, 0.12, 0.032, 4, 6); m.cyl(x(0.467), x(0.49), 0.04, 1);
  }
  return m;
}
/** Landmine: die Langhantel, nur vorn beladen. Ursprung am Drehpunkt, laengs z; LANDMINE = Abstand der Griffstelle am Ende */
export const LANDMINE = 1.78;
export function landminestange() {
  const m = new Mesh(), p = (z) => [0, 0, z];
  m.cyl(p(0), p(0.32), 0.025, 1); m.cyl(p(0.315), p(0.335), 0.036, 1); m.cyl(p(0.32), p(1.52), 0.014, 1); m.cyl(p(1.505), p(1.525), 0.036, 1); m.cyl(p(1.52), p(1.84), 0.025, 1);
  m.plate(p(1.552), Z, 0.185, 0.045, 4, 6); m.plate(p(1.595), Z, 0.15, 0.036, 4, 6); m.cyl(p(1.615), p(1.64), 0.042, 1);
  return m;
}
/** Fuss der Landmine am Drehpunkt */
export function landminefuss(m, [x, y, z]) {
  m.box([x, 0.012, z], [0.17, 0.012, 0.17], 0.006, [X, Y, Z], 3);
  m.lathe([x, 0.024, z], Y, [[0, 0.05], [0.02, 0.04], [y - 0.01, 0.036], [y + 0.016, 0.02], [y + 0.016, 0]], 0);
}
/** Zwei Scheiben im Pinzettengriff, haengen an der linken Hand */
export function scheibenpaar() {
  const m = new Mesh(), [x, y] = J.faust;
  for (const s of SEITEN) m.plate([x + 0.0105 * s, y - 0.185, 0.005], X, 0.15, 0.021, 4, 6);
  return m;
}
/** Stueck Wand hinter dem Handstand, Vorderseite bei z */
export function wand(m, z, halb = 0.5, hoehe = 2.04) { m.box([0, hoehe / 2, z + 0.03], [halb, hoehe / 2, 0.03], 0.008, [X, Y, Z], 6); }

// ---------- Kasten, Stufe, Kettlebell, Trap-Bar, Gymnastikball ----------
/** Kasten zum Aufsteigen und Hinsetzen, Mitte bei z */
export function kasten(m, hoehe, z, x = 0) {
  m.box([x, hoehe / 2, z], [0.27, hoehe / 2, 0.2], 0.012, [X, Y, Z], 0);
  m.box([x, hoehe - 0.006, z], [0.25, 0.008, 0.18], 0.004, [X, Y, Z], 5);
}
/** Trittstufe zum Wadenheben: hintere Kante bei z */
export const STUFE = 0.17;
export function stufe(m, z) {
  for (const s of SEITEN) m.box([0.24 * s, 0.076, z + 0.12], [0.02, 0.076, 0.09], 0.008, [X, Y, Z], 0);
  m.box([0, STUFE - 0.018, z + 0.11], [0.29, 0.018, 0.11], 0.012, [X, Y, Z], 3);
  for (let i = 0; i < 4; i++) m.box([0, STUFE + 0.0002, z + 0.03 + i * 0.05], [0.25, 0.002, 0.006], 0.0015, [X, Y, Z], 5);
}
/** Kettlebell: Ursprung in der Mitte des Griffs, der Griff liegt laengs x, die Kugel haengt nach unten */
export const KUGEL = 0.168; // Abstand Griff - Mitte der Kugel
export function kettlebell() {
  const m = new Mesh(), prof = [], r = 0.102;
  for (let i = 0; i <= 14; i++) { const w = i / 14 * Math.PI; prof.push([-r * Math.cos(w) * 0.97, r * Math.sin(w)]); }
  prof[0][0] = prof[1][0]; // Standflaeche
  m.lathe([0, -KUGEL, 0], Y, prof, 4);
  const p = [[0.052, -0.078], [0.076, -0.04], [0.07, -0.01], [0.05, 0]]; // Buegel
  for (const s of SEITEN) for (let i = 1; i < p.length; i++) m.cyl([p[i - 1][0] * s, p[i - 1][1], 0], [p[i][0] * s, p[i][1], 0], 0.0165, 1);
  m.cyl([-0.052, 0, 0], [0.052, 0, 0], 0.0165, 1);
  return m;
}
/** Trap-Bar: sechseckiger Rahmen um den Sportler, Griffe laengs z bei x = TRAPGRIFF */
export const TRAPGRIFF = 0.3;
export function trapbar() {
  const m = new Mesh(), e = [[0.24, 0.36], [0.6, 0], [0.24, -0.36]]; // Ecken [x, z] einer Seite
  for (const s of SEITEN) {
    const p = ([x, z]) => [x * s, 0, z];
    for (let i = 1; i < 3; i++) m.cyl(p(e[i - 1]), p(e[i]), 0.016, 1);
    m.cyl(p([TRAPGRIFF, -0.3]), p([TRAPGRIFF, 0.3]), 0.014, 1); m.cyl(p([TRAPGRIFF, -0.075]), p([TRAPGRIFF, 0.075]), 0.0165, 5);
    const x = (v) => [v * s, 0, 0];
    m.cyl(x(0.585), x(0.605), 0.036, 1); m.cyl(x(0.6), x(0.92), 0.025, 1);
    m.plate(x(0.632), X, 0.225, 0.045, 4, 6); m.plate(x(0.678), X, 0.185, 0.038, 4, 6); m.cyl(x(0.7), x(0.725), 0.042, 1);
  }
  for (const z of [0.36, -0.36]) m.cyl([-0.244, 0, z], [0.244, 0, z], 0.016, 1);
  return m;
}
/** Gymnastikball um den Ursprung, mit angedeuteten Ringen */
export const BALL = 0.32;
export function gymnastikball() {
  const m = new Mesh(), prof = [], n = 72;
  for (let i = 0; i <= n; i++) { const w = i / n * Math.PI, r = BALL - (i % 9 === 0 && i && i < n ? 0.004 : 0); prof.push([-r * Math.cos(w), r * Math.sin(w)]); }
  m.lathe([0, 0, 0], X, prof, 3, 64);
  return m;
}
/** Polster um die Langhantel fuer den Hip Thrust */
export function polsterstange() { const m = langhantel(); m.rolle([-0.2, 0, 0], [0.2, 0, 0], 0.045, 2); return m; }
/** Fussschlaufe am linken Knoechel, mit an(pose.unter) mitgefuehrt. vorn: Seite des Rings */
export const SCHLAUFE = [0.094, 0.115, 0.082];
export function schlaufe() {
  const m = new Mesh();
  m.lathe([0.094, 0.115, -0.003], Y, [[-0.024, 0.043], [-0.024, 0.049], [-0.02, 0.052], [0.02, 0.052], [0.024, 0.049], [0.024, 0.043]], 5);
  m.cyl([0.094, 0.115, 0.044], [0.094, 0.115, 0.082], 0.007, 1);
  return m;
}
/** Flache Bank quer zum Sportler, Mitte bei z, Oberflaeche in Hoehe BANK. x verschiebt sie zur Seite */
export const BANK = 0.442;
export function querbank(m, z, x = 0) { m.versetzt([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, x - 0.305, 0, z, 1], () => bank(m, { huefte: [0, BANK + POLSTER, 0] })); }

// ---------- Kleingeraete zum Dehnen und fuer den Rumpf ----------
/** Bauchroller: Rad mit zwei Griffen laengs x, Mitte im Ursprung */
export const ROLLER = 0.095;
export function bauchroller() {
  const m = new Mesh();
  m.plate([0, 0, 0], X, ROLLER, 0.05, 5, 0); m.cyl([-0.19, 0, 0], [0.19, 0, 0], 0.011, 1);
  for (const s of SEITEN) { m.cyl([0.075 * s, 0, 0], [0.19 * s, 0, 0], 0.0165, 5); m.cyl([0.19 * s, 0, 0], [0.196 * s, 0, 0], 0.02, 5); }
  return m;
}
/** Faszienrolle laengs x, Mitte bei y und z */
export const FASZIE = 0.07;
export function faszienrolle(m, z, y = MATTE + FASZIE) {
  m.lathe([0, y, z], X, [[-0.2, 0], [-0.2, FASZIE - 0.006], [-0.194, FASZIE], [0.194, FASZIE], [0.2, FASZIE - 0.006], [0.2, 0]], 5, 40);
  for (const s of SEITEN) m.cyl([0.2 * s, y, z], [0.202 * s, y, z], FASZIE - 0.022, 3);
}
/** Wandstueck an der Seite des Sportlers, laengs z; die Vorderseite liegt bei x und zeigt zur Koerpermitte */
export function seitenwand(m, x, z0, z1, hoehe = 2.04) { m.box([x + 0.03 * Math.sign(x), hoehe / 2, (z0 + z1) / 2], [0.03, hoehe / 2, (z1 - z0) / 2], 0.008, [X, Y, Z], 6); }
/** Tuerrahmen quer vor dem Sportler: Oeffnung halb breit, Wandstuecke links und rechts, Vorderseite bei z */
export function tuerrahmen(m, z, halb) {
  for (const s of SEITEN) m.box([(halb + 0.17) * s, 1.02, z + 0.04], [0.17, 1.02, 0.04], 0.008, [X, Y, Z], 6);
}
/** Gummiband als Einheitszylinder zwischen zwei Haenden */
export function gummiband() { const m = new Mesh(); m.lathe([0, 0, 0], Y, [[0, 0.0085], [1, 0.0085]], 5, 14); return m; }

// ---------- Spruenge, Wuerfe, Laufen ----------
/** Markierung auf dem Boden, quer zum Sportler. Ursprung in der Mitte am Boden; bodenlinien() laesst mehrere davon vorbeiziehen */
export function bodenlinie(halb = 0.42) { const m = new Mesh(); m.box([0, 0.0025, 0], [halb, 0.0025, 0.014], 0.002, [X, Y, Z], 3); return m; }
/** Huerde quer zum Sportler, Mitte am Boden bei z = 0 */
export const HUERDE = 0.36;
export function huerde() {
  const m = new Mesh();
  m.cyl([-0.36, HUERDE, 0], [0.36, HUERDE, 0], 0.0135, 1);
  for (const s of SEITEN) { m.cyl([0.35 * s, 0.02, 0], [0.35 * s, HUERDE + 0.012, 0], 0.0135, 0); m.cyl([0.35 * s, 0.014, -0.15], [0.35 * s, 0.014, 0.15], 0.0135, 0); }
  return m;
}
/** Medizinball um den Ursprung */
export const MEDBALL = 0.125;
export function medizinball() {
  const m = new Mesh(), prof = [], n = 48;
  for (let i = 0; i <= n; i++) { const w = i / n * Math.PI, r = MEDBALL - (Math.abs(i - n / 2) < 1 ? 0.004 : 0); prof.push([-r * Math.cos(w), r * Math.sin(w)]); }
  m.lathe([0, 0, 0], X, prof, 4, 48);
  for (const s of SEITEN) m.lathe([0.088 * s, 0, 0], X, [[-0.007, 0.0885], [-0.007, 0.0945], [0.007, 0.0945], [0.007, 0.0885]], 5, 40);
  return m;
}
/** Hantelscheibe, flach auf dem Boden: Dicke SCHEIBE */
export const SCHEIBE = 0.045;
export function liegescheibe(m, x, z) { m.plate([x, SCHEIBE / 2, z], Y, 0.185, SCHEIBE, 4, 6); }
/** Laufband: die Laufflaeche liegt in Hoehe BAND laengs z, vorn um steigung Grad angehoben (Drehpunkt hinten) */
export const BAND = 0.16, BAND_LANG = 0.8;
/** Lage der Laufflaeche: Matrix fuer alles, was auf dem ebenen Band bei [x, BAND + y, z] liegt */
export function bandlage(steigung = 0) {
  const w = steigung * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), py = BAND, pz = -BAND_LANG;
  return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, py - py * c - pz * s, pz + py * s - pz * c, 1];
}
export function laufband(m, steigung = 0) {
  const M = bandlage(steigung), vorn = 0.86, yv = M[5] * BAND + M[9] * vorn + M[13], zv = M[6] * BAND + M[10] * vorn + M[14];
  m.versetzt(M, () => {
    m.box([0, BAND - 0.012, 0], [0.25, 0.012, BAND_LANG + 0.02], 0.008, [X, Y, Z], 5);
    m.box([0, BAND - 0.07, 0], [0.24, 0.04, BAND_LANG - 0.02], 0.01, [X, Y, Z], 0);
    for (const s of SEITEN) m.box([0.31 * s, BAND - 0.035, 0], [0.06, 0.045, 0.88], 0.016, [X, Y, Z], 0);
    m.cyl([-0.25, BAND - 0.03, -0.84], [0.25, BAND - 0.03, -0.84], 0.028, 1);
    m.box([0, BAND - 0.02, vorn + 0.05], [0.37, 0.075, 0.12], 0.03, [X, Y, Z], 0);
  });
  const schraeg = [X, [0, 0.944, 0.33], [0, -0.33, 0.944]];
  for (const s of SEITEN) {
    const x = 0.35 * s;
    m.beam([x, yv - 0.05, zv - 0.02], [x, yv + 0.98, zv - 0.06], 0.024, 0);
    m.cyl([x, yv + 0.82, zv - 0.05], [x, yv + 0.8, zv - 0.44], 0.018, 5);
    m.box([0.33 * s, 0.03, -0.72], [0.035, 0.03, 0.05], 0.006, [X, Y, Z], 5);
    m.box([0.33 * s, (yv - 0.08) / 2, zv - 0.06], [0.035, (yv - 0.08) / 2, 0.05], 0.006, [X, Y, Z], 5);
  }
  m.box([0, yv + 1.02, zv - 0.05], [0.375, 0.09, 0.028], 0.02, schraeg, 0);
  m.box([0, yv + 1.03, zv - 0.082], [0.2, 0.06, 0.004], 0.003, schraeg, 3);
}

// ---------- Raeder und Ausdauergeraete ----------
/** Fahrradsattel unter der Huefte h */
export function sattel(m, h) {
  const y = h[1] - 0.118, z = h[2];
  m.box([0, y, z - 0.045], [0.085, 0.028, 0.07], 0.026, [X, Y, Z], 2); m.box([0, y - 0.004, z + 0.07], [0.028, 0.024, 0.11], 0.022, [X, Y, Z], 2);
  m.box([0, y - 0.034, z], [0.035, 0.01, 0.07], 0.006, [X, Y, Z], 0);
}
export const KURBEL = 0.165, PEDAL_X = 0.128; // Laenge der Kurbel, Mitte des Pedals zur Seite
/** Beide Kurbeln, die linke steht oben. C: Tretlager */
export function kurbel(C) {
  const m = new Mesh(); m.cyl(add(C, [-0.075, 0, 0]), add(C, [0.075, 0, 0]), 0.02, 1);
  for (const s of SEITEN) { m.box(add(C, [0.068 * s, KURBEL * s / 2, 0]), [0.008, KURBEL / 2 + 0.014, 0.015], 0.006, [X, Y, Z], 1); m.cyl(add(C, [0.065 * s, KURBEL * s, 0]), add(C, [(PEDAL_X + 0.03) * s, KURBEL * s, 0]), 0.007, 1); }
  return m;
}
/** Pedal um den Ursprung, der Fuss steht auf y = 0 */
export function pedal() { const m = new Mesh(); m.box([0, -0.013, 0], [0.046, 0.013, 0.045], 0.006, [X, Y, Z], 5); return m; }
/** Runde Verkleidung ueber Schwungrad oder Kurbel */
export function gehaeuse(m, c, r, halb = 0.05) { m.lathe(c, X, [[-halb, 0], [-halb, r - 0.03], [-halb + 0.012, r - 0.008], [-halb + 0.024, r], [halb - 0.024, r], [halb - 0.012, r - 0.008], [halb, r - 0.03], [halb, 0]], 0, 56); m.lathe(c, X, [[-halb - 0.002, 0], [-halb - 0.002, r * 0.42], [halb + 0.002, r * 0.42], [halb + 0.002, 0]], 4, 40); }
/** Anzeige zum Trainierenden geneigt */
export function bildschirm(m, c, b = 0.12) {
  const y = [0, 0.94, 0.34], z = [0, -0.34, 0.94];
  m.box(c, [b, b * 0.68, 0.018], 0.014, [X, y, z], 0); m.box(add(c, mul(z, -0.019)), [b * 0.8, b * 0.48, 0.003], 0.002, [X, y, z], 3);
}
export const LAUFRAD = 0.335;
/** Laufrad mit Reifen und Speichen um den Ursprung */
export function laufrad() {
  const m = new Mesh(), r = LAUFRAD; m.lathe([0, 0, 0], X, [[-0.017, r - 0.018], [-0.012, r - 0.004], [0, r], [0.012, r - 0.004], [0.017, r - 0.018], [0.01, r - 0.034], [-0.01, r - 0.034], [-0.017, r - 0.018]], 5, 64);
  m.lathe([0, 0, 0], X, [[-0.009, r - 0.034], [0.009, r - 0.034], [0.006, r - 0.05], [-0.006, r - 0.05], [-0.009, r - 0.034]], 1, 64);
  for (let i = 0; i < 16; i++) { const w = i * Math.PI / 8, s = i % 2 ? 1 : -1; m.cyl([0.022 * s, 0, 0], [0, (r - 0.045) * Math.cos(w), (r - 0.045) * Math.sin(w)], 0.0022, 1); }
  m.cyl([-0.04, 0, 0], [0.04, 0, 0], 0.018, 1);
  return m;
}
/** Treppenstufe als Einheitsblock: y und z von 0 bis 1, wird auf ihre Groesse gestreckt */
export function stufenblock(halb) { const m = new Mesh(); m.box([0, 0.5, 0.5], [halb, 0.5, 0.5], 0.002, [X, Y, Z], 6); return m; }
/** Dunkle Kante einer Stufe */
export function stufenkante(halb) { const m = new Mesh(); m.box([0, -0.004, 0.018], [halb + 0.002, 0.0075, 0.02], 0.003, [X, Y, Z], 4); return m; }
/** Griff am Zugseil in der linken Faust, mit an(pose.griff) mitgefuehrt */
export function zuggriff() { const m = new Mesh(), [x, y] = J.faust; m.cyl([x, y, -0.065], [x, y, 0.065], 0.0165, 5); for (const s of SEITEN) m.cyl([x, y, 0.063 * s], [x, y, 0.072 * s], 0.02, 1); return m; }
/** Lage eines Hangs mit dieser Steigung: [x, y, z] vom ebenen Boden auf den Hang */
export function hanglage(steigung) { const w = steigung * Math.PI / 180, c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0.012 + HANG * Math.tan(w), 0, 1]; }
const HANG = 1.15;
/** Ansteigender Weg als Keil */
export function hang(m, steigung, halb = 0.5) {
  const tan = Math.tan(steigung * Math.PI / 180), y = (z) => 0.012 + (z + HANG) * tan, w = steigung * Math.PI / 180, o = [0, Math.cos(w), -Math.sin(w)];
  const vier = (a, b, c, d, n) => { const i = [a, b, c, d].map((p) => m.vert(p, n, 6)); m.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  const h = -HANG, v = HANG; vier([-halb, y(h), h], [-halb, y(v), v], [halb, y(v), v], [halb, y(h), h], o);
  for (const s of SEITEN) vier([halb * s, 0, h], [halb * s, y(h), h], [halb * s, y(v), v], [halb * s, 0, v], [s, 0, 0]);
  vier([-halb, 0, v], [halb, 0, v], [halb, y(v), v], [-halb, y(v), v], Z); vier([-halb, 0, h], [halb, 0, h], [halb, y(h), h], [-halb, y(h), h], [0, 0, -1]);
}
/** Gewichtsschlitten: Kufen, zwei Stangen und Scheiben. z: Ort der Stangen */
export const SCHLITTEN_X = 0.24;
export function schlitten(m, z) {
  for (const s of SEITEN) {
    m.box([SCHLITTEN_X * s, 0.03, z + 0.3], [0.035, 0.02, 0.42], 0.012, [X, Y, Z], 0); m.beam([SCHLITTEN_X * s, 0.035, z + 0.7], [SCHLITTEN_X * s, 0.13, z + 0.8], 0.02, 0);
    m.cyl([SCHLITTEN_X * s, 0.04, z], [SCHLITTEN_X * s, 1.05, z], 0.021, 1); m.beam([SCHLITTEN_X * s, 0.42, z], [SCHLITTEN_X * s, 0.06, z + 0.3], 0.013, 0);
  }
  for (const q of [0, 0.32, 0.62]) m.box([0, 0.06, z + q], [SCHLITTEN_X + 0.02, 0.018, 0.03], 0.008, [X, Y, Z], 0);
  m.box([0, 0.082, z + 0.32], [0.12, 0.008, 0.12], 0.005, [X, Y, Z], 3); m.cyl([0, 0.08, z + 0.32], [0, 0.42, z + 0.32], 0.024, 1);
  for (let i = 0; i < 3; i++) m.plate([0, 0.115 + 0.047 * i, z + 0.32], Y, 0.225, 0.045, 4, 6);
}
/** Zugseil des Schlittens als Einheitszylinder */
export const zugseil = tau;
const rund = (r) => { const m = new Mesh(); m.lathe([0, 0, 0], Y, [[-0.02, r], [1.02, r]], 5, 14); return m; };
/** Stuecke von Springseil und Schwungseil als Einheitszylinder */
export const springseil = () => rund(0.0055);
export const schwungseil = () => rund(0.019);
/** Griff des Springseils in der linken Faust, mit an(pose.griff) mitgefuehrt. Das Seil beginnt an der Daumenseite */
export function seilgriff() { const m = new Mesh(), [x, y] = J.faust; m.cyl([x, y, -0.06], [x, y, 0.1], 0.0145, 5); m.cyl([x, y, 0.098], [x, y, 0.13], 0.008, 1); return m; }
/** Bodenanker fuer die Schwungseile */
export function anker(m, [, y, z]) {
  m.box([0, 0.01, z + 0.06], [0.16, 0.01, 0.11], 0.006, [X, Y, Z], 3); m.box([0, 0.06, z + 0.09], [0.024, 0.05, 0.03], 0.01, [X, Y, Z], 0);
  m.lathe([0, y, z + 0.02], Y, [[-0.012, 0.055], [0, 0.067], [0.012, 0.055], [0, 0.043], [-0.012, 0.055]], 1, 32);
}
/** Boxsack an Ketten, Ursprung am Aufhaengepunkt; SACK = [Radius, Mitte unter dem Aufhaengepunkt, halbe Hoehe] */
export const SACK = [0.175, 1.32, 0.52];
export function boxsack() {
  const m = new Mesh(), [r, c, h] = SACK;
  m.lathe([0, -c, 0], Y, [[-h, 0], [-h, r - 0.04], [-h + 0.012, r - 0.012], [-h + 0.04, r], [h - 0.03, r], [h - 0.008, r - 0.012], [h, r - 0.03], [h, 0]], 5, 56);
  for (const y of [h - 0.14, -h + 0.16]) m.lathe([0, -c + y, 0], Y, [[-0.03, r + 0.001], [-0.028, r + 0.003], [0.028, r + 0.003], [0.03, r + 0.001]], 2, 56);
  for (let i = 0; i < 4; i++) { const w = (i + 0.5) * Math.PI / 2; m.cyl([(r - 0.03) * Math.cos(w), -c + h, (r - 0.03) * Math.sin(w)], [0, -0.5, 0], 0.005, 1); }
  m.cyl([0, -0.52, 0], [0, 0, 0], 0.007, 1); m.cyl([0, -0.53, 0], [0, -0.47, 0], 0.02, 1);
  return m;
}
/** Boxhandschuh an der linken Faust, mit an(pose.griff) mitgefuehrt */
export function handschuh() {
  const m = new Mesh(), [x, y] = J.faust;
  m.lathe([x - 0.004, y, 0], Y, [[-0.078, 0], [-0.074, 0.028], [-0.06, 0.05], [-0.035, 0.066], [0, 0.071], [0.035, 0.064], [0.06, 0.05], [0.075, 0.043], [0.15, 0.047], [0.158, 0.043], [0.158, 0.03]], 4, 36);
  m.lathe([x - 0.004, y, 0], Y, [[0.09, 0.0455], [0.092, 0.049], [0.142, 0.051], [0.144, 0.047]], 2, 36);
  m.rolle([x - 0.05, y - 0.03, 0.05], [x - 0.02, y + 0.035, 0.066], 0.026, 4);
  return m;
}
/** Schwimmleine: ein Schwimmkoerper um den Ursprung, viele hintereinander ergeben die Leine */
export function schwimmer(dunkel) { const m = new Mesh(); m.lathe([0, 0, 0], Z, [[-0.05, 0.012], [-0.05, 0.036], [-0.042, 0.044], [0.042, 0.044], [0.05, 0.036], [0.05, 0.012]], dunkel ? 4 : 6, 24); return m; }
