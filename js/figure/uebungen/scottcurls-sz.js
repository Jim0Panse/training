import { uebung } from '../uebung.js';
import { scottSZ } from '../arme.js';

export default uebung(scottSZ(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Scott-Pult und SZ-Stange',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps hebt die Stange, die Oberarme bleiben auf dem Polster.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Achseln oben am Polster anliegen.',
    'Leg die Oberarme ganz auf das Polster und greif die SZ-Stange von unten.',
    'Atme aus und beug die Arme, bis die Unterarme fast senkrecht stehen.',
    'Atme ein und lass die Stange langsam ab.',
  ],
  achten: [
    'Streck die Arme unten nicht mit einem Ruck durch.',
    'Die Oberarme heben nicht vom Polster ab.',
    'Bleib auf dem Sitz, zieh nicht mit dem Oberkörper.',
    'Nimm weniger Gewicht als im Stehen.',
  ],
});
