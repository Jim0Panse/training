import { uebung } from '../uebung.js';
import { boxSeit } from '../sprung.js';

export default uebung(boxSeit(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'adduktoren'], geraet: 'Kasten',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und nimm die Arme nach hinten.'],
    hoch: ['Seitlich abspringen', 'Ausatmen', 'Drück dich ab und spring zur Seite auf die Box.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich mit beiden Füßen und richte dich auf.'],
    zurueck: ['Heruntersteigen', 'Einatmen', 'Steig seitlich wieder herunter.'],
  },
  ausfuehrung: [
    'Stell dich seitlich neben die Box.',
    'Hol mit Hüfte und Armen Schwung.',
    'Spring explosiv zur Seite hoch und lande mit beiden Füßen auf der Box.',
    'Steig herunter und wechsle nach dem Satz die Seite.',
  ],
  achten: [
    'Die Hüfte zeigt die ganze Zeit nach vorn.',
    'Beide Füße landen gleichzeitig und ganz auf der Box.',
    'Die Knie bleiben über den Füßen.',
    'Fang mit einer niedrigen Box an.',
  ],
});
