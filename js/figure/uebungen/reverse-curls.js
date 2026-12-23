import { uebung } from '../uebung.js';
import { curlStange } from '../arme.js';

export default uebung(curlStange('reverse'), {
  haupt: ['unterarme'], neben: ['bizeps'], geraet: 'SZ-Stange',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Heb die Stange im Obergriff. Vor allem die Oberseite der Unterarme arbeitet.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die SZ-Stange von oben an den schrägen Stellen.',
    'Stell dich hüftbreit hin, die Ellbogen liegen an der Seite.',
    'Atme aus und beug die Arme, die Handrücken zeigen nach oben.',
    'Atme ein und lass die Stange langsam wieder ab.',
  ],
  achten: [
    'Halt die Handgelenke gerade, sie knicken nicht nach unten.',
    'Die Ellbogen bleiben an der Seite.',
    'Nimm deutlich weniger Gewicht als bei normalen Curls.',
    'Hol keinen Schwung.',
  ],
});
