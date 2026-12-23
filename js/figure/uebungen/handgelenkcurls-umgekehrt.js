import { uebung } from '../uebung.js';
import { handgelenk } from '../arme.js';

export default uebung(handgelenk(false), {
  haupt: ['unterarme'], geraet: 'Bank und zwei Kurzhanteln',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Zieh die Handrücken nach oben. Die Oberseite der Unterarme arbeitet.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hände langsam nach unten sinken.'],
  },
  ausfuehrung: [
    'Setz dich auf die Bank und beug dich vor.',
    'Leg die Unterarme auf die Oberschenkel, die Hände ragen über die Knie.',
    'Die Handflächen zeigen nach unten.',
    'Atme aus und zieh die Handrücken nach oben.',
    'Atme ein und lass die Hände langsam wieder sinken.',
  ],
  achten: [
    'Die Unterarme bleiben liegen, nur die Hände bewegen sich.',
    'Nimm noch weniger Gewicht als bei normalen Handgelenkcurls.',
    'Halt den Griff fest, aber nicht verkrampft.',
    'Gut als Ausgleich, wenn du viel Schläger oder Hantel hältst.',
  ],
});
