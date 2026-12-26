import { uebung } from '../uebung.js';
import { wadeEinbeinig } from '../fusshebel.js';

export default uebung(wadeEinbeinig(), {
  haupt: ['waden'], geraet: 'Stufe, dazu eine Kurzhantel, wenn du willst',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Die Wade hebt den ganzen Körper auf die Zehenspitzen.'],
    ab: ['Senken', 'Einatmen', 'Lass die Ferse langsam unter die Stufe sinken.'],
  },
  ausfuehrung: [
    'Stell dich mit einem Fußballen auf eine Stufe, die Ferse steht frei.',
    'Halt dich mit einer Hand an der Wand fest.',
    'Atme aus und drück dich so hoch wie möglich. Halt kurz.',
    'Atme ein und senk die Ferse langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Knie bleibt fast gestreckt.',
    'Nutz den ganzen Weg und wipp nicht.',
    'Die Hand hält nur das Gleichgewicht.',
    'Das Becken bleibt gerade.',
  ],
});
