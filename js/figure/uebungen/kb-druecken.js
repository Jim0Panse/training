import { uebung } from '../uebung.js';
import { kbDruecken } from '../kettlebell.js';

export default uebung(kbDruecken(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Drück die Kettlebell nach oben, bis der Arm gestreckt neben dem Kopf steht.'],
    ab: ['Ablassen', 'Einatmen', 'Lass sie langsam zurück, bis der Unterarm wieder an der Brust liegt.'],
  },
  ausfuehrung: [
    'Halt die Kettlebell vor der Schulter, die Kugel liegt außen am Unterarm.',
    'Der Unterarm steht senkrecht, der Ellbogen ist nah am Körper.',
    'Spann Bauch und Gesäß an.',
    'Atme aus und drück sie nach oben, die Handfläche dreht sich dabei nach vorn.',
    'Atme ein und lass sie langsam zur Schulter zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Halt das Handgelenk gerade, der Griff liegt schräg in der Hand.',
    'Lehn dich nicht zur Seite und geh nicht ins Hohlkreuz.',
    'Die Beine helfen nicht mit.',
  ],
});
