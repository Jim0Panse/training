import { uebung } from '../uebung.js';
import { kabelzug } from '../kabelzug.js';

export default uebung(kabelzug('oben'), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Kabelzug mit zwei Griffen, Rollen oben',
  phasen: {
    hoch: ['Zusammenführen', 'Ausatmen', 'Der untere Teil der Brust zieht die Hände im Bogen nach unten vor die Hüfte. Dort kurz halten.'],
    ab: ['Öffnen', 'Einatmen', 'Lass die Arme langsam nach oben außen, bis du die Dehnung in der Brust spürst.'],
  },
  ausfuehrung: [
    'Stell beide Rollen nach oben, über Kopfhöhe, und nimm in jede Hand einen Griff.',
    'Stell dich mittig hin, etwas vor die Rollen, und lehn dich leicht nach vorn.',
    'Beug die Ellbogen ein wenig und behalte den Winkel bei.',
    'Atme aus und führ die Hände im Bogen nach unten vor die Hüfte. Halte kurz.',
    'Atme ein und lass die Arme langsam wieder nach oben außen, die Schulterblätter gehen leicht zueinander.',
  ],
  achten: [
    'Die Bewegung kommt aus der Schulter, nicht aus dem Ellbogen. Sonst arbeitet der Trizeps.',
    'Der Rücken bleibt gerade, der Oberkörper wippt nicht mit.',
    'Die Schultern bleiben unten, auch wenn die Arme oben sind.',
    'Lass das Gewicht langsam zurück.',
  ],
});
