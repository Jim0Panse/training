import { uebung } from '../uebung.js';
import { rudernAufrecht } from '../schulter.js';

export default uebung(rudernAufrecht(), {
  haupt: ['schulter_seite', 'trapez'], neben: ['bizeps'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange dicht am Körper hoch, bis die Ellbogen auf Schulterhöhe sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange von oben, deutlich weiter als schulterbreit.',
    'Stell dich hüftbreit hin, die Stange hängt vor den Oberschenkeln.',
    'Atme aus und zieh sie dicht am Körper hoch. Die Ellbogen gehen voran.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen gehen höchstens bis auf Schulterhöhe.',
    'Greif breit: Das trifft die seitliche Schulter besser und schont das Gelenk.',
    'Hol keinen Schwung aus dem Oberkörper.',
    'Brich ab, wenn es in der Schulter zwickt, und nimm Seitheben.',
  ],
});
