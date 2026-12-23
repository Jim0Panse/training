import { uebung } from '../uebung.js';
import { sleeper } from '../dehnung.js';

export default uebung(sleeper(), {
  haupt: ['schulter_hinten'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Drück den Unterarm sanft Richtung Boden.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der Druck bleibt leicht.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Unterarm langsam wieder hoch.'],
  },
  ausfuehrung: [
    'Leg dich auf die Seite, der untere Oberarm zeigt gerade nach vorn.',
    'Beug den Ellbogen rechtwinklig, die Hand zeigt nach oben.',
    'Drück den Unterarm mit der anderen Hand sanft nach unten.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Drück nur leicht, die Dehnung ist fein.',
    'Roll nicht mit dem Körper nach vorn oder hinten.',
    'Leg den Kopf auf ein Kissen, wenn der Nacken zieht.',
    'Spürst du es vorn in der Schulter, hör auf.',
  ],
});
