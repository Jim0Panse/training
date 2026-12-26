import { uebung } from '../uebung.js';
import { vorwaerts } from '../ausfall.js';

export default uebung(vorwaerts(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    ab: ['Schritt nach vorn', 'Einatmen', 'Mach einen großen Schritt nach vorn und senk das hintere Knie Richtung Boden.'],
    hoch: ['Zurückdrücken', 'Ausatmen', 'Drück dich mit dem vorderen Bein kräftig zurück in den Stand.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen neben dem Körper.',
    'Mach einen großen Schritt nach vorn und setz den ganzen Fuß auf.',
    'Senk dich ab, bis beide Knie etwa im rechten Winkel stehen.',
    'Drück dich über die vordere Ferse zurück in den Stand.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das vordere Knie bleibt über dem Fuß und fällt nicht nach innen.',
    'Das hintere Knie stößt nicht auf den Boden.',
    'Der Oberkörper bleibt aufrecht.',
    'Mach den Schritt nicht zu kurz, sonst wandert das Knie weit nach vorn.',
  ],
});
