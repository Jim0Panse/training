// Schritte und einbeinige Kniebeugen: Ausfallschritte gehend, rueckwaerts und seitlich, Bulgarian Split Squats, Step-ups.
// Das linke Bein steht vorn und arbeitet, nur beim Gehen wechseln die Beine.
import { add, mul, mix, smooth, clamp, dirDeg } from './mathe.js';
import { figur, amRumpf, ballen, RUMPF, lage, X } from './haltung.js';
import { J } from './koerper.js';
import { senken, ziehen } from './uebung.js';
import { kasten, querbank, kettlebell, BANK } from './geraete.js';
import { mitHanteln, STEH } from './frei.js';
import { schiebe } from './maschine.js';
import { Mesh } from './formen.js';

const O = { REST: 0.4, ablauf: senken, PLATZ: [1, 0] }, Z = [0, 0, 1];
/** Kurzhanteln haengen neben dem Koerper */
const haengend = (H, w, vor = 0.015) => { const S = amRumpf(H, w, RUMPF); return { griff: [0.275, S[1] - 0.555, S[2] + vor], achse: [-0.12, 0, 1], pol: [0.2, 0, -1] }; };
/** Fuss in der Luft oder auf dem Ballen: w = Neigung des Fusses, wz = Neigung der Zehen (0 = flach am Boden) */
const fuss = (x, y, z, w, wz = 0) => { const g = wz * Math.PI / 180, c = Math.cos(g), s = Math.sin(g); return ballen([x, y + 0.018, z], [0, c, s], [0, -s, c], w - wz); };
const vorn = (z, x = 0.1) => ({ knoechel: [x, 0.075, z], vorn: [0.12, 0, 1], spitze: [0.12, 0, 1] });
const KAMERA = { az: 26, el: 9, ziel: [0, 0.86, 0], breite: 2.1, hoehe: 2.05 };

/** Rechter Fuss hinten auf der Bank: der Spann liegt auf, die Sohle zeigt nach oben. h: Hoehe der Huefte. Oben stuetzt er sich mehr auf die Zehen, sonst waere der Fuss ueberstreckt */
export function aufBank(h, ZB) {
  const s = clamp((h - 0.5) / 0.36, 0, 1.5), g = (13 + 14 * s) * Math.PI / 180;
  return { knoechel: [0.1, BANK + 0.038 + 0.03 * s, ZB], vorn: [0.05, -1, 0.6], sohle: [0, -Math.cos(g), Math.sin(g)], spitze: [0, -Math.sin(g), -Math.cos(g)] };
}
export function bulgarisch() {
  const ZB = -0.62, H = (k) => [0, mix(0.86, 0.5, k), mix(-0.04, -0.09, k)], w = (k) => mix(84, 74, k);
  const pose = (k) => figur({ huefte: H(k), rumpf: w(k), kopf: mix(-4, -10, k), bein: vorn(0.24), beinRe: aufBank(H(k)[1], ZB), arm: haengend(H(k), w(k)), einseitig: true });
  return mitHanteln({ ...O, pose, KAMERA: { ...KAMERA, ziel: [0, 0.82, -0.12], breite: 2.2 } }, { dazu: (m) => querbank(m, ZB - 0.15) });
}
/** Rueckwaerts: der linke Fuss bleibt stehen, der rechte geht nach hinten und kommt wieder. goblet: eine Kettlebell mit beiden Haenden vor der Brust statt der Kurzhanteln */
export function rueckwaerts({ goblet = false } = {}) {
  const kugel = (k) => amRumpf(H(k), w(k), 0.45, 0.235), halt = (k) => ({ griff: add(kugel(k), [0.068, -0.022, 0]), achse: [0, 1, 0], pol: add([0.45, 0, 0], mul(dirDeg(w(k)), -1)) });
  const ZV = 0.24, H = (k) => [0, mix(STEH, 0.51, smooth(0.25, 1, k)), mix(ZV - 0.01, -0.125, k)], w = (k) => mix(88, 80, k);
  const pose = (k) => {
    const s = smooth(0, 0.62, k), l = Math.sin(Math.PI * s), z = mix(ZV + 0.115, -0.5, s);
    const g = mix(0, 62, smooth(0.05, 0.6, s)) + 8 * smooth(0.6, 1, k), f = fuss(0.1, 0.05 * l, z, g, Math.max(0, g - 25) * l);
    return figur({ huefte: H(k), rumpf: w(k), kopf: mix(-2, -6, k), bein: vorn(ZV), beinRe: { knoechel: f.knoechel, vorn: [0.05, -0.2, 1], fuss: f.fuss, zehen: f.zehen }, arm: goblet ? halt(k) : haengend(H(k), w(k)), einseitig: true });
  };
  if (goblet) return { ...O, REST: 0, pose, bewegt: (k) => [schiebe(add(kugel(k), [0, 0.022, 0]))], geraet: () => ({ fest: new Mesh().done(), teile: [kettlebell().done()] }), KAMERA };
  return mitHanteln({ ...O, REST: 0, pose, KAMERA });
}

/** Vorwaerts: der rechte Fuss bleibt stehen, der linke geht nach vorn und stoesst sich zurueck */
export function vorwaerts() {
  const ZR = -0.615, H = (k) => [0, mix(STEH, 0.51, smooth(0.28, 1, k)), mix(ZR - 0.01, -0.125, smooth(0, 0.92, k))], w = (k) => mix(88, 80, k);
  const pose = (k) => {
    const s = smooth(0, 0.66, k), l = Math.sin(Math.PI * s), g = mix(0, 62, smooth(0.12, 0.72, k)) + 8 * smooth(0.6, 1, k), r = fuss(0.1, 0, ZR + 0.115, g), v = fuss(0.1, 0.075 * l, mix(ZR, 0.24, s) + 0.115, 14 * l - 12 * smooth(0.5, 0.85, s) * (1 - smooth(0.9, 1, s)), 14 * l);
    const b = (f) => ({ knoechel: f.knoechel, vorn: [0.08, -0.1, 1], fuss: f.fuss, zehen: f.zehen });
    return figur({ huefte: H(k), rumpf: w(k), kopf: mix(-2, -6, k), bein: b(v), beinRe: b(r), arm: haengend(H(k), w(k)), einseitig: true });
  };
  return mitHanteln({ ...O, REST: 0, pose, KAMERA: { ...KAMERA, ziel: [0, 0.86, -0.2], breite: 2.3 } });
}

const RUNDE = 6.4; // zwei Schritte
/** Gehen: k zaehlt die Schritte (0 = links vorn unten, 1 = rechts vorn unten). Die Figur bleibt auf der Buehne, der Boden laeuft unter ihr durch */
export function gehend() {
  const bein = (u, steht) => {
    if (steht) { const h = smooth(0.42, 1, u); return fuss(0.1, 0, mix(0.42, -0.5, u) + J.zehen[2], 70 * h); } // vorn aufgesetzt, bleibt am Boden
    const s = smooth(0.08, 0.92, u), l = Math.sin(Math.PI * s); const g = 70 * (1 - smooth(0.1, 0.8, s)) - 6 * l; return fuss(0.1, 0.11 * l, mix(-0.5, 0.42, s) + J.zehen[2], g, g * smooth(0, 0.35, l));
  };
  const pose = (k) => {
    if (k < 0) { const H = [0, STEH, 0]; return figur({ huefte: H, rumpf: 88, bein: vorn(0), arm: haengend(H, 88) }); }
    const n = Math.floor(k) % 2, u = k - Math.floor(k), hoch = Math.sin(Math.PI * u) ** 0.9, H = [0, mix(0.475, 0.875, hoch), mix(-0.02, 0.0, hoch)], w = mix(80, 87, hoch);
    const b = [bein(u, true), bein(u, false)].map((f) => ({ knoechel: f.knoechel, vorn: [0.08, -0.15, 1], fuss: f.fuss, zehen: f.zehen })), arm = haengend(H, w);
    return figur({ huefte: H, rumpf: w, kopf: -4, bein: b[n], beinRe: b[1 - n], arm, einseitig: false });
  };
  const ablauf = (t) => {
    t = ((t % RUNDE) + RUNDE) % RUNDE;
    const s = t / (RUNDE / 2), n = Math.floor(s), v = s - n, u = clamp((v - 0.06) / 0.88), k = n + u * u * (3 - 2 * u) * 0.55 + u * 0.45, a = k - n;
    const last = Math.abs(a - 0.5) * 2, act = mix(0.35, 0.95, last ** 1.2);
    return { t, k, act: [act, act, act * 0.7], kurz: [1 - last, 1 - last, 1 - last], luft: 1 - Math.sin(Math.PI * clamp(a)) * 0.9, phase: a < 0.5 ? 'hoch' : 'ab', anteil: t / RUNDE };
  };
  return mitHanteln({ pose, ablauf, DAUER: RUNDE, REST: -1, PLATZ: [1, 0], KAMERA });
}
/** Zur Seite: das linke Bein beugt sich, das rechte bleibt gestreckt. Eine Kurzhantel vor der Brust */
export function seitlich() {
  const R = 0.5, H = (k) => [mix(-R + 0.1, 0.235, smooth(0, 1, k)), mix(0.912, 0.53, smooth(0.15, 1, k)), mix(-0.01, -0.2, smooth(0.1, 1, k))], w = (k) => mix(89, 60, smooth(0.1, 1, k));
  const hantel = (k) => add(amRumpf(H(k), w(k), 0.42, 0.21), [H(k)[0], 0, 0]);
  // Beide Haende tragen die obere Scheibe von unten, der Stab steht zwischen den Handflaechen
  const halt = (x, c) => ({ ort: [x + 0.052, c[1] + 0.036, c[2] - 0.055], oben: [0.25, -1, 0], finger: [0.08, 0.1, 1], pol: [0.55, -1, 0] });
  const pose = (k) => {
    const h = H(k), s = smooth(0, 0.6, k), l = Math.sin(Math.PI * s), x = mix(-R + 0.2, 0.46, s), c = hantel(k);
    const arm = (q) => halt(q * h[0], c);
    return figur({ huefte: h, rumpf: w(k), kopf: mix(-2, -14, k), bein: { knoechel: [x, 0.075 + 0.05 * l, 0], vorn: [0.32, 0, 1], spitze: [0.25, 0, 1] }, beinRe: { knoechel: [R, 0.075, 0], vorn: [0.1, 0, 1], spitze: [0.12, 0, 1] }, arm: arm(1), armRe: arm(-1), einseitig: true });
  };
  const ruhe = () => { const S = [0, STEH, -0.01], c = amRumpf(S, 89, 0.42, 0.21); return figur({ huefte: S, rumpf: 89, bein: vorn(0), beinRe: vorn(0), einseitig: true, arm: halt(0, c) }); };
  const o = mitHanteln({ ...O, REST: -1, pose: (k) => (k < 0 ? ruhe() : pose(k)), KAMERA: { az: 62, el: 9, ziel: [-0.02, 0.86, 0], breite: 2.1, hoehe: 2.05 } }, { nur: 'links' });
  return { ...o, bewegt: (k) => { const c = hantel(k), f = J.faust; return [lage(X, Z, [0, -1, 0], [c[0] - f[0], c[1], c[2] - f[1]])]; } };
}
/** Aufsteigen: der linke Fuss bleibt auf dem Kasten */
export function aufsteigen() {
  const KA = 0.42, H = (k) => [0, mix(0.862, KA + STEH, k), mix(-0.13, 0.16, smooth(0, 0.85, k))], w = (k) => mix(72, 88, smooth(0.2, 1, k)) - 4 * Math.sin(Math.PI * k);
  const pose = (k) => {
    // Rechter Fuss: abdruecken, hinter der Kante hoch, dann auf den Kasten
    const s = smooth(0.12, 0.95, k), a = [0.018, -0.22], b = [0.82, -0.36], c = [KA + 0.018, 0.17 + 0.115], q = [0, 1].map((i) => (1 - s) ** 2 * a[i] + 2 * s * (1 - s) * b[i] + s * s * c[i]);
    const g = mix(28, 0, smooth(0.8, 1, s)) + 46 * Math.sin(Math.PI * smooth(0, 0.97, s)), f = fuss(0.11, q[0] - 0.018, q[1], g, g * smooth(0, 0.3, Math.sin(Math.PI * s)));
    return figur({ huefte: H(k), rumpf: w(k), kopf: -4, bein: { knoechel: [0.11, KA + 0.075, 0.17], vorn: [0.12, 0, 1], spitze: [0.12, 0, 1] }, beinRe: { knoechel: f.knoechel, vorn: [0.08, 0, 1], fuss: f.fuss, zehen: f.zehen }, arm: haengend(H(k), w(k)), einseitig: true });
  };
  return mitHanteln({ ...O, ablauf: ziehen, REST: 0.6, pose, KAMERA: { ...KAMERA, ziel: [0, 1.08, 0.04], breite: 2.3, hoehe: 2.4 } }, { dazu: (m) => kasten(m, KA, 0.22) });
}
