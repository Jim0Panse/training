import { uebung } from '../uebung.js';
import { kinnBrust } from '../dehnung.js';

export default uebung(kinnBrust(), {
  haupt: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Führ den Kopf mit den Händen langsam zur Brust.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Das Gewicht der Arme reicht als Zug.'],
    ab: ['Lösen', 'Einatmen', 'Heb den Kopf langsam wieder an.'],
  },
  ausfuehrung: [
    'Stell oder setz dich aufrecht hin und lass die Schultern locker.',
    'Leg beide Hände an den Hinterkopf.',
    'Atme aus und zieh das Kinn sanft zur Brust.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
    'Heb den Kopf mit dem Einatmen langsam wieder.',
  ],
  achten: [
    'Zieh nur sanft und ohne Ruck.',
    'Der Rücken bleibt aufrecht.',
    'Die Schultern bleiben unten.',
    'Beweg den Kopf langsam, vor allem beim Zurückkommen.',
  ],
});
