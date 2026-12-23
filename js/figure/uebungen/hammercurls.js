import { uebung } from '../uebung.js';
import { curlKH } from '../arme.js';

export default uebung(curlKH('hammer'), {
  haupt: ['bizeps', 'unterarme'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Beug die Arme mit den Daumen nach oben. Bizeps und Unterarme arbeiten zusammen.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam ab, die Daumen zeigen weiter nach vorn.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen neben dem Körper.',
    'Die Handflächen zeigen die ganze Zeit zueinander.',
    'Atme aus und beug die Arme, bis die Hanteln vor den Schultern sind.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Dreh die Hände nicht, die Daumen bleiben oben.',
    'Die Ellbogen bleiben an der Seite.',
    'Der Oberkörper schwingt nicht mit.',
    'Halt die Handgelenke gerade und fest.',
  ],
});
