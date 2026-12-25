// Stapel aus Faultieren, Waschmaschinen oder Kleinwagen fuer das Bild zum Teilen (lib/share-image.js).
// PILE_ART: die Zeichnungen samt Kreisen fuer die Physik (lib/pile.js); zwei davon zeigt auch volume-card.js.

import { slothTumble } from './sloth.js';
import { pile, seedOf } from '../lib/pile.js';
import { weighIn } from '../lib/compare.js';
import { toRGB, toHex, mix } from '../lib/skin.js';

const INK = '#15110E';
const shade = (hex, t) => toHex(mix(toRGB(hex), [0, 0, 0], t));

function washer(v, c) {
  const ring = v % 3 === 1 ? c : '#8D8379';
  return `<rect x="-30" y="-34" width="60" height="68" rx="7" fill="#FBF6EF" stroke="#C9BCAD" stroke-width="2"/>
    <path d="M-29 -20H29" stroke="#DDD2C5" stroke-width="2"/><rect x="-24" y="-30" width="16" height="6" rx="2" fill="#DDD2C5"/>
    <circle cx="12" cy="-27" r="2.6" fill="${c}"/><circle cx="21" cy="-27" r="2.6" fill="#B9ADA0"/>
    <circle cx="0" cy="7" r="20" fill="${ring}"/><circle cx="0" cy="7" r="15" fill="#2A2420"/>
    <path d="M-14.2 11C-8 5 -4 15 2 10C7 6 10 12 14.2 9A15 15 0 0 1 -14.2 11Z" fill="${c}" opacity=".85"/>
    <path d="M-9 1Q-6 -5 0 -5.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
}
function car(v, c) {
  const body = [c, '#F4EDE4', '#57473A'][v % 3], low = shade(body, 0.18), glass = v % 3 === 1 ? '#57473A' : '#FFF1E2';
  const wheel = (x) => `<circle cx="${x}" cy="17" r="10" fill="${INK}"/><circle cx="${x}" cy="17" r="4.6" fill="#CFC6BC"/>`;
  return `<path d="M-54 14V2C-54 -4 -49 -7 -42 -8C-36 -20 -28 -26 -12 -26H4C18 -26 26 -18 32 -7C44 -6 54 -3 54 6V14Q54 18 50 18H-50Q-54 18 -54 14Z" fill="${body}"/>
    <path d="M-54 8H54V14Q54 18 50 18H-50Q-54 18 -54 14Z" fill="${low}"/>
    <path d="M-34 -8C-30 -16 -25 -20 -14 -20H-7V-8Z" fill="${glass}"/><path d="M-2 -8V-20H3C13 -20 19 -15 24 -8Z" fill="${glass}"/>
    <path d="M-4 -6V12M8 -3H14" stroke="${low}" stroke-width="2" stroke-linecap="round"/><rect x="48" y="-2" width="6" height="6" rx="3" fill="#FFE9A8"/><rect x="-54" y="-1" width="4" height="7" rx="2" fill="#B3261E"/>
    ${wheel(-31)}${wheel(31)}`;
}

/** Je Ding: Bildausschnitt, Groesse, Kreise fuer die Physik [x, y, r] und Zeichnungen (variants Stueck, Mitte 0,0) */
export const PILE_ART = {
  faultier: { box: [-46, -46, 92, 104], size: [44, 74], parts: [[0, -17, 20.5], [0, 20, 17.5]], variants: 6, draw: slothTumble },
  waschmaschine: { box: [-33, -37, 66, 74], size: [62, 70], parts: [[-16, -20, 15], [16, -20, 15], [-16, 20, 15], [16, 20, 15], [0, 0, 15]], variants: 3, draw: washer },
  kleinwagen: { box: [-57, -30, 114, 60], size: [108, 52], parts: [[-41, 14, 13], [-14, 14, 13], [14, 14, 13], [41, 14, 13], [-20, -12, 14], [8, -12, 14]], variants: 3, draw: car },
};

/** Welche Zeichnung bekommt das i-te Ding? */
export const variantOf = (i, art) => (i * 5 + (i >> 2)) % art.variants;

/** Stapel fuer ein Workout im Kasten w x h */
export const pileFor = (kg, id, seed, box) => {
  const { count } = weighIn(kg, id), { parts, size } = PILE_ART[id];
  return pile({ n: count, parts, size, seed: seedOf(seed + id), ...box });
};
