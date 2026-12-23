import { uebung } from '../uebung.js';
import { curlKH } from '../arme.js';

export default uebung(curlKH(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps beugt die Arme und dreht dabei die Handflächen nach oben.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam ab und dreh die Handflächen wieder zum Körper.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen neben dem Körper.',
    'Die Handflächen zeigen zueinander, die Ellbogen liegen an der Seite.',
    'Atme aus, beug die Arme und dreh die Handflächen nach oben.',
    'Halt oben kurz und spann den Bizeps an.',
    'Atme ein und lass die Hanteln langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite.',
    'Hol keinen Schwung aus der Hüfte.',
    'Halt die Handgelenke gerade.',
    'Du kannst die Arme auch abwechselnd beugen.',
  ],
});
