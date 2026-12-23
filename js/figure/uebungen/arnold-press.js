import { uebung } from '../uebung.js';
import { drueckenKH } from '../schulter.js';

export default uebung(drueckenKH({ arnold: true }), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Bank mit hoher Lehne und zwei Kurzhanteln',
  phasen: {
    hoch: ['Drücken und drehen', 'Ausatmen', 'Öffne die Arme und dreh dabei die Handflächen nach vorn, während du nach oben drückst.'],
    ab: ['Ablassen', 'Einatmen', 'Dreh die Hanteln auf demselben Weg langsam zurück vor die Schultern.'],
  },
  ausfuehrung: [
    'Setz dich mit geradem Rücken an die hohe Lehne.',
    'Halt die Hanteln vor den Schultern, die Handflächen zeigen zu dir.',
    'Atme aus, führ die Ellbogen nach außen und dreh die Handflächen nach vorn.',
    'Drück dabei weiter, bis die Arme über dem Kopf fast gestreckt sind.',
    'Atme ein und dreh die Hanteln langsam zurück in den Start.',
  ],
  achten: [
    'Drehen und Drücken gehen fließend ineinander über.',
    'Nimm weniger Gewicht als beim normalen Schulterdrücken.',
    'Der Rücken bleibt an der Lehne.',
    'Brich ab, wenn es in der Schulter sticht.',
  ],
});
