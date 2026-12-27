import { uebung } from '../uebung.js';
import { rotationswurf } from '../wurf.js';

export default uebung(rotationswurf(), {
  haupt: ['seitl_bauch'], neben: ['gesaess', 'schulter_vorne', 'brust'], geraet: 'Medizinball und Wand',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Dreh dich von der Wand weg und nimm den Ball zur hinteren Hüfte.'],
    hoch: ['Werfen', 'Ausatmen', 'Dreh erst die Hüfte, dann den Rumpf und wirf gegen die Wand.'],
    fangen: ['Fangen', 'Weiteratmen', 'Fang den Ball mit weichen Armen und dreh wieder zurück.'],
  },
  ausfuehrung: [
    'Stell dich seitlich zur Wand, die Knie sind leicht gebeugt.',
    'Halt den Ball vor dem Bauch, eine Hand oben, eine unten, und dreh dich von der Wand weg.',
    'Drück dich mit dem hinteren Fuß ab und wirf den Ball explosiv gegen die Wand.',
    'Fang ihn und wirf gleich noch einmal.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Drehung beginnt in der Hüfte, die Arme kommen zuletzt.',
    'Der hintere Fuß dreht sich auf dem Ballen mit.',
    'Der Oberkörper bleibt aufrecht.',
    'Nimm einen leichten Ball, damit der Wurf schnell bleibt.',
  ],
});
