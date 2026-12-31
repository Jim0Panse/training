import { uebung } from '../uebung.js';
import { curlBand } from '../band.js';

export default uebung(curlBand(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Widerstandsband, mit beiden Füßen auf der Mitte',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps zieht die Enden gegen das Band bis vor die Schultern.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hände langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell dich mit beiden Füßen auf die Mitte des Bands und nimm in jede Hand ein Ende.',
    'Greif so kurz, dass das Band schon unten leicht spannt.',
    'Die Ellbogen liegen an der Seite.',
    'Atme aus, beug die Arme und dreh die Handflächen nach oben.',
    'Atme ein und lass die Hände langsam ab.',
  ],
  achten: [
    'Die Ellbogen bleiben an der Seite.',
    'Halt die Handgelenke gerade.',
    'Lass das Band nicht zurückschnellen.',
    'Zu leicht? Stell die Füße weiter auseinander oder greif kürzer.',
  ],
});
