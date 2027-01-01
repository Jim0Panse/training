// Klimmzuege und Dips: der ganze Koerper bewegt sich, die Haende bleiben an der Stange. Frei oder mit Unterstuetzung.
import { add, mix, sub, clamp, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { L } from './koerper.js';
import { block, KOPF, schiebe, DAUER } from './maschine.js';
import { figur, amRumpf, strecke, X, Y, Z } from './haltung.js';
import { ziehen, senken } from './uebung.js';
import { klimmzugstange, dipbarren, stange, holm, seil, rolle, kasten, STANGE, HOLM, HOLM_X, NEUTRAL_X } from './geraete.js';

const TZ = 0.78, OBEN = 2.36;  // Turm der Maschine vor dem Sportler
const GRIFFE = {
  ober: { x: 0.4, tief: 1.152, z: 0, achse: [-1, 0, 0], pol: [0.7, -1, -0.15], oben: [1.56, -0.13, 99] },
  unter: { x: 0.2, tief: 1.12, z: 0, achse: [1, 0, 0], pol: [0.12, -1, 0.35], oben: [1.59, -0.075, 97] },
  neutral: { x: NEUTRAL_X, tief: 1.12, z: -0.21, achse: [0, 0, -1], pol: [0.35, -1, 0.15], oben: [1.56, -0.185, 97], kopf: [-24, -12] }, // Gesicht und Blick zur Stange, der Kopf bleibt dahinter
};
// Huefte und Neigung des Rumpfs zu k (0 = Arme lang, 1 = oben an der Stange). oben: Hoehe, Tiefe und Neigung dort
const zug = (g) => (k) => ({ huefte: [0, mix(g.tief, g.oben[0], k), mix(g.z, g.oben[1], k)], rumpf: mix(90, g.oben[2], k), kopf: mix(...(g.kopf || [-4, -10]), k) });
const aufrecht = (k) => ({ huefte: [0, mix(1.265, 1.04, k), mix(-0.055, 0.035, k)], rumpf: mix(88, 79, k), kopf: mix(-2, -6, k) }); // Trizeps-Dips: der Oberkoerper bleibt senkrecht
const stuetzen = (k) => ({ huefte: [0, mix(1.285, 1.04, k), mix(-0.09, -0.02, k)], rumpf: mix(81, 66, k), kopf: mix(-4, -12, k) }); // 0 = oben gestuetzt

function maschine(knie, hub) {
  const fest = new Mesh(), polster = new Mesh(), stapel = new Mesh();
  for (const s of [1, -1]) {
    fest.box([0.2 * s, OBEN / 2, TZ + 0.08], [0.024, OBEN / 2, 0.024], 0.008, [X, Y, Z], 0);
    fest.cyl([0.1 * s, 0.06, TZ], [0.1 * s, OBEN - 0.02, TZ], 0.009, 1);
    fest.box([0.42 * s, 0.036, 0.2], [0.03, 0.03, 0.68], 0.012, [X, Y, Z], 0);
    for (const z of [-0.42, 0.82]) fest.box([0.42 * s, 0.006, z], [0.045, 0.006, 0.045], 0.004, [X, Y, Z], 5);
    // Ausleger zur Stange und zu den Holmen
    fest.beam([0.2 * s, OBEN - 0.03, TZ + 0.08], [0.5 * s, STANGE + 0.02, 0.0], 0.024, 0);
    fest.beam([0.42 * s, 0.06, 0.62], [0.42 * s, HOLM - 0.03, 0.62], 0.026, 0); for (const q of [1, -1]) fest.plakette([(0.42 + 0.026 * q) * s, 0.72, 0.62], [q * s, 0, 0], 0.055);
    fest.beam([0.42 * s, HOLM - 0.03, 0.63], [HOLM_X * s, HOLM - 0.0, 0.3], 0.02, 0);
    fest.beam([0.42 * s, HOLM - 0.12, 0.62], [0.2 * s, HOLM - 0.12, TZ + 0.08], 0.02, 0);
    holm(fest, s, -0.16, 0.32);
  }
  for (const z of [-0.42, TZ + 0.08]) fest.box([0, 0.036, z], [0.42, 0.028, 0.028], 0.012, [X, Y, Z], 0);
  fest.box([0, OBEN, TZ + 0.04], [0.226, 0.035, 0.066], 0.014, [X, Y, Z], 0);
  stange(fest, 0.56);
  block(fest, stapel, { z: TZ, stift: -1 });
  rolle(fest, [0, OBEN - 0.07, TZ]);
  // Kniepolster am Ausleger, hoehe bei k = 0
  polster.box([0, knie[1] - 0.095, knie[2] - 0.1], [0.2, 0.04, 0.21], 0.03, [X, Y, Z], 2);
  polster.box([0, knie[1] - 0.142, knie[2] - 0.1], [0.15, 0.008, 0.17], 0.004, [X, Y, Z], 0);
  polster.beam([0, knie[1] - 0.17, knie[2] - 0.16], [0, knie[1] - 0.17, TZ - 0.1], 0.026, 0);
  polster.box([0, knie[1] - 0.15, TZ - 0.09], [0.14, 0.07, 0.022], 0.01, [X, Y, Z], 0);
  return { fest: fest.done(), teile: [polster.done(), stapel.done(), seil().done()] };
}

/** art: klimmzug oder dips, griff: ober, unter, neutral. hilfe: an der Maschine mit Kniepolster */
export function hang({ art = 'klimmzug', griff = 'ober', hilfe = false, negativ = false, trizeps = false, kamera = {} }) {
  const dips = art === 'dips', g = dips ? { x: HOLM_X, z: 0, achse: [0, 0, 1], pol: [0.35, 0.1, -1] } : GRIFFE[griff], lage = trizeps ? aufrecht : dips ? stuetzen : zug(g);
  const arm = { griff: [g.x, dips ? HOLM : STANGE, g.z], achse: g.achse, pol: g.pol, fest: true };
  const frei = { winkel: dips ? [-82, -168, 30] : negativ ? [-78, -138, 34] : [-86, -90, 34], x: 0.02, xu: 0.02 }, kniend = { winkel: [-88, -176, 55] };
  let pose = (k) => figur({ ...lage(k), bein: hilfe ? kniend : frei, arm });
  const knie = (k) => pose(k).unter.o, hub = (k) => knie(k)[1] - knie(0)[1];
  const o = { pose, REST: 0.5, ablauf: dips ? senken : ziehen, KAMERA: { az: dips ? 38 : -42, el: 7, ziel: [0, dips ? 1.05 : 1.2, dips ? 0 : 0.02], breite: 2.4, hoehe: dips ? 2.5 : 2.75, ...kamera } };
  if (hilfe) {
    const tief = dips ? 0 : 0.5, stand = (k) => tief - hub(k); // das Gewicht sinkt, waehrend es dich hebt
    return {
      ...o, KAMERA: { ...o.KAMERA, az: dips ? 18 : -28, ziel: [0, 1.2, 0.2], breite: 2.5, hoehe: 2.85, ...kamera },
      geraet: () => maschine(knie(0)),
      bewegt: (k) => [schiebe([0, hub(k), knie(k)[2] - knie(0)[2]]), schiebe([0, stand(k), 0]), strecke([0, KOPF + stand(k), TZ], [0, OBEN - 0.07, TZ])],
    };
  }
  if (negativ) return negativer(o, lage, arm, frei);
  return { ...o, bewegt: () => [], geraet: () => { const m = new Mesh(); dips ? dipbarren(m) : klimmzugstange(m, griff === 'neutral' ? -1 : 1); return { fest: m.done(), teile: [] }; } };
}

// Negativer Klimmzug: langsam ablassen (k 0 -> 1), dann von einem Kasten wieder hochsteigen (k 1 -> 2)
const KASTEN = 0.63;
function negativer(o, lage, arm, frei) {
  const pose = (k) => {
    const oben = k <= 1 ? 1 - k : smooth(1.32, 1.72, k), auf = k <= 1 ? 0 : smooth(1, 1.4, k) * (1 - smooth(1.6, 2, k)), l = lage(oben), h = figur({ ...l, bein: frei, arm });
    if (!auf) return h;
    // Fuesse von frei haengend auf den Kasten setzen
    const f = h.fuss.o, ziel = [0.12, KASTEN + 0.075, 0.2], a = f.map((v, i) => mix(v, ziel[i], auf)), w = mix(1, 0, auf);
    return figur({ ...l, arm, bein: { knoechel: a, vorn: [0.1, 0, 1], sohle: [0, mix(1, h.fuss.Y[1], w), mix(0, h.fuss.Y[2], w)], spitze: [0.1 * auf, mix(0, h.fuss.Z[1], w), mix(1, h.fuss.Z[2], w)] } });
  };
  const T = 8.4;
  const ablauf = (t) => {
    t = ((t % T) + T) % T;
    const runter = smooth(0.4, 5, t), k = t < 5 ? runter : 1 + clamp((t - 5.1) / 3), ab = t < 5.05, halt = 1 - smooth(4.8, 5.3, t) + smooth(7.9, 8.4, t);
    const a = mix(0.28, 0.72 + 0.26 * runter, halt), kurz = ab ? 1 - runter : smooth(1.32, 1.72, k);
    return { t, k, act: [a, a, a * 0.7], kurz: [kurz, kurz, kurz], luft: ab ? 1 - runter : smooth(1, 1.8, k), phase: ab ? 'ab' : 'hoch', anteil: t / T };
  };
  return {
    ...o, pose, ablauf, DAUER: T, bewegt: () => [],
    geraet: () => {
      const m = new Mesh(); klimmzugstange(m);
      kasten(m, KASTEN, 0.3);
      return { fest: m.done(), teile: [] };
    },
  };
}
