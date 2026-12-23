import { uebung } from '../uebung.js';
import { kinnBrust } from '../dehnung.js';

export default uebung(kinnBrust(), {
  haupt: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass das Kinn langsam zur Brust sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der Kopf hängt nur durch sein Gewicht.'],
    ab: ['Lösen', 'Einatmen', 'Heb den Kopf langsam wieder an.'],
  },
  ausfuehrung: [
    'Stell oder setz dich aufrecht hin und lass die Schultern locker.',
    'Atme aus und lass das Kinn zur Brust sinken.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
    'Heb den Kopf mit dem Einatmen langsam wieder.',
  ],
  achten: [
    'Zieh nicht mit den Händen am Kopf.',
    'Der Rücken bleibt aufrecht.',
    'Die Schultern bleiben unten.',
    'Beweg den Kopf langsam, vor allem beim Zurückkommen.',
  ],
});
