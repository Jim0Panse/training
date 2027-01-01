import { uebung } from '../uebung.js';
import { landmineSprung } from '../landmine.js';

export default uebung(landmineSprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'adduktoren'], geraet: 'Langhantel in der Landmine, leicht beladen',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh in die Knie, die Stange hängt zwischen den Beinen.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck Hüfte, Knie und Füße so schnell wie möglich.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich und fang das Gewicht mit Hüfte und Knien ab.'],
    stand: ['Aufrichten', 'Einatmen', 'Richte dich auf und stell dich neu hin.'],
  },
  ausfuehrung: [
    'Stell dich breit über das Ende der Stange und fass es mit beiden Händen.',
    'Geh in die Knie, die Arme bleiben lang und der Rücken gerade.',
    'Spring explosiv so hoch wie möglich.',
    'Lande weich und stell dich neu auf, bevor du wieder springst.',
  ],
  achten: [
    'Nimm nur so viel Gewicht, dass der Sprung schnell bleibt.',
    'Die Knie bleiben über den Füßen.',
    'Hör auf, sobald die Sprünge niedriger werden.',
  ],
});
