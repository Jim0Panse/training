import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'schraeg', mit: 'kurzhantel', art: 'fliegen' }), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Schrägbank und zwei Kurzhanteln',
  phasen: {
    ab: ['Öffnen', 'Einatmen', 'Senk die Arme im weiten Bogen zur Seite, bis du die Dehnung in der oberen Brust spürst.'],
    hoch: ['Schließen', 'Ausatmen', 'Die obere Brust führt die Hanteln im selben Bogen über den Schultern zusammen.'],
  },
  ausfuehrung: [
    'Stell die Lehne auf etwa 30 Grad und halte die Hanteln über den Schultern, die Handflächen zeigen zueinander.',
    'Beug die Ellbogen leicht und behalte diesen Winkel bei.',
    'Atme ein und senk die Arme im weiten Bogen zur Seite, etwa bis auf Schulterhöhe.',
    'Atme aus und führ die Hanteln im selben Bogen wieder zusammen.',
  ],
  achten: [
    'Der Winkel im Ellbogen bleibt gleich.',
    'Beweg die Hanteln langsam, vor allem auf dem Weg nach unten.',
    'Nimm ein leichtes Gewicht, der Hebel ist lang.',
    'Rücken und Gesäß bleiben am Polster.',
  ],
});
