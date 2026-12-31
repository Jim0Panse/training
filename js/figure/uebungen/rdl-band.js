import { uebung } from '../uebung.js';
import { kreuzhebenBand } from '../bandkraft.js';

export default uebung(kreuzhebenBand(), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['unterer_ruecken'], geraet: 'Widerstandsband, mit beiden Füßen auf der Mitte',
  phasen: {
    ab: ['Vorbeugen', 'Einatmen', 'Schieb die Hüfte nach hinten und beug dich mit geradem Rücken vor, bis die Beinrückseite spannt.'],
    hoch: ['Aufrichten', 'Ausatmen', 'Schieb die Hüfte nach vorn und richte dich gegen das Band auf.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit auf die Mitte des Bands und nimm in jede Hand ein Ende.',
    'Greif so kurz, dass das Band auch unten noch leicht spannt.',
    'Atme ein, schieb die Hüfte nach hinten und beug dich vor, die Knie bleiben fast gestreckt.',
    'Führ die Hände dicht an den Beinen entlang.',
    'Atme aus und richte dich auf, bis die Hüfte gestreckt ist.',
  ],
  achten: [
    'Der Rücken bleibt gerade. Geh nur so tief, wie das klappt.',
    'Oben spannt das Band am stärksten: Zieh dort das Gesäß fest zusammen.',
    'Prüf das Band vorher auf Risse und trag feste Schuhe.',
  ],
});
