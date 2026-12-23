import { uebung } from '../uebung.js';
import { vomKasten } from '../sprung.js';

export default uebung(vomKasten(false), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Kasten',
  phasen: {
    ab: ['Heruntertreten', 'Einatmen', 'Mach einen Schritt nach vorn und lass dich fallen.'],
    landen: ['Landen und halten', 'Ausatmen', 'Fang dich weich ab und bleib zwei Sekunden still stehen.'],
    hoch: ['Aufrichten', 'Einatmen', 'Richte dich langsam auf.'],
  },
  ausfuehrung: [
    'Stell dich auf eine niedrige Box.',
    'Mach einen Schritt nach vorn und lass dich fallen.',
    'Lande mit beiden Füßen gleichzeitig und beug Hüfte und Knie.',
    'Halt die Landung zwei Sekunden, dann richte dich auf.',
  ],
  achten: [
    'Lande so leise wie möglich.',
    'Die Knie zeigen zu den Zehen und fallen nicht nach innen.',
    'Der Rücken bleibt gerade, das Gewicht liegt auf dem ganzen Fuß.',
    'Nimm erst eine höhere Box, wenn jede Landung ruhig steht.',
  ],
});
