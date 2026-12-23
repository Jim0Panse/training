import { uebung } from '../uebung.js';
import { pinzette } from '../arme.js';

export default uebung(pinzette(), {
  haupt: ['unterarme'], geraet: 'Vier Hantelscheiben, auf Zeit',
  phasen: {
    ab: ['Halten und einatmen', 'Einatmen', 'Drück die Scheiben mit Daumen und Fingern zusammen und atme ruhig ein.'],
    hoch: ['Halten und ausatmen', 'Ausatmen', 'Atme langsam aus und lass den Druck der Finger nicht nach.'],
  },
  ausfuehrung: [
    'Leg je Hand zwei Scheiben mit den glatten Seiten nach außen aneinander.',
    'Greif sie von oben, der Daumen auf der einen Seite, die Finger auf der anderen.',
    'Heb sie mit geradem Rücken an und stell dich aufrecht hin.',
    'Halt sie neben dem Körper, solange der Griff sicher ist.',
    'Stell sie kontrolliert wieder ab.',
  ],
  achten: [
    'Halt die Füße aus dem Bereich unter den Scheiben.',
    'Die Finger bleiben gestreckt, häng die Scheiben nicht in die Hand.',
    'Die Schultern bleiben tief, der Rücken gerade.',
    'Beginne leicht: Zwei kleine Scheiben sind schon schwer.',
  ],
});
