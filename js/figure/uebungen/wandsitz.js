import { uebung } from '../uebung.js';
import { wandsitz } from '../kniebeuge.js';

export default uebung(wandsitz(), {
  haupt: ['quadrizeps'], geraet: 'Eine Wand',
  phasen: {
    hoch: ['Halten', 'Ausatmen', 'Atme ruhig aus und halt die Knie im rechten Winkel.'],
    ab: ['Halten', 'Einatmen', 'Atme ruhig ein. Der Rücken bleibt flach an der Wand.'],
  },
  ausfuehrung: [
    'Lehn dich mit dem ganzen Rücken an eine Wand.',
    'Geh mit den Füßen nach vorn und rutsch nach unten, bis die Knie im rechten Winkel sind.',
    'Halt die Position und atme ruhig weiter.',
    'Zum Schluss schiebst du dich langsam wieder hoch.',
  ],
  achten: [
    'Die Knie stehen über den Füßen, nicht davor.',
    'Der untere Rücken bleibt an der Wand.',
    'Drück die Hände nicht auf die Oberschenkel.',
    'Halt nicht die Luft an.',
  ],
});
