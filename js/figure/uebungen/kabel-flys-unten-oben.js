import { uebung } from '../uebung.js';
import { kabelzug } from '../kabelzug.js';

export default uebung(kabelzug('unten'), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Kabelzug mit zwei Griffen, Rollen unten',
  phasen: {
    hoch: ['Zusammenführen', 'Ausatmen', 'Der obere Teil der Brust hebt die Hände im Bogen bis vor die Schultern. Dort kurz halten.'],
    ab: ['Öffnen', 'Einatmen', 'Lass die Arme langsam nach unten außen, bis du die Dehnung in der Brust spürst.'],
  },
  ausfuehrung: [
    'Stell beide Rollen nach unten und nimm in jede Hand einen Griff.',
    'Stell dich mittig hin, etwas vor die Rollen, die Knie leicht gebeugt.',
    'Beug die Ellbogen ein wenig, die Arme zeigen schräg nach unten.',
    'Atme aus und führ die Hände im Bogen nach oben vor der Brust zusammen. Halte kurz.',
    'Atme ein und lass die Arme langsam wieder nach unten außen.',
  ],
  achten: [
    'Hol keinen Schwung aus den Beinen oder dem Rücken.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Der Winkel im Ellbogen bleibt gleich.',
    'Nimm weniger Gewicht als bei mittlerer Rolle.',
  ],
});
