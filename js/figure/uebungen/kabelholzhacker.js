import { uebung } from '../uebung.js';
import { holzhacker } from '../rumpf.js';

export default uebung(holzhacker(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Kabelzug mit Einhandgriff',
  phasen: {
    hoch: ['Nach unten ziehen', 'Ausatmen', 'Dreh den Rumpf und zieh den Griff schräg nach unten zur anderen Seite.'],
    ab: ['Zurück nach oben', 'Einatmen', 'Lass das Kabel langsam wieder nach oben laufen.'],
  },
  ausfuehrung: [
    'Stell die Rolle nach oben und dich seitlich zum Turm.',
    'Nimm den Griff mit beiden Händen, die Arme sind fast gestreckt.',
    'Atme aus und zieh den Griff schräg nach unten zur anderen Seite.',
    'Atme ein und lass ihn langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Kraft kommt aus dem Rumpf, die Arme führen nur.',
    'Dreh Hüfte und hinteren Fuß mit.',
    'Der Rücken bleibt lang.',
    'Brems das Gewicht auf dem Rückweg.',
  ],
});
