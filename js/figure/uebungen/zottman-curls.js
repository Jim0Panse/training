import { uebung } from '../uebung.js';
import { curlKH } from '../arme.js';

export default uebung(curlKH('zottman'), {
  haupt: ['bizeps', 'unterarme'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen und oben drehen', 'Ausatmen', 'Beug die Arme mit den Handflächen nach oben. Oben drehst du sie nach unten.'],
    ab: ['Ablassen im Obergriff', 'Einatmen', 'Lass die Hanteln mit den Handflächen nach unten langsam ab. Jetzt bremsen die Unterarme.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Handflächen zeigen nach vorn.',
    'Atme aus und beug die Arme bis vor die Schultern.',
    'Dreh oben die Hände, bis die Handflächen nach unten zeigen.',
    'Atme ein und lass die Hanteln so langsam ab.',
    'Dreh die Hände unten wieder nach vorn.',
  ],
  achten: [
    'Lass dir beim Ablassen etwa drei Sekunden Zeit.',
    'Das Gewicht richtet sich nach dem Weg nach unten, der ist schwerer.',
    'Die Ellbogen bleiben an der Seite.',
    'Halt die Handgelenke gerade.',
  ],
});
