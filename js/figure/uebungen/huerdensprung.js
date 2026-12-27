import { uebung } from '../uebung.js';
import { huerdenVor } from '../sprung.js';

export default uebung(huerdenVor(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Hürden',
  phasen: {
    ab: ['Abfedern', 'Einatmen', 'Lande weich und hol sofort neuen Schwung.'],
    hoch: ['Über die Hürde', 'Ausatmen', 'Spring hoch und zieh die Knie über die Hürde.'],
  },
  ausfuehrung: [
    'Stell mehrere niedrige Hürden in gleichem Abstand auf.',
    'Spring mit beiden Beinen explosiv über die erste Hürde.',
    'Lande weich und spring direkt über die nächste.',
    'Geh nach der letzten Hürde zurück und mach eine Pause.',
  ],
  achten: [
    'Bleib zwischen den Hürden nur kurz am Boden.',
    'Beide Füße landen gleichzeitig.',
    'Die Knie bleiben über den Füßen.',
    'Nimm Hürden, die umfallen können, wenn du hängen bleibst.',
  ],
});
