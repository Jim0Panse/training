// Beweglichkeit fuer Huefte, Beine und Fuesse: Beinpendel, Adduktoren, Beinrueckseite, Oberschenkel vorne, Waden, Fuesse, Hund und Raupe.
import { add, sub, mul, mix, norm, ortho, len, smooth, dirDeg, toWorld, ik, schluessel, stufen, fliessend } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { figur, amKoerper, amRumpf, rumpfLage, ballen, kippe, strecke, lage, entlang, RUMPF, X, Y, Z } from './haltung.js';
import { DEHNEN, WECHSELN, kreisen, eigenerTakt, ziehen } from './uebung.js';
import { matte, MATTE, LIEGE, SITZ, SEITE, KNIE_Y, HAND_Y, SPANN, wand, seitenwand, kasten, kettlebell, gummiband } from './geraete.js';
import { STEH } from './frei.js';
import { mitRuhe, OHNE, VIER, matteVon } from './rumpf.js';
import { anHuefte } from './schulter.js';

const BEIN = 0.852;
const N = (x, y, z) => [-x, y, z];
const fest = (bau) => ({ bewegt: () => [], geraet: () => { const m = new Mesh(); bau(m); return { fest: m.done(), teile: [] }; } });
const aufMatte = (z0, z1, breit) => ({ bewegt: () => [], geraet: matteVon(z0, z1, breit) });
const loese = (f, a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; };
const schulter = (o, s = 1) => amKoerper(rumpfLage(o).rumpf).p([J.schulter[0] * s, J.schulter[1], J.schulter[2]]);
const aufHoehe = (o, y, von = -60, bis = 90) => ({ ...o, rumpf: loese((w) => schulter({ ...o, rumpf: w }, 0)[1] - y, von, bis) });
/** Punkt auf dem Weg von S nach P, hoechstens l entfernt */
const bis = (S, P, l = 0.5) => { const d = sub(P, S), n = len(d); return n <= l ? P : add(S, mul(d, l / n)); };
const kniet = (K, H, unter = [0, 0, -1], streck = SPANN) => ({ ober: sub(K, [J.huefte[0], H[1], H[2]]), unter, streck, vorn: [0, -0.2, 1] });
const ueberKnie = (K, g) => [0, K[1] + L.oberschenkel * Math.cos(g * Math.PI / 180), K[2] + L.oberschenkel * Math.sin(g * Math.PI / 180)];
/** Fuss auf der Ferse, die Spitze um g Grad angehoben */
const ferse = (g) => { const r = g * Math.PI / 180; return { sohle: [0, Math.cos(r), -Math.sin(r)], spitze: [0.05, Math.sin(r), Math.cos(r)] }; };

// ---------- Stand auf dem rechten Bein, die rechte Hand an der Wand ----------
const EINBEIN = [-0.02, STEH + 0.012, 0];
/** Linke Hand an der Huefte, wenn sie ueber dem Standbein zur Seite versetzt ist */
const anHueftbein = (H) => { const a = anHuefte([0, H[1], H[2]]); return { ...a, ort: add(a.ort, [H[0] - 0.012, 0, 0]), finger: [-0.25, -0.45, 1] }; };
const STANDBEIN = { knoechel: [0.075, 0.075, 0], vorn: [0.05, 0, 1], spitze: [0.12, 0, 1] };
const AN_WAND = { ort: [0.56, 1.33, 0.14], oben: [-1, 0, 0], finger: [0, 1, 0.3], pol: [0.2, -1, -0.4] };
const neben = fest((m) => seitenwand(m, -0.581, -0.4, 0.55));
const WKAMERA = { az: 44, el: 8, ziel: [0, 0.98, 0], breite: 1.95, hoehe: 2.25 };
/** Hin und her schwingen, k ist die Zeit in Sekunden: 0 = hinten, die Haelfte = vorn */
const SCHWUNG = 1.7, PENDEL = eigenerTakt({ T: SCHWUNG, luft: [[0, 0], [SCHWUNG / 2, 1], [SCHWUNG, 0]], last: [0.9, 0.5, 0.9, 0.5, 0.9].map((v, i) => [SCHWUNG * i / 4, v]), phasen: [[0, 'hoch'], [SCHWUNG / 2, 'ab']] });

/** Das linke Bein schwingt an der Wand entlang nach vorn und hinten, die linke Hand haelt sich fest. Alles um 180 Grad gedreht, damit die Wand hinten steht */
export function pendelVor() {
  // v: Tempo, + nach vorn. Vorwaerts haengt der Unterschenkel nach und schnellt dann heraus, das Becken geht mit und die Schultern halten dagegen
  const pose = (t) => {
    const u = 2 * Math.PI * t / SCHWUNG, k = 0.5 - 0.5 * Math.cos(u), v = Math.sin(u), g = mix(-131, 0, k), b = mix(34, 4, k) + v * v * (43 + 8 * v), a = anHuefte(EINBEIN);
    return kippe(figur({ huefte: EINBEIN, rumpf: mix(79, 96, k), beuge: mix(-7, 4, k), wende: mix(7, -7, k), dreh: mix(-7, 7, k), kopf: mix(-4, 2, k), einseitig: true, bein: { winkel: [g, g - b, mix(26, 6, k) - 25 * v * v], x: 0.02, xu: 0.02 }, beinRe: STANDBEIN, arm: AN_WAND, armRe: { ...a, ort: add(a.ort, [0.008, 0, 0]) } }), [[-1, 0, 0], Y, [0, 0, -1]], [0, 0, 0]);
  };
  return { ...PENDEL, ...mitRuhe(pose, { hueft: 20, knie: 25, heb: 45, einseitig: true }), PLATZ: [1, 0], ...fest((m) => seitenwand(m, -0.581, -0.6, 0.45)), KAMERA: { ...WKAMERA, az: -32, breite: 2.1 } };
}
/** Der linke Fuss kreist im Sprunggelenk, das Bein bleibt ruhig */
export function fussKreisen() {
  const H = EINBEIN, K = add([J.huefte[0] + H[0], H[1], H[2]], mul(norm([0.05, -0.62, 0.8]), L.oberschenkel)), A = add(K, mul(norm([0, -1, 0.3]), L.unterschenkel));
  const pose = (k) => {
    const w = 2 * Math.PI * k, s = Math.sin(w), spitze = norm([0.02 + 0.5 * s, 0.0 + 0.62 * Math.cos(w), 1]), sohle = ortho([-0.42 * s + 0.06, 1, 0], spitze); // die Sohle kippt mit
    return figur({ huefte: H, rumpf: 90, kopf: 12, einseitig: true, bein: { knoechel: A, vorn: [0.05, 0.4, 1], sohle, spitze }, beinRe: STANDBEIN, arm: anHueftbein(H), armRe: AN_WAND });
  };
  return { ...kreisen(3.2), ...mitRuhe(pose, { hueft: 30, knie: 35, heb: 45, einseitig: true }), PLATZ: 1, ...neben, KAMERA: { az: 36, el: 9, ziel: [0.03, 0.42, 0.18], breite: 1.15, hoehe: 1.08 } };
}

// ---------- Huefte und Adduktoren ----------
/** Vierfuesslerstand: das linke Knie kreist nach aussen, hinten und zurueck */
export function vierKreis() {
  const V = VIER(), bei = schluessel([
    [0, { o: [0.04, -1, 0.34], u: [0, 0.14, -1] }], [0.26, { o: [0.62, -0.8, 0.48], u: [0.05, 0.1, -1] }], [0.48, { o: [0.92, -0.6, -0.08], u: [0.08, 0.08, -1] }],
    [0.72, { o: [0.42, -0.42, -0.9], u: [0.02, 0.45, -0.8] }], [0.88, { o: [0.1, -0.8, -0.62], u: [0, 0.2, -1] }], [1, { o: [0.04, -1, 0.34], u: [0, 0.14, -1] }],
  ]);
  const pose = (k) => { const s = bei(k), a = Math.sin(Math.PI * k); return figur({ huefte: [-0.018 * a, V.H[1], V.H[2]], rumpf: V.w, kipp: 0, kopf: -4, einseitig: true, bein: { ober: s.o, unter: s.u, streck: 50 }, beinRe: V.bein, arm: V.arm }); };
  return { ...kreisen(5), ...mitRuhe(pose, { hueft: 45, knie: 45, heb: 60, einseitig: true }), PLATZ: 0, ...aufMatte(-0.78, 0.6), KAMERA: { az: -26, el: 13, ziel: [0.04, 0.4, -0.2], breite: 2.15, hoehe: 1.3 } };
}
/** Breiter Stand: tief auf ein Bein, das andere bleibt gestreckt und zeigt mit den Zehen nach oben */
export function kosak() {
  const FX = 0.52, pose = (k) => {
    const s = k - 1, u = Math.abs(s), t = smooth(0, 1, u), H = [0.35 * s, mix(0.795, 0.335, t), mix(-0.02, -0.17, t)];
    const o = { huefte: H, rumpf: mix(88, 63, t), beuge: 10 * t, kopf: mix(0, -14, t) }, b = amKoerper(rumpfLage(o).rumpf);
    const bein = (v) => { // v 1 = tief, -1 = gestreckt
      const g = smooth(0.15, 0.95, -v), q = Math.max(0, v);
      return { knoechel: [FX, 0.075 + 0.002 * g, 0], vorn: norm([mix(0.32, 0.62, q) * (1 - g) + 0.15 * g, g, 1 - 0.55 * g]), sohle: norm([-0.95 * g, 1 - 0.62 * g, 0]), spitze: norm([mix(0.3, 0.42, q) * (1 - g) + 0.3 * g, 0.95 * g, 1 - 0.55 * g]) };
    };
    const arm = (q) => ({ ort: q.p([0.026, 1.27, 0.29]), oben: q.v([1, 0, 0]), finger: q.v([0, 0.9, 0.5]), pol: q.v([1, -1, 0]) });
    return figur({ ...o, einseitig: false, bein: bein(s), beinRe: bein(-s), arm: arm(b), armRe: arm(b.re) });
  };
  return { ...WECHSELN, ...mitRuhe(pose, { hueft: 45, knie: 40, heb: 60 }), PLATZ: [1, 0], ...OHNE, KAMERA: { az: 64, el: 9, ziel: [0, 0.82, 0], breite: 1.95, hoehe: 2.0 } };
}
/** Auf dem rechten Knie, das linke Bein zur Seite gestreckt: das Gesaess schiebt nach hinten und kommt wieder */
export function schaukeln() {
  const V = VIER(-0.12), K = [0.095, KNIE_Y, V.H[2]], F = [0.8, 0.075, V.H[2] + 0.01];
  const pose = (k) => {
    const H = ueberKnie(K, mix(2, -48, k)), o = aufHoehe({ huefte: H, beuge: 0, kopf: -6 }, mix(0.505, 0.4, k)), S = schulter(o);
    return figur({ ...o, einseitig: true, bein: { knoechel: F, vorn: [0.1, 0.6, 1], spitze: [0.12, 0, 1] }, beinRe: kniet(K, H), arm: { ort: bis(S, [0.205, HAND_Y, V.S[2] + 0.06], 0.503), oben: Y, finger: [-0.05, 0, 1], pol: [0.5, 0.2, -1] } });
  };
  return { ...mitRuhe(pose, { hueft: 40, knie: 30, heb: 80, einseitig: true }), ablauf: ziehen, PLATZ: 0, ...aufMatte(-0.7, 0.7, 0.42), KAMERA: { az: 48, el: 14, ziel: [0.14, 0.32, 0.02], breite: 1.85, hoehe: 1.2 } };
}
/** Sitz mit weit gegraetschten Beinen, der Oberkoerper neigt sich nach vorn */
export function graetsche() {
  const H = [0, SITZ, -0.24], pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: mix(88, 58, k), beuge: mix(6, 26, k), kopf: mix(0, -4, k) }, S = schulter(o), h = smooth(0.1, 0.9, k);
    return figur({ ...o, bein: { winkel: [-2, -2.6, 4], x: 0.86, xu: 0.86 }, arm: { ort: bis(S, [mix(0.27, 0.15, h), mix(0.2, HAND_Y, h), mix(-0.01, S[2] + 0.24, h)], 0.495), oben: norm([0.25 * (1 - h), 1, 0]), finger: [mix(0.45, -0.05, h), -0.12 * (1 - h), 1], pol: [1, 0.15, -0.6] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 20, heb: 45 }), PLATZ: [1, 0], ...aufMatte(-0.58, 0.62, 0.72), KAMERA: { az: 58, el: 17, ziel: [0, 0.32, 0.04], breite: 1.85, hoehe: 1.25 } };
}

// ---------- Beinrueckseite ----------
/** Die linke Ferse steht vorn, die Huefte schiebt nach hinten, beide Haende stuetzen auf dem rechten Oberschenkel */
export function fersenDehnung() {
  const A = [0.1, 0.068, 0.27];
  const pose = (k) => {
    // Die Huefte liegt immer so hoch, dass das vordere Bein fast gestreckt ist
    const kn = add(A, [0, 0.012 + 0.03 * k, 0]), z = mix(-0.09, -0.235, k), o = { huefte: [0, kn[1] + Math.sqrt(0.846 ** 2 - (kn[2] - z) ** 2), z], rumpf: mix(80, 47, k), kopf: mix(-4, -16, k), einseitig: true }, bein = { knoechel: kn, vorn: [0.05, 0.3, 1], ...ferse(mix(12, 32, k)) }, beinRe = { knoechel: [0.1, 0.075, -0.1], vorn: [0.1, 0, 1], spitze: [0.12, 0, 1] };
    // Jede Hand liegt auf ihrem Oberschenkel: aufrecht weiter oben, beim Vorneigen gleitet sie nach unten
    const f = figur({ ...o, bein, beinRe, arm: anHuefte([0, 0.9, 0]) }), S = schulter(o);
    const hand = ({ ober, unter }, x) => ({ ort: entlang(S, (t) => add(unter.o, add(add(mul(ober.Y, t), mul(ober.Z, 0.078)), [x, 0, 0])), 0.09, 0.4), oben: ober.Z, finger: add(mul(ober.Y, -1), [-0.15, 0, 0]), pol: [1, 0.1, -0.6] });
    return figur({ ...o, bein, beinRe, arm: hand(f, 0.012), armRe: hand(f.re, 0.012) });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 35, knie: 20, heb: 40, einseitig: true }), PLATZ: 1, ...OHNE, KAMERA: { az: 14, el: 8, ziel: [0, 0.84, 0.03], breite: 1.8, hoehe: 2.0 } };
}
/** Sitz mit gestreckten Beinen, die Haende wandern zu den Fuessen */
export function vorbeugeSitz() {
  const H = [0, SITZ, -0.4], pose = (k) => {
    const o = { huefte: H, liegt: true, rumpf: mix(90, 52, k), beuge: mix(5, 47, k), kopf: mix(0, 8, k) }, S = schulter(o), g = smooth(0, 0.88, k); // die Haende sind frueh an den Zehen und bleiben dort, der Rumpf sinkt weiter
    return figur({ ...o, bein: { winkel: [-1.8, -2.2, 2], x: 0.01, xu: 0.01 }, arm: { ort: bis(S, [mix(0.15, 0.115, g), mix(0.2, 0.282, smooth(0.45, 1, g)), mix(-0.04, 0.418, g)], 0.5), oben: [0.3 * (1 - g), 1, 0.35 * g], finger: [-0.05 * (1 - g), mix(-0.02, -0.2, g), 1], pol: [1, 0.1, -0.5] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 45, knie: 15, heb: 55 }), PLATZ: 1, ...aufMatte(-0.72, 0.72), KAMERA: { az: 14, el: 12, ziel: [0, 0.34, 0.02], breite: 1.75, hoehe: 1.2 } };
}
/** Rueckenlage: das Band liegt um den linken Fuss, beide Haende ziehen das gestreckte Bein heran */
export function bandBein() {
  const H = [0, LIEGE, 0.1], S = amRumpf(H, 180, RUMPF);
  const teil = (k) => {
    const g = mix(58, 93, k), o = { huefte: H, liegt: true, rumpf: 180, kopf: 4, einseitig: true, bein: { winkel: [g, g - 2.5, -4], x: 0, xu: 0 }, beinRe: { winkel: [-1.4, -1.8, 14], x: 0.02, xu: 0.02 } }, G = [0.1, S[1] + mix(0.32, 0.29, k), S[2] + mix(0.3, 0.2, k)];
    return { ...o, arm: { griff: G, achse: [-0.7, 0.6, -0.1], pol: [1, -0.6, -0.1] } }; // das Band laeuft quer durch die Faust und an der Daumenseite zum Fuss
  };
  const pose = (k) => figur(teil(k));
  return {
    ...DEHNEN, ...mitRuhe(pose, { hueft: 50, knie: 20, heb: 60, flach: false, einseitig: true }), PLATZ: 0,
    bewegt: (k) => { const f = pose(k), s = (x) => toWorld(f.fuss, [x, 0.004, 0.09]), a = s(0.142), b = s(0.056), l = add(f.griff.o, mul(f.griff.Y, J.faust[1] - J.handgelenk[1])), r = ([x, y, z]) => [-x, y, z];
      const u = sub(l, mul(f.griff.stab, 0.05)), e = add(u, [0.012, -0.1, -0.015]), o = add(l, mul(f.griff.stab, 0.05)); // unter der Faust haengt das Ende herunter
      return [strecke(u, o), strecke(r(u), r(o)), strecke(o, a), strecke(r(o), b), strecke(b, a), strecke(u, e), strecke(r(u), r(e))]; },
    geraet: () => { const m = new Mesh(); matte(m, -0.8, 1.05); return { fest: m.done(), teile: Array.from({ length: 7 }, () => gummiband().done()) }; },
    KAMERA: { az: 20, el: 11, ziel: [0, 0.46, 0.08], breite: 2.1, hoehe: 1.45 },
  };
}
/** Wirbel fuer Wirbel abrollen, die Kettlebell haengt senkrecht unter den Schultern */
export function jefferson() {
  const KA = 0.3, faust = (o) => { const S = schulter(o, 0), v = smooth(50, 92, o.rumpf - o.beuge); return [0, S[1] - mix(0.548, 0.5, v), S[2] + mix(0.012, 0.2, v)]; };
  const lageVon = (k) => ({ huefte: [0, KA + STEH, mix(0, -0.1, smooth(0.3, 1, k))], rumpf: stufen(k, [[0, 90], [0.35, 88], [1, 42]]), beuge: stufen(k, [[0, 0], [0.55, 52], [1, 74]]), kopf: stufen(k, [[0, 0], [0.25, 30], [1, 22]]) });
  const pose = (k) => { const o = lageVon(k), g = faust(o); return figur({ ...o, bein: { knoechel: [0.12, KA + 0.075, 0], vorn: [0.12, 0, 1], spitze: [0.15, 0, 1] }, arm: { griff: [0.036, g[1], g[2]], achse: [-1, 0, 0], pol: [1, 0.1, -0.5], fest: true } }); };
  return {
    ...eigenerTakt({ T: 9, k: [[0.3, 0], [4.2, 1], [4.9, 1], [8.7, 0]], luft: [[0, 1], [4.2, 0], [4.9, 0.6], [6, 0], [8.8, 1]], last: [[0, 0.35], [4.2, 0.9], [5, 0.9], [8.8, 0.35]], phasen: [[0, 'ab'], [4.4, 'hoch']] }),
    ...mitRuhe(pose, { hueft: 25, heb: 30, flach: false }), PLATZ: [1, 0], bewegt: (k) => [lage(X, Y, Z, faust(lageVon(k)))],
    geraet: () => { const m = new Mesh(); kasten(m, KA, 0.04); return { fest: m.done(), teile: [kettlebell().done()] }; },
    KAMERA: { az: 18, el: 8, ziel: [0, 1.12, 0.08], breite: 2.2, hoehe: 2.45 },
  };
}

// ---------- Oberschenkel vorne und aussen ----------
/** Die linke Hand haelt den linken Fuss hinter dem Gesaess: die Handflaeche an der Aussenkante, die Finger um den Spann, der Daumen auf der Sohle */
const fussHalten = (o, bein, beinRe, armRe, pol) => {
  const f = figur({ ...o, bein, beinRe, arm: anHuefte([0, 0.9, 0]), armRe }).fuss;
  return figur({ ...o, bein, beinRe, einseitig: true, armRe, arm: { griff: toWorld(f, [0.169, 0.039, 0.07]), achse: mul(f.Z, -1), pol, fest: true, schief: 8, form: 'umfasst' } });
};
export function quadStand() {
  // Der Fuss bleibt so nah am Gesaess, dass die Hand ihn die ganze Zeit haelt; nur das Knie wandert nach hinten
  const pose = (k) => { const g = mix(-89, -107, k); return fussHalten({ huefte: EINBEIN, rumpf: mix(90, 92, k), kopf: 0 }, { winkel: [g, g - mix(150, 147, k), 60], x: 0.03, xu: 0.02 }, STANDBEIN, AN_WAND, [0.6, 0, -1]); };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 5, knie: 50, heb: 20, flach: false, flachRe: true, form: 'umfasst', formRe: 'flach', einseitig: true }), PLATZ: 1, ...neben, KAMERA: { ...WKAMERA, az: 24 } };
}
export function quadSeite() {
  const V = [-0.06, 0, 0.02], pose = (k) => {
    const o = { huefte: [0.02, SEITE, 0], liegt: true, rumpf: 4, wende: 90, kopf: { neige: -24 } }, l = rumpfLage(o), b = amKoerper(l.becken), R = amKoerper(l.rumpf).p([-J.schulter[0] - V[0], J.schulter[1], V[2]]), w = (g) => b.v(dirDeg(g)), g = mix(-89, -107, k);
    return fussHalten(o, { ober: add(w(g), [0, -0.02, 0]), unter: w(g - mix(150, 147, k)), streck: 60 }, { ober: [-0.62, -0.07, -1], unter: [0.25, -0.02, -1], streck: 20 }, { ort: N(R[0] + 0.12, HAND_Y + 0.012, R[2] + 0.45), oben: [0, -1, 0], finger: [-0.25, 0, 1], pol: [-1, 0, 0.3], schulter: V }, b.v([0.6, 0.1, -1]));
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 5, knie: 50, heb: 88, flach: false, flachRe: true, form: 'umfasst', formRe: 'flach', einseitig: true }), PLATZ: 1, ...aufMatte(-0.98, 1.02, 0.46), KAMERA: { az: 32, el: 24, ziel: [0, 0.22, 0], breite: 2.2, hoehe: 1.35 } };
}
/** Das linke Bein kreuzt hinter dem rechten, der Oberkoerper neigt sich nach rechts, die Huefte schiebt nach links */
export function aussenseite() {
  const pose = (k) => {
    const o = { huefte: [0.02 + 0.085 * k, STEH - 0.018 - 0.05 * k, 0], rumpf: 89, kipp: -15 * k, neige: -20 * k, kopf: { neige: -4 * k }, einseitig: true }, b = amKoerper(rumpfLage(o).rumpf), S = b.p(add(J.schulter, [-0.014, 0.045, 0])), d = b.v(norm([0.1 - 0.3 * k, 1, 0.03]));
    return figur({ ...o, bein: { knoechel: [-0.12, 0.075, -0.13], vorn: [0, 0, 1], spitze: [0.06, 0, 1] }, beinRe: { knoechel: [0.05, 0.075, 0.06], vorn: [0.02, 0, 1], spitze: [0.1, 0, 1] }, arm: { ort: add(S, mul(d, 0.506)), oben: b.v([1, 0.2, 0]), finger: d, pol: b.v([0, 0, 1]) }, armRe: { ...anHuefteRe(o), schulter: [-0.008, -0.02, 0] } }); // der linke Ellbogen zeigt nach vorn und die rechte Schulter haengt: sonst steht sie als Spitze heraus
  };
  return { ...DEHNEN, ...mitRuhe(pose, { heb: 150, einseitig: true }), PLATZ: 1, ...OHNE, KAMERA: { az: 48, el: 7, ziel: [0, 1.06, 0], breite: 1.9, hoehe: 2.5 } };
}
/** Rechte Hand auf der Huefte, am Becken gemessen */
const anHuefteRe = (o) => { const q = amKoerper(rumpfLage(o).becken).re, h = [0, J.huefte[1], 0], a = anHuefte(h); return { ort: q.p(a.ort), oben: q.v(a.oben), finger: q.v(a.finger), pol: q.v(a.pol) }; };

// ---------- Waden und Fuesse ----------
/** Schrittstellung an der Wand, das linke Bein steht hinten */
export function wadeWand() {
  const WZ = 0.52, A = [0.1, 0.075, -0.36], F = [0.1, 0.075, 0.2];
  const pose = (k) => {
    const H = [0, mix(0.87, 0.838, k), mix(-0.118, -0.008, k)], o = { huefte: H, rumpf: mix(76, 75, k), kopf: -4 }; // etwas an die Wand gelehnt, sonst reichen die Arme nicht hin
    return figur({ ...o, einseitig: true, bein: { knoechel: A, vorn: [0.06, 0, 1], spitze: [0.05, 0, 1] }, beinRe: { knoechel: F, vorn: [0.08, 0, 1], spitze: [0.08, 0, 1] }, arm: { ort: [0.2, 1.4, WZ - 0.021], oben: [0, 0, -1], finger: [-0.05, 1, 0], pol: [0.7, -1, -0.1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 15, knie: 20, heb: 70, einseitig: true }), PLATZ: 1, ...fest((m) => wand(m, WZ, 0.42)), KAMERA: { az: -22, el: 7, ziel: [0, 0.94, 0.08], breite: 1.95, hoehe: 2.15, schwenk: 9 } };
}
/** Halber Kniestand vor der Wand: das linke Knie wandert ueber die Zehen zur Wand, die Ferse bleibt unten */
export function knieWand() {
  const A = [0.1, MATTE + 0.075, 0.1], WZ = A[2] + 0.325, K = [0.095, KNIE_Y, A[2] - 0.31];
  const pose = (k) => {
    const H = ueberKnie(K, mix(0, 19, k)), o = { huefte: H, rumpf: mix(74, 79, k), kopf: mix(2, 10, k) };
    return figur({ ...o, einseitig: true, bein: { knoechel: A, vorn: [0.06, 0.3, 1], spitze: [0.06, 0, 1] }, beinRe: kniet(K, H), arm: { ort: [0.21, 1.1, WZ - 0.021], oben: [0, 0, -1], finger: [-0.05, 1, 0], pol: [0.9, -1, -0.3] } });
  };
  return { ...mitRuhe(pose, { hueft: 40, knie: 45, heb: 60, einseitig: true }), ablauf: ziehen, PLATZ: 1, ...fest((m) => { matte(m, -0.78, WZ - 0.01); wand(m, WZ, 0.42, 1.5); }), KAMERA: { az: -16, el: 9, ziel: [0, 0.6, -0.04], breite: 1.55, hoehe: 1.5, schwenk: 9 } };
}
/** Kniend mit aufgestellten Zehen: das Gesaess sinkt auf die Fersen und dehnt die Fusssohlen */
export function fusssohle() {
  const f = ballen([0.1, MATTE + 0.018, -0.36], Y, Z, 82), K = [0.1, KNIE_Y - 0.008, f.knoechel[2] + 0.416];
  const pose = (k) => {
    const H = ueberKnie(K, mix(-26, -60, k)), o = { huefte: H, rumpf: mix(84, 92, k), kopf: 4 }, S = schulter(o), d = norm([0, K[1] - H[1], K[2] - H[2]]), n = [0, d[2], -d[1]];
    return figur({ ...o, bein: { knoechel: f.knoechel, vorn: [0, -0.5, 1], fuss: f.fuss, zehen: f.zehen }, arm: { ort: bis(S, add([0.13, H[1], H[2]], add(mul(d, 0.2), mul(n, 0.07))), 0.5), oben: n, finger: add(d, [-0.12, 0, 0]), pol: [1, 0.1, -0.7] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 40, knie: 50, heb: 30 }), PLATZ: 1, ...aufMatte(-0.6, 0.42), KAMERA: { az: -18, el: 9, ziel: [0, 0.62, -0.06], breite: 1.6, hoehe: 1.65 } };
}
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// ---------- Ganzer Koerper ----------
/** Fuss auf dem Ballen, z = Ort der Ferse bei flachem Fuss, w = Ferse angehoben */
const auf = (x, z, w) => { const f = ballen([x, MATTE + 0.018, z + J.zehen[2]], Y, Z, w); return { knoechel: f.knoechel, vorn: [0.06, 0, 1], fuss: f.fuss, zehen: f.zehen }; };
/** Huefte aus gestreckten Beinen und geradem Ruecken: S = Mitte der Schultern, A = Knoechel. Liefert Huefte und Neigung */
const spitz = (A, S, bein = BEIN) => { const h = ik([0, A[1], A[2]], S, bein, RUMPF, Y).mid, d = sub(S, h); return { huefte: h, rumpf: Math.atan2(d[1], d[2]) * 180 / Math.PI }; };
/** Herabschauender Hund: die Fersen sinken, die Brust schiebt Richtung Oberschenkel */
export function hund() {
  const HZ = 0.7;
  const pose = (k) => {
    const bein = auf(0.11, -0.52, mix(38, 11, k)), S = [0, mix(0.44, 0.415, k), mix(0.36, 0.3, k)], o = spitz(bein.knoechel, S, mix(0.795, 0.848, k));
    return figur({ ...o, kopf: mix(4, 10, k), bein, arm: { ort: bis(schulter(o), [0.21, HAND_Y, HZ], 0.55), oben: Y, finger: [-0.03, 0, 1], pol: [0.9, 0.2, 0.2], blatt: true } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 50, knie: 10, heb: 140 }), PLATZ: [1, 0], ...aufMatte(-0.86, 0.94), KAMERA: { az: 16, el: 9, ziel: [0, 0.46, 0.02], breite: 1.95, hoehe: 1.3 } };
}
/** Raupe: Vorbeuge aus dem Stand, die Haende laufen in den Liegestuetz und zurueck */
export function raupe() {
  const FZ = -0.8, NAH = FZ + 0.36, WEIT = 0.66, T = 11, D = WEIT - NAH;
  // Beide Haende: Ort laengs z, abwechselnd in Schritten
  const L1 = [[2, 0], [2.45, 0.25], [3.05, 0.25], [3.5, 0.75], [4.1, 0.75], [4.55, 1], [6, 1], [6.45, 0.75], [7.05, 0.75], [7.5, 0.25], [8.1, 0.25], [8.55, 0]], R1 = [[2.5, 0], [3, 0.5], [3.55, 0.5], [4.05, 1], [6.5, 1], [7, 0.5], [7.55, 0.5], [8.05, 0]];
  const ort = (t, l) => NAH + D * stufen(t, l), hoch = (t, l) => { for (let i = 1; i < l.length; i++) if (l[i][1] !== l[i - 1][1] && t > l[i - 1][0] && t < l[i][0]) return Math.sin(Math.PI * (t - l[i - 1][0]) / (l[i][0] - l[i - 1][0])); return 0; };
  const pose = (t) => {
    // Der Koerper wandert gleichmaessig mit, nur die Haende gehen in Schritten
    const l = ort(t, L1), r = ort(t, R1), v = fliessend(t, [[1.9, 0], [2.6, 0.2], [3.95, 0.8], [4.75, 1], [5.85, 1], [6.6, 0.8], [7.95, 0.2], [8.7, 0]]), unten = stufen(t, [[0.4, 0], [1.8, 1], [8.8, 1], [10.4, 0]]);
    const bein = auf(0.11, FZ, 66 * smooth(0.35, 1, v)), A = bein.knoechel, S = [0, 0.505 + 0.02 * smooth(0, 1, v), mix(NAH - 0.05, WEIT - 0.03, v)], q = spitz(A, S, mix(0.835, 0.848, v));
    const o = { huefte: [0, mix(STEH + MATTE, q.huefte[1], unten), mix(FZ, q.huefte[2], unten) - 0.06 * Math.sin(Math.PI * unten)], rumpf: mix(89, q.rumpf, unten), kopf: mix(0, mix(16, -8, v), unten) }, P = schulter(o);
    const arm = (z, h) => { const frei = [mix(0.27, 0.215, unten), P[1] - 0.495, P[2] + 0.02], boden = [0.205, HAND_Y + 0.05 * h, z], u = smooth(0.8, 1, unten); return { ort: bis(P, mix3(frei, boden, u), 0.503), oben: norm([1 - u, u + 0.1, 0]), finger: norm([-0.03, -1 + u, 0.08 + u]), pol: [0.6, mix(0, 0.2, v), -1] }; };
    return figur({ ...o, bein, arm: arm(l, hoch(t, L1)), armRe: arm(r, hoch(t, R1)), einseitig: false });
  };
  return {
    ...eigenerTakt({ T, luft: [[0, 1], [1.8, 0], [3.2, 1], [4.6, 0], [5.3, 1], [6.6, 0], [7.8, 1], [9, 0], [10.6, 1]], last: [[0, 0.3], [1.8, 0.9], [4.5, 0.75], [6, 0.75], [8.6, 0.9], [10.5, 0.3]], phasen: [[0, 'hoch'], [1.95, 'laufen'], [4.6, 'stuetz'], [6, 'zurueck'], [8.7, 'ab']] }),
    ...mitRuhe(pose, { hueft: 40, heb: 90 }), PLATZ: 0, ...aufMatte(-1.04, 0.96), KAMERA: { az: 18, el: 9, ziel: [0, 0.88, -0.08], breite: 2.2, hoehe: 2.15 },
  };
}
/** Vorbeuge im Stand: Huefte zurueck, Ruecken lang ablassen, die Haende sinken zu den Fuessen */
export function vorbeugeStand() {
  const tief = () => aufHoehe({ huefte: [0, 0.917, -0.13], beuge: 50, kopf: 0 }, 0.72, -40, 60).rumpf;
  const pose = (k) => {
    // Die Beine bleiben gestreckt
    const hz = mix(0, -0.13, smooth(0, 0.8, k)), o = { huefte: [0, 0.075 + Math.sqrt(mix(0.83, 0.852, smooth(0, 0.6, k)) ** 2 - hz * hz), hz], rumpf: mix(90, tief(), k), beuge: mix(0, 50, smooth(0.1, 1, k)), kopf: mix(0, 12, k) }, S = schulter(o), v = smooth(0.1, 0.5, k);
    return figur({ ...o, bein: { knoechel: [0.11, 0.075, 0], vorn: [0.1, 0, 1], spitze: [0.12, 0, 1] }, arm: { ort: [mix(0.27, 0.17, v), S[1] - 0.497, S[2] + mix(0.02, -0.03, v)], oben: [1, 0.1, mix(0, 0.5, v)], finger: [0, -1, 0.1], pol: [0.5, 0, -1] } });
  };
  return { ...DEHNEN, ...mitRuhe(pose, { hueft: 35, heb: 40 }), PLATZ: 0, ...OHNE, KAMERA: { az: 16, el: 8, ziel: [0, 0.92, 0.02], breite: 2.0, hoehe: 2.1 } };
}
