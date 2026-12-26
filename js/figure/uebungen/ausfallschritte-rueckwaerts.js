import { uebung } from '../uebung.js';
import { rueckwaerts } from '../ausfall.js';

export default uebung(rueckwaerts(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Hochkommen', 'Ausatmen', 'Drück dich über das vordere Bein hoch und hol den hinteren Fuß wieder heran.'],
    ab: ['Schritt zurück', 'Einatmen', 'Setz einen Fuß weit nach hinten und senk das Knie bis knapp über den Boden.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen neben dem Körper.',
    'Atme ein und mach einen großen Schritt nach hinten.',
    'Senk dich ab, bis beide Knie etwa im rechten Winkel sind.',
    'Atme aus und drück dich über den vorderen Fuß zurück in den Stand.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Gewicht bleibt auf dem vorderen Bein.',
    'Die vordere Ferse bleibt am Boden.',
    'Das vordere Knie zeigt in Richtung der Zehen.',
    'Rückwärts ist die Übung für die Knie oft angenehmer als vorwärts.',
  ],
});
