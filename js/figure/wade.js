// Wadenheben: Der Fuss dreht sich um den Ballen, die Zehen bleiben liegen, das Bein bleibt fast gestreckt.
// Genutzt von wadenheben-stehend.js und wadenheben-presse.js.
import { add, sub, mul, frame, frameYZ, toWorld, ik, mix } from './mathe.js';
import { J, L } from './koerper.js';

export const STRECK = 0.846;          // Abstand Huefte - Knoechel: fast gestreckt, die Knie bleiben weich
const TIEF = -17, HOCH = 35;          // Winkel der Fusssohle (Grad): Ferse unten und oben
export const REST = -TIEF / (HOCH - TIEF); // hier liegt der Fuss flach: so wird das Netz der Figur gebaut
const X = [1, 0, 0];

/** Fuss zu k (0 = Ferse tief, 1 = Ferse hoch). ballen: Zehengelenk, N: von der Flaeche weg, T: Richtung der Zehen */
export function fuss(k, ballen, N, T) {
  const w = mix(TIEF, HOCH, k) * Math.PI / 180, c = Math.cos(w), s = Math.sin(w);
  const f = frame(X, add(mul(N, c), mul(T, s)), add(mul(T, c), mul(N, -s)), J.zehen, ballen);
  return { fuss: f, zehen: frame(X, N, T, J.zehen, ballen), knoechel: toWorld(f, J.knoechel) };
}
/** Bein zwischen Hueftgelenk und Knoechel, das Knie zeigt nach vorn */
export function bein(huefte, knoechel, vorn) {
  const b = ik(huefte, knoechel, L.oberschenkel, L.unterschenkel, vorn);
  return { ober: frameYZ(sub(huefte, b.mid), b.bend, J.huefte, huefte), unter: frameYZ(sub(b.mid, knoechel), b.bend, J.knie, b.mid) };
}
export const ZIELE = ['waden'];
export const MUSKELN = [{ name: 'Waden', art: 'Hauptmuskel', platz: 1, b: 'unter', p: [0.125, 0.4, -0.055] }];
