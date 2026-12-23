import { uebung } from '../uebung.js';
import { handgelenk } from '../arme.js';

export default uebung(handgelenk(true), {
  haupt: ['unterarme'], geraet: 'Bank und zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Beug die Handgelenke nach oben. Die Unterseite der Unterarme arbeitet.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hände langsam nach unten sinken, bis du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Setz dich auf die Bank und beug dich vor.',
    'Leg die Unterarme auf die Oberschenkel, die Hände ragen über die Knie.',
    'Die Handflächen zeigen nach oben.',
    'Atme aus und beug die Handgelenke nach oben.',
    'Atme ein und lass sie langsam nach unten sinken.',
  ],
  achten: [
    'Die Unterarme bleiben liegen, nur die Hände bewegen sich.',
    'Nimm wenig Gewicht und mach viele Wiederholungen.',
    'Beweg dich langsam und ohne Ruck.',
    'Brich ab, wenn das Handgelenk schmerzt.',
  ],
});
