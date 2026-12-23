import { uebung } from '../uebung.js';
import { pressdown } from '../arme.js';

export default uebung(pressdown('stange'), {
  haupt: ['trizeps'], geraet: 'Kabelzug mit gerader Stange, Rolle oben',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Der Trizeps streckt die Arme und drückt die Stange zu den Oberschenkeln.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Stange langsam nach oben, die Ellbogen bleiben an der Seite.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach oben und häng die gerade Stange ein.',
    'Greif sie etwa schulterbreit von oben.',
    'Beug den Oberkörper leicht vor und leg die Ellbogen an die Seite.',
    'Atme aus und drück die Stange nach unten, bis die Arme gestreckt sind.',
    'Atme ein und lass sie langsam bis auf Brusthöhe zurück.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite und bewegen sich nicht.',
    'Halt die Handgelenke gerade.',
    'Drück nicht mit dem Oberkörper nach.',
    'Lass das Gewicht oben nicht aufsetzen.',
  ],
});
