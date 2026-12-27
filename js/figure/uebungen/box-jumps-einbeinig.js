import { uebung } from '../uebung.js';
import { boxsprung } from '../sprung.js';

export default uebung(boxsprung({ ein: true }), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Kasten',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh auf einem Bein in die Knie, die Arme gehen zurück.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich mit einem Bein kräftig ab.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich mit beiden Füßen auf der Box.'],
    zurueck: ['Heruntersteigen', 'Einatmen', 'Steig einzeln herunter und stell dich wieder auf ein Bein.'],
  },
  ausfuehrung: [
    'Stell dich auf einem Bein vor eine niedrige Box.',
    'Beug Hüfte und Knie und nimm die Arme zurück.',
    'Spring explosiv vom einen Bein ab und lande mit beiden Füßen auf der Box.',
    'Steig herunter und stell dich neu auf.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Knie knickt beim Absprung nicht nach innen.',
    'Nimm eine deutlich niedrigere Box als beim beidbeinigen Sprung.',
    'Das Becken bleibt gerade.',
    'Übe zuerst sicher den beidbeinigen Sprung.',
  ],
});
