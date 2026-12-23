import { uebung } from '../uebung.js';
import { drueckenKH } from '../schulter.js';

export default uebung(drueckenKH(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Bank mit hoher Lehne und zwei Kurzhanteln',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Drück die Hanteln nach oben, bis die Arme fast gestreckt sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam bis neben die Ohren ab.'],
  },
  ausfuehrung: [
    'Stell die Lehne fast senkrecht und setz dich mit dem ganzen Rücken daran.',
    'Heb die Hanteln neben die Ohren, die Handflächen zeigen nach vorn.',
    'Atme aus und drück sie nach oben, bis die Arme fast gestreckt sind.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Der untere Rücken bleibt an der Lehne.',
    'Die Ellbogen zeigen leicht nach vorn, nicht ganz zur Seite.',
    'Halt die Handgelenke gerade über den Ellbogen.',
    'Stoß die Hanteln oben nicht zusammen.',
  ],
});
