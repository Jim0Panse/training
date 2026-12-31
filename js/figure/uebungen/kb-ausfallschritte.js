import { uebung } from '../uebung.js';
import { rueckwaerts } from '../ausfall.js';

export default uebung(rueckwaerts({ goblet: true }), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Hochkommen', 'Ausatmen', 'Drück dich über das vordere Bein hoch und hol den hinteren Fuß wieder heran.'],
    ab: ['Schritt zurück', 'Einatmen', 'Setz einen Fuß weit nach hinten und senk das Knie bis knapp über den Boden.'],
  },
  ausfuehrung: [
    'Halt die Kettlebell an den Seiten des Griffs dicht vor der Brust.',
    'Stell dich hüftbreit hin.',
    'Atme ein und mach einen großen Schritt nach hinten.',
    'Senk dich ab, bis beide Knie etwa im rechten Winkel sind.',
    'Atme aus und drück dich über den vorderen Fuß zurück in den Stand.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Kettlebell bleibt dicht am Körper.',
    'Das Gewicht bleibt auf dem vorderen Bein.',
    'Die vordere Ferse bleibt am Boden.',
    'Das vordere Knie zeigt in Richtung der Zehen.',
  ],
});
