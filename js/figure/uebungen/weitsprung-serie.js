import { uebung } from '../uebung.js';
import { weitsprung } from '../sprung.js';

export default uebung(weitsprung(true), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Nutz die Landung direkt als neuen Schwung.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich kräftig nach vorn oben ab.'],
    landen: ['Landen', 'Weiteratmen', 'Lande tief und weich, dann geht es sofort weiter.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und hol Schwung.',
    'Spring explosiv nach vorn und lande mit beiden Füßen.',
    'Geh aus der Landung direkt in den nächsten Sprung.',
    'Mach drei bis fünf Sprünge am Stück.',
  ],
  achten: [
    'Bleib zwischen den Sprüngen so kurz wie möglich am Boden.',
    'Die Arme schwingen bei jedem Sprung mit.',
    'Die Knie bleiben über den Füßen.',
    'Spring lieber etwas kürzer, dafür jeder Sprung sauber.',
  ],
});
