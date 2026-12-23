import { uebung } from '../uebung.js';
import { drehLiegend } from '../boden.js';

export default uebung(drehLiegend(), {
  haupt: ['unterer_ruecken', 'gesaess'], neben: ['seitl_bauch', 'brust'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass beide Knie langsam zur Seite sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Beide Schultern bleiben am Boden.'],
    ab: ['Zurück', 'Einatmen', 'Heb die Knie mit Spannung im Bauch wieder zur Mitte.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und streck die Arme zur Seite.',
    'Zieh die Knie an, bis sie über der Hüfte stehen.',
    'Lass beide Knie zu einer Seite sinken und schau zur anderen.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Die Schultern bleiben liegen.',
    'Leg ein Kissen unter die Knie, wenn sie nicht bis zum Boden kommen.',
    'Drück die Knie nicht mit Kraft nach unten.',
    'Beweg die Beine langsam und ohne Schwung.',
  ],
});
