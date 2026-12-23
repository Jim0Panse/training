import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ griff: 'ober' }), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], geraet: 'Klimmzugstange, weiter Obergriff',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Der Latissimus zieht die Ellbogen nach unten, bis das Kinn über der Stange ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange etwas weiter als schulterbreit, die Handflächen zeigen von dir weg.',
    'Häng dich mit langen Armen hin und zieh die Schultern leicht nach unten.',
    'Atme aus und zieh die Ellbogen nach unten, bis das Kinn über der Stange ist.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Kein Schwung aus Beinen oder Hüfte.',
    'Zieh die Brust zur Stange, statt nur das Kinn zu recken.',
    'Spann den Bauch an, damit du kein Hohlkreuz machst.',
    'Geh unten fast ganz in die Streckung, ohne in den Schultern zu hängen.',
  ],
});
