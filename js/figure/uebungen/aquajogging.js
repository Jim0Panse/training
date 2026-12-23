import { uebung } from '../uebung.js';
import { aquajogging } from '../schwimmen.js';

export default uebung(aquajogging(), {
  haupt: ['quadrizeps', 'beinbeuger'], neben: ['gesaess', 'waden'], geraet: 'Tiefes Becken, am besten mit Auftriebsgürtel',
  phasen: {
    ab: ['Knie hoch', 'Einatmen', 'Zieh ein Knie nach vorn hoch. Atme über mehrere Schritte ein.'],
    hoch: ['Nach hinten drücken', 'Ausatmen', 'Drück das Bein gegen das Wasser nach unten und hinten.'],
  },
  ausfuehrung: [
    'Leg den Auftriebsgürtel um und geh ins tiefe Wasser.',
    'Halt den Körper aufrecht und leicht nach vorn geneigt.',
    'Lauf wie an Land, nur langsamer und mit großen Bewegungen.',
    'Schwing die Arme gegengleich mit.',
  ],
  achten: [
    'Die Füße berühren den Boden nicht.',
    'Der Bauch bleibt fest, geh nicht ins Hohlkreuz.',
    'Je schneller du dich bewegst, desto stärker bremst das Wasser.',
    'Ideal zur Erholung oder wenn deine Gelenke Laufen nicht vertragen.',
  ],
});
