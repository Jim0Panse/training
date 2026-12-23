import { uebung } from '../uebung.js';
import { trapbarsprung } from '../sprung.js';

export default uebung(trapbarsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Trap-Bar',
  phasen: {
    heben: ['Aufheben', 'Ausatmen', 'Heb die Stange mit geradem Rücken in den Stand.'],
    ab: ['Ausholen', 'Einatmen', 'Geh leicht in die Knie, die Arme bleiben lang.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck Hüfte, Knie und Füße so schnell wie möglich.'],
    landen: ['Landen und ablassen', 'Einatmen', 'Fang das Gewicht weich ab und stell die Stange kontrolliert ab.'],
  },
  ausfuehrung: [
    'Stell dich in die Mitte der Trap-Bar und greif die Griffe.',
    'Heb die Stange mit geradem Rücken an.',
    'Geh leicht in die Knie und spring so hoch wie möglich.',
    'Lande weich, stell die Stange ab und richte dich neu aus.',
  ],
  achten: [
    'Die Arme bleiben gestreckt und ziehen nicht mit.',
    'Der Rücken bleibt bei Absprung und Landung gerade.',
    'Nimm ein leichtes Gewicht, es zählt das Tempo.',
    'Lande auf dem ganzen Fuß.',
  ],
});
