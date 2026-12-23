import { uebung } from '../uebung.js';
import { presse } from '../brustmaschine.js';

export default uebung(presse({ lehne: 97, sitz: 4, start: [-0.09, 0.235], ende: 24, achse: [0.24, 0.42] }), {
  haupt: ['brust'], neben: ['schulter_vorne', 'trizeps'], geraet: 'Brustpresse, sitzend, mit Gewichtsblock',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Die Brust schiebt die Griffe nach vorn, bis die Arme fast gestreckt sind.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Griffe langsam zurück, bis du die Dehnung in der Brust spürst.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Griffe auf Höhe der mittleren Brust sind.',
    'Setz dich mit dem ganzen Rücken ans Polster und zieh die Schulterblätter nach hinten unten.',
    'Atme aus und drück die Griffe nach vorn, bis die Arme fast gestreckt sind.',
    'Atme ein und lass sie langsam wieder zurück.',
  ],
  achten: [
    'Die Schultern bleiben hinten am Polster und schieben sich nicht mit nach vorn.',
    'Die Ellbogen bleiben etwas unter Schulterhöhe.',
    'Das Gewicht setzt zwischen den Wiederholungen nicht ab.',
    'Die Ellbogen vorn nicht hart durchstrecken.',
  ],
});
