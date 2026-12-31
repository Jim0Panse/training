import { uebung } from '../uebung.js';
import { drueckenBand } from '../bandkraft.js';

export default uebung(drueckenBand(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Widerstandsband, mit beiden Füßen auf der Mitte',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Drück die Hände nach oben und leicht nach außen, bis die Arme gestreckt sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hände langsam wieder bis neben die Schultern sinken.'],
  },
  ausfuehrung: [
    'Stell dich mit beiden Füßen auf die Mitte des Bands und nimm in jede Hand ein Ende.',
    'Bring die Hände neben die Schultern, das Band läuft außen an den Armen vorbei.',
    'Spann Bauch und Gesäß an.',
    'Atme aus und drück die Hände nach oben, bis die Arme gestreckt sind.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Lehn dich nicht zurück: Dann ist das Band zu stark.',
    'Oben ist das Band am schwersten. Nimm ein leichteres, wenn du die Arme nicht strecken kannst.',
    'Prüf das Band vorher auf Risse und trag feste Schuhe.',
  ],
});
