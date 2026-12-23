import { uebung } from '../uebung.js';
import { vierer } from '../boden.js';

export default uebung(vierer(), {
  haupt: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh den Oberschenkel mit beiden Händen zu dir.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Das obere Knie zeigt nach außen.'],
    ab: ['Lösen', 'Einatmen', 'Lass das Bein langsam etwas los.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell die Füße auf.',
    'Leg einen Knöchel auf den anderen Oberschenkel, knapp vor das Knie.',
    'Fass den unteren Oberschenkel mit beiden Händen und zieh ihn heran.',
    'Halt die Dehnung 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Zieh die Fußspitze an, das schützt das Knie.',
    'Kopf und Schultern bleiben locker am Boden.',
    'Der untere Rücken bleibt liegen.',
    'Du spürst es im Gesäß, nicht im Knie.',
  ],
});
