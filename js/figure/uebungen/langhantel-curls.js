import { uebung } from '../uebung.js';
import { curlStange } from '../arme.js';

export default uebung(curlStange('lh'), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps beugt die Ellbogen und hebt die Stange bis vor die Schultern.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange schulterbreit von unten, die Handflächen zeigen nach vorn.',
    'Stell dich hüftbreit hin, die Ellbogen liegen an der Seite.',
    'Atme aus und beug die Arme, bis die Stange vor den Schultern ist.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite und wandern nicht nach vorn.',
    'Hol keinen Schwung aus der Hüfte.',
    'Halt die Handgelenke gerade.',
    'Lass die Stange langsam ab, das ist die halbe Übung.',
  ],
});
