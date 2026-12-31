import { uebung } from '../uebung.js';
import { handgelenkStuetz } from '../arme.js';

export default uebung(handgelenkStuetz(), {
  haupt: ['unterarme'], geraet: 'Matte',
  phasen: {
    hoch: ['Aufrollen', 'Ausatmen', 'Drück die Handrücken in die Matte und roll auf die Fäuste, bis die Handgelenke gerade sind.'],
    ab: ['Abrollen', 'Einatmen', 'Roll langsam zurück auf die Handrücken.'],
  },
  ausfuehrung: [
    'Geh auf die Knie und stütz dich auf die Fäuste, die Daumen zeigen nach vorn.',
    'Lass das meiste Gewicht auf den Knien.',
    'Atme ein und roll langsam nach innen auf die Handrücken.',
    'Atme aus und drück dich zurück auf die Fäuste.',
  ],
  achten: [
    'Fang im Stehen an einer Wand an und geh erst auf den Boden, wenn das leicht geht.',
    'Hör auf, wenn das Handgelenk schmerzt.',
    'Geh nur so weit hinunter, wie es angenehm ist.',
    'Roll langsam, ohne Schwung.',
  ],
});
