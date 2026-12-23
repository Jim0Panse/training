import { uebung } from '../uebung.js';
import { curlKabel } from '../arme.js';

export default uebung(curlKabel('stange'), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Kabelzug mit gerader Stange, Rolle unten',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps zieht die Stange gegen das Kabel bis vor die Schultern.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach unten und häng die gerade Stange ein.',
    'Greif schulterbreit von unten und geh einen kleinen Schritt zurück.',
    'Die Ellbogen liegen an der Seite.',
    'Atme aus und beug die Arme.',
    'Atme ein und lass die Stange langsam ab.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite.',
    'Lehn dich nicht zurück.',
    'Das Kabel zieht den ganzen Weg, lass unten nicht locker.',
    'Halt die Handgelenke gerade.',
  ],
});
