import { uebung } from '../uebung.js';
import { kobra } from '../boden.js';

export default uebung(kobra(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['quadrizeps'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Einatmen', 'Drück dich mit den Armen langsam hoch, das Becken bleibt liegen.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Schultern bleiben unten.'],
    ab: ['Lösen', 'Ausatmen', 'Leg dich langsam wieder ab.'],
  },
  ausfuehrung: [
    'Leg dich auf den Bauch, die Hände sind neben der Brust.',
    'Heb erst den Kopf, dann die Brust.',
    'Drück dich mit den Armen so weit hoch, wie das Becken liegen bleibt.',
    'Halt die Dehnung 15 bis 30 Sekunden.',
  ],
  achten: [
    'Die Ellbogen dürfen leicht gebeugt bleiben.',
    'Zieh die Schultern von den Ohren weg.',
    'Leg den Kopf nicht in den Nacken.',
    'Drückt es im unteren Rücken, geh weniger hoch.',
  ],
});
