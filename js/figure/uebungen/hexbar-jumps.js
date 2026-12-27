import { uebung } from '../uebung.js';
import { trapbarsprung } from '../sprung.js';

export default uebung(trapbarsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Trap-Bar',
  phasen: {

    ab: ['Ausholen', 'Einatmen', 'Geh leicht in die Knie, die Arme bleiben lang.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck Hüfte, Knie und Füße so schnell wie möglich.'],
    landen: ['Abfedern', 'Einatmen', 'Lande weich und fang das Gewicht aus Hüfte und Knien ab.'],
  },
  ausfuehrung: [
    'Stell dich in die Mitte der Trap-Bar und greif die Griffe.',
    'Heb die Stange mit geradem Rücken an.',
    'Geh leicht in die Knie und spring explosiv so hoch wie möglich.',
    'Lande weich, feder ab und spring wieder. Die Stange setzt du erst nach der letzten Wiederholung ab.',
  ],
  achten: [
    'Die Arme bleiben gestreckt und ziehen nicht mit.',
    'Der Rücken bleibt bei Absprung und Landung gerade.',
    'Nimm ein leichtes Gewicht, es zählt das Tempo.',
    'Lande auf dem ganzen Fuß.',
  ],
});
