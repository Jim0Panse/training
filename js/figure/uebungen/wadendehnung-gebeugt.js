import { uebung } from '../uebung.js';
import { wadeWand } from '../beindehnung.js';

export default uebung(wadeWand(true), {
  haupt: ['waden'], geraet: 'Wand',
  phasen: {
    hoch: ['Knie beugen', 'Ausatmen', 'Beug beide Knie, die hintere Ferse bleibt unten.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung tief in der Wade.'],
    ab: ['Lösen', 'Einatmen', 'Streck die Knie langsam wieder.'],
  },
  ausfuehrung: [
    'Stell dich in kurzer Schrittstellung vor eine Wand.',
    'Leg die Hände an und verteil das Gewicht auf beide Beine.',
    'Beug beide Knie und sink gerade nach unten.',
    'Halt die Dehnung und wechsle dann das Bein.',
  ],
  achten: [
    'Die hintere Ferse bleibt fest am Boden.',
    'Das hintere Knie schiebt über die Zehen nach vorn.',
    'Du spürst es tiefer als bei gestrecktem Bein, nah an der Achillessehne.',
    'Der Oberkörper bleibt aufrecht.',
  ],
});
