import { uebung } from '../uebung.js';
import { wandGleiten } from '../dehnung.js';

export default uebung(wandGleiten(), {
  haupt: ['trapez'], neben: ['schulter_vorne', 'schulter_seite'], geraet: 'Wand',
  phasen: {
    hoch: ['Hochgleiten', 'Ausatmen', 'Schieb die Arme an der Wand nach oben.'],
    ab: ['Runtergleiten', 'Einatmen', 'Zieh die Ellbogen langsam wieder nach unten.'],
  },
  ausfuehrung: [
    'Stell dich mit dem Rücken an die Wand, die Füße ein kleines Stück davor.',
    'Leg Arme und Handrücken an die Wand, die Ellbogen sind gebeugt.',
    'Schieb die Arme nach oben, so weit sie an der Wand bleiben.',
    'Zieh sie langsam wieder nach unten.',
  ],
  achten: [
    'Der untere Rücken bleibt an der Wand.',
    'Die Rippen kommen nicht nach vorn.',
    'Heb die Schultern nicht zu den Ohren.',
    'Lösen sich die Hände von der Wand, geh nicht so hoch.',
  ],
});
