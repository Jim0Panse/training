import { uebung } from '../uebung.js';
import { seithebenBand } from '../band.js';

export default uebung(seithebenBand(), {
  haupt: ['schulter_seite'], neben: ['trapez'], geraet: 'Widerstandsband, mit beiden Füßen auf der Mitte',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Heb die Arme gegen das Band zur Seite, bis sie auf Schulterhöhe sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Arme langsam ab, das Band bleibt gespannt.'],
  },
  ausfuehrung: [
    'Stell dich mit beiden Füßen auf die Mitte des Bands und nimm in jede Hand ein Ende.',
    'Greif so kurz, dass das Band schon unten leicht spannt.',
    'Beug die Ellbogen leicht und halt diesen Winkel.',
    'Atme aus und heb die Arme zur Seite bis auf Schulterhöhe.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Führ mit den Ellbogen, die Hände kommen nur mit.',
    'Oben ist das Band am schwersten: Nimm ein leichteres, wenn du nicht bis auf Schulterhöhe kommst.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Prüf das Band vorher auf Risse und trag feste Schuhe.',
  ],
});
