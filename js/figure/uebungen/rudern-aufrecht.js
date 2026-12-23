import { uebung } from '../uebung.js';
import { rudernAufrecht } from '../schulter.js';

export default uebung(rudernAufrecht(), {
  haupt: ['schulter_seite', 'trapez'], neben: ['bizeps'], geraet: 'SZ-Stange',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange dicht am Körper bis zur Brust. Die Ellbogen gehen voran.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die SZ-Stange etwa schulterbreit von oben.',
    'Stell dich hüftbreit hin, die Stange hängt vor den Oberschenkeln.',
    'Atme aus und zieh sie dicht am Körper bis zur Brust.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen gehen höchstens bis auf Schulterhöhe.',
    'Ein breiter Griff schont die Schultern.',
    'Lass die Handgelenke möglichst gerade.',
    'Brich ab, wenn es in der Schulter zwickt, und nimm Seitheben.',
  ],
});
