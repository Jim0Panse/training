import { uebung } from '../uebung.js';
import { curlKabel } from '../arme.js';

export default uebung(curlKabel('seil'), {
  haupt: ['bizeps', 'unterarme'], geraet: 'Kabelzug mit Seil, Rolle unten',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Zieh das Seil mit den Daumen nach oben bis vor die Schultern.'],
    ab: ['Ablassen', 'Einatmen', 'Lass das Seil langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach unten und häng das Seil ein.',
    'Greif die Enden so, dass die Handflächen zueinander zeigen.',
    'Die Ellbogen liegen an der Seite, geh einen kleinen Schritt zurück.',
    'Atme aus und beug die Arme.',
    'Atme ein und lass das Seil langsam ab.',
  ],
  achten: [
    'Die Daumen bleiben die ganze Zeit oben.',
    'Die Ellbogen bleiben an der Seite.',
    'Lehn dich nicht zurück.',
    'Lass das Gewicht unten nicht aufsetzen.',
  ],
});
