// Kniebeugen: mit Langhantel, Kettlebell, an der Multipresse, auf den Kasten, ohne Gewicht, einbeinig und als Wandsitz.
import { add, mix, mul, smooth, dirDeg } from './mathe.js';
import { Mesh } from './formen.js';
import { schiebe } from './maschine.js';
import { figur, amRumpf, RUMPF, Y } from './haltung.js';
import { senken, halten } from './uebung.js';
import { kasten, kettlebell, multipresse, multistange, wand, LOGO_LANGHANTEL } from './geraete.js';
import { mitStange } from './frei.js';
import { mitRuhe } from './rumpf.js';

const O = { REST: 0.4, ablauf: senken, PLATZ: [1, 0] }, GRAD = 180 / Math.PI;
/** Neigung des Rumpfs, bei der der Punkt (s, f) am Rumpf um d vor der Huefte steht: haelt die Last ueber dem Fuss */
export const neigung = (s, f, d) => Math.atan2(f, s) * GRAD + Math.acos(d / Math.hypot(s, f)) * GRAD;
/** Stelle der Langhantel am Ruecken und vorn auf den Schultern: s am Rumpf entlang, f nach vorn */
export const NACKEN = { s: 0.555, f: -0.093 }, VORN = { s: 0.548, f: 0.092 };
/** Kniebeuge mit gekreuzten Armen: die Oberarme zeigen nach vorn, die Stange liegt oben auf ihnen und den Schultern */
const AUFLIEGEND = { s: 0.627, f: 0.088 };
/** Stange vorn auf den Schultern: die Finger greifen von unten um sie, das Handgelenk ist nach hinten gebeugt, der Ellbogen zeigt nach vorn.
 *  Die Richtung der Hand steht fest (quer), denn so nah an der Schulter laesst sie sich nicht aus dem Unterarm errechnen. w: Neigung des Rumpfs, anteil: 0 bis 1,
 *  tief: so weit zeigt das Handgelenk nach unten statt nach vorn (0 bis 1) */
export const ablage = (w, anteil = 1, tief = 0.25) => ({ quer: add(mul(dirDeg(w), -tief), mul(dirDeg(w - 90), 1 - tief)), anteil });
/** Beide Haende an der Stange auf dem Ruecken */
export const armNacken = (m, w, x = 0.37) => ({ griff: [x, m[1], m[2]], achse: [-1, 0, 0], pol: add([0.25, 0, 0], add(mul(dirDeg(w), -1), mul(dirDeg(w - 90), -0.55))), fest: true });
const beine = (x = 0.17, z = 0, aus = 0.42) => ({ knoechel: [x, 0.075, z], vorn: [aus, 0, 1], spitze: [aus, 0, 1] });
const KAMERA = { az: 36, el: 9, ziel: [0, 0.88, 0], breite: 2.3, hoehe: 2.1 };

const TIEFE = { lh: [0.45, -0.24], front: [0.42, -0.2], box: [0.475, -0.33], goblet: [0.41, -0.2], frei: [0.44, -0.24], multi: [0.46, -0.2] };
/** art: lh (Stange auf dem Ruecken), front, box, goblet, frei (ohne Gewicht), multi */
export function kniebeuge(art = 'lh') {
  const [y, z] = TIEFE[art], P = art === 'front' ? AUFLIEGEND : NACKEN, FUSS = 0.045, stange = art === 'lh' || art === 'box' || art === 'front';
  const w0 = { goblet: 89, frei: 90, multi: 86 }[art], w1 = { goblet: 69, frei: 60, multi: 68 }[art], SCHIENE = -0.1;
  const rumpf = (k) => (stange ? neigung(P.s, P.f, FUSS - (mix(-0.025, z, k))) : mix(w0, w1, k));
  const H = (k) => {
    const h = [0, mix(art === 'multi' ? 0.895 : 0.908, y, k), mix(-0.025, z, k)];
    if (art === 'multi') { const g = rumpf(k) / GRAD; h[2] = SCHIENE - P.s * Math.cos(g) - P.f * Math.sin(g); }
    return h;
  };
  const mitte = (k) => amRumpf(H(k), rumpf(k), P.s, P.f), kb = (k) => amRumpf(H(k), rumpf(k), 0.45, 0.235);
  const arm = (k) => {
    const h = H(k), w = rumpf(k), v = dirDeg(w - 90), o = dirDeg(w);
    // Gekreuzte Arme: jede Hand liegt von oben auf der Stange vor der anderen Schulter, die Ellbogen zeigen nach vorn. Der linke Arm liegt ueber dem rechten,
    // sein Ellbogen muss trotzdem so tief stehen wie der rechte (tief), sonst steckt die Stange im Oberarm
    if (art === 'front') { const m = mitte(k), hand = (hoch, vor, aus, tief) => ({ ort: add(add([-0.05, m[1], m[2]], mul(o, hoch)), mul(v, vor)), oben: add(o, mul(v, 0.35)), finger: add([-1, 0, 0], mul(o, -0.1)), pol: add(add([aus, 0, 0], v), mul(o, -tief)) }); return [hand(0.05, 0.03, 0.6, 0.4), hand(0.026, 0.056, 0.5, 0)]; }
    if (art === 'goblet') return { griff: add(kb(k), [0.068, -0.022, 0]), achse: Y, pol: add([0.45, 0, 0], mul(o, -1)) };
    if (art === 'frei') { const d = dirDeg(mix(-86, 3, smooth(0, 0.8, k))), S = amRumpf(h, w, RUMPF); return { ort: add([0.215, S[1], S[2]], mul(d, 0.495)), oben: add([mix(1, 0.1, smooth(0, 0.8, k)), 0, 0], mul(dirDeg(mix(-86, 3, smooth(0, 0.8, k)) + 90), smooth(0, 0.8, k))), finger: d, pol: [1, mix(0, -0.5, k), mix(-0.7, 0, k)] }; }
    return armNacken(mitte(k), w);
  };
  const pose = (k) => { const a = arm(k); return figur({ huefte: H(k), rumpf: rumpf(k), kopf: mix(art === 'front' ? -8 : -2, stange || art === 'multi' ? -20 : -12, k), bein: art === 'multi' ? beine(0.17, 0.12) : art === 'box' ? beine(0.2) : beine(), ...(art === 'front' ? { arm: a[0], armRe: a[1], einseitig: false } : { arm: a }) }); };
  const dazu = art === 'box' ? (m) => kasten(m, 0.355, -0.37) : undefined;
  if (stange) return mitStange({ ...O, pose, ...(art === 'front' ? { ...mitRuhe(pose, { hueft: 35, knie: 40, heb: 75 }), ARMRUHE: false } : {}), KAMERA: art === 'box' ? { ...KAMERA, az: 30 } : KAMERA }, mitte, { dazu });
  if (art === 'multi') return {
    ...O, pose, LOGO: LOGO_LANGHANTEL, bewegt: (k) => [schiebe(mitte(k))],
    geraet: () => { const m = new Mesh(); multipresse(m, SCHIENE); return { fest: m.done(), teile: [multistange().done()] }; },
    KAMERA: { ...KAMERA, ziel: [0, 0.98, -0.04], breite: 2.4, hoehe: 2.35 },
  };
  const last = art === 'goblet';
  return { ...O, pose, bewegt: (k) => (last ? [schiebe(add(kb(k), [0, 0.022, 0]))] : []), geraet: () => ({ fest: new Mesh().done(), teile: last ? [kettlebell().done()] : [] }), KAMERA: { ...KAMERA, breite: 1.95 } };
}

/** Einbeinige Kniebeuge: links tief, das rechte Bein bleibt locker gebeugt vor dem Koerper */
export function pistol() {
  const H = (k) => [0, mix(0.915, 0.37, k), mix(-0.01, -0.215, smooth(0, 1, k) * 0.35 + k * 0.65)], w = (k) => mix(89, 52, k);
  const pose = (k) => {
    const S = amRumpf(H(k), w(k), RUMPF), u = smooth(0, 0.8, k), g = mix(-80, 4, u), d = dirDeg(g), frei = mix(-66, 18, smooth(0, 0.5, k));
    return figur({
      huefte: H(k), rumpf: w(k), kopf: mix(-2, -16, k), bein: { knoechel: [0.06, 0.075, 0.0], vorn: [0.12, 0, 1], spitze: [0.12, 0, 1] },
      beinRe: { winkel: [frei, frei - mix(17, 34, smooth(0, 0.22, k)), 14] }, // locker, nicht durchgedrueckt
      arm: { ort: add([0.215, S[1], S[2]], mul(d, 0.495)), oben: add([mix(1, 0.1, u), 0, 0], mul(dirDeg(g + 90), u)), finger: d, pol: [1, mix(0, -0.5, k), mix(-0.7, 0, k)] }, einseitig: true,
    });
  };
  return { ...O, pose, bewegt: () => [], geraet: () => ({ fest: new Mesh().done(), teile: [] }), KAMERA: { az: 28, el: 8, ziel: [0, 0.88, 0.15], breite: 1.95, hoehe: 2.1 } };
}

/** Sitzen an der Wand, ohne Stuhl */
export function wandsitz() {
  const H = [0, 0.5, -0.18], WZ = H[2] - 0.118;
  const pose = (k) => figur({ huefte: H, rumpf: 90.5 - 0.6 * k, kopf: 0, bein: { knoechel: [0.13, 0.075, 0.245], vorn: [0.1, 1, 0.6], spitze: [0.12, 0, 1] }, arm: { ort: [0.15, 0.592, 0.06], oben: [0.1, 1, 0], finger: [-0.1, 0, 1], pol: [0.8, 0, -1] } });
  return { ...O, ablauf: halten, pose, bewegt: () => [], geraet: () => { const m = new Mesh(); wand(m, WZ - 0.06); return { fest: m.done(), teile: [] }; }, PLATZ: 1, KAMERA: { az: 32, el: 9, ziel: [0, 0.72, 0], breite: 1.9, hoehe: 1.9 } };
}
