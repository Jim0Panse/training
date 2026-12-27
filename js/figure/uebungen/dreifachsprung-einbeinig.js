import { uebung } from '../uebung.js';
import { einbeinWeit } from '../sprung.js';

export default uebung(einbeinWeit(3), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh auf einem Bein in die Knie und nimm die Arme zurück.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich kräftig nach vorn ab.'],
    landen: ['Landen', 'Weiteratmen', 'Lande auf demselben Bein. Nach dem dritten Sprung bleibst du stehen.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein.',
    'Spring dreimal hintereinander explosiv auf demselben Bein nach vorn.',
    'Bleib zwischen den Sprüngen nur kurz am Boden.',
    'Halt die letzte Landung kurz.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Knie bleibt bei jeder Landung über dem Fuß.',
    'Schwing die Arme bei jedem Sprung mit.',
    'Teil dir die Kraft auf alle drei Sprünge ein.',
    'Übe zuerst sicher den einzelnen Sprung.',
  ],
});
