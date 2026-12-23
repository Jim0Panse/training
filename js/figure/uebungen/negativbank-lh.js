import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'negativ', mit: 'langhantel' }), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Negativbank mit Beinrollen, Ablage und Langhantel',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Stange langsam zum unteren Rand der Brust.'],
    hoch: ['Drücken', 'Ausatmen', 'Vor allem der untere Teil der Brust drückt die Stange senkrecht nach oben.'],
  },
  ausfuehrung: [
    'Stell die Bank leicht nach unten geneigt ein, etwa 15 Grad.',
    'Haken die Beine unter die Rollen und leg dich langsam zurück.',
    'Greif die Stange etwas weiter als schulterbreit und heb sie aus der Ablage.',
    'Atme ein und senk sie langsam zur unteren Brust ab.',
    'Atme aus und drück sie wieder hoch, bis über die Schultern.',
  ],
  achten: [
    'Die Beine müssen fest sitzen, bevor du die Stange nimmst.',
    'Lass dir beim Herausheben und Ablegen helfen.',
    'Senk die Stange nie Richtung Hals ab.',
    'Der Kopf liegt tief: Bei Schwindel oder hohem Blutdruck nimm lieber die Flachbank.',
  ],
});
