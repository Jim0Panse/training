import { uebung } from '../uebung.js';
import { shrugs } from '../ruecken.js';

export default uebung(shrugs('lh'), {
  haupt: ['trapez'], neben: ['unterarme'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Zieh die Schultern gerade nach oben Richtung Ohren. Die Stange gleitet am Körper hoch.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Schultern langsam ganz nach unten sinken.'],
  },
  ausfuehrung: [
    'Nimm die Langhantel schulterbreit von oben, am besten aus einem Ständer.',
    'Stell dich hüftbreit hin, die Stange hängt vor den Oberschenkeln.',
    'Atme aus und zieh die Schultern so hoch wie möglich.',
    'Halt oben ein bis zwei Sekunden.',
    'Atme ein und lass die Schultern langsam wieder ab.',
  ],
  achten: [
    'Heb gerade nach oben, kreise die Schultern nicht.',
    'Die Arme bleiben gestreckt.',
    'Lehn dich nicht zurück und hol keinen Schwung aus den Knien.',
    'Wenn der Griff zuerst müde wird, helfen Zughilfen.',
  ],
});
