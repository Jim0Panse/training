import { uebung } from '../uebung.js';
import { pressdown } from '../arme.js';

export default uebung(pressdown('seil'), {
  haupt: ['trizeps'], geraet: 'Kabelzug mit Seil, Rolle oben',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Der Trizeps streckt die Arme. Zieh die Enden des Seils unten auseinander.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass das Seil langsam nach oben, die Ellbogen bleiben an der Seite.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach oben und häng das Seil ein.',
    'Greif die Enden so, dass die Handflächen zueinander zeigen.',
    'Beug den Oberkörper leicht vor und leg die Ellbogen an die Seite.',
    'Atme aus, drück das Seil nach unten und unten auseinander.',
    'Atme ein und lass es langsam bis auf Brusthöhe zurück.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite und bewegen sich nicht.',
    'Streck die Arme unten ganz und halt kurz.',
    'Drück nicht mit dem Oberkörper nach.',
    'Die Schultern bleiben tief.',
  ],
});
