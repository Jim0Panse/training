import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'schraeg', mit: 'langhantel' }), {
  haupt: ['brust', 'schulter_vorne'], neben: ['trizeps'], geraet: 'Schrägbank mit Ablage und Langhantel',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Stange langsam zur oberen Brust, knapp unter das Schlüsselbein.'],
    hoch: ['Drücken', 'Ausatmen', 'Obere Brust und vordere Schulter drücken die Stange senkrecht nach oben, bis über die Schultern.'],
  },
  ausfuehrung: [
    'Stell die Lehne auf etwa 30 Grad und setz dich so hin, dass die Füße fest stehen.',
    'Zieh die Schulterblätter nach hinten unten und greif die Stange etwas weiter als schulterbreit.',
    'Heb die Stange aus der Ablage, bis sie über den Schultern steht.',
    'Atme ein und senk sie langsam zur oberen Brust ab.',
    'Atme aus und drück sie senkrecht wieder hoch.',
  ],
  achten: [
    'Stell die Lehne nicht zu steil: Je steiler, desto mehr arbeitet die Schulter statt der Brust.',
    'Drück senkrecht nach oben, nicht nach vorn über die Füße.',
    'Gesäß und Schulterblätter bleiben am Polster.',
    'Die Handgelenke bleiben gerade.',
  ],
});
