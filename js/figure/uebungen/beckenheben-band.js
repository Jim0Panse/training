import { uebung } from '../uebung.js';
import { beckenhebenBand } from '../bandkraft.js';

export default uebung(beckenhebenBand(), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Schlaufenband, knapp über den Knien',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Heb das Becken, bis Knie, Hüfte und Schultern eine Linie bilden. Drück dabei die Knie gegen das Band.'],
    ab: ['Senken', 'Einatmen', 'Senk das Becken langsam, die Knie halten das Band weiter auf Spannung.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und zieh das Schlaufenband bis knapp über die Knie.',
    'Stell die Füße hüftbreit auf und drück die Knie leicht nach außen.',
    'Atme aus und heb das Becken, bis Knie, Hüfte und Schultern eine Linie bilden.',
    'Halt oben kurz und spann das Gesäß an.',
    'Atme ein und senk das Becken langsam.',
  ],
  achten: [
    'Lass die Knie nie nach innen fallen.',
    'Heb nicht höher, als es ohne Hohlkreuz geht.',
    'Drück durch die ganze Fußsohle, vor allem durch die Fersen.',
  ],
});
