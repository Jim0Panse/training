import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ griff: 'neutral' }), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], geraet: 'Klimmzugstange mit parallelen Griffen',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Der Latissimus zieht die Ellbogen nach unten, bis das Kinn über den Griffen ist. Der Bizeps hilft kräftig mit.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die parallelen Griffe, die Handflächen zeigen zueinander.',
    'Häng dich mit langen Armen hin und zieh die Schultern leicht nach unten.',
    'Atme aus und zieh die Ellbogen nach unten zu den Rippen, bis das Kinn über den Griffen ist.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Dieser Griff schont Schultern und Handgelenke am meisten.',
    'Kein Schwung aus Beinen oder Hüfte.',
    'Die Schultern bleiben unten, weg von den Ohren.',
    'Spann den Bauch an, damit du kein Hohlkreuz machst.',
  ],
});
