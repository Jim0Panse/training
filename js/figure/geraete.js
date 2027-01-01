// Geraete, die in vielen Uebungen vorkommen. Jedes gibt es genau einmal, damit es ueberall gleich aussieht.
// Werkstoffe: 0 Rahmen, 1 Stahl, 2 Polster, 3 Fussplatte, 4 Gewicht, 5 Gummi, 6 Nabe
import { add, sub, mul, dot, cross, len, norm, clamp, smooth, dirDeg } from './mathe.js';
import { J, art } from './koerper.js';
import { Mesh } from './formen.js';
import { X, Y, Z } from './haltung.js';

const SEITEN = [1, -1];
/** Abstand der Polsterflaeche von der Koerperachse, je nach Koerper. Der Ruecken sinkt etwas ein, sonst schweben Gesaess und Kopf darueber */
export const polster = () => (art === 'w' ? 0.093 : 0.102);
const fuesse = (m, x, z) => { for (const s of SEITEN) m.box([x * s, 0.006, z], [0.04, 0.006, 0.045], 0.004, [X, Y, Z], 5); };

// ---------- Freie Gewichte ----------
/** Langhantel um den Ursprung, laengs x. leer: ohne Scheiben */
export function langhantel(m = new Mesh(), leer = false) {
  m.cyl([-0.6, 0, 0], [0.6, 0, 0], 0.014, 1);
  for (const s of SEITEN) {
    const x = (v) => [v * s, 0, 0];
    m.cyl(x(0.585), x(0.605), 0.036, 1); m.cyl(x(0.6), x(0.92), 0.025, 1);
    if (leer) continue;
    m.plate(x(0.632), X, 0.225, 0.045, 4, 6); m.plate(x(0.678), X, 0.185, 0.038, 4, 6); m.aufScheibe(x(0.678), x(1), 0.185, 0.038);
    m.cyl(x(0.7), x(0.725), 0.042, 1);
  }
  return m;
}
/** Kurzhantel in der linken Faust, mit an(pose.griff) mitgefuehrt */
export function kurzhantel(m = new Mesh()) {
  const [x, y] = J.faust, p = (z) => [x, y, z];
  m.cyl(p(-0.075), p(0.075), 0.0155, 1);
  for (const s of SEITEN) {
    m.lathe(p(0.062 * s), mul(Z, s), [[0, 0.015], [0, 0.05], [0.006, 0.058], [0.036, 0.058], [0.041, 0.054], [0.041, 0.047], [0.046, 0.047], [0.046, 0.05], [0.07, 0.05], [0.076, 0.043], [0.076, 0]], 4);
    m.faultier(p(0.138 * s), mul(Z, s), 0.043);
  }
  return m;
}

// ---------- Baenke ----------
/** Verstellbare Bank. huefte: Hueftgelenk des Liegenden, lehne und sitz in Grad (flach: 180 und 0) */
export function bank(m, { huefte: H, lehne = 180, sitz = 0, kopf = 0.93, sitzLang = 0.32 }) {
  const back = dirDeg(lehne), front = dirDeg(lehne - 90), se = dirDeg(sitz), sn = dirDeg(sitz + 90), d = polster() + 0.035, ds = d - (lehne < 170 ? 0.012 : 0);
  const ab = 0.008 - d * Math.tan((180 - lehne + sitz) * Math.PI / 360); // beide Polster treffen sich in der Falte
  const pad = (a, b, von, bis, d, br = 0.145) => {
    const at = (s, t) => add(H, add(mul(a, s), mul(b, t))), l = (bis - von) / 2;
    m.box(at((von + bis) / 2, -d), [br, l, 0.035], 0.028, [X, a, b], 2);
    m.box(at((von + bis) / 2, -d - 0.041), [br - 0.045, l - 0.03, 0.008], 0.004, [X, a, b], 0);
    return at;
  };
  const r = pad(back, front, ab, kopf, d), s = pad(se, sn, ab, sitzLang, ds);
  const vorn = [0, 0.05, 0.2], hinten = [0, 0.05, Math.max(r(kopf - 0.12, 0)[2], -0.72)];
  m.beam(vorn, hinten, 0.03, 0);
  const fuss = [0, 0.05, 0.08], sitzt = s(0.1, -d - 0.045); m.beam(fuss, sitzt, 0.03, 0); for (const q of SEITEN) m.plakette(add(mul(add(fuss, sitzt), 0.5), [0.03 * q, 0.02, 0]), [q, 0, 0], 0.05);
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
    for (const q of SEITEN) m.plakette([x + 0.03 * q, 1.15, zp], [q, 0, 0], 0.055);
  }
  for (const y of [H - 0.02, 0.2]) m.box([0, y, zp], [0.53, 0.026, 0.026], 0.01, [X, Y, Z], 0);
}
/** Stange der Multipresse: dieselbe Langhantel, mit Laufbuchsen auf den Fuehrungen */
export function multistange(leer = false) {
  const m = langhantel(new Mesh(), leer);
  for (const s of SEITEN) { m.cyl([0.53 * s, -0.05, 0], [0.53 * s, 0.05, 0], 0.028, 0); m.box([0.53 * s, 0, -0.045], [0.016, 0.014, 0.04], 0.005, [X, Y, Z], 1); }
  return m;
}
/** Trainingsmatte, Oberflaeche bei MATTE. Ihr Faultier liegt in der Ecke, die der Kamera am naechsten ist; die nennt matteBlick() vor dem Bau des Geraets (Grad) */
export const MATTE = 0.014;
// So hoch liegen die Gelenke, wenn der Koerper satt auf der Matte liegt (bei der Frau mit liegt: true noch etwas tiefer, siehe figur())
/** Hueftgelenk in Ruecken- und Seitenlage und im Sitz mit langen Beinen, im Sitz mit angestellten Beinen */
export const LIEGE = MATTE + 0.1, SEITE = MATTE + 0.178, SITZ = MATTE + 0.094, SITZ_KNIE = MATTE + 0.07;
/** Kniegelenk beim Knien, Handgelenk der flachen Hand */
export const KNIE_Y = MATTE + 0.047, HAND_Y = MATTE + 0.02;
/** So weit ist der Fuss gestreckt, wenn der Spann beim Knien aufliegt (Grad) */
export const SPANN = 62;
let blick = 0.6;
export const matteBlick = (az) => { blick = az * Math.PI / 180; };
export function matte(m, von, bis, breit = 0.34) {
  m.box([0, MATTE / 2, (von + bis) / 2], [breit, MATTE / 2, (bis - von) / 2], 0.006, [X, Y, Z], 2);
  const s = Math.cos(blick) < 0 ? -1 : 1, q = Math.sin(blick) < 0 ? -1 : 1;
  m.faultier([(breit - 0.1) * s, MATTE, q > 0 ? bis - 0.1 : von + 0.1], Y, 0.085, { w: 2, oben: [-s * Math.SQRT1_2, 0, -q * Math.SQRT1_2] });
}

// ---------- Stangen ----------
export const STANGE = 2.25, HOLM = 1.24, HOLM_X = 0.29, NEUTRAL_X = 0.28; // Hoehe der Klimmzugstange, Hoehe und Abstand der Dip-Holme
/** Klimmzugstange im Gestell, mit zwei Griffen laengs fuer den neutralen Griff. seite: 1 = sie stehen nach vorn, -1 = nach hinten, zum Sportler hin */
export function klimmzugstange(m, seite = 1) {
  for (const s of SEITEN) {
    const x = 0.66 * s;
    m.box([x, 1.16, -0.02], [0.03, 1.16, 0.03], 0.01, [X, Y, Z], 0);
    m.box([x, 0.036, 0], [0.032, 0.03, 0.46], 0.012, [X, Y, Z], 0);
    m.beam([x, 0.06, 0.36], [x, 0.5, 0.0], 0.018, 0); for (const q of SEITEN) m.plakette([x + 0.03 * q, 1.5, -0.02], [q, 0, 0], 0.055);
    for (const z of [-0.4, 0.4]) m.box([x, 0.006, z], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
  }
  m.box([0, 0.036, -0.4], [0.66, 0.026, 0.026], 0.012, [X, Y, Z], 0);
  stange(m, 0.645, seite);
}
/** Stange mit neutralen Griffen, am Gestell und an der Maschine zum Unterstuetzen gleich */
export function stange(m, halb, seite = 1) {
  m.cyl([-halb, STANGE, 0], [halb, STANGE, 0], 0.016, 1);
  for (const s of SEITEN) { m.cyl([NEUTRAL_X * s, STANGE, 0], [NEUTRAL_X * s, STANGE, 0.3 * seite], 0.014, 1); m.cyl([NEUTRAL_X * s, STANGE, 0.12 * seite], [NEUTRAL_X * s, STANGE, 0.3 * seite], 0.0165, 5); }
}
/** Niedrige Stange zwischen zwei Pfosten, wie sie in Parks steht. hoehe: Mitte der Stange */
export function niedrigestange(m, hoehe, z) {
  for (const s of SEITEN) {
    const x = 0.66 * s;
    m.box([x, (hoehe + 0.05) / 2, z], [0.03, (hoehe + 0.05) / 2, 0.03], 0.01, [X, Y, Z], 0);
    m.box([x, 0.036, z], [0.032, 0.03, 0.34], 0.012, [X, Y, Z], 0); for (const q of SEITEN) m.plakette([x + 0.03 * q, hoehe * 0.6, z], [q, 0, 0], 0.05);
    for (const q of [-0.3, 0.3]) m.box([x, 0.006, z + q], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
  }
  m.cyl([-0.645, hoehe, z], [0.645, hoehe, z], 0.016, 1);
}
/** Pfosten, um den ein Widerstandsband liegt. PFOSTEN: halbe Breite */
export const PFOSTEN = 0.03;
export function bandpfosten(m, z) {
  m.box([0, 1.1, z], [PFOSTEN, 1.1, PFOSTEN], 0.008, [X, Y, Z], 0);
  m.box([0, 0.036, z], [0.36, 0.03, 0.032], 0.012, [X, Y, Z], 0); m.box([0, 0.036, z + 0.12], [0.032, 0.03, 0.3], 0.012, [X, Y, Z], 0);
  for (const q of SEITEN) { m.plakette([PFOSTEN * q, 0.55, z], [q, 0, 0], 0.055); m.plakette([0, 0.55, z + PFOSTEN * q], [0, 0, q], 0.055); }
  for (const [x, q] of [[0.32, 0], [-0.32, 0], [0, 0.38]]) m.box([x, 0.006, z + q], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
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
    for (const z of [-0.34, 0.34]) for (const q of SEITEN) { const d = norm([x - a, HOLM - 0.065, 0]), n = [d[1] * q, -d[0] * q, 0]; m.plakette(add([(a + x) / 2, HOLM / 2 + 0.1, z], add(mul(d, 0), mul(n, 0.022))), n, 0.048); }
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
    m.plate(x(0.41), X, 0.15, 0.04, 4, 6); m.plate(x(0.449), X, 0.12, 0.032, 4, 6); m.aufScheibe(x(0.449), x(1), 0.12, 0.032); m.cyl(x(0.467), x(0.49), 0.04, 1);
  }
  return m;
}
/** Landmine: die Langhantel, nur vorn beladen. leicht: nur eine kleine Scheibe. Ursprung am Drehpunkt, laengs z; LANDMINE = Abstand der Griffstelle am Ende */
export const LANDMINE = 1.78;
export function landminestange(leicht = false) {
  const m = new Mesh(), p = (z) => [0, 0, z];
  m.cyl(p(0), p(0.32), 0.025, 1); m.cyl(p(0.315), p(0.335), 0.036, 1); m.cyl(p(0.32), p(1.52), 0.014, 1); m.cyl(p(1.505), p(1.525), 0.036, 1); m.cyl(p(1.52), p(1.84), 0.025, 1);
  if (!leicht) { m.plate(p(1.552), Z, 0.185, 0.045, 4, 6); m.aufScheibe(p(1.552), mul(Z, -1), 0.185, 0.045); }
  m.plate(p(1.595), Z, 0.15, 0.036, 4, 6); m.aufScheibe(p(1.595), Z, 0.15, 0.036); if (leicht) m.aufScheibe(p(1.595), mul(Z, -1), 0.15, 0.036); m.cyl(p(1.615), p(1.64), 0.042, 1);
  return m;
}
/** Fuss der Landmine am Drehpunkt */
export function landminefuss(m, [x, y, z]) {
  m.box([x, 0.012, z], [0.17, 0.012, 0.17], 0.006, [X, Y, Z], 3); for (const s of SEITEN) { m.faultier([x + 0.11 * s, 0.024, z], Y, 0.052, { w: 3, oben: [-s, 0, 0] }); m.faultier([x, 0.024, z + 0.11 * s], Y, 0.052, { w: 3, oben: [0, 0, -s] }); }
  m.lathe([x, 0.024, z], Y, [[0, 0.05], [0.02, 0.04], [y - 0.01, 0.036], [y + 0.016, 0.02], [y + 0.016, 0]], 0);
}
/** Zwei Scheiben im Pinzettengriff, haengen an der linken Hand */
export function scheibenpaar() {
  const m = new Mesh(), [x, y] = J.faust;
  for (const s of SEITEN) m.plate([x + 0.0105 * s, y - 0.185, 0.005], X, 0.15, 0.021, 4, 6);
  for (const s of SEITEN) m.aufScheibe([x + 0.0105 * s, y - 0.185, 0.005], [s, 0, 0], 0.15, 0.021);
  return m;
}
/** Stueck Wand hinter dem Handstand, Vorderseite bei z */
export function wand(m, z, halb = 0.5, hoehe = 2.04) { m.box([0, hoehe / 2, z + 0.03], [halb, hoehe / 2, 0.03], 0.008, [X, Y, Z], 6); }

// ---------- Kasten, Stufe, Kettlebell, Trap-Bar, Gymnastikball ----------
/** Kasten zum Aufsteigen und Hinsetzen, Mitte bei z */
export function kasten(m, hoehe, z, x = 0) {
  m.box([x, hoehe / 2, z], [0.27, hoehe / 2, 0.2], 0.012, [X, Y, Z], 0);
  m.box([x, hoehe - 0.006, z], [0.25, 0.008, 0.18], 0.004, [X, Y, Z], 5);
  const r = Math.min(0.1, hoehe * 0.38); for (const s of SEITEN) { m.faultier([x + 0.27 * s, hoehe / 2, z], [s, 0, 0], r, { w: 0 }); m.faultier([x, hoehe / 2, z + 0.2 * s], [0, 0, s], r, { w: 0 }); }
}
/** Trittstufe zum Wadenheben: hintere Kante bei z */
export const STUFE = 0.17;
export function stufe(m, z) {
  for (const s of SEITEN) { m.box([0.24 * s, 0.076, z + 0.12], [0.02, 0.076, 0.09], 0.008, [X, Y, Z], 0); m.faultier([0.26 * s, 0.078, z + 0.12], [s, 0, 0], 0.062, { w: 0 }); }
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
  const M = [0, -KUGEL, 0], um = (p) => { const n = norm(sub(p, M)); return [add(M, [n[0] * r, n[1] * r * 0.97, n[2] * r]), n]; };
  for (const n of [X, Z]) for (const s of SEITEN) m.faultier(add(M, mul(n, r * s)), mul(n, s), 0.062, { um });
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
    m.plate(x(0.632), X, 0.225, 0.045, 4, 6); m.plate(x(0.678), X, 0.185, 0.038, 4, 6); m.aufScheibe(x(0.678), x(1), 0.185, 0.038); m.cyl(x(0.7), x(0.725), 0.042, 1);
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
  for (const s of SEITEN) m.faultier([BALL * s, 0, 0], [s, 0, 0], 0.11, { w: 3, um: (p) => { const n = norm(p); return [mul(n, BALL), n]; } });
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
export function querbank(m, z, x = 0) {
  m.versetzt([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, x - 0.305, 0, z, 1], () => bank(m, { huefte: [0, BANK + polster(), 0] }));
  for (const s of SEITEN) m.faultier([x + 0.5 * s, BANK, z], Y, 0.06, { w: 2, oben: [0, 0, -1] }); // auf dem Polster, beide Enden
}

// ---------- Kleingeraete zum Dehnen und fuer den Rumpf ----------
/** Bauchroller: Rad mit zwei Griffen laengs x, Mitte im Ursprung */
export const ROLLER = 0.095;
export function bauchroller() {
  const m = new Mesh();
  m.plate([0, 0, 0], X, ROLLER, 0.05, 5, 0); for (const s of SEITEN) m.faultier([0.025 * s, -0.054, 0], [s, 0, 0], 0.036, { w: 5 }); m.cyl([-0.19, 0, 0], [0.19, 0, 0], 0.011, 1);
  for (const s of SEITEN) { m.cyl([0.075 * s, 0, 0], [0.19 * s, 0, 0], 0.0165, 5); m.cyl([0.19 * s, 0, 0], [0.196 * s, 0, 0], 0.02, 5); }
  return m;
}
/** Faszienrolle laengs x, Mitte bei y und z */
export const FASZIE = 0.07;
export function faszienrolle(m, z, y = MATTE + FASZIE) {
  m.lathe([0, y, z], X, [[-0.2, 0], [-0.2, FASZIE - 0.006], [-0.194, FASZIE], [0.194, FASZIE], [0.2, FASZIE - 0.006], [0.2, 0]], 5, 40);
  for (const s of SEITEN) m.cyl([0.2 * s, y, z], [0.202 * s, y, z], FASZIE - 0.022, 3);
  for (const s of SEITEN) m.faultier([0.202 * s, y, z], [s, 0, 0], 0.046, { w: 3 });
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
  for (const s of SEITEN) { m.cyl([0.35 * s, 0.02, 0], [0.35 * s, HUERDE + 0.012, 0], 0.0135, 0); m.cyl([0.35 * s, 0.014, -0.15], [0.35 * s, 0.014, 0.15], 0.0135, 0); m.plakette([0.364 * s, HUERDE - 0.07, 0], [s, 0, 0], 0.045); }
  return m;
}
/** Medizinball um den Ursprung */
export const MEDBALL = 0.125;
export function medizinball() {
  const m = new Mesh(), prof = [], n = 48;
  for (let i = 0; i <= n; i++) { const w = i / n * Math.PI, r = MEDBALL - (Math.abs(i - n / 2) < 1 ? 0.004 : 0); prof.push([-r * Math.cos(w), r * Math.sin(w)]); }
  m.lathe([0, 0, 0], X, prof, 4, 48);
  for (const s of SEITEN) m.faultier([MEDBALL * s, 0, 0], [s, 0, 0], 0.066, { um: (p) => { const n = norm(p); return [mul(n, MEDBALL), n]; } });
  for (const s of SEITEN) m.lathe([0.088 * s, 0, 0], X, [[-0.007, 0.0885], [-0.007, 0.0945], [0.007, 0.0945], [0.007, 0.0885]], 5, 40);
  return m;
}
/** Hantelscheibe, flach auf dem Boden: Dicke SCHEIBE */
export const SCHEIBE = 0.045;
export function liegescheibe(m, x, z) { m.plate([x, SCHEIBE / 2, z], Y, 0.185, SCHEIBE, 4, 6); m.aufScheibe([x, SCHEIBE / 2, z], Y, 0.185, SCHEIBE, { oben: Z }); }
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
    for (const s of SEITEN) m.faultier([0.37 * s, BAND - 0.02, vorn + 0.05], [s, 0, 0], 0.062, { w: 0 });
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
  const y = h[1] - (art === 'w' ? 0.1 : 0.112), z = h[2];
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
export function gehaeuse(m, c, r, halb = 0.05) { m.lathe(c, X, [[-halb, 0], [-halb, r - 0.03], [-halb + 0.012, r - 0.008], [-halb + 0.024, r], [halb - 0.024, r], [halb - 0.012, r - 0.008], [halb, r - 0.03], [halb, 0]], 0, 56); m.lathe(c, X, [[-halb - 0.002, 0], [-halb - 0.002, r * 0.42], [halb + 0.002, r * 0.42], [halb + 0.002, 0]], 4, 40); if (r >= 0.13) for (const s of SEITEN) m.faultier(add(c, [(halb + 0.002) * s, 0, 0]), [s, 0, 0], r * 0.37); }
/** Anzeige zum Trainierenden geneigt */
export function bildschirm(m, c, b = 0.12) {
  const y = [0, 0.94, 0.34], z = [0, -0.34, 0.94];
  m.box(c, [b, b * 0.68, 0.018], 0.014, [X, y, z], 0); m.box(add(c, mul(z, -0.019)), [b * 0.8, b * 0.48, 0.003], 0.002, [X, y, z], 3);
}
export const LAUFRAD = 0.335;
/** Schmaler Sattel fuer das Rennrad unter der Huefte h */
export function rennsattel(m, h) {
  const y = h[1] - (art === 'w' ? 0.086 : 0.106), z = h[2], v0 = m.v.length, n = 16;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= 12; j++) { // von hinten (breit) zur Nase
    const u = i / n, w = j / 12 * 2 * Math.PI, b = 0.068 * (1 - smooth(0.12, 0.62, u)) + 0.019, e = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 6)), c = Math.cos(w), s = Math.sin(w), k = 0.0135;
    m.vert([b * e * c, y - 0.004 + 0.008 * (1 - u) ** 3 + k * e * (s > 0 ? s ** 0.6 : -(Math.abs(s) ** 0.6)) - 0.1 * (b * e * c) ** 2 / 0.1, z - 0.105 + 0.265 * u], norm([c / b * 0.03, s, (2 * u - 1) ** 5 * 0.6]), 2);
  }
  for (let i = 0, o = v0 / 7; i < n; i++) for (let j = 0; j < 12; j++) { const a = o + i * 13 + j; m.i.push(a, a + 1, a + 14, a, a + 14, a + 13); }
  for (const s of SEITEN) m.rohr([[0.022 * s, y - 0.012, z - 0.085], [0.022 * s, y - 0.032, z - 0.04], [0.022 * s, y - 0.032, z + 0.03], [0.008 * s, y - 0.01, z + 0.12]], 0.0035, 1);
}
/** Laufrad fuers Rennrad: schmaler Reifen, hohe Felge */
export function rennlaufrad() {
  const m = new Mesh(), r = LAUFRAD; m.lathe([0, 0, 0], X, [[-0.0125, r - 0.016], [-0.0105, r - 0.006], [-0.005, r - 0.001], [0, r], [0.005, r - 0.001], [0.0105, r - 0.006], [0.0125, r - 0.016], [0.01, r - 0.024], [-0.01, r - 0.024], [-0.0125, r - 0.016]], 5, 72);
  m.lathe([0, 0, 0], X, [[-0.01, r - 0.024], [0.01, r - 0.024], [0.0125, r - 0.04], [0.009, r - 0.066], [0, r - 0.074], [-0.009, r - 0.066], [-0.0125, r - 0.04], [-0.01, r - 0.024]], 0, 72);
  for (let i = 0; i < 20; i++) { const w = i * Math.PI / 10, s = i % 2 ? 1 : -1; m.cyl([0.024 * s, 0.018 * Math.cos(w + 0.6 * s), 0.018 * Math.sin(w + 0.6 * s)], [0, (r - 0.07) * Math.cos(w), (r - 0.07) * Math.sin(w)], 0.0014, 1); }
  m.cyl([-0.05, 0, 0], [0.05, 0, 0], 0.012, 1); for (const s of SEITEN) m.cyl([0.018 * s, 0, 0], [0.03 * s, 0, 0], 0.024, 0);
  return m;
}
/** Sportlicher Fahrradhelm, am Kopf im Stand gemessen: flache Schale, hinten kaum laenger als vorn, mit Lueftungsschlitzen von vorn nach hinten und Riemen */
export function fahrradhelm() {
  const m = new Mesh(), f = art === 'w' ? 0.95 : 1, M = [0, 1.736, -0.014], N = 120, K = 40, grad = 180 / Math.PI;
  const rand = (w) => { const c = Math.cos(w); return c > 0 ? 0.012 + 0.03 * c * c : 0.012 - 0.03 * smooth(0.1, 1, -c); }; // Hoehe der Unterkante ueber M: Stirn, Ohr, Nacken
  const punkt = (w, h) => {
    const c = Math.cos(w), s = Math.sin(w), lang = c < 0 ? 0.123 : 0.119, b = rand(w), H = 0.106, y = b + (H - b) * Math.sin(h * Math.PI / 2), q = Math.sqrt(Math.max(0, 1 - (Math.max(0, y) / H) ** 2.15)), heck = c < 0 ? 1 - 0.1 * smooth(0, 0.09, y) * c * c : 1;
    return [0.0975 * s * q, y, lang * c * q * heck];
  };
  const P = [];
  for (let i = 0; i <= K; i++) for (let j = 0; j < N; j++) {
    const w = j / N * 2 * Math.PI, h = i / K, p = punkt(w, h), e = 0.012, n = i === K ? [0, 1, 0] : norm(cross(sub(punkt(w, Math.min(1, h + e)), punkt(w, Math.max(0, h - e))), sub(punkt(w + e, h), punkt(w - e, h))));
    P.push([p, dot(n, p) < 0 ? mul(n, -1) : n]);
  }
  const ort = (p) => add(M, mul(p, f)), vier = (q, w) => { const i = q.map((v) => m.vert(ort(v[0]), v[1], w)); m.i.push(i[0], i[1], i[2], i[0], i[2], i[3]); };
  for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; vier([P[i * N + j], P[i * N + k], P[(i + 1) * N + k], P[(i + 1) * N + j]], 6); }
  // Lueftungsschlitze: dunkle Felder knapp ueber der Schale. Die Normalen neigen sich zur Mitte, so wirken sie wie Mulden.
  // [Winkel zur Seite, halbe Breite, von, bis] in Grad, von/bis laengs gemessen (vorn positiv)
  const schlitze = [[0, 4.2, 16, 62], [0, 4.2, -58, -6], [17, 4.6, 6, 60], [17, 4.6, -62, -14], [35, 4.8, 0, 56], [35, 4.6, -58, -20], [53, 4.4, -4, 44], [53, 4, -48, -20]];
  const schale = (a, z) => {
    const d = [Math.sin(a), Math.cos(a) * Math.cos(z), Math.cos(a) * Math.sin(z)], c2 = d[2] * d[2] / (d[0] * d[0] + d[2] * d[2] || 1);
    let u = 0.5, v = 1.3;
    for (let i = 0; i < 22; i++) { const r = (u + v) / 2, k = d[2] < 0 ? 1 - 0.1 * smooth(0, 0.09, d[1] * r * 0.106) * c2 : 1; if ((d[0] * r) ** 2 + (d[2] * r / k) ** 2 + Math.max(0, d[1] * r) ** 2.15 > 1) v = r; else u = r; }
    return [d[0] * u * 0.0975, d[1] * u * 0.106, d[2] * u * (d[2] < 0 ? 0.123 : 0.119)];
  };
  for (const [m0, hb, von, bis] of schlitze) for (const s of m0 ? SEITEN : [1]) {
    const L = 26, B = 6, F = [], at = (x, y) => schale(s * x / grad, y / grad);
    for (let i = 0; i <= L; i++) for (let j = 0; j <= B; j++) {
      const z = von + (bis - von) * (0.5 - 0.5 * Math.cos(i / L * Math.PI)), q = j / B * 2 - 1, a = m0 + q * hb * Math.sqrt(clamp(Math.min(z - von, bis - z) / 9));
      const p = at(a, z), quer = norm(sub(at(a + 1, z), at(a - 1, z))), n0 = norm(cross(quer, sub(at(a, z + 1), at(a, z - 1)))), n = dot(n0, p) < 0 ? mul(n0, -1) : n0;
      F.push([add(p, mul(n, 0.0009)), norm(add(n, mul(quer, -0.7 * q)))]);
    }
    for (let i = 0; i < L; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; vier(s > 0 ? [F[k], F[k + B + 1], F[k + B + 2], F[k + 1]] : [F[k], F[k + 1], F[k + B + 2], F[k + B + 1]], 5); }
  }
  // Unterkante und Innenschale
  const innen = (p, u) => [p[0] * (1 - 0.13 * u), p[1] + (u > 0.5 ? 0.012 : -0.004), p[2] * (1 - 0.12 * u)];
  for (let j = 0; j < N; j++) for (const [u, v] of [[0, 0.5], [0.5, 1]]) { const a = P[j][0], b = P[(j + 1) % N][0], q = [[a, u], [a, v], [b, v], [b, u]].map(([p, x]) => m.vert(ort(x ? innen(p, x) : p), u ? norm([-a[0], -0.04, -a[2]]) : [0, -1, 0], 5)); m.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  // Riemen: vor und hinter dem Ohr, unter dem Kinn zusammen
  const x = art === 'w' ? 0.92 : 1;
  for (const s of SEITEN) { const g = (l) => l.map(([a, b, c]) => [a * s * x, b + (art === 'w' ? 0.004 : 0), c]); m.rohr(g([[0.08, 1.752, 0.024], [0.0745, 1.715, 0.018], [0.071, 1.676, 0.012], [0.0645, 1.636, 0.018], [0.047, 1.611, 0.03], [0.02, 1.597, 0.04], [0, 1.593, 0.042]]), 0.0024, 5, { n: 6 }); m.rohr(g([[0.082, 1.748, -0.05], [0.0835, 1.7, -0.044], [0.0745, 1.668, -0.012], [0.0705, 1.674, 0.012]]), 0.0022, 5, { n: 6 }); }
  return m;
}
/** Lenker des Rennrads um die Klemmung c: Oberlenker, Bogen und Unterlenker mit Lenkerband, Bremsgriffe mit Hebeln. GRIFFHOERNCHEN: dort greift die linke Hand, vom Lenker aus */
export const GRIFFHOERNCHEN = { ort: [0.212, 0.016, 0.119], achse: norm([-0.03, 0.27, 1]) };
export function rennlenker(m, c) {
  const S = [[0, 0, 0], [0.07, 0, 0], [0.13, 0, 0.001], [0.172, -0.001, 0.009], [0.197, -0.003, 0.032], [0.206, -0.007, 0.062], [0.209, -0.022, 0.086], [0.211, -0.05, 0.094], [0.213, -0.083, 0.083], [0.215, -0.11, 0.057], [0.217, -0.122, 0.022], [0.218, -0.127, -0.02], [0.219, -0.13, -0.06]];
  for (const s of SEITEN) {
    const q = (p) => [c[0] + p[0] * s, c[1] + p[1], c[2] + p[2]], zug = (P, r, w) => m.rohr(weich(P.map(q)), weich(r), w, { n: 14 });
    zug(S.slice(0, 3), [[0.0158, 0.0158], [0.0152, 0.0152], [0.013, 0.013]], 0);
    zug(S.slice(1), S.slice(1).map(() => [0.0148, 0.0148]), 5); m.cyl(q([0.07, 0, 0]), q([0.076, 0, 0]), 0.0156, 1);
    m.cyl(q([0.219, -0.129, -0.056]), q([0.219, -0.1305, -0.064]), 0.0155, 1);
    // Griffkoerper: schliesst flach an den Bogen an und endet vorn in einem Hoecker
    zug([[0.207, -0.006, 0.048], [0.208, -0.004, 0.066], [0.21, 0.003, 0.09], [0.212, 0.014, 0.119], [0.211, 0.024, 0.146], [0.21, 0.036, 0.163], [0.208, 0.054, 0.172], [0.207, 0.066, 0.172], [0.207, 0.0685, 0.172]],
      [[0.013, 0.013], [0.0178, 0.0162], [0.0205, 0.0165], [0.0185, 0.0158], [0.0205, 0.0168], [0.0215, 0.0165], [0.017, 0.0145], [0.0095, 0.009], [0.001, 0.001]], 5);
    // Bremshebel vor dem Lenker, dahinter die Schaltwippe
    zug([[0.21, 0.022, 0.166], [0.211, 0.004, 0.176], [0.213, -0.03, 0.174], [0.217, -0.064, 0.159], [0.222, -0.09, 0.147], [0.225, -0.104, 0.146], [0.2255, -0.107, 0.1465]], [[0.006, 0.011], [0.0065, 0.0125], [0.005, 0.0105], [0.0045, 0.0092], [0.0042, 0.0088], [0.0035, 0.007], [0.001, 0.002]], 1);
    zug([[0.206, 0.004, 0.158], [0.206, -0.022, 0.16], [0.207, -0.05, 0.151], [0.209, -0.066, 0.143], [0.209, -0.068, 0.142]], [[0.003, 0.008], [0.0035, 0.011], [0.0035, 0.0125], [0.003, 0.009], [0.001, 0.002]], 0);
  }
  m.cyl(add(c, [-0.021, 0, 0]), add(c, [0.021, 0, 0]), 0.0215, 0);
}
/** Punkte oder Masse durch eine weiche Kurve verbinden */
function weich(P, n = 5) {
  const o = [], p = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; o.push(b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))))); }
  return [...o, p(P.length - 1)];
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
  const M = [0, 0.162, z + 0.32], um = (p) => { const n = norm([p[0] - M[0], 0, p[2] - M[2]]); return [[M[0] + n[0] * 0.225, p[1], M[2] + n[2] * 0.225], n]; };
  for (const s of SEITEN) m.faultier(add(M, [0.225 * s, 0, 0]), [s, 0, 0], 0.07, { um });
  m.aufScheibe([0, 0.209, z + 0.32], Y, 0.225, 0.045, { oben: Z });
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
  m.box([0, 0.01, z + 0.06], [0.16, 0.01, 0.11], 0.006, [X, Y, Z], 3); for (const s of SEITEN) m.plakette([0.024 * s, 0.065, z + 0.09], [s, 0, 0], 0.045); m.box([0, 0.06, z + 0.09], [0.024, 0.05, 0.03], 0.01, [X, Y, Z], 0);
  m.lathe([0, y, z + 0.02], Y, [[-0.012, 0.055], [0, 0.067], [0.012, 0.055], [0, 0.043], [-0.012, 0.055]], 1, 32);
}
/** Boxsack an Ketten, Ursprung am Aufhaengepunkt; SACK = [Radius, Mitte unter dem Aufhaengepunkt, halbe Hoehe] */
export const SACK = [0.175, 1.32, 0.52];
export function boxsack() {
  const m = new Mesh(), [r, c, h] = SACK;
  m.lathe([0, -c, 0], Y, [[-h, 0], [-h, r - 0.04], [-h + 0.012, r - 0.012], [-h + 0.04, r], [h - 0.03, r], [h - 0.008, r - 0.012], [h, r - 0.03], [h, 0]], 5, 56);
  for (const y of [h - 0.14, -h + 0.16]) m.lathe([0, -c + y, 0], Y, [[-0.03, r + 0.001], [-0.028, r + 0.003], [0.028, r + 0.003], [0.03, r + 0.001]], 2, 56);
  for (let i = 0; i < 4; i++) { const w = (i + 0.5) * Math.PI / 2; m.cyl([(r - 0.03) * Math.cos(w), -c + h, (r - 0.03) * Math.sin(w)], [0, -0.5, 0], 0.005, 1); }
  for (const d of [X, Z]) for (const s of SEITEN) m.faultier(add([0, -c + 0.1, 0], mul(d, r * s)), mul(d, s), 0.11, { w: 5, um: (p) => { const n = norm([p[0], 0, p[2]]); return [[n[0] * r, p[1], n[2] * r], n]; } });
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

// ---------- Sport ----------
// Schlaeger liegen mit der Griffmitte im Ursprung: y = Stiel, z = Schlagflaeche (inHand() in sport.js setzt sie in die Faust)
const oval = (y, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => { const w = i / n * 2 * Math.PI; return [rx * Math.sin(w), y + ry * Math.cos(w), 0]; });
function saiten(m, y, rx, ry, nx, ny, r) {
  for (let i = 1; i < nx; i++) { const x = rx * (2 * i / nx - 1), h = ry * Math.sqrt(1 - (x / rx) ** 2); m.rohr([[x, y - h, 0], [x, y + h, 0]], r, 6, { n: 5 }); }
  for (let i = 1; i < ny; i++) { const q = ry * (2 * i / ny - 1), b = rx * Math.sqrt(1 - (q / ry) ** 2); m.rohr([[-b, y + q, 0], [b, y + q, 0]], r, 6, { n: 5 }); }
}
/** Badmintonschlaeger. SCHLAG: Mitte der Schlagflaeche, SPITZE: oberer Rand */
export const FEDERBALLSCHLAEGER = { schlag: 0.46, spitze: 0.6 };
export function badmintonschlaeger() {
  const m = new Mesh();
  m.cyl([0, -0.1, 0], [0, 0.085, 0], 0.0145, 5); m.cyl([0, 0.08, 0], [0, 0.11, 0], 0.01, 1); m.rohr([[0, 0.1, 0], [0, 0.325, 0]], 0.0042, 0);
  m.rohr(oval(0.46, 0.105, 0.138), 0.0062, 4, { zu: true }); saiten(m, 0.46, 0.103, 0.136, 11, 13, 0.0011);
  return m;
}
/** Federball, der Kork zeigt nach -y */
export function federball() {
  const m = new Mesh();
  m.kugel([0, 0, 0], 0.0145, 1, 20);
  m.lathe([0, 0, 0], Y, [[0.004, 0.013], [0.07, 0.034], [0.07, 0.032], [0.004, 0.011]], 6, 24);
  for (let i = 0; i < 16; i++) { const w = i / 16 * 2 * Math.PI, e = (r, y) => [r * Math.cos(w), y, r * Math.sin(w)]; m.rohr([e(0.0135, 0.005), e(0.0345, 0.071)], 0.0014, 1, { n: 5 }); }
  return m;
}
/** Tennisschlaeger, y = Stiel, Griffmitte im Ursprung */
export const TENNISSCHLAEGER = { schlag: 0.45, spitze: 0.6 };
export function tennisschlaeger() {
  const m = new Mesh();
  m.cyl([0, -0.09, 0], [0, 0.1, 0], 0.0172, 5); m.cyl([0, -0.1, 0], [0, -0.085, 0], 0.0195, 5);
  m.rohr([[0, 0.09, 0], [0, 0.16, 0]], 0.0125, 0);
  for (const s of SEITEN) m.rohr([[0.004 * s, 0.15, 0], [0.018 * s, 0.2, 0], [0.05 * s, 0.27, 0], [0.085 * s, 0.33, 0]], 0.0095, 0);
  m.rohr(oval(0.445, 0.125, 0.162, 48), 0.0105, 4, { zu: true }); saiten(m, 0.445, 0.12, 0.157, 13, 16, 0.0013);
  return m;
}
/** Tischtennisschlaeger: der Belag liegt in der Ebene z = 0 */
export const TTSCHLAEGER = { schlag: 0.135, spitze: 0.215 };
export function tischtennisschlaeger() {
  const m = new Mesh();
  m.box([0, 0, 0], [0.0135, 0.055, 0.0105], 0.007, [X, Y, Z], 6);
  for (const s of SEITEN) m.lathe([0, 0.135, 0], [0, 0, s], [[0, 0], [0, 0.078], [0.0025, 0.0785], [0.0055, 0.0785], [0.0068, 0.077], [0.0068, 0]], s > 0 ? 4 : 5, 44);
  m.lathe([0, 0.135, 0], Z, [[-0.0026, 0.079], [0.0026, 0.079]], 6, 44); m.box([0, 0.06, 0], [0.024, 0.012, 0.0035], 0.003, [X, Y, Z], 6);
  return m;
}
/** Halber Tischtennistisch: die Grundlinie bei z, das Netz an der anderen Kante */
export const TISCH = 0.76, TISCH_LANG = 1.37;
export function tischtennistisch(m, z) {
  const c = z + TISCH_LANG / 2, hx = 0.7625;
  m.box([0, TISCH - 0.0125, c], [hx, 0.0125, TISCH_LANG / 2], 0.004, [X, Y, Z], 0);
  for (const s of SEITEN) { m.box([s * (hx - 0.011), TISCH + 0.0006, c], [0.011, 0.0008, TISCH_LANG / 2], 0.0004, [X, Y, Z], 6); m.beam([s * 0.6, 0, z + 0.2], [s * 0.6, TISCH - 0.02, z + 0.2], 0.018, 5); m.beam([s * 0.6, 0, z + TISCH_LANG - 0.1], [s * 0.6, TISCH - 0.02, z + TISCH_LANG - 0.1], 0.018, 5); m.cyl([s * (hx + 0.12), TISCH - 0.03, z + TISCH_LANG], [s * (hx + 0.12), TISCH + 0.155, z + TISCH_LANG], 0.006, 5); }
  m.box([0, TISCH + 0.0006, z + 0.011], [hx, 0.0008, 0.011], 0.0004, [X, Y, Z], 6); m.box([0, TISCH + 0.0006, c], [0.002, 0.0008, TISCH_LANG / 2], 0.0004, [X, Y, Z], 6);
  netz(m, z + TISCH_LANG, hx + 0.12, TISCH, TISCH + 0.1525, 44, 5, 0.0009, 0.006);
}
/** Netz quer zum Sportler bei z, halb breit, von y0 bis y1; band: halbe Hoehe des weissen Bandes oben */
export function netz(m, z, halb, y0, y1, nx, ny, r = 0.0022, band = 0.025) {
  for (let i = 0; i <= nx; i++) { const x = halb * (2 * i / nx - 1); m.rohr([[x, y0, z], [x, y1, z]], r, 5, { n: 4 }); }
  for (let i = 0; i <= ny; i++) { const y = y0 + (y1 - y0) * i / ny; m.rohr([[-halb, y, z], [halb, y, z]], r, 5, { n: 4 }); }
  m.box([0, y1 - band, z], [halb, band, Math.max(0.0025, r * 1.6)], 0.002, [X, Y, Z], 6);
}
// Baelle um den Ursprung
export const TENNISBALL = 0.0335, TTBALL = 0.021, FUSSBALL = 0.11, BASKETBALL = 0.12, VOLLEYBALL = 0.105, HANDBALL = 0.092, GOLFBALL = 0.0215;
const aufKugel = (r, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => mul(norm(add(mul(a, 1 - i / n), mul(b, i / n))), r));
const kreis = (r, x, a, b, c, n = 48) => Array.from({ length: n }, (_, i) => { const w = i / n * 2 * Math.PI, q = Math.sqrt(1 - x * x); return mul(add(mul(a, x), add(mul(b, q * Math.cos(w)), mul(c, q * Math.sin(w)))), r); });
export function kleinerBall(r) { const m = new Mesh(); m.kugel([0, 0, 0], r, 6, 28); return m; }
export function tennisball() {
  const m = kleinerBall(TENNISBALL), n = 72, p = []; // die Naht laeuft wie eine Acht um die Kugel
  for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, a = 0.44, x = Math.cos(t) + a * Math.cos(3 * t), y = Math.sin(t) - a * Math.sin(3 * t), z = 2 * Math.sqrt(a) * Math.sin(2 * t); p.push(mul(norm([x, y, z]), TENNISBALL)); }
  m.rohr(p, 0.0011, 1, { zu: true, n: 5 }); return m;
}
const FLAECHEN = (() => { const g = (1 + Math.sqrt(5)) / 2, l = []; for (const a of [-1, 1]) for (const b of [-g, g]) l.push([0, a, b], [a, b, 0], [b, 0, a]); return l.map(norm); })();
/** Handball: kleiner als ein Fussball, dunkel und griffig, mit hellen geschwungenen Baendern von Pol zu Pol und feinen Naehten */
export function handball(r = HANDBALL) {
  const m = new Mesh(), n = 36, f = (w, h) => [Math.cos(h) * Math.cos(w), Math.sin(h), Math.cos(h) * Math.sin(w)], um = (k, u) => k * Math.PI / 3 + 0.55 * Math.sin(u * Math.PI);
  m.kugel([0, 0, 0], r, 3, 48);
  for (let k = 0; k < 6; k++) {
    const breit = k % 2 ? 0.09 : 0.24, b0 = m.v.length / 7; // breite und schmale Baender im Wechsel
    for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const u = i / n * 2 - 1, d = f(um(k, u) + (j / 2 - 1) * breit * (0.55 + 0.45 * Math.cos(u * Math.PI / 2)), u * 1.5); m.vert(mul(d, r * 1.006), d, 6); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = b0 + i * 5 + j, b = a + 5; m.i.push(a, b, b + 1, a, b + 1, a + 1); }
    m.rohr(Array.from({ length: n + 1 }, (_, i) => { const u = i / n * 2 - 1; return mul(f(um(k, u) + Math.PI / 6, u * 1.5), r); }), r * 0.008, 5, { n: 5 });
  }
  for (const h of [-0.62, 0.62]) m.rohr(Array.from({ length: 48 }, (_, i) => mul(f(i / 24 * Math.PI, h), r)), r * 0.008, 5, { zu: true, n: 5 });
  return m;
}
/** Fussball: dunkle Fuenfecke, dazwischen Naehte */
export function fussball(r = FUSSBALL) {
  const m = new Mesh(); m.kugel([0, 0, 0], r, 6, 48);
  for (const c of FLAECHEN) {
    const nah = FLAECHEN.filter((q) => q !== c && q.reduce((s, v, i) => s + v * c[i], 0) > 0.4), a = norm(sub(nah[0], mul(c, nah[0].reduce((s, v, i) => s + v * c[i], 0)))), b = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]];
    const ecke = (w, g) => add(mul(c, Math.cos(g)), mul(add(mul(a, Math.cos(w)), mul(b, Math.sin(w))), Math.sin(g))), G = 0.349, E = Array.from({ length: 5 }, (_, i) => ecke(i * 0.4 * Math.PI, G)), n = 5;
    for (let s = 0; s < 5; s++) for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { // Fuenfeck aus fuenf gewoelbten Dreiecken
      const q = (u, v) => { const d = norm(add(mul(c, 1 - (u + v) / n), add(mul(E[s], u / n), mul(E[(s + 1) % 5], v / n)))); return m.vert(mul(d, r * 1.004), d, 4); };
      m.i.push(q(i, j), q(i + 1, j), q(i, j + 1)); if (j < n - i - 1) m.i.push(q(i + 1, j), q(i + 1, j + 1), q(i, j + 1));
    }
    E.forEach((e, i) => { const nb = nah.map((q) => [q, q.reduce((s, v, j) => s + v * e[j], 0)]).sort((x, y) => y[1] - x[1])[0][0]; const d = add(mul(c, 0.654), mul(nb, 0.346)); m.rohr(aufKugel(r, e, norm(add(mul(norm(d), 1), mul(sub(nb, c), 0.16))), 6), r * 0.009, 0, { n: 5 }); });
  }
  return m;
}
export function basketball() {
  const m = new Mesh(), r = BASKETBALL; m.kugel([0, 0, 0], r, 3, 48);
  m.rohr(kreis(r, 0, X, Y, Z), 0.0022, 5, { zu: true, n: 5 }); m.rohr(kreis(r, 0, Y, Z, X), 0.0022, 5, { zu: true, n: 5 });
  for (const s of SEITEN) m.rohr(kreis(r, 0.62 * s, Z, X, Y), 0.0022, 5, { zu: true, n: 5 });
  return m;
}
export function volleyball() {
  const m = new Mesh(), r = VOLLEYBALL; m.kugel([0, 0, 0], r, 6, 48);
  for (const [a, b, c] of [[X, Y, Z], [Y, Z, X], [Z, X, Y]]) for (const s of SEITEN) for (const q of [-1, -0.36, 0.36, 1]) m.rohr(aufKugel(r, add(add(mul(a, s), mul(b, q)), mul(c, -1)), add(add(mul(a, s), mul(b, q)), c)), 0.0016, 0, { n: 5 });
  return m;
}
/** Golfschlaeger (Driver): obere Hand im Ursprung, y zeigt zum Kopf, z = Schlagflaeche */
export const GOLF = 1.0;
export function golfschlaeger() {
  const m = new Mesh();
  m.rohr([[0, -0.07, 0], [0, 0.2, 0]], [0.0135, 0.011], 5); m.rohr([[0, 0.2, 0], [0, GOLF - 0.02, 0]], [0.0068, 0.0046], 1);
  const v0 = m.v.length; m.kugel([0, 0, 0], 1, 0, 36); // Kopf: abgeflachte Kugel, vorn gerade
  for (let i = v0; i < m.v.length; i += 7) { const p = m.v.slice(i, i + 3), n = m.v.slice(i + 3, i + 6), k = [0.058, 0.03, 0.05], f = p[2] > 0.45; m.v[i] = p[0] * k[0] + 0.036; m.v[i + 1] = GOLF + p[1] * k[1]; m.v[i + 2] = Math.min(p[2], 0.45) * k[2]; const q = f ? [0, 0, 1] : norm(n.map((x, j) => x / k[j])); m.v.splice(i + 3, 3, ...q); if (f) m.v[i + 6] = 1; }
  return m;
}
export function tee(m, [x, , z], h = 0.035) { m.lathe([x, 0, z], Y, [[0, 0.002], [h - 0.008, 0.0025], [h, 0.007]], 6, 16); }
/** Skischuh mit Ski, am linken Fuss im Stand gemessen, SKI: Hoehe des Fusses ueber dem Schnee */
export const SKI = 0.05;
export function ski() {
  const m = new Mesh(), [x] = J.knoechel, P = [], n = 30;
  m.box([x, 0.03, 0.05], [0.052, 0.052, 0.155], 0.03, [X, Y, Z], 4); m.lathe([x, 0.02, -0.006], norm([0, 1, 0.16]), [[0, 0.06], [0.1, 0.062], [0.27, 0.073], [0.285, 0.068], [0.285, 0.05]], 4, 36);
  for (const y of [0.11, 0.17, 0.235]) m.box([x, y, 0.052 + y * 0.2], [0.05, 0.008, 0.02], 0.005, [X, Y, Z], 1);
  m.box([x, -0.032, 0.03], [0.034, 0.012, 0.19], 0.008, [X, Y, Z], 1);
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, z = 0.06 + u * 0.82, breit = 0.034 + 0.017 * u * u, spitz = u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.145) ** 2)) : 1; P.push([z, breit * spitz, -0.046 + 0.09 * Math.max(0, u - 0.72) ** 2 / 0.08 * 1.0]); }
  for (let i = 0; i < n; i++) { const [z0, b0, y0] = P[i], [z1, b1, y1] = P[i + 1], q = (sx, y, z, nn, w) => m.vert([x + sx, y, z], nn, w), dy = norm([0, 1, -(y1 - y0) / (z1 - z0)]);
    const A = [q(-b0, y0, z0, dy, 4), q(b0, y0, z0, dy, 4), q(b1, y1, z1, dy, 4), q(-b1, y1, z1, dy, 4)]; m.i.push(A[0], A[2], A[1], A[0], A[3], A[2]);
    const B = [q(-b0, y0 - 0.012, z0, [0, -1, 0], 6), q(b0, y0 - 0.012, z0, [0, -1, 0], 6), q(b1, y1 - 0.012, z1, [0, -1, 0], 6), q(-b1, y1 - 0.012, z1, [0, -1, 0], 6)]; m.i.push(B[0], B[1], B[2], B[0], B[2], B[3]);
    for (const s of SEITEN) { const C = [q(s * b0, y0, z0, [s, 0, 0], 1), q(s * b1, y1, z1, [s, 0, 0], 1), q(s * b1, y1 - 0.012, z1, [s, 0, 0], 1), q(s * b0, y0 - 0.012, z0, [s, 0, 0], 1)]; if (s > 0) m.i.push(C[0], C[1], C[2], C[0], C[2], C[3]); else m.i.push(C[0], C[2], C[1], C[0], C[3], C[2]); } }
  return m;
}
/** Skistock: Griffmitte im Ursprung, y zeigt nach oben */
export function skistock() { const m = new Mesh(); m.cyl([0, -0.07, 0], [0, 0.07, 0], 0.0165, 5); m.kugel([0, 0.07, 0], 0.02, 5, 20); m.rohr([[0, -0.07, 0], [0, -1.06, 0]], [0.0085, 0.0055], 1); m.lathe([0, -0.98, 0], Y, [[-0.004, 0.006], [-0.004, 0.04], [0.004, 0.04], [0.004, 0.006]], 5, 24); return m; }
/** Slalomstange im Schnee, Fuss im Ursprung */
export function torstange(hoch = 1.7) { const m = new Mesh(); m.cyl([0, 0, 0], [0, hoch, 0], 0.0135, 4); m.cyl([0, hoch * 0.55, 0], [0, hoch * 0.8, 0], 0.0145, 6); m.lathe([0, 0, 0], Y, [[0, 0.03], [0.02, 0.02], [0.05, 0.0145]], 5, 20); return m; }
/** Ruder: Dolle im Ursprung, y zeigt nach aussen zum Blatt, z = Blattflaeche senkrecht. INNEN: Weg von der Dolle bis zur Hand */
export const RUDER = { innen: 0.72, blatt: 1.1 };
export function ruder() {
  const m = new Mesh(), I = RUDER.innen, B = RUDER.blatt;
  m.cyl([0, -I - 0.075, 0], [0, -I + 0.07, 0], 0.0175, 5); m.rohr([[0, -I + 0.06, 0], [0, B - 0.2, 0]], 0.0165, 0); m.cyl([0, -0.05, 0], [0, 0.03, 0], 0.0225, 5); m.cyl([0, 0.03, 0], [0, 0.045, 0], 0.036, 5);
  m.rohr([[0, B - 0.22, 0], [0, B + 0.1, 0.004]], [0.0165, 0.006], 0); m.box([-0.012, B + 0.02, 0.004], [0.095, 0.2, 0.004], 0.004, [X, Y, Z], 6);
  return m;
}
/** Rennruderboot: der Sitz bei z = 0, die Wasserlinie bei y. dolle: [x, y, z] der linken Dolle */
export function ruderboot(m, y, dolle) {
  const n = 40, l = 1.95, Q = [], quer = 14;
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, b = 0.215 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)) + 0.004; Q.push([u * l + 0.1, b]); }
  const ring = ([z, b]) => Array.from({ length: quer + 1 }, (_, j) => { const w = j / quer * Math.PI; return [b * Math.cos(w), y + 0.1 - (0.1 + 0.11 * Math.sqrt(b / 0.219)) * Math.sin(w) ** 0.8, z]; }), R = Q.map(ring);
  for (let i = 0; i < n; i++) for (let j = 0; j < quer; j++) { const a = R[i][j], b = R[i + 1][j], c = R[i + 1][j + 1], d = R[i][j + 1], N = (p) => norm([p[0] * 1.1, p[1] - y - 0.1 || -0.001, 0]), v = [a, b, c, d].map((p) => m.vert(p, N(p), 6)); m.i.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]); }
  for (let i = 0; i < n; i++) { const [z0, b0] = Q[i], [z1, b1] = Q[i + 1], h = y + 0.1, innen = Math.abs((z0 + z1) / 2 - 0.2) < 0.95, t = innen ? h - 0.09 : h, v = [[-b0, t, z0], [b0, t, z0], [b1, t, z1], [-b1, t, z1]].map((p) => m.vert(p, [0, 1, 0], innen ? 3 : 0)); m.i.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
  for (const s of SEITEN) { m.rohr(Q.map(([z, b]) => [s * b, y + 0.1, z]), 0.009, 0, { n: 8 }); const D = [s * dolle[0], dolle[1] - 0.03, dolle[2]]; for (const z of [-0.12, 0.28]) m.rohr([[s * 0.2, y + 0.1, dolle[2] + z], D], 0.0095, 1); m.rohr([[s * 0.19, y + 0.02, dolle[2] + 0.08], D], 0.0075, 1); m.cyl(add(D, [0, -0.02, 0]), add(D, [0, 0.075, 0]), 0.008, 1); }
}
/** Kletterwand bei z, leicht ueberhaengend: grad kippt sie oben zum Kletterer. Die Griffe setzt klettergriff() */
export function kletterwand(m, z, halb = 0.95, hoehe = 3.1, grad = 0) {
  const w = grad * Math.PI / 180, y = [0, Math.cos(w), -Math.sin(w)], n = [0, -Math.sin(w), -Math.cos(w)];
  m.box(add([0, 0, z], add(mul(y, hoehe / 2), mul(n, -0.03))), [halb, hoehe / 2, 0.03], 0.008, [X, y, n], 6);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { const p = add([0, 0, z], add([halb * (2 * (i + 0.5) / 8 - 1), 0, 0], mul(y, hoehe * (j + 0.5) / 12))); m.lathe(p, n, [[0.0004, 0], [0.0012, 0.008]], 0, 12); }
}
/** Ein Griff an der Wand. p: Ort auf der Wand, r: Groesse, n: Richtung von der Wand weg */
export function klettergriff(m, p, r = 0.06, n = [0, 0, -1], w = 4) {
  const v0 = m.v.length, u = norm([n[2], 0, -n[0]]), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; m.kugel([0, 0, 0], 1, w, 28);
  for (let i = v0; i < m.v.length; i += 7) { const q = m.v.slice(i, i + 3), k = [r * 1.25, r * 0.62, r * 0.72], b = 1 + 0.12 * Math.sin(q[0] * 5 + p[0] * 9) * (1 - Math.abs(q[1])), e = [q[0] * k[0] * b, q[1] * k[1] * b, Math.max(-0.01, q[2] * k[2])], N = norm([q[0] / k[0], q[1] / k[1], q[2] / k[2]]); const W = (a) => add(add(mul(u, a[0]), mul(v, a[1])), mul(n, a[2])); m.v.splice(i, 6, ...add(p, W(e)), ...W(N)); }
}
