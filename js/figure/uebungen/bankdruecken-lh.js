import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'flach', mit: 'langhantel' }), {
  haupt: ['brust'], neben: ['schulter_vorne', 'trizeps'], geraet: 'Flachbank mit Ablage und Langhantel',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Stange langsam zur unteren Brust. Die Ellbogen zeigen schräg nach unten, nicht gerade zur Seite.'],
    hoch: ['Drücken', 'Ausatmen', 'Die Brust drückt die Stange hoch, bis sie wieder über den Schultern steht. Vordere Schulter und Trizeps helfen mit.'],
  },
  ausfuehrung: [
    'Leg dich so hin, dass deine Augen unter der Stange sind. Die Füße stehen fest auf dem Boden.',
    'Zieh die Schulterblätter nach hinten unten und greif die Stange etwas weiter als schulterbreit.',
    'Heb die Stange aus der Ablage, bis sie mit gestreckten Armen über den Schultern steht.',
    'Atme ein und senk sie langsam ab, bis sie die untere Brust leicht berührt.',
    'Atme aus und drück sie wieder hoch.',
  ],
  achten: [
    'Schulterblätter und Gesäß bleiben auf der Bank.',
    'Die Ellbogen stehen etwa 45 bis 70 Grad vom Körper ab.',
    'Die Handgelenke bleiben gerade über den Unterarmen.',
    'Lass die Stange nicht auf der Brust aufprallen. Bei schweren Sätzen hilft jemand beim Sichern.',
  ],
});
