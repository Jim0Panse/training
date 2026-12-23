import { uebung } from '../uebung.js';
import { rackpull } from '../ruecken.js';

export default uebung(rackpull(), {
  haupt: ['unterer_ruecken', 'gesaess'], neben: ['trapez', 'beinbeuger', 'unterarme'], geraet: 'Langhantel auf Ablagen in Kniehöhe',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Schieb die Hüfte nach vorn und richte dich auf. Unterer Rücken und Gesäß heben die Stange.'],
    ab: ['Absetzen', 'Einatmen', 'Schieb die Hüfte nach hinten und setz die Stange kontrolliert auf die Ablagen.'],
  },
  ausfuehrung: [
    'Stell die Ablagen so ein, dass die Stange etwa auf Kniehöhe liegt.',
    'Stell dich dicht an die Stange und greif sie etwas weiter als schulterbreit.',
    'Schieb die Hüfte nach hinten, mach den Rücken gerade und spann den Bauch an.',
    'Atme aus und richte dich auf, bis du gerade stehst.',
    'Atme ein und setz die Stange langsam wieder ab.',
  ],
  achten: [
    'Der Rücken bleibt die ganze Zeit gerade.',
    'Führ die Stange dicht an den Beinen.',
    'Lehn dich oben nicht zurück.',
    'Reiß nicht an der Stange, bau zuerst Spannung auf.',
  ],
});
