import { uebung } from '../uebung.js';
import { kabelzug } from '../kabelzug.js';

export default uebung(kabelzug('mitte'), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Kabelzug mit zwei Griffen, Rollen auf Schulterhöhe',
  phasen: {
    hoch: ['Zusammenführen', 'Ausatmen', 'Die Brust führt die Hände im weiten Bogen vor dem Körper zusammen. Dort kurz halten.'],
    ab: ['Öffnen', 'Einatmen', 'Lass die Arme langsam nach außen, bis du die Dehnung in der Brust spürst.'],
  },
  ausfuehrung: [
    'Stell beide Rollen auf Schulterhöhe und nimm in jede Hand einen Griff.',
    'Stell dich mittig hin, etwas vor die Rollen, die Knie leicht gebeugt.',
    'Lehn dich leicht nach vorn und beug die Ellbogen ein wenig.',
    'Atme aus und führ die Hände im Bogen vor der Brust zusammen. Halte kurz.',
    'Atme ein und lass die Arme langsam wieder auseinander, die Schulterblätter gehen leicht zueinander.',
  ],
  achten: [
    'Der Winkel im Ellbogen bleibt gleich.',
    'Der Oberkörper bleibt ruhig und schwingt nicht mit.',
    'Die Schultern bleiben unten.',
    'Die Hände gehen nicht weiter nach hinten als die Schultern.',
  ],
});
