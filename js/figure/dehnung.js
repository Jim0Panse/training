// Dehnen und Lockern von Nacken, Schultern, Armen und Handgelenken, meist im Stand.
import { add, sub, mul, mix, norm, ortho, smooth, dirDeg, schluessel } from './mathe.js';
import { Mesh } from './formen.js';
import { J } from './koerper.js';
import { figur, blatt, amRumpf, amKoerper, rumpfLage, ballen, kippe, strecke, RUMPF, X, Y, Z } from './haltung.js';
import { DEHNEN, WECHSELN, kreisen, eigenerTakt, ziehen, TRAPEZ_VORN } from './uebung.js';
import { matte, MATTE, SEITE, KNIE_Y, SPANN, wand, seitenwand, tuerrahmen, gummiband, querbank, BANK } from './geraete.js';
import { STEH } from './frei.js';
import { mitRuhe, OHNE } from './rumpf.js';
import { stuetz } from './stuetz.js';

const FUSS = { knoechel: [0.13, 0.075, 0], vorn: [0.13, 0, 1], spitze: [0.2, 0, 1] };
const STAND = { huefte: [0, STEH, 0], rumpf: 89, bein: FUSS, beinRe: FUSS, einseitig: false };
const NAH = { az: 48, el: 6, ziel: [0, 1.36, 0.02], breite: 1.15, hoehe: 1.25 }, GANZ = { az: 40, el: 7, ziel: [0, 1.02, 0], breite: 2.0, hoehe: 2.4 };
const fest = (bau) => ({ bewegt: () => [], geraet: () => { const m = new Mesh(); bau(m); return { fest: m.done(), teile: [] }; } });
/** Arm haengt locker */
const locker = (H = STAND.huefte, w = STAND.rumpf) => { const S = amRumpf(H, w, RUMPF); return { ort: [0.27, S[1] - 0.495, S[2] + 0.02], oben: [1, 0.1, 0], finger: [0, -1, 0.1], pol: [0.2, 0, -1] }; };
/** Arm ueber den Ellbogen E zum Handgelenk W */
const ueber = (S, E, W, hand) => ({ ort: W, pol: sub(E, mul(add(S, W), 0.5)), ...hand });
/** Handgelenk des gestreckten Arms in Richtung d (am aufrechten Koerper) */
const reich = (S, d, l = 0.508) => { const h = smooth(-0.1, 1, norm(d)[1]); return add(add(S, [-0.014 * h, 0.045 * h, 0]), mul(norm(d), l)); };
/** Dasselbe am gedrehten Rumpf: b ist eine Seite aus amKoerper() */
const haengt = (b) => ({ ort: b.p(add(J.schulter, [0.055, -0.488, 0.03])), oben: b.v([1, 0.1, 0.12]), finger: b.v([-0.08, -1, 0.16]), pol: b.v([0.25, 0, -1]) });
const schulter = (o = STAND) => amKoerper(rumpfLage(o).rumpf).p(J.schulter);

// ---------- Nacken ----------
/** Ohr zur rechten Schulter, die rechte Hand liegt auf dem Kopf: die linke Seite wird gedehnt */
export function nackenSeite() {
  const pose = (k) => {
    const o = { ...STAND, kopf: { neige: mix(-5, -34, k) }, einseitig: true }, q = amKoerper(figur({ ...o, arm: locker() }).kopf);
    return figur({ ...o, arm: locker(), armRe: { ort: q.re.p([0.047, 1.85, 0.0]), oben: q.re.v([-0.44, 0.9, 0]), finger: q.re.v([-0.9, -0.44, 0]), pol: [1, 0.15, 0.1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 60, einseitig: true }), PLATZ: 0, ORTE: TRAPEZ_VORN, ...OHNE, KAMERA: { ...NAH, az: 60, ziel: [0, 1.42, 0.02] } };
}
export function kinnBrust() {
  const pose = (k) => {
    // Die Haende liegen uebereinander am Hinterkopf und fuehren ihn nach unten, die Ellbogen sinken mit
    const o = { ...STAND, kopf: { nick: mix(4, 46, k), vor: 0.008 * k } }, q = amKoerper(figur({ ...o, arm: locker() }).kopf);
    const hand = (q, y, z) => ({ ort: q.p([0.115, y, z]), oben: q.v([0.35, 0.3, -1]), finger: q.v([-1, 0.3, -0.25]), pol: [mix(1, 0.75, k), -0.35, mix(0.5, 1, k)], blatt: true });
    return figur({ ...o, arm: hand(q, 1.685, -0.09), armRe: hand(q.re, 1.665, -0.108), einseitig: false });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 90 }), PLATZ: 1, ...OHNE, KAMERA: { ...NAH, az: -32, ziel: [0, 1.42, 0], breite: 1.3 } };
}
export function kopfDrehen() {
  const pose = (k) => figur({ ...STAND, kopf: { dreh: 62 * (k - 1) }, arm: locker() });
  return { ...WECHSELN, ...mitRuhe(pose), PLATZ: 0, ORTE: TRAPEZ_VORN, ...OHNE, KAMERA: { ...NAH, az: 52, ziel: [0, 1.4, 0.02] } };
}


// ---------- Brust, Schulter, Arme ----------
/** Beide Unterarme am Rahmen, der Koerper geht einen Schritt hindurch */
export function tuer() {
  const pose = (k) => {
    const H = [0, mix(0.86, 0.885, k), mix(-0.07, 0.065, k)], S = add(amRumpf(H, 88, RUMPF), [J.schulter[0], 0, 0]), f = ballen([0.12, 0.018, -0.24], Y, norm([0.12, 0, 1]), 32);
    return figur({ huefte: H, rumpf: 88, bein: { knoechel: [0.11, 0.075, 0.27], vorn: [0.1, 0, 1], spitze: [0.12, 0, 1] }, beinRe: { knoechel: f.knoechel, vorn: [0.1, 0, 1], fuss: f.fuss, zehen: f.zehen }, einseitig: false, arm: ueber(S, [0.475, 1.41, -0.045], [0.485, 1.635, -0.032], { oben: [0, 0, -1], finger: [0, 1, 0.02] }) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 60 }), PLATZ: 0, ...fest((m) => tuerrahmen(m, 0, 0.42)), KAMERA: { az: 118, el: 6, ziel: [0, 1.0, 0], breite: 2.2, hoehe: 2.35, schwenk: 10 } };
}
/** Der gestreckte linke Arm geht vor die Brust, die rechte Hand zieht ihn heran */
export function quer() {
  const S = schulter(), pose = (k) => {
    // Die rechte Hand liegt von aussen am unteren Oberarm, kurz ueber dem Ellbogen, und drueckt ihn zur Brust
    const w = mix(26, 62, k) * Math.PI / 180, d = norm([-Math.sin(w), -0.09, Math.cos(w)]), n = [Math.cos(w), 0, Math.sin(w)], R = add(add(S, mul(d, 0.245)), add(mul(n, 0.068), [0, -0.07, 0]));
    return figur({ ...STAND, einseitig: true, kopf: { dreh: 6 * k }, arm: { ort: add(S, mul(d, 0.508)), oben: [0, 0.35, 1], finger: add(d, [0, -0.1, -0.12]), pol: [0.1, -1, 0.15], schulter: [-0.01 * k, 0, 0.018 * k] }, armRe: { ort: [-R[0], R[1], R[2]], oben: [-n[0], 0.1, n[2]], finger: [-0.05, 1, -0.15], pol: [0.35, -1, 0.35] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 70, einseitig: true }), PLATZ: 1, ...OHNE, KAMERA: { ...NAH, az: 38, ziel: [0, 1.32, 0.1], breite: 1.2 } };
}
/** Hand zwischen die Schulterblaetter, die andere zieht am Ellbogen */
export function trizepsDehnung() {
  const S = schulter(), pose = (k) => {
    const T = reich(S, Y, 0), E = add(T, mul(norm([mix(0.3, 0.04, k), 1, mix(0.1, -0.12, k)]), 0.285)), b = mix(0.8, 0.5, k), W = add(E, mul(norm([-b, -1, -b]), 0.235)), R = add(E, [-0.13, 0.012, -0.055]); // die rechte Hand geht hinter dem Kopf zum Ellbogen
    return figur({ ...STAND, einseitig: true, kopf: { nick: 16 }, arm: ueber(T, E, W, { oben: [0, -0.15, -1], finger: [-0.25, -1, 0.1] }), armRe: { ort: [-R[0], R[1], R[2]], oben: [0.1, 0.6, -1], finger: [-1, -0.1, 0.35], pol: [1, 0.55, 0.1], blatt: true } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 150, einseitig: true }), PLATZ: 0, ...OHNE, KAMERA: { ...NAH, az: 20, ziel: [0, 1.45, 0], hoehe: 1.35 } };
}
/** Hand hinten an der Wand, der Koerper dreht sich davon weg. Alles steht mit dem Ruecken zur Kamera, damit man den Bizeps im Licht sieht */
export function bizepsWand() {
  const M = [0.2, 1.42, 0], WAND = 0.6, um = ([x, y, z]) => [-x, y, -z];
  const pose = (k) => {
    const g = mix(4, 46, k), r = g * Math.PI / 180, H = [M[0] - 0.2 * Math.cos(r), STEH - 0.016, -0.2 * Math.sin(r)], f = (p, v) => ({ knoechel: um(p), vorn: um(v), spitze: um(v) });
    const o = { huefte: um(H), rumpf: 90, wende: 180 - g, kopf: { dreh: -6 * k }, einseitig: true }, b = amKoerper(rumpfLage(o).rumpf).re;
    return figur({ ...o, bein: f([0.14, 0.075, -0.02], [-0.35, 0, 1]), beinRe: f([0.13, 0.075, 0.02], [0.45, 0, 1]), arm: { ort: um([WAND - 0.021, 1.36, -0.32]), oben: X, finger: um([0, 0.3, -1]), pol: um([0.1, -1, 0.1]) }, armRe: haengt(b) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 60, einseitig: true }), PLATZ: 0, ...fest((m) => seitenwand(m, -WAND, -0.5, 0.75)), KAMERA: { az: 46, el: 9, ziel: [-0.12, 1.02, 0.05], breite: 2.0, hoehe: 2.35, schwenk: 9 } };
}
/** Kniend, die Ellbogen auf der Bank, die Brust sinkt zwischen den Armen nach unten, der Kopf haengt vor der Bank */
export function latBank() {
  const E = [0.15, BANK + 0.03, 0.62], K = [0.09, KNIE_Y, -0.21];
  const pose = (k) => {
    const y = mix(0.55, 0.42, k), S = [J.schulter[0], y, E[2] - Math.sqrt(0.328 ** 2 - (E[1] - y) ** 2 - 0.0028)], g = Math.asin((y - 0.492) / RUMPF) * 180 / Math.PI, H = sub([0, S[1], S[2]], mul(dirDeg(g), RUMPF));
    return figur({ huefte: H, rumpf: g + 4 * k, beuge: 0.01 - 8 * k, kopf: { nick: mix(22, 56, k), vor: -0.01 * k }, bein: { ober: sub(K, [0.09, H[1], H[2]]), unter: [0, 0, -1], vorn: Z, streck: SPANN }, arm: ueber(S, E, add(E, mul(norm([-0.42, 0.95, -0.62]), 0.232)), { oben: [1, 0.1, 0.2], finger: [-0.3, 0.8, -0.75] }) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 40, knie: 45, heb: 140 }), PLATZ: 0, ...fest((m) => { matte(m, -0.78, 0.2, 0.36); querbank(m, E[2] + 0.115); }), KAMERA: { az: 16, el: 12, ziel: [0, 0.42, 0.04], breite: 2.0, hoehe: 1.35 } };
}
/** Auf der linken Seite liegend: der Unterarm sinkt Richtung Boden, die rechte Hand hilft nach */
export function sleeper() {
  const H = [0, SEITE, 0.05], o = { huefte: H, liegt: true, rumpf: 173, wende: 90, kopf: { neige: 26 }, einseitig: true }, V = [-0.055, 0, 0.02], b = amKoerper(rumpfLage(o).rumpf), S = b.p(add(J.schulter, V)), E = [S[0] + 0.28, MATTE + 0.04, S[2] + 0.03];
  const pose = (k) => {
    const w = mix(0, 56, k) * Math.PI / 180, d = [0, Math.cos(w), Math.sin(w)], W = add(E, mul(d, 0.232)), R = add(W, add([-0.085, 0, 0], mul([0, Math.sin(w), -Math.cos(w)], 0.052)));
    return figur({
      ...o, bein: { ober: [0.75, -0.04, 0.62], unter: [-0.62, 0, 0.78], streck: 30 }, beinRe: { ober: [-0.75, -0.16, 0.62], unter: [0.62, -0.14, 0.78], streck: 30 },
      arm: { ...ueber(S, E, W, { oben: [0, Math.sin(w), -Math.cos(w)], finger: d }), schulter: V }, armRe: { ort: [-R[0], R[1], R[2]], oben: [0, Math.sin(w), -Math.cos(w)], finger: [-1, 0, 0], pol: [0.2, 1, -0.4] },
    });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 35, knie: 40, heb: 70, einseitig: true }), PLATZ: 0, ...fest((m) => matte(m, -0.95, 0.85, 0.46)), KAMERA: { az: -40, el: 24, ziel: [0.05, 0.22, -0.06], breite: 2.1, hoehe: 1.15 } };
}

// ---------- Schultern bewegen ----------
/** Arm im Kreis bei g Grad (-90 = haengt, 0 = vorn, 90 = ueber Kopf, 180 = Rueckweg). Gerade nach hinten kommt keine Schulter:
 *  hinter dem Koerper schwingt der Arm deshalb weit zur Seite aus, vorn nur etwas. d: Richtung, h: Handruecken, p: Ellbogen */
const KREIS = schluessel([
  [-90, { d: [0.17, -1, 0.02], h: [1, 0, 0], p: [0.25, 0, -1] }], [-45, { d: [0.27, -0.72, 0.72], p: [0.3, -0.7, -0.7] }], [0, { d: [0.36, 0, 1], h: [1, 0.3, 0], p: [0.4, -1, 0] }], [48, { d: [0.34, 0.75, 0.68], p: [0.6, -0.6, 0.6] }],
  [90, { d: [0.24, 1, 0.04], h: [1, 0, -0.2], p: [0.4, 0, 1] }], [135, { d: [0.8, 0.72, -0.24], h: [0.5, -0.5, -0.8], p: [0.35, -0.7, 0.4] }], [180, { d: [1, 0.0, -0.44], h: [0, -0.25, -1], p: [0.1, -1, -0.5] }],
  [226, { d: [0.72, -0.72, -0.46], h: [0.45, 0.1, -1], p: [0.1, -0.4, -1] }], [270, { d: [0.17, -1, 0.02], h: [1, 0, 0], p: [0.25, 0, -1] }],
]);
/** eng: 0 bis 1, so viel naeher kommt der Arm oben an den Kopf */
const kreisArm = (S, g, eng = 0) => { const q = KREIS(g), d = norm(sub(q.d, [eng * 0.16 * smooth(20, 90, g) * (1 - smooth(90, 150, g)), 0, 0])); const v = [-0.012 * Math.max(0, d[2]), 0.018 * Math.max(0, d[1]) + 0.01 * Math.max(0, -d[2]), d[2] > 0 ? 0.03 * d[2] : 0.055 * d[2]]; // Schultergelenk kreist mit: vorn, hoch, hinten
  return { ort: add(add(S, add(v, blatt(d[1], d[2]))), mul(d, 0.506)), oben: ortho(q.h, d), finger: d, pol: q.p, schulter: v, blatt: true }; };
/** Beide Arme kreisen gestreckt nach vorn oben und hinten hinunter */
export function armkreisen() {
  const pose = (k) => { const g = -90 + 360 * k; return figur({ ...STAND, arm: kreisArm(schulter(), g) }); };
  return { ...kreisen(4.5), ...mitRuhe(pose, { heb: 90 }), PLATZ: [0, 1], ...OHNE, KAMERA: { ...GANZ, hoehe: 2.6, ziel: [0, 1.1, 0] } };
}
/** Ein Arm so langsam und so gross wie moeglich, der Rumpf bleibt still */
export function schulterCars() {
  const pose = (k) => { const g = -90 + 360 * k; return figur({ ...STAND, einseitig: true, arm: kreisArm(schulter(), g, 1), armRe: locker() }); };
  return { ...kreisen(8), ...mitRuhe(pose, { heb: 90, einseitig: true }), PLATZ: [1, 0, 2], ...OHNE, KAMERA: { ...GANZ, az: 22, hoehe: 2.6, ziel: [0, 1.1, 0] } };
}
/** Das Band mit breitem Griff gestreckt ueber den Kopf bis hinter den Koerper fuehren. Dabei dehnt es sich, die Haende gehen weiter auseinander */
export function bandUeberKopf() {
  const faust = (k) => { const S = schulter(), g = mix(-68, 218, k), GX = S[0] + 0.355 + 0.15 * smooth(10, 165, g), d = dirDeg(g), h = smooth(-0.1, 1, d[1]), r = Math.sqrt(0.566 ** 2 - (GX - S[0]) ** 2); return [GX, S[1] + 0.045 * h + d[1] * r, S[2] + d[2] * r]; };
  const pose = (k) => figur({ ...STAND, arm: { griff: faust(k), achse: [-1, 0, 0], blatt: true, schulter: [0, 0, -0.02 * smooth(0.6, 1, k)], pol: add([0.25, 0, 0], dirDeg(mix(-68, 218, k) - 90)) } });
  return {
    ...eigenerTakt({ T: 7, k: [[0.2, 0], [3.1, 1], [3.6, 1], [6.7, 0]], luft: [[0, 0], [1.7, 1], [3.4, 0], [5.2, 1], [6.9, 0]], last: [[0, 0.45], [2.4, 0.9], [4.4, 0.9], [6.8, 0.45]], phasen: [[0, 'hoch'], [1.75, 'hinten'], [3.5, 'ab'], [5.2, 'vorn']] }),
    ...mitRuhe(pose, { heb: 100, flach: false }), PLATZ: [1, 0], bewegt: (k) => { const p = faust(k); return [strecke([-p[0], p[1], p[2]], p)]; }, geraet: () => ({ fest: new Mesh().done(), teile: [gummiband().done()] }),
    KAMERA: { ...GANZ, hoehe: 2.6, ziel: [0, 1.1, 0] },
  };
}
/** Mit dem Ruecken an der Wand gleiten die Arme nach oben und zurueck */
export function wandGleiten() {
  const H = [0, 0.875, 0], S = add(amRumpf(H, 90, RUMPF), [J.schulter[0], 0, 0]), WZ = -0.122;
  const pose = (k) => {
    const h = smooth(-0.2, 1, k), a = mix(-14, 62, k) * Math.PI / 180, T = reich(S, [0, mix(0.2, 1, h), 0], 0), E = add(T, mul(norm([Math.cos(a), Math.sin(a), -0.12]), 0.285)), W = add(E, mul(norm([mix(0.02, -0.02, k), 1, -0.05]), 0.232));
    return figur({ huefte: H, rumpf: 90, bein: { knoechel: [0.13, 0.075, 0.17], vorn: [0.12, 0, 1], spitze: [0.15, 0, 1] }, arm: ueber(T, E, [W[0], W[1], WZ + 0.03], { oben: [0, 0, -1], finger: [0.02, 1, 0] }) });
  };
  return { ...mitRuhe(pose, { heb: 100 }), ablauf: ziehen, PLATZ: 0, ORTE: TRAPEZ_VORN, ...fest((m) => wand(m, WZ - 0.06, 0.6, 2.2)), KAMERA: { ...GANZ, az: 52, hoehe: 2.6, ziel: [0, 1.1, 0] } };
}
/** Liegestuetzposition, nur die Schulterblaetter bewegen sich */
export const schulterblatt = () => ({ ...stuetz({ blatt: true }), ablauf: ziehen, PLATZ: 0 });

// ---------- Handgelenke ----------
/** Der linke Arm ist nach vorn gestreckt, die Hand ist zur Faust geschlossen, die rechte Hand zieht sie heran. strecker: Handruecken nach vorn */
export function handDehnen(strecker) {
  // Der Rumpf dreht leicht zum gestreckten Arm, sonst reicht die rechte Hand nicht bis an die Finger
  const o = { ...STAND, dreh: 16, einseitig: true }, S = schulter(o), W = add(S, mul(norm([0.03 - S[0], -0.27, 0.42]), 0.506)), s = strecker ? 1 : -1;
  const pose = (k) => {
    const w = mix(8, 78, k) * Math.PI / 180, f = [0, -Math.sin(w), Math.cos(w)], oben = mul([0, Math.cos(w), Math.sin(w)], s), P = add(W, mul(f, 0.1)), n = [0, Math.cos(w), Math.sin(w)], R = add(add(P, mul(n, 0.042)), [-0.085, 0, 0]);
    return figur({ ...o, kopf: { nick: 18, dreh: -10 }, arm: { ort: W, oben, finger: f, pol: [strecker ? 0.5 : 0.1, -1, 0] }, armRe: { ort: [-R[0], R[1], R[2]], oben: n, finger: [-1, 0.05, 0], pol: [0.9, -0.8, -0.1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 60, einseitig: true }), PLATZ: 0, ...OHNE, KAMERA: { az: 28, el: 9, ziel: [0, 1.3, 0.2], breite: 1.15, hoehe: 1.1, schwenk: 11 } };
}
/** Beide Faeuste kreisen locker, die Unterarme bleiben ruhig */
export function handKreisen() {
  const S = schulter(), E = add(S, [0.035, -0.28, 0.03]), W = add(E, mul(norm([-0.22, 0.28, 1]), 0.232));
  const pose = (k) => { const w = 2 * Math.PI * k, f = norm([-0.2 + 0.42 * Math.sin(w), 0.22 + 0.8 * Math.cos(w), 1]); return figur({ ...STAND, kopf: { nick: 14 }, arm: ueber(S, E, W, { oben: ortho([0, 1, 0.1], f), finger: f, form: 'box' }) }); };
  return { ...kreisen(3.6), ...mitRuhe(pose, { heb: 45, form: 'box' }), PLATZ: 0, ...OHNE, KAMERA: { az: 46, el: 9, ziel: [0, 1.28, 0.14], breite: 1.15, hoehe: 1.1, schwenk: 11 } };
}

// ---------- Aufwaermen im Stand ----------
/** Arme waagerecht oeffnen und vor der Brust kreuzen, abwechselnd liegt der andere Arm oben */
export function armschwung() {
  const D = 2.2, T = 2 * D, S = schulter();
  const pose = (t) => {
    const q = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / D), oben = t < D / 2 || t > 1.5 * D ? 1 : -1, g = mix(-30, 112, q) * Math.PI / 180, b = mix(80, 8, smooth(0, 0.75, q)) * Math.PI / 180;
    // Vorn umarmt sich die Figur selbst, hinten ziehen die Schulterblaetter zusammen
    const arm = (s) => {
      const v = [mix(-0.01, -0.026, q), 0, mix(0.02, -0.042, q)], hoch = mix(0.2 * s - 0.03, 0.02, q), d = norm([Math.sin(g), hoch, Math.cos(g)]), u = norm([Math.sin(g - b), hoch * 0.6, Math.cos(g - b)]), T = add(S, add(v, blatt(d[1], d[2]))), E = add(T, mul(d, 0.285)), n = [Math.cos(g - b), 0.05, -Math.sin(g - b)];
      return { ort: add(E, mul(u, 0.228)), oben: n, finger: add(u, mul(n, -0.25 * (1 - q))), pol: norm(add(mul([Math.cos(g), 0, -Math.sin(g)], 1), [0, -0.35, 0])), schulter: v, blatt: true };
    };
    return figur({ ...STAND, rumpf: mix(86, 93, q), beuge: mix(7, -7, q), arm: arm(oben), armRe: arm(-oben), einseitig: false });
  };
  const zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return { ...eigenerTakt({ T, luft: zwei([[0, 0], [D / 2, 1], [D, 0]]), last: zwei([[0, 0.8], [D / 4, 0.5], [D / 2, 0.9], [D * 0.75, 0.5], [D, 0.8]]), phasen: [[0, 'hoch'], [D / 2, 'ab'], [D, 'hoch'], [1.5 * D, 'ab']] }), ...mitRuhe(pose, { heb: 80 }), PLATZ: [1, 0], ...OHNE, KAMERA: { ...GANZ, az: 56, breite: 2.1 } };
}
/** Rumpf im Stand zu beiden Seiten drehen, die Haende liegen vor der Brust */
export function rumpfdrehen() {
  const pose = (k) => {
    const q = k - 1, o = { ...STAND, huefte: [0, STEH - 0.006, 0], wende: 13 * q, dreh: 36 * q, kopf: { dreh: 9 * q } }, b = amKoerper(rumpfLage(o).rumpf), S = J.schulter;
    const arm = (b, y, z) => ueber(b.p(S), b.p([S[0] + 0.2, S[1] - 0.15, 0.1]), b.p([0.135, y, z]), { oben: b.v([0.15, 0.3, 1]), finger: b.v([-1, 0.02, 0.05]) });
    return figur({ ...o, arm: arm(b, 1.315, 0.235), armRe: arm(b.re, 1.285, 0.205) });
  };
  return { ...WECHSELN, ...mitRuhe(pose, { heb: 60 }), PLATZ: 1, ...OHNE, KAMERA: { ...GANZ, az: 62, hoehe: 2.2 } };
}
/** Brust und Schulter an der Wand: der ganze linke Arm liegt gestreckt an, der Koerper dreht sich auf */
export function wandBrust() {
  const W = 0.42;
  const lageVon = (k) => {
    // Die linke Schulter bleibt dicht an der Wand, der Koerper dreht sich um sie herum
    const o = { huefte: [0, 0.89, 0], rumpf: 90, wende: mix(72, 28, k), kopf: { dreh: mix(-14, -20, k) }, einseitig: true }, S = schulter(o);
    return { ...o, huefte: [W - mix(0.115, 0.07, k) - S[0], 0.89, -0.02 - S[2]] };
  };
  const M = lageVon(0.6).huefte, w = 48 * Math.PI / 180, c = Math.cos(w), s = Math.sin(w), fuss = (x, z, a) => ({ knoechel: [M[0] + x * c + z * s, 0.075, M[2] - x * s + z * c], v: [Math.sin(w + a), 0, Math.cos(w + a)] }), L = fuss(0.13, -0.05, 0.1), R = fuss(-0.13, 0.08, -0.35), re = ([x, y, z]) => [-x, y, z];
  const pose = (k) => {
    const o = lageVon(k), b = amKoerper(rumpfLage(o).rumpf), S = b.p(add(J.schulter, [-0.004, 0.012, -0.02 * k])), dx = W - 0.024 - S[0];
    // Alles um 180 Grad gedreht, sonst steht die Figur im Schatten der Wand
    return kippe(figur({
      ...o, bein: { knoechel: L.knoechel, vorn: L.v, spitze: L.v }, beinRe: { knoechel: re(R.knoechel), vorn: re(R.v), spitze: re(R.v) },
      arm: { ort: [W - 0.024, S[1] + 0.02, S[2] - Math.sqrt(0.508 ** 2 - dx * dx)], oben: [-1, 0, 0], finger: [0, 0.06, -1], pol: [-0.2, -1, 0], blatt: true, schulter: [0, 0, -0.02 * k] }, armRe: haengt(b.re),
    }), [[-1, 0, 0], Y, [0, 0, -1]], [0, 0, 0]);
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 60, einseitig: true }), PLATZ: 1, ...fest((m) => seitenwand(m, -W, -0.6, 0.85)), KAMERA: { az: -56, el: 13, ziel: [-0.12, 1.04, 0.06], breite: 1.85, hoehe: 2.35, schwenk: 9 } };
}
