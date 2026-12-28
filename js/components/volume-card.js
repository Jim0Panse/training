// Kachel „Volumen“ der Zusammenfassung: die Zahl, darunter in einer Zeile umgerechnet in ein Ding, das man sich vorstellen
// kann (lib/compare.js, volumeAs). Ohne Vergleich zum letzten Mal, damit die Kacheln flach bleiben (Wunsch des Nutzers).
// Mit jedem Workout ist ein anderes dran, ein Tipp zeigt das naechste.

import { $t } from '../lib/i18n.js';
import { slothTumble } from './sloth.js';
import { PILE_ART } from './pile.js';
import { volumeAs } from '../lib/compare.js';
import { accent } from '../lib/skin.js';
import { fmtVolume } from '../lib/format.js';
import { esc } from '../lib/dom.js';

const WHALE = 'M4 33C4 18 20 12 44 12C68 12 84 19 95 26C99 22 97 15 90 9C97 7 104 10 107 15C110 10 116 7 123 8C121 17 115 24 107 29C101 39 80 49 48 49C22 49 4 46 4 33Z';
const pileArt = (id, v) => (c) => PILE_ART[id].draw(v, c);

/** Je Ding: Bildausschnitt und Zeichnung (c = Hauptfarbe); Linien in --text, damit sie auch im Dunkeln stehen */
const ART = {
  faultier: { box: '-42 -44 84 98', draw: (c) => slothTumble(1, c) },
  kleinwagen: { box: '-57 -30 114 60', draw: pileArt('kleinwagen', 0) },
  sofa: {
    box: '0 0 104 62',
    draw: (c) => `<path d="M16 52V60M88 52V60" stroke="#7A5238" stroke-width="6" stroke-linecap="round"/>
      <rect x="13" y="3" width="78" height="40" rx="11" fill="${c}"/><path d="M52 7V30" stroke="#15110E" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="18" y="29" width="68" height="17" rx="6" fill="${c}"/><path d="M18 31H86M52 31V44" fill="none" stroke="#15110E" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M3 28A9 9 0 0 1 21 28V42H83V28A9 9 0 0 1 101 28V48Q101 55 94 55H10Q3 55 3 48Z" fill="${c}"/><path d="M3 28A9 9 0 0 1 21 28V42H83V28A9 9 0 0 1 101 28V48Q101 55 94 55H10Q3 55 3 48Z" fill="#15110E" fill-opacity=".2"/>`,
  },
  blauwal: {
    box: '0 0 126 54',
    draw: () => `<path d="${WHALE}" fill="#5B87A8"/><path d="M4 35C16 40 42 42 62 46Q56 49 48 49C22 49 5 46 4 35Z" fill="#C9DCE8"/>
      <path d="M52 39C56 48 64 53 72 51C71 45 65 40 60 37Z" fill="#456D8B"/><circle cx="30" cy="29" r="2.2" fill="#15110E"/>
      <path d="M42 9C42 4 38 2 34 3M42 9C42 4 46 2 50 3" fill="none" stroke="#5B87A8" stroke-width="2.4" stroke-linecap="round"/>`,
  },
  elefant: {
    box: '0 0 104 78',
    draw: () => `<path d="M9 33Q3 41 6 51" fill="none" stroke="#81776D" stroke-width="3" stroke-linecap="round"/>
      <path d="M22 44H33V74H22ZM52 44H63V74H52Z" fill="#7B7167"/>
      <path d="M8 36C8 18 24 10 42 10C58 10 70 18 70 36V74H58V56Q46 60 32 56V74H12V50Q8 44 8 36Z" fill="#9A9086"/>
      <path d="M62 16C70 5 90 7 93 22C95 33 94 42 96 50C97 56 100 57 102 54" fill="none" stroke="#9A9086" stroke-width="8" stroke-linecap="round"/>
      <circle cx="76" cy="24" r="17" fill="#9A9086"/><path d="M83 38Q91 45 99 39Q93 41 88 34Z" fill="#FBF6EF"/>
      <path d="M68 10C52 8 48 24 54 36C60 44 70 38 71 28C72 20 72 14 68 10Z" fill="#7B7167"/><circle cx="83" cy="21" r="2" fill="#15110E"/>`,
  },
  klavier: {
    box: '0 0 80 70',
    draw: (c) => `<rect x="4" y="4" width="72" height="60" rx="4" fill="#7A5238"/><rect x="4" y="4" width="72" height="6" rx="3" fill="#5E3D29"/>
      <rect x="28" y="15" width="24" height="14" rx="2" fill="#FBF6EF"/><path d="M33 20H47M33 24H43" stroke="${c}" stroke-width="2" stroke-linecap="round"/>
      <rect x="0" y="35" width="80" height="11" rx="2" fill="#5E3D29"/><rect x="5" y="35" width="70" height="8" fill="#FBF6EF"/>
      ${[12, 19, 26, 40, 47, 61, 68].map((x) => `<rect x="${x - 2}" y="35" width="4" height="5" fill="#15110E"/>`).join('')}
      <rect x="4" y="64" width="8" height="5" rx="1.5" fill="#5E3D29"/><rect x="68" y="64" width="8" height="5" rx="1.5" fill="#5E3D29"/>`,
  },
  fahrrad: {
    box: '0 0 100 64',
    draw: (c) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="var(--text)" stroke-width="3.4"><circle cx="20" cy="43" r="17"/><circle cx="80" cy="43" r="17"/></g>
      <path d="M20 43L36 18H68L46 43H20M46 43L33 11M80 43L66 9" stroke="${c}" stroke-width="4.4"/><path d="M26 10H40M66 9H76Q80 9 79 14" stroke="var(--text)" stroke-width="4"/></g>
      <circle cx="46" cy="43" r="4.6" fill="var(--text)"/>`,
  },
};

/** Zeichnung eines Dings als eigenes Bild */
export const thingArt = (id) => `<svg viewBox="${ART[id].box}" aria-hidden="true">${ART[id].draw(accent())}</svg>`;
/** Der Vergleich unter der Zahl: kleines Bild, daneben „24 Sofas“ */
export function volumeAsHTML(kg, i) {
  const { id, num, name } = volumeAs(kg, i);
  return `${thingArt(id)}<span><strong>${esc(num)}</strong> ${esc(name)}</span>`;
}

/** Inhalt der Kachel; i: welcher Vergleich dran ist (asIndex) */
export const volumeCardHTML = (kg, i) => `<span class="l">${$t('Volumen')}</span><span class="v" data-count="vol">${esc(fmtVolume(kg))}</span>
    <span class="vol-as" data-vol-as>${volumeAsHTML(kg, i)}</span>`;
