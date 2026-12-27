// Bauch und Rumpf, zweiter Teil: Beinheben, Drehungen, Bauchroller, Dead Bug, Vierfuessler und die Uebungen am Kabelturm.
import { add, sub, mul, mix, norm, ortho, smooth, dirDeg, stufen } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { figur, amRumpf, beckenVon, rumpfLage, amKoerper, anSchlaefe, lage, RUMPF, X, Y, Z } from './haltung.js';
import { ziehen, senken, halten, WECHSELN } from './uebung.js';
import { matte, MATTE, LIEGE, SITZ_KNIE, KNIE_Y, HAND_Y, SPANN, klimmzugstange, STANGE, bauchroller, ROLLER } from './geraete.js';
import { kabelturm, amTurm, einhand } from './kabelturm.js';
import { flachArm } from './bruecke.js';

export const matteVon = (z0, z1, breit = 0.38) => () => { const m = new Mesh(); matte(m, z0, z1, breit); return { fest: m.done(), teile: [] }; };
export const OHNE = { bewegt: () => [], geraet: () => ({ fest: new Mesh().done(), teile: [] }) };
/** Ruhehaltung fuer das Netz: aufrecht, die Arme leicht abgespreizt. hueft, knie: so weit gebeugt; spreiz: Beine abgespreizt (Grad), fuer Haltungen mit weit offenen Beinen, sonst zieht sich die Innenseite der Oberschenkel lang; heb: Arme nach vorn (90) oder ueber Kopf (180) gehoben; flach, flachRe: Handform; einseitig: nur links leuchtet; helm: Haare, die unter einen Fahrradhelm passen; form: 'locker' fuer eine lose Hand; po: unter 1 flacheres Gesaess, wenn es bei tief gebeugter Huefte zu weit heraussteht */
export function ruhe({ hueft = 0, knie = 0, spreiz = 0, heb = 0, flach = true, flachRe = flach, einseitig = false, helm, po, form, formRe = form } = {}) {
  const g = heb - 90, d = norm(add(dirDeg(g), [0.3, 0, 0])), S = [J.schulter[0], J.schulter[1], 0];
  const arm = (f) => (heb ? { ...(f ? { ort: add(S, mul(d, 0.5)), oben: add([0.6, 0, 0], dirDeg(g + 90)), finger: d } : { griff: add(S, mul(d, 0.57)), achse: ortho([-1, 0, 0], d) }), pol: add([1, 0, 0], dirDeg(g - 90)) } : f ? { ort: [0.315, 0.965, 0.02], oben: [1, 0.12, 0], finger: [0.1, -1, 0.03], pol: [0.2, 0, -1] } : { griff: [0.32, 0.9, 0.02], achse: Z, pol: [0.2, 0, -1] });
  const aus = Math.max(0.03, Math.tan(spreiz * Math.PI / 180));
  return { ...figur({ huefte: [0, 0.93, 0], rumpf: 90, bein: { winkel: [-90 + hueft, -90 + hueft - knie, 6], x: aus, xu: spreiz ? 0.1 : 0.03 }, arm: { ...arm(flach), form }, armRe: { ...arm(flachRe), form: formRe }, einseitig }), ...(helm ? { helm } : {}), ...(po ? { po } : {}) };
}
/** pose mit eigener Ruhehaltung */
export const mitRuhe = (pose, o) => ({ REST: -1, pose: (k) => (k < 0 ? ruhe(o) : pose(k)) });

/** Beinheben an der Stange. art: gestreckt oder knie. Der Brustkorb bleibt haengen, das Becken rollt sich zum Schluss ein */
export function haengendHeben(art) {
  const B = [0, 1.125, 0], b = (k) => (art === 'knie' ? 48 : 46) * smooth(0.2, 1, k);
  const pose = (k) => {
    const vor = 0.05 * k, g = [B[0], B[1], B[2] + vor], n = 90 + 5 * k, [H, w] = beckenVon(g, n, b(k)), o = mix(-90, art === 'knie' ? 62 : 48, k);
    return figur({ huefte: H, rumpf: w, beuge: b(k), kopf: mix(-4, 8, k), bein: { winkel: [o, art === 'knie' ? mix(-96, -58, k) : o - 5, 26], x: 0.03, xu: 0.03 }, arm: { griff: [0.32, STANGE, 0], achse: [-1, 0, 0], pol: [0.9, -0.4, -0.5], fest: true } });
  };
  return { pose, REST: 0, ablauf: ziehen, PLATZ: 1, bewegt: () => [], geraet: () => { const m = new Mesh(); klimmzugstange(m); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 32, el: 7, ziel: [0, 1.2, 0.05], breite: 2.4, hoehe: 2.75 } };
}
export function beinhebenLiegend() {
  const H = [0, LIEGE, 0], S = amRumpf(H, 180, RUMPF);
  const pose = (k) => { const g = mix(9, 86, k); return figur({ huefte: H, rumpf: 180, liegt: true, bein: { winkel: [g, g - 4, 24], x: 0.02, xu: 0.02 }, arm: flachArm(S, 0.3) }); };
  return { pose, REST: 0.4, ablauf: ziehen, PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.92, 0.72), KAMERA: { az: 30, el: 12, ziel: [0, 0.45, 0], breite: 2.2, hoehe: 1.45 } };
}
/** Im Sitzen nach links und rechts drehen, die Haende sind vor der Brust verschraenkt */
export function russisch() {
  const pose = (k) => {
    const s = k - 1, o = { huefte: [0, SITZ_KNIE + 0.016, -0.12], liegt: true, rumpf: 132, beuge: 14, dreh: 42 * s, wende: 8 * s }, b = amKoerper(rumpfLage(o).rumpf), t = 1.2 - 0.07 * Math.abs(s);
    const fuss = { knoechel: [0.09, MATTE + 0.082, 0.52], vorn: [0.1, 1, 0], sohle: [0, 0.96, -0.28], spitze: [0.1, 0.28, 0.96] };
    return figur({ ...o, kopf: 8, bein: fuss, beinRe: fuss, einseitig: false, arm: { griff: b.p([0.028 + 0.1 * s, t + 0.025, 0.31]), achse: b.v([-0.15, 1, 0.3]), pol: b.v([1, -0.8, -0.1]) }, armRe: { griff: b.re.p([0.028 - 0.1 * s, t - 0.045, 0.31]), achse: b.re.v([-0.15, 1, 0.3]), pol: b.re.v([1, -0.8, -0.1]) } });
  };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 45, knie: 40, flach: false }), PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.62, 0.78), KAMERA: { az: 48, el: 12, ziel: [0, 0.42, -0.05], breite: 1.9, hoehe: 1.45 } };
}
/** Haende an den Schlaefen, am Kopf der Haltung o gemessen */
export function schlaefen(o) {
  const k = amKoerper(figur({ ...o, bein: { winkel: [0, -90, 0] }, arm: { ort: [0.3, 1, 0], oben: Y, finger: Z, pol: Y } }).kopf);
  return { arm: anSchlaefe(k), armRe: anSchlaefe(k.re) };
}
/** Im Liegen: ein Knie kommt zum Koerper, der Brustkorb dreht sich ihm entgegen, bis der Ellbogen der anderen Seite das Knie beruehrt */
export function fahrrad() {
  const pose = (k) => {
    const s = k - 1, a = smooth(0, 1, Math.abs(s)), o = { huefte: [0, LIEGE, 0], liegt: true, rumpf: 180, beuge: mix(44, 50, a), dreh: 39 * s, neige: -12 * s, kopf: mix(10, 18, a) }, bein = (v) => { const g = mix(20, 106, v); return { winkel: [g, mix(15, 24, v), 24], x: 0.02, xu: 0.02 }; };
    // q: amKoerper() des Kopfs, v: 1 = dieser Ellbogen geht nach vorn zum Knie, der andere bleibt offen
    const kopf = amKoerper(figur({ ...o, bein: { winkel: [0, -90, 0] }, arm: { ort: [0.3, 1, 0], oben: Y, finger: Z, pol: Y } }).kopf), m = (a, b, v) => a.map((x, i) => mix(x, b[i], v));
    // Vorn liegt die Hand am Kopf entlang nach hinten, damit das Handgelenk gerade bleibt
    const arm = (q, v) => ({ ort: q.p(m([0.206, 1.655, 0.004], [0.114, 1.65, 0.085], v)), oben: q.v(m([0.45, 0.8, -0.3], [1, 0.15, 0.1], v)), finger: q.v(m([-0.85, 0.5, 0.12], [-0.22, 0.4, -0.9], v)), pol: q.v(m([1, -0.25, 0.25], [-0.25, -0.5, 1], v)) });
    return figur({ ...o, arm: arm(kopf, smooth(0, 1, -s)), armRe: arm(kopf.re, smooth(0, 1, s)), bein: bein((1 + s) / 2), beinRe: bein((1 - s) / 2), einseitig: false });
  };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 50, knie: 40, heb: 110 }), PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.92, 0.66), KAMERA: { az: 34, el: 14, ziel: [0, 0.32, 0], breite: 2.1, hoehe: 1.3 } };
}
/** Kniend mit dem Bauchroller nach vorn, der Koerper streckt sich bis kurz ueber den Boden */
export function roller() {
  const K = [0, KNIE_Y, -0.5], a = (k) => mix(97, 36, k), H = (k) => add(K, mul(dirDeg(a(k)), L.oberschenkel)), w = (k) => mix(24, -4, k), b = (k) => mix(30, 6, k);
  const rad = (k) => { // so weit vorn, wie die Arme reichen
    const S = amKoerper(rumpfLage({ huefte: H(k), rumpf: w(k), beuge: b(k) }).rumpf).p([0, J.schulter[1], 0]), h = S[1] - ROLLER, r = mix(0.578, 0.588, k);
    return [0, ROLLER, S[2] + Math.sqrt(Math.max(0.0004, r * r - h * h - 0.0036))];
  };
  const pose = (k) => { const r = rad(k); return figur({ huefte: H(k), rumpf: w(k), beuge: b(k), kopf: mix(0, -6, k), bein: { winkel: [a(k) + 180, 180, SPANN], x: 0.03, xu: 0 }, arm: { griff: [0.135, r[1], r[2]], achse: [-1, 0, 0], pol: [1, 0.35, -0.3], fest: true } }); };
  return {
    ...mitRuhe(pose, { hueft: 30, knie: 40, heb: 120, flach: false }), ablauf: senken, PLATZ: 0,
    bewegt: (k) => { const r = rad(k), g = (r[2] - rad(0)[2]) / ROLLER, c = Math.cos(g), s = Math.sin(g); return [lage(X, [0, c, s], [0, -s, c], r)]; },
    geraet: () => { const m = new Mesh(); matte(m, -1.08, -0.16, 0.34); return { fest: m.done(), teile: [bauchroller().done()] }; },
    KAMERA: { az: 30, el: 10, ziel: [0, 0.38, 0.08], breite: 2.4, hoehe: 1.45 },
  };
}
/** Auf dem Ruecken: ein Arm und das Bein der anderen Seite strecken sich, der Rumpf bleibt still */
export function kaefer() {
  const H = [0, LIEGE, 0], S = amRumpf(H, 180, RUMPF);
  const arm = (v) => { const d = dirDeg(mix(90, 170, v)); return { ort: add([0.2, S[1], S[2]], mul(d, mix(0.5, 0.55, v))), oben: [1, 0, 0], finger: d, pol: add([0.5, 0, 0], dirDeg(mix(0, 80, v))) }; };
  const bein = (v) => ({ winkel: [mix(90, 9, v), mix(0, 5, v), 18], x: 0.02, xu: 0.02 });
  const pose = (k) => { const l = Math.max(0, k - 1), r = Math.max(0, 1 - k); return figur({ huefte: H, rumpf: 180, liegt: true, kopf: 2, bein: bein(r), beinRe: bein(l), arm: arm(l), armRe: arm(r), einseitig: false }); };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 120 }), PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.98, 0.78), KAMERA: { az: 30, el: 14, ziel: [0, 0.34, -0.02], breite: 2.35, hoehe: 1.35 } };
}
/** Vierfuesslerstand: Mitte bei z, die Haende unter den Schultern. Liefert Huefte, Neigung und die Orte von Hand und Schulter */
export const VIER = (z = -0.22) => { const H = [0, KNIE_Y + L.oberschenkel, z], w = 2.2, S = amRumpf(H, w, RUMPF); return { H, w, S, hand: [0.205, HAND_Y, S[2] + 0.01], arm: { ort: [0.205, HAND_Y, S[2] + 0.01], oben: Y, finger: [-0.05, 0, 1], pol: [0.5, 0, -1] }, bein: { winkel: [-90, 180, SPANN] } }; };
export function vierfuessler() {
  const V = VIER(), steht = { ...V.arm, blatt: true }, ab = sub(V.arm.ort, add([0.205, V.S[1], V.S[2]], mul(dirDeg(-88), 0.492))), hebe = (v) => { const d = dirDeg(mix(-88, 6, v)); return { ort: add(add([0.205, V.S[1], V.S[2]], mul(d, mix(0.492, 0.555, v))), mul(ab, 1 - v)), oben: add(mul(X, smooth(0.3, 0.9, v)), mul(Y, 1 - smooth(0.2, 0.9, v))), finger: add(mul(d, smooth(0.1, 0.7, v)), mul(Z, 1 - smooth(0.1, 0.7, v))), pol: add([0.5, 0, 0], dirDeg(mix(180, 270, v))), blatt: true }; };
  const bein = (v) => ({ winkel: [mix(-90, -181, v), mix(-180, -181, v), mix(74, 24, v)] });
  const pose = (k) => { const l = Math.max(0, k - 1), r = Math.max(0, 1 - k); return figur({ huefte: V.H, rumpf: V.w, kopf: -4, bein: bein(r), beinRe: bein(l), arm: l > 0 ? hebe(l) : steht, armRe: r > 0 ? hebe(r) : steht, einseitig: false }); };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 120 }), PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.95, 0.66), KAMERA: { az: 30, el: 13, ziel: [0, 0.4, -0.06], breite: 2.4, hoehe: 1.3 } };
}
/** Hollow Hold: nur der untere Ruecken liegt auf, Arme und Beine schweben */
export function hohl() {
  const pose = (k) => {
    const o = { huefte: [0, LIEGE + 0.002 * k, 0], liegt: true, rumpf: 180, beuge: 30 }, b = amKoerper(rumpfLage(o).rumpf), d = b.v([0, 1, 0.12]);
    return figur({ ...o, kopf: 6, bein: { winkel: [17 + k, 14 + k, 34], x: 0, xu: 0 }, arm: { ort: add(b.p([0.175, J.schulter[1], 0]), mul(d, 0.555)), oben: b.v([0.4, 0, -1]), finger: d, pol: b.v([1, 0, 0.4]) } });
  };
  return { ...mitRuhe(pose, { hueft: 25, knie: 10, heb: 150 }), ablauf: halten, PLATZ: 0, bewegt: () => [], geraet: matteVon(-1.02, 0.7), KAMERA: { az: 30, el: 11, ziel: [0, 0.28, -0.06], breite: 2.5, hoehe: 1.2 } };
}
/** Sit-up: erst rollt sich der Brustkorb ein, dann hebt sich der ganze Rumpf bis zu den Knien */
export function situp() {
  const pose = (k) => {
    const o = { huefte: [0, LIEGE - 0.018 * smooth(0.15, 0.95, k), 0], liegt: true, rumpf: stufen(k, [[0, 180], [0.3, 178], [1, 108]]), beuge: stufen(k, [[0, 0], [0.42, 38], [1, 24]]), kopf: stufen(k, [[0, 0], [0.3, 14], [1, 6]]) };
    return figur({ ...o, bein: { knoechel: [0.12, 0.075 + MATTE, 0.42], vorn: [0.08, 1, 0.2], spitze: [0.1, 0, 1] }, arm: schlaefen(o).arm });
  };
  return { pose, REST: 0, ablauf: ziehen, PLATZ: 0, bewegt: () => [], geraet: matteVon(-0.92, 0.66), KAMERA: { az: 30, el: 11, ziel: [0, 0.42, -0.1], breite: 2.05, hoehe: 1.45 } };
}

// ---------- Am Kabelturm, seitlich dazu ----------
/** Beide Faeuste uebereinander am Griff. p: Ort in der Welt */
const beide = (p, achse, pol, a) => { if (!a) return { arm: { griff: add(p, [0, 0.028, 0]), achse, pol }, armRe: { griff: [-p[0], p[1] - 0.045, p[2]], achse: [-achse[0], achse[1], achse[2]], pol } }; const u = add(p, mul(a, 0.032)), v = add(p, mul(a, -0.044)); return { arm: { griff: u, achse: a, pol }, armRe: { griff: [-v[0], v[1], v[2]], achse: [-a[0], a[1], a[2]], pol } }; }; // a: Achse des Griffs, wenn die Arme steil nach oben oder unten zeigen
/** Kabelrotation: die Arme bleiben auf Brusthoehe lang, der Rumpf dreht vom Turm weg */
export function kabeldrehung() {
  const HOCH = 1.27, T = kabelturm({ ort: [-1.15, 0.12], zu: [1, 0], hoehe: HOCH });
  const pose = (k) => {
    const o = { huefte: [mix(-0.03, 0.03, k), 0.885, -0.03], rumpf: 88, wende: mix(-18, 16, k), dreh: mix(-30, 28, k), kopf: 0 }, b = amKoerper(rumpfLage(o).rumpf), M = b.p([0, J.schulter[1], 0]), p = add(M, mul(b.v([0, 0, 1]), 0.49));
    p[1] = HOCH;
    return figur({ ...o, bein: { knoechel: [0.22, 0.075, 0], vorn: [mix(0, 0.4, k), 0, 1], spitze: [mix(0.1, 0.3, k), 0, 1] }, beinRe: { knoechel: [0.22, 0.075, 0], vorn: [mix(0.4, 0, k), 0, 1], spitze: [mix(0.3, 0.1, k), 0, 1] }, einseitig: false, ...beide(p, [0, 1, 0], [0.8, -0.7, 0]) });
  };
  return { ...mitRuhe(pose, { flach: false }), ablauf: ziehen, PLATZ: 0, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 58, el: 9, ziel: [-0.38, 1.02, 0.05], breite: 2.5, hoehe: 2.35, schwenk: 10 } };
}
/** Pallof Press: das Kabel zieht zur Seite, Arme und Rumpf bleiben gerade */
export function pallof() {
  const HOCH = 1.2, T = kabelturm({ ort: [-1.15, 0.1], zu: [1, 0], hoehe: HOCH });
  const pose = (k) => { const p = [0.0, HOCH - 0.01, mix(0.21, 0.462, k)], f = { knoechel: [0.2, 0.075, 0], vorn: [0.25, 0, 1], spitze: [0.2, 0, 1] }; return figur({ huefte: [0, 0.89, -0.03], rumpf: 88, bein: f, beinRe: f, einseitig: false, ...beide(p, [0, 1, 0], [0.8, -0.72, -0.25]) }); };
  return { ...mitRuhe(pose, { flach: false }), ablauf: ziehen, PLATZ: 0, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 56, el: 8, ziel: [-0.4, 1.02, 0.05], breite: 2.5, hoehe: 2.35, schwenk: 10 } };
}
/** Holzhacker: von oben rechts nach unten links, der ganze Koerper dreht mit */
export function holzhacker() {
  const T = kabelturm({ ort: [-1.02, 0.84], zu: [0.85, -0.53], hoehe: 1.95 }); // schraeg vorn, so laeuft das Seil bis zum Schluss vor Kopf und Armen
  const pose = (k) => {
    // Erst dreht das Becken und das Gewicht wandert aufs linke Bein, dann folgen Brustkorb und Arme
    const v = smooth(0, 0.8, k), n = smooth(0.12, 1, k), o = { huefte: [mix(-0.07, 0.08, v), mix(0.9, 0.8, k), mix(-0.02, -0.05, k)], rumpf: mix(90, 75, k), wende: mix(-32, 32, v), dreh: mix(-28, 26, n), beuge: mix(-4, 18, k), kopf: { nick: mix(-10, 12, k) } }, b = amKoerper(rumpfLage(o).rumpf);
    const M = b.p([0, J.schulter[1], 0]), g = mix(32, -58, n), d = add(b.v([0, 0, Math.cos(g * Math.PI / 180)]), [0, Math.sin(g * Math.PI / 180), 0]), p = add(M, mul(d, 0.455));
    return figur({ ...o, bein: { knoechel: [0.24, 0.075, 0], vorn: [mix(0.15, 0.5, v), 0, 1], spitze: [0.3, 0, 1] }, beinRe: { knoechel: [0.24, 0.075, 0], vorn: [mix(0.4, 0, k), 0, 1], spitze: [mix(0.3, 0.05, k), 0, 1] }, einseitig: false, ...beide(p, [0, 1, 0.35], [0.8, -0.7, 0], ortho(Y, norm(d))) });
  };
  return { ...mitRuhe(pose, { flach: false }), ablauf: ziehen, PLATZ: 0, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 58, el: 8, ziel: [-0.35, 1.08, 0.05], breite: 2.6, hoehe: 2.45, schwenk: 10 } };
}
