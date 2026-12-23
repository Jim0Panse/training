import { uebung } from '../uebung.js';
import { butterfly } from '../brustmaschine.js';

export default uebung(butterfly(), {
  haupt: ['brust'], neben: ['schulter_vorne'], geraet: 'Butterfly-Maschine, mit Gewichtsblock',
  phasen: {
    hoch: ['Zusammenführen', 'Ausatmen', 'Die Brust führt die Griffe im Bogen vor dem Körper zusammen. Dort kurz halten.'],
    ab: ['Öffnen', 'Einatmen', 'Lass die Arme langsam nach außen, bis du die Dehnung in der Brust spürst.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Griffe auf Schulterhöhe sind.',
    'Setz dich mit dem ganzen Rücken ans Polster und greif die Griffe, die Ellbogen sind leicht gebeugt.',
    'Atme aus und führ die Griffe im Bogen vor der Brust zusammen. Halte kurz.',
    'Atme ein und lass die Arme langsam wieder auseinander.',
  ],
  achten: [
    'Der Winkel im Ellbogen bleibt gleich.',
    'Die Schultern bleiben unten und hinten am Polster.',
    'Lass die Arme nur so weit nach hinten, wie es sich in der Schulter gut anfühlt.',
    'Kein Schwung: Das Gewicht setzt nicht ab.',
  ],
});
