// Liegestuetze: der gerade Koerper dreht sich um die Zehenballen oder die Knie, die Haende bleiben liegen.
import { add, mul, sub, dirDeg, mix, dot } from './mathe.js';
import { Mesh } from './formen.js';
import { L } from './koerper.js';
import { figur, ballen, RUMPF, Y, Z } from './haltung.js';
import { querbank, matte, MATTE } from './geraete.js';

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
  const pose = (k) => {
    const w = winkel(haende + (blatt ? mix(0.472, 0.522, k) : mix(OBEN, tief, k))), d = dirDeg(w), fuss = add(dreh, [0, 0, z0]), H = add(fuss, mul(d, knie ? L.oberschenkel : bein));
    let b;
    if (knie) b = { winkel: [w + 180, 118, 25] };
    else {
      const f = ballen([0.1, fuesse + 0.018, z0 - 0.06], Y, [0, 0, 1], 78 + w * 0.5);
      b = { knoechel: f.knoechel, vorn: [0, -1, 0.2], fuss: f.fuss, zehen: f.zehen };
      // Huefte so, dass sie genau auf der Linie Knoechel - Schulter liegt
      H[1] += f.knoechel[1] - fuss[1]; H[2] += f.knoechel[2] - fuss[2];
    }
    return figur({ huefte: H, rumpf: w, kopf: -8, bein: b, arm: { ort: [handX, haende + 0.021, handZ], oben: Y, finger, pol, ...(blatt ? { schulter: [0, 0, mix(-0.022, 0.026, k)] } : {}) } });
  };
  const erhoeht = haende > 0.2 ? handZ + 0.035 : fuesse > 0.2 ? z0 - 0.03 : null;
  return {
    pose, REST: 0.6,
    bewegt: () => [],
    geraet: () => {
      const m = new Mesh();
      matte(m, haende > 0.2 ? z0 - 0.22 : fuesse > 0.2 ? handZ - 0.75 : z0 - (knie ? 0.35 : 0.22), haende > 0.2 ? handZ - 0.25 : handZ + 0.32, 0.4);
      if (erhoeht !== null) querbank(m, erhoeht);
      return { fest: m.done(), teile: [] };
    },
    KAMERA: { az: 40, el: 7, ziel: [0, 0.38, 0.05], breite: 2.1, hoehe: 1.3, ...kamera },
  };
}
