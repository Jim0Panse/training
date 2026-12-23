import { uebung } from '../uebung.js';
import { presse } from '../brustmaschine.js';

export default uebung(presse({ lehne: 122, sitz: 10, start: [0.1, 0.24], ende: 19, achse: [0.5, 0.62], kamera: { ziel: [0, 0.74, 0.04], hoehe: 1.95, breite: 2.15, az: 64 } }), {
  haupt: ['brust', 'schulter_vorne'], neben: ['trizeps'], geraet: 'Schräge Brustpresse, sitzend, mit Gewichtsblock',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Obere Brust und vordere Schulter schieben die Griffe schräg nach oben.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Griffe langsam zur oberen Brust zurück.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Griffe auf Höhe der oberen Brust sind.',
    'Lehn dich mit dem ganzen Rücken an und zieh die Schulterblätter nach hinten unten.',
    'Atme aus und drück die Griffe schräg nach oben, bis die Arme fast gestreckt sind.',
    'Atme ein und lass sie langsam wieder zurück.',
  ],
  achten: [
    'Die Schultern bleiben unten und hinten, nicht zu den Ohren ziehen.',
    'Das Gesäß bleibt auf dem Sitz.',
    'Die Handgelenke bleiben gerade.',
    'Das Gewicht setzt zwischen den Wiederholungen nicht ab.',
  ],
});
