import { uebung } from '../uebung.js';
import { taube } from '../boden.js';

export default uebung(taube(), {
  haupt: ['gesaess'], neben: ['quadrizeps'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass den Oberkörper über das vordere Bein sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und lass die Hüfte schwer werden.'],
    ab: ['Lösen', 'Einatmen', 'Drück dich mit den Händen langsam wieder hoch.'],
  },
  ausfuehrung: [
    'Leg ein Schienbein quer vor den Körper, das andere Bein ist nach hinten gestreckt.',
    'Stütz dich mit den Händen auf und richte die Hüfte gerade aus.',
    'Lass den Oberkörper langsam nach vorn sinken.',
    'Halt die Dehnung 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Die Hüfte kippt nicht zur Seite. Leg sonst ein Kissen darunter.',
    'Zieh den vorderen Fuß näher zum Körper, wenn das Knie drückt.',
    'Der Rücken bleibt lang.',
    'Bei Knieproblemen nimm lieber den Figure Four Stretch.',
  ],
});
