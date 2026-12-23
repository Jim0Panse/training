import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ griff: 'unter' }), {
  haupt: ['latissimus', 'bizeps'], neben: ['trapez', 'schulter_hinten', 'unterarme'], geraet: 'Klimmzugstange, schulterbreiter Untergriff',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Latissimus und Bizeps ziehen dich hoch, bis das Kinn über der Stange ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange schulterbreit, die Handflächen zeigen zu dir.',
    'Häng dich mit langen Armen hin und zieh die Schultern leicht nach unten.',
    'Atme aus und zieh die Ellbogen nah am Körper nach unten, bis das Kinn über der Stange ist.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen bleiben vor dem Körper und gehen nicht nach außen.',
    'Kein Schwung aus Beinen oder Hüfte.',
    'Zieht es in den Handgelenken oder Ellbogen, nimm den neutralen Griff.',
    'Lass dich nicht in die gestreckten Arme fallen.',
  ],
});
