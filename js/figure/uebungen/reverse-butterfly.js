import { uebung } from '../uebung.js';
import { butterfly } from '../brustmaschine.js';

export default uebung(butterfly({ hinten: true }), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Butterfly-Maschine, mit dem Gesicht zum Polster',
  phasen: {
    hoch: ['Öffnen', 'Ausatmen', 'Die hintere Schulter zieht die Arme im Bogen nach außen.'],
    ab: ['Schließen', 'Einatmen', 'Lass die Arme langsam nach vorn zurück.'],
  },
  ausfuehrung: [
    'Stell die Hebel ganz nach vorn und den Sitz so, dass die Griffe auf Schulterhöhe sind.',
    'Setz dich andersherum hin, die Brust liegt am Polster.',
    'Greif die Griffe, die Ellbogen sind leicht gebeugt.',
    'Atme aus und öffne die Arme, bis sie seitlich neben dir sind.',
    'Atme ein und lass sie langsam nach vorn zurück.',
  ],
  achten: [
    'Die Brust bleibt am Polster.',
    'Der Winkel in den Ellbogen bleibt gleich.',
    'Zieh die Schultern nicht hoch.',
    'Nimm wenig Gewicht, der Muskel ist klein.',
  ],
});
