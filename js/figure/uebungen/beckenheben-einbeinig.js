import { uebung } from '../uebung.js';
import { beckenheben } from '../bruecke.js';

export default uebung(beckenheben(true), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Matte',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Das Gesäß einer Seite hebt das Becken nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Senk das Becken langsam ab, das andere Bein bleibt in der Luft.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell einen Fuß auf.',
    'Streck das andere Bein in die Luft.',
    'Atme aus und heb das Becken. Halt oben kurz.',
    'Atme ein und senk es langsam wieder ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Becken bleibt gerade und kippt nicht zur Seite.',
    'Drück durch die Ferse.',
    'Hol keinen Schwung mit dem freien Bein.',
    'Mach oben kein Hohlkreuz.',
  ],
});
