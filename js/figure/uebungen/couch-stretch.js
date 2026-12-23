import { uebung } from '../uebung.js';
import { couch } from '../boden.js';

export default uebung(couch(), {
  haupt: ['quadrizeps'], geraet: 'Wand und Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Richte den Oberkörper langsam auf.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Das Gesäß bleibt angespannt.'],
    ab: ['Lösen', 'Einatmen', 'Neig dich langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Knie dich mit dem Rücken zur Wand, ein Knie ist dicht davor.',
    'Der Unterschenkel zeigt an der Wand nach oben.',
    'Stell den anderen Fuß nach vorn und stütz dich auf dem Knie ab.',
    'Richte dich auf und halt die Dehnung 30 Sekunden. Dann ist das andere Bein dran.',
  ],
  achten: [
    'Die Dehnung ist stark, geh langsam hinein.',
    'Zieh das Becken nach hinten unten, damit der Rücken gerade bleibt.',
    'Rück das Knie weiter von der Wand weg, wenn es zu viel ist.',
    'Leg etwas Weiches unter das Knie.',
  ],
});
