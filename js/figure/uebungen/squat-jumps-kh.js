import { uebung } from '../uebung.js';
import { hantelsprung } from '../sprung.js';

export default uebung(hantelsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh in die Knie, die Hanteln bleiben neben dem Körper.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck Hüfte, Knie und Füße so schnell wie möglich.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich und fang das Gewicht mit Hüfte und Knien ab.'],
  },
  ausfuehrung: [
    'Halt zwei leichte Kurzhanteln neben dem Körper.',
    'Beug Hüfte und Knie und spann den Rumpf an.',
    'Spring explosiv so hoch wie möglich, die Arme bleiben lang.',
    'Lande weich und stell dich neu auf.',
  ],
  achten: [
    'Nimm nur so viel Gewicht, dass der Sprung schnell bleibt.',
    'Die Hanteln schwingen nicht mit.',
    'Der Rücken bleibt gerade.',
    'Die Knie bleiben über den Füßen.',
  ],
});
