import { uebung } from '../uebung.js';
import { knieBrust } from '../boden.js';

export default uebung(knieBrust(), {
  haupt: ['unterer_ruecken', 'gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh das Knie mit beiden Händen zur Brust.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der untere Rücken wird lang.'],
    ab: ['Lösen', 'Einatmen', 'Lass das Knie langsam etwas los.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und streck beide Beine aus.',
    'Heb ein Knie und fass das Schienbein mit beiden Händen.',
    'Zieh das Knie sanft zur Brust.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann das Bein.',
  ],
  achten: [
    'Das andere Bein bleibt lang am Boden liegen.',
    'Kopf und Schultern bleiben locker.',
    'Drückt es im Knie, fass hinten am Oberschenkel.',
    'Zieh sanft und ohne Wippen.',
  ],
});
