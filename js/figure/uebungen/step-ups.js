import { uebung } from '../uebung.js';
import { aufsteigen } from '../ausfall.js';

export default uebung(aufsteigen(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Kasten, dazu Kurzhanteln, wenn du willst',
  phasen: {
    hoch: ['Aufsteigen', 'Ausatmen', 'Drück dich über das Bein auf dem Kasten nach oben.'],
    ab: ['Absteigen', 'Einatmen', 'Senk dich langsam ab und setz den anderen Fuß hinten auf den Boden.'],
  },
  ausfuehrung: [
    'Stell dich vor den Kasten und setz einen Fuß ganz darauf.',
    'Neig den Oberkörper leicht nach vorn.',
    'Atme aus und drück dich hoch, bis das Bein gestreckt ist.',
    'Atme ein und senk dich langsam wieder ab, der Fuß bleibt oben.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Kraft kommt aus dem oberen Bein, stoß dich unten nicht ab.',
    'Der ganze Fuß steht auf dem Kasten, auch die Ferse.',
    'Das Knie kippt nicht nach innen.',
    'Ein höherer Kasten fordert das Gesäß stärker.',
  ],
});
