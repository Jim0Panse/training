// Der Baum des Jahres (Jahresrueckblick): jeder Ast ein Monat, unten Januar, oben Dezember, jedes Blatt ein Workout. Goldene
// Blaetter sind die Workouts mit den meisten Rekorden. Je mehr Workouts, desto laenger der Ast; so sieht jeder Baum anders aus, und
// derselbe immer gleich (feste Zufallszahl aus Jahr und Monat).
// Reine Zeichnung ohne DOM: components/year-climb.js macht daraus die Kletterpartie, lib/share-image.js das Bild zum Teilen.

import { toHex, mix } from './skin.js';

const TRUNK = '#6B4F3B', TRUNK_D = '#523B2B';
export const LEAF_GOLD = '#FFC94D';
export const LEAF = 'M0 0C3 -6.4 11 -7.6 17.5 0C11 7.6 3 6.4 0 0Z';
const r1 = (n) => Math.round(n * 10) / 10;

/** Kleine Zufallsfolge mit festem Anfang (mulberry32) */
function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Laubfarben aus der Hauptfarbe c = [r, g, b] */
export const leafTones = (c) => [toHex(c), toHex(mix(c, [255, 236, 214], 0.34)), toHex(mix(c, [60, 26, 8], 0.2)), toHex(mix(c, [255, 255, 255], 0.16))];

/** Der Stamm schlaengelt sich leicht: seitliche Lage in der Hoehe h (px ueber dem Boden) */
export const trunkX = (h) => 7 * Math.sin(h / 175) * Math.min(1, h / 160);
/** Stamm von Hoehe 0 bis top, unten breit mit Wurzeln, oben spitz. y zeigt nach unten: Hoehe h liegt bei y = -h */
export function trunkArt(top) {
  const half = (h) => 7 + 15 * (1 - h / top) ** 0.8 + 13 * Math.exp(-h / 34), l = [], r = [];
  for (let h = 0; h <= top; h += 20) { const x = trunkX(h), w = half(h); l.push(`${r1(x - w)} ${-h}`); r.unshift(`${r1(x + w)} ${-h}`); }
  const bark = [];
  for (let h = 40, i = 0; h < top - 60; h += 46, i++) { const x = trunkX(h) + [-6, 5, -1, 7][i % 4] * (half(h) / 22); bark.push(`M${r1(x)} ${-h}q${i % 2 ? 2 : -2} -9 0 -${16 + (i % 3) * 5}`); }
  return `<path d="M${l.join('L')}L${r1(trunkX(top))} ${-top - 14}L${r.join('L')}Z" fill="${TRUNK}" stroke="${TRUNK}" stroke-width="2" stroke-linejoin="round"/><path d="${bark.join('')}" fill="none" stroke="${TRUNK_D}" stroke-width="2.4" stroke-linecap="round"/>`;
}

/** Ast eines Monats, nach rechts gewachsen, Ansatz bei 0,0. leaves: je Workout true (goldenes Blatt) oder false. -> { len, box, art } */
export function branchArt(leaves, seed, tones, reach = 132) {
  const n = leaves.length, rnd = random(seed), len = n ? Math.min(reach, 46 + n * 5.4) : 30;
  const p1 = [len * 0.5, -len * 0.04 - 3], p2 = [len, -len * (0.3 + rnd() * 0.16)];
  const at = (t) => [2 * t * (1 - t) * p1[0] + t * t * p2[0], 2 * t * (1 - t) * p1[1] + t * t * p2[1]];
  const angle = (t) => (Math.atan2((1 - t) * p1[1] + t * (p2[1] - p1[1]), (1 - t) * p1[0] + t * (p2[0] - p1[0])) * 180) / Math.PI;
  let twigs = '', art = '';
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 1 : 0.24 + (0.76 * i) / (n - 1), side = i === n - 1 ? 0 : i % 2 ? 1 : -1;
    const [x, y] = at(t), a = angle(t) + side * (38 + rnd() * 34), far = side ? 3 + rnd() * (n > 12 ? 13 : 7) : 0, k = 1.15 + rnd() * 0.4;
    const lx = x + Math.cos((a * Math.PI) / 180) * far, ly = y + Math.sin((a * Math.PI) / 180) * far;
    if (far > 5) twigs += `M${r1(x)} ${r1(y)}L${r1(lx)} ${r1(ly)}`;
    art += `<path d="${LEAF}" transform="translate(${r1(lx)} ${r1(ly)}) rotate(${r1(a)}) scale(${r1(k * 10) / 10})" fill="${leaves[i] ? LEAF_GOLD : tones[Math.floor(rnd() * tones.length)]}"/>`;
  }
  const h = r1(len * 0.46 + 36);
  return {
    len, box: [-6, -h, r1(len + 34), r1(h + 36)],
    art: `<path d="M-4 4Q${r1(p1[0])} ${r1(p1[1] + 3)} ${r1(p2[0])} ${r1(p2[1])}Q${r1(p1[0])} ${r1(p1[1] - 3)} -4 -5Z" fill="${TRUNK}" stroke="${TRUNK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="${twigs}" stroke="${TRUNK}" stroke-width="1.6" stroke-linecap="round"/>${art}`,
  };
}

/** Wipfel: ein Schopf aus Blaettern, darueber der Stern. Mitte 0,0 */
export function crownArt(seed, tones) {
  const rnd = random(seed);
  let art = '';
  for (let i = 0; i < 26; i++) {
    const a = -200 + (220 * i) / 25, r = 8 + rnd() * 26;
    art += `<path d="${LEAF}" transform="translate(${r1(Math.cos((a * Math.PI) / 180) * r)} ${r1(Math.sin((a * Math.PI) / 180) * r * 0.8)}) rotate(${r1(a)}) scale(${r1((1 + rnd() * 0.4) * 10) / 10})" fill="${tones[i % tones.length]}"/>`;
  }
  return art;
}
/** Fuenfzackiger Stern mit runden Ecken, Mitte 0,0 */
export function starArt(R = 24) {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * (Math.PI / 180), r = i % 2 ? R * 0.5 : R; return `${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}`; });
  return `<path d="M${p.join('L')}Z" fill="${LEAF_GOLD}" stroke="${LEAF_GOLD}" stroke-width="${r1(R * 0.24)}" stroke-linejoin="round"/>`;
}

/** Der ganze Baum als eine Zeichnung (Bild zum Teilen): Fuss bei 0,0, gap = Abstand der Aeste. -> { top, art } */
export function treeArt(r, c, gap = 96) {
  const tones = leafTones(c), base = gap * 0.9, top = base + gap * 11.7;
  const branches = r.leaves.map((l, m) => {
    const h = base + m * gap;
    return `<g transform="translate(${r1(trunkX(h))} ${-h}) scale(${m % 2 ? -1 : 1} 1)">${branchArt(l, r.year * 12 + m, tones).art}</g>`;
  }).join('');
  return { top, art: `${branches}${trunkArt(top)}<g transform="translate(${r1(trunkX(top))} ${r1(-top - 8)})">${crownArt(r.year, tones)}</g>` };
}
