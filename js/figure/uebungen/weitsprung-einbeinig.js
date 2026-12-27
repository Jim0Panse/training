import { uebung } from '../uebung.js';
import { einbeinWeit } from '../sprung.js';

export default uebung(einbeinWeit(1), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh auf einem Bein in die Knie und nimm die Arme zurück.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich nach vorn ab und schwing Arme und freies Bein mit.'],
    landen: ['Landen', 'Weiteratmen', 'Lande auf demselben Bein und bleib ruhig stehen.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein.',
    'Beug Hüfte und Knie und hol mit den Armen Schwung.',
    'Spring explosiv nach vorn und lande auf demselben Bein.',
    'Halt die Landung kurz.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Knie bleibt bei der Landung über dem Fuß.',
    'Das Becken kippt nicht zur Seite.',
    'Der Sprung zählt nur, wenn du die Landung halten kannst.',
    'Fang mit kurzen Sprüngen an.',
  ],
});
