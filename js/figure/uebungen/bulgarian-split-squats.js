import { uebung } from '../uebung.js';
import { bulgarisch } from '../ausfall.js';

export default uebung(bulgarisch(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Zwei Kurzhanteln, Bank hinter dir',
  phasen: {
    hoch: ['Hochdrücken', 'Ausatmen', 'Quadrizeps und Gesäß des vorderen Beins drücken dich nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Senk die Hüfte gerade nach unten, bis der vordere Oberschenkel etwa waagerecht ist.'],
  },
  ausfuehrung: [
    'Stell dich einen großen Schritt vor die Bank und leg den Spann des hinteren Fußes darauf.',
    'Halt die Kurzhanteln neben dem Körper.',
    'Atme ein und senk dich langsam ab.',
    'Atme aus und drück dich explosiv über den vorderen Fuß wieder hoch.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Gewicht liegt auf dem vorderen Bein, das hintere hält nur das Gleichgewicht.',
    'Das vordere Knie zeigt in Richtung der Zehen.',
    'Neigst du den Oberkörper mehr nach vorn, arbeitet das Gesäß stärker.',
    'Steh so weit vorn, dass die vordere Ferse am Boden bleibt.',
  ],
});
