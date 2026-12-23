import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'flach', mit: 'kurzhantel', art: 'fliegen' }), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Flachbank und zwei Kurzhanteln',
  phasen: {
    ab: ['Öffnen', 'Einatmen', 'Senk die Arme im weiten Bogen zur Seite, bis du die Dehnung in der Brust spürst.'],
    hoch: ['Schließen', 'Ausatmen', 'Die Brust führt die Arme im selben Bogen wieder zusammen, als würdest du einen Baum umarmen.'],
  },
  ausfuehrung: [
    'Leg dich auf die Bank und halte die Hanteln über der Brust, die Handflächen zeigen zueinander.',
    'Beug die Ellbogen leicht und behalte diesen Winkel bei.',
    'Atme ein und senk die Arme im weiten Bogen zur Seite, etwa bis auf Schulterhöhe.',
    'Atme aus und führ die Hanteln im selben Bogen wieder zusammen.',
  ],
  achten: [
    'Der Winkel im Ellbogen bleibt gleich. Sonst wird es Drücken statt Fliegen.',
    'Nimm deutlich weniger Gewicht als beim Bankdrücken.',
    'Geh nicht tiefer, als es sich in der Schulter gut anfühlt.',
    'Schulterblätter bleiben auf der Bank.',
  ],
});
