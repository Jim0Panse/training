import { uebung } from '../uebung.js';
import { vomKasten } from '../sprung.js';

export default uebung(vomKasten(true), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess'], geraet: 'Kasten',
  phasen: {
    ab: ['Heruntertreten', 'Einatmen', 'Mach einen Schritt nach vorn und lass dich fallen, spring nicht ab.'],
    hoch: ['Sofort abspringen', 'Ausatmen', 'Berühr den Boden nur kurz und spring so hoch wie möglich.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich in den Knien und richte dich auf.'],
  },
  ausfuehrung: [
    'Stell dich auf eine Box, für den Anfang etwa 30 Zentimeter hoch.',
    'Mach einen Schritt nach vorn und lass dich fallen.',
    'Spring sofort nach dem Aufkommen explosiv so hoch wie möglich.',
    'Lande weich und steig für den nächsten Sprung wieder auf die Box.',
  ],
  achten: [
    'Der Bodenkontakt ist so kurz wie möglich.',
    'Die Knie bleiben über den Füßen.',
    'Lande auf dem Vorfuß, die Fersen berühren kaum den Boden.',
    'Mach nur wenige Sprünge mit langen Pausen.',
  ],
});
