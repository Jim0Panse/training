import { uebung } from '../uebung.js';
import { seilspringen } from '../seilsprung.js';

export default uebung(seilspringen(), {
  haupt: ['waden'], neben: ['quadrizeps', 'unterarme'], geraet: 'Springseil',
  phasen: {
    ab: ['Weich landen', 'Einatmen', 'Lande weich auf den Fußballen. Atme über mehrere Sprünge ein.'],
    hoch: ['Kleiner Sprung', 'Ausatmen', 'Dreh das Seil aus den Handgelenken und spring nur ein paar Zentimeter hoch.'],
  },
  ausfuehrung: [
    'Stell dich auf die Mitte des Seils, die Griffe reichen etwa bis zu den Achseln.',
    'Halt die Ellbogen nah am Körper und die Hände auf Höhe der Hüfte.',
    'Dreh das Seil aus den Handgelenken und spring mit beiden Füßen darüber.',
    'Lande auf den Fußballen und spring gleich wieder ab.',
  ],
  achten: [
    'Spring nur so hoch, dass das Seil durchpasst.',
    'Die Knie bleiben locker.',
    'Die Arme bleiben unten, sonst wird das Seil zu kurz.',
    'Spring auf federndem Boden und steigere dich langsam.',
  ],
});
