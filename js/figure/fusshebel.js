// Wadenheben auf einem Bein und Zehenheben an der Wand.
import { add, mul, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { J } from './koerper.js';
import { figur, amRumpf, RUMPF, Y, Z } from './haltung.js';
import { ziehen } from './uebung.js';
import { stufe, STUFE, wand } from './geraete.js';
import { mitHanteln } from './frei.js';
import { fuss, STRECK, REST } from './wade.js';

/** Links steht der Ballen auf der Stufe, das rechte Bein ist hinten gebeugt, die rechte Hand haelt sich an der Wand */
export function wadeEinbeinig() {
  const B = [0.075, STUFE + 0.018, 0.06], w = 90, ZW = 0.47;
  const pose = (k) => {
    const f = fuss(k, B, Y, Z), H = [0, f.knoechel[1] + STRECK - 0.012, f.knoechel[2] * 0.5 + 0.01], S = amRumpf(H, w, RUMPF);
    return figur({
      huefte: H, rumpf: w, bein: { knoechel: f.knoechel, vorn: [0.05, 0, 1], fuss: f.fuss, zehen: f.zehen }, beinRe: { winkel: [-80, -158, 22] },
      arm: { griff: [0.275, S[1] - 0.548, S[2] + 0.02], achse: [-0.12, 0, 1], pol: [0.2, 0, -1] }, armRe: { ort: [0.24, 1.56, ZW - 0.02], oben: [0, 0, -1], finger: [0, 1, 0], pol: [0.7, -1, -0.2] },
    });
  };
  return mitHanteln({ pose, REST, ablauf: ziehen, PLATZ: 0, KAMERA: { az: -34, el: 8, ziel: [0, 1.08, 0.08], breite: 2.0, hoehe: 2.35 } }, { nur: 'links', dazu: (m) => { stufe(m, B[2] - 0.05); m.versetzt([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, ZW, 1], () => wand(m, -0.06)); } });
}
/** Zehenheben: Ruecken und Gesaess an der Wand, die Fersen bleiben am Boden, der Fuss klappt hoch */
export function zehenheben() {
  const HZ = -0.12, WZ = HZ - 0.118, FERSE = [0.12, 0, 0.1], P = [J.knoechel[0], 0, J.knoechel[2] - 0.05];
  const pose = (k) => {
    const g = mix(0, 27, k) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), oben = [0, c, -s], vorn = [0.06, s, c];
    const a = [J.knoechel[0] - P[0], J.knoechel[1], J.knoechel[2] - P[2]], kn = add(FERSE, add(mul(oben, a[1]), mul(vorn, a[2])));
    // Die Beine bleiben gestreckt: der Koerper rollt ueber die Fersen ein Stueck an der Wand hoch
    const H = [0, kn[1] + Math.sqrt(0.846 ** 2 - (kn[2] - HZ) ** 2 - (kn[0] - J.huefte[0]) ** 2), HZ];
    return figur({ huefte: H, rumpf: 90.5, bein: { knoechel: kn, vorn: [0.05, 0, 1], sohle: oben, spitze: vorn }, arm: { ort: [0.245, H[1] + 0.068, H[2] + 0.035], oben: [1, 0, 0.1], finger: [0, -1, 0.05], pol: [0.4, 0, -1] } });
  };
  return { pose, REST: 0, ablauf: ziehen, PLATZ: 1, bewegt: () => [], geraet: () => { const m = new Mesh(); wand(m, WZ - 0.06); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 34, el: 9, ziel: [0, 0.9, 0], breite: 1.9, hoehe: 2.1 } };
}
