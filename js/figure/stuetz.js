// Liegestuetze: der gerade Koerper dreht sich um die Zehenballen oder die Knie, die Haende bleiben liegen.
import { add, mul, clamp, dirDeg, mix, norm, schluessel, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { L } from './koerper.js';
import { figur, ballen, RUMPF, Y } from './haltung.js';
import { querbank, matte, MATTE, SCHEIBE, liegescheibe } from './geraete.js';
import { eigenerTakt } from './uebung.js';

const HAND_X = 0.29;
const OBEN = 0.495, UNTEN = 0.185;              // Schulter ueber der Handflaeche

/** haende, fuesse: Hoehe der Unterlage. knie: auf den Knien. blatt: nur die Schulterblaetter bewegen sich, die Arme bleiben gestreckt */
export function stuetz({ haende = MATTE, fuesse = MATTE, knie = false, blatt = false, tief = UNTEN, handX = HAND_X, finger = [-0.12, 0, 1], pol = [0.75, 0.25, -0.8], kamera = {} }) {
  const bein = 0.853, l = knie ? RUMPF + L.oberschenkel : RUMPF + bein;
  // Drehpunkt: Knoechel (dicht am Ballen) oder Knie
  const dreh = knie ? [0, MATTE + 0.052, 0] : [0, fuesse + 0.13, 0];
  const winkel = (h) => Math.asin((h - dreh[1]) / l) * 180 / Math.PI;
  const wOben = winkel(haende + OBEN), wUnten = winkel(haende + tief);
  const mitte = -l * Math.cos(wOben * Math.PI / 180) * 0.5, z0 = mitte;   // Koerper mittig auf die Buehne
  const handZ = z0 + l * Math.cos(wOben * Math.PI / 180) - 0.02;
  // Haltung zur Hoehe der Schulter, die Arme gibt der Aufrufer an
  const stelle = (h, arm) => {
    const w = winkel(h), d = dirDeg(w), fuss = add(dreh, [0, 0, z0]), H = add(fuss, mul(d, knie ? L.oberschenkel : bein));
    let b;
    if (knie) b = { winkel: [w + 180, 118, 25] };
    else {
      const f = ballen([0.1, fuesse + 0.018, z0 - 0.06], Y, [0, 0, 1], 78 + w * 0.5);
      b = { knoechel: f.knoechel, vorn: [0, -1, 0.2], fuss: f.fuss, zehen: f.zehen };
      // Huefte so, dass sie genau auf der Linie Knoechel - Schulter liegt
      H[1] += f.knoechel[1] - fuss[1]; H[2] += f.knoechel[2] - fuss[2];
    }
    return figur({ huefte: H, rumpf: w, kopf: -8, bein: b, arm });
  };
  const pose = (k) => stelle(haende + (blatt ? mix(0.472, 0.522, k) : mix(OBEN, tief, k)), { ort: [handX, haende + 0.021, handZ], oben: Y, finger, pol, ...(blatt ? { schulter: [0, 0, mix(-0.022, 0.026, k)] } : {}) });
  const erhoeht = haende > 0.2 ? handZ + 0.035 : fuesse > 0.2 ? z0 - 0.03 : null;
  return {
    stelle, handZ, pose, REST: 0.6,
    bewegt: () => [],
    geraet: (mehr) => {
      const m = new Mesh();
      if (mehr) mehr(m);
      matte(m, haende > 0.2 ? z0 - 0.22 : fuesse > 0.2 ? handZ - 0.75 : z0 - (knie ? 0.35 : 0.22), haende > 0.2 ? handZ - 0.25 : handZ + 0.32, 0.4);
      if (erhoeht !== null) querbank(m, erhoeht);
      return { fest: m.done(), teile: [] };
    },
    KAMERA: { az: 40, el: 7, ziel: [0, 0.38, 0.05], breite: 2.1, hoehe: 1.3, ...kamera },
  };
}

/** Liegestuetze mit Abheben. liste: [[Zeit, { h: Schulter ueber der Matte, x, y: Handgelenk, q: 0 = Hand liegt auf, 1 = Handflaeche zur Mitte }], ...] */
function explosiv(liste, takt, scheiben = [], kamera = {}) {
  const s = stuetz({}), bei = schluessel(liste);
  return {
    ...eigenerTakt(takt), bewegt: () => [], REST: -1, KAMERA: { ...s.KAMERA, ziel: [0, 0.44, 0.05], hoehe: 1.45, ...kamera },
    pose: (t) => { if (t < 0) return s.pose(s.REST); const v = bei(t); return s.stelle(MATTE + v.h, { ort: [v.x, MATTE + 0.021 + v.y, s.handZ - 0.05 * v.q], oben: norm([v.q, 1.001 - v.q, 0]), finger: [-0.12, 0.12 * v.q, 1], pol: [0.75, 0.25, -0.8], blatt: true }); },
    geraet: () => s.geraet((m) => { for (const x of scheiben) liegescheibe(m, x, s.handZ + 0.07); }),
  };
}
/** In der Luft einmal klatschen */
export function klatschen() {
  const AUF = { x: HAND_X, y: 0, q: 0 };
  return explosiv([[0, { h: 0.19, ...AUF }], [0.3, { h: 0.515, ...AUF }], [0.38, { h: 0.6, ...AUF, y: 0.1 }], [0.58, { h: 0.71, x: 0.021, y: 0.36, q: 1 }], [0.8, { h: 0.55, ...AUF, y: 0.05 }], [0.88, { h: 0.47, ...AUF }], [1.4, { h: 0.2 }], [1.7, { h: 0.19 }]],
    { T: 1.7, luft: [[0, 1], [0.6, 0.1], [0.9, 0.2], [1.7, 1]], last: [[0, 1], [0.28, 1], [0.55, 0.45], [0.95, 0.85], [1.7, 1]], phasen: [[0, 'hoch'], [0.84, 'ab']] });
}
/** Vom Boden auf zwei Hantelscheiben und wieder herunter */
export function aufScheiben() {
  // so hoch reicht die Schulter, solange die Haende aufliegen: weiter aussen weniger
  const oben = (x) => 0.021 + Math.sqrt(0.485 ** 2 - (x - 0.2) ** 2);
  const X0 = 0.2, X1 = 0.43, H = SCHEIBE - MATTE, D = 1.75, halb = (t, x, y, x2, y2) => [[t, { h: 0.2 + y, x, y, q: 0 }], [t + 0.32, { h: oben(x) + y, x, y }], [t + 0.42, { h: oben(x) + 0.065 + y, y: y + 0.07 }], [t + 0.56, { h: 0.61, x: (x + x2) / 2, y: 0.17 }], [t + 0.72, { h: oben(x2) + 0.03 + y2, x: x2, y: y2 + 0.04 }], [t + 0.8, { h: oben(x2) - 0.04 + y2, y: y2 }], [t + 1.4, { h: 0.205 + y2 }]];
  const zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return explosiv([...halb(0, X0, 0, X1, H), ...halb(D, X1, H, X0, 0), [2 * D, { h: 0.2 }]],
    { T: 2 * D, luft: zwei([[0, 1], [0.6, 0.1], [0.9, 0.2], [D, 1]]), last: zwei([[0, 1], [0.3, 1], [0.56, 0.45], [0.9, 0.85], [D, 1]]), phasen: [[0, 'hoch'], [0.76, 'ab'], [D, 'hoch'], [D + 0.76, 'ab']] }, [0.44, -0.44], { az: 48, breite: 2.2 });
}
/** Mountain Climbers: Stuetz mit langen Armen, die Knie kommen im Wechsel nach vorn */
export function bergsteiger() {
  // Die Huefte liegt auf Hoehe der Schultern und steigt beim Wechsel etwas, sonst schleifen die Knie am Boden
  const s = stuetz({}), D = 0.6, n = 10, T = D * n, r = s.pose(0).rumpf, w = -1, S = add(r.o, mul(r.Y, RUMPF)), Hv = (g) => add([0, S[1], S[2]], mul(dirDeg(g), -RUMPF)), H = Hv(w), ZH = H[2] - Math.sqrt(0.848 ** 2 - (H[1] - 0.16) ** 2) - 0.03, ZV = H[2] + 0.02;
  // u in Schritten, das linke Bein steht 0,28 Schritte lang hinten, zieht dann nach vorn und steht dort ebenso lang. Beide Fuesse stehen mit den Zehen auf der Matte.
  // In der Luft loesen sich die Zehen und gehen mit dem Fuss
  const STEHT = 0.28, bein = (u) => {
    u = ((u % 2) + 2) % 2; const vor = u < 1, f = clamp((u % 1 - STEHT / 2) / (1 - STEHT)), q = vor ? smooth(0, 1, f) : 1 - smooth(0, 1, f), l = Math.sin(Math.PI * smooth(0, 1, f)) ** 1.3, los = smooth(0.12, 0.6, l), w = mix(80, 56, q) + 14 * l, r = w * los * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    return { ...ballen([0.1, MATTE + 0.018 + 0.09 * l, mix(ZH, ZV, q)], [0, c, n], [0, -n, c], w * (1 - los)), vorn: [mix(0.05, 0.14, q), mix(-1, -0.45, q), mix(0.2, 1, q)] };
  };
  const arm = { ort: [0.23, MATTE + 0.021, s.handZ], oben: Y, finger: [-0.12, 0, 1], pol: [0.75, 0.25, -0.8] };
  const pose = (t) => { const u = t / D, l = 0.5 - 0.5 * Math.cos(2 * Math.PI * (u - 0.02)); return figur({ huefte: Hv(w - 5 * l), rumpf: w - 5 * l, kopf: -8, bein: bein(u), beinRe: bein(u + 1), arm, einseitig: false }); };
  const atem = Array.from({ length: 5 }, (_, i) => [T * i / 4, i % 2]);
  return { ...s, ...eigenerTakt({ T, luft: atem, last: [[0, 0.88], [T, 0.88]], phasen: atem.slice(0, 4).map(([t, v]) => [t, v ? 'hoch' : 'ab']) }), REST: -1, pose: (t) => (t < 0 ? s.pose(s.REST) : pose(t)), KAMERA: { ...s.KAMERA, az: 32 } };
}
/** Explosiv hochdruecken: die Haende loesen sich kurz vom Boden */
export function abheben() {
  const AUF = { x: HAND_X, y: 0, q: 0 };
  return explosiv([[0, { h: 0.19, ...AUF }], [0.34, { h: 0.515, ...AUF }], [0.42, { h: 0.562, y: 0.06 }], [0.56, { h: 0.605, y: 0.1 }], [0.7, { h: 0.55, y: 0.05 }], [0.78, { h: 0.47, y: 0 }], [1.5, { h: 0.2 }], [1.9, { h: 0.19 }]],
    { T: 1.9, luft: [[0, 1], [0.6, 0.1], [0.85, 0.2], [1.9, 1]], last: [[0, 1], [0.32, 1], [0.56, 0.45], [0.9, 0.85], [1.9, 1]], phasen: [[0, 'hoch'], [0.74, 'ab']] });
}
