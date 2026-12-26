import { uebung } from '../uebung.js';
import { pallof } from '../rumpf.js';

export default uebung(pallof(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Kabelzug mit Einhandgriff',
  phasen: {
    hoch: ['Nach vorn drücken', 'Ausatmen', 'Streck die Arme. Der Rumpf hält gegen den Zug und dreht sich nicht.'],
    ab: ['Zurück zur Brust', 'Einatmen', 'Hol den Griff langsam wieder zur Brust.'],
  },
  ausfuehrung: [
    'Stell die Rolle auf Brusthöhe und dich seitlich zum Turm.',
    'Nimm den Griff mit beiden Händen vor die Brust und geh einen Schritt vom Turm weg.',
    'Atme aus und streck die Arme gerade nach vorn.',
    'Halt kurz, atme ein und hol den Griff zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Hüfte und Schultern zeigen die ganze Zeit nach vorn.',
    'Beug die Knie leicht und steh fest.',
    'Spann Bauch und Gesäß an.',
    'Nimm lieber weniger Gewicht und bleib ganz ruhig.',
  ],
});
