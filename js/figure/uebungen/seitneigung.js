import { uebung } from '../uebung.js';
import { seitbeuge } from '../boden.js';

export default uebung(seitbeuge(), {
  haupt: ['seitl_bauch'], neben: ['latissimus'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Neig dich zur Seite, der obere Arm zieht über den Kopf mit.'],
    halten: ['Halten', 'Weiteratmen', 'Atme in die gedehnte Seite.'],
    ab: ['Lösen', 'Einatmen', 'Richte dich langsam wieder auf.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und streck einen Arm nach oben.',
    'Neig dich langsam zur anderen Seite.',
    'Lass den freien Arm am Bein nach unten gleiten.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Neig dich genau zur Seite, nicht nach vorn oder hinten.',
    'Beide Füße bleiben fest am Boden.',
    'Zieh dich erst lang und neig dich dann.',
    'Spann das Gesäß leicht an, damit du kein Hohlkreuz machst.',
  ],
});
