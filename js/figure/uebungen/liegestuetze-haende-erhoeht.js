import { uebung } from '../uebung.js';
import { stuetz } from '../stuetz.js';
import { BANK } from '../geraete.js';

export default uebung(stuetz({ haende: BANK, tief: 0.2, kamera: { ziel: [0, 0.52, 0.02], hoehe: 1.5 } }), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne', 'bauch_oben', 'bauch_unten'], geraet: 'Flachbank, quer gestellt',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Senk den geraden Körper ab, bis die Brust knapp über der Bank ist.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Brust, Trizeps und vordere Schulter drücken dich hoch. Je höher die Hände, desto leichter ist es.'],
  },
  ausfuehrung: [
    'Stell die Hände etwas weiter als schulterbreit auf eine Bank, die nicht verrutscht.',
    'Geh mit den Füßen zurück, bis Kopf, Rücken und Beine eine Linie bilden.',
    'Spann Bauch und Gesäß an.',
    'Atme ein und senk dich ab, bis die Brust knapp über der Bank ist.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch.',
    'Die Brust kommt zur Bank, nicht das Gesicht.',
    'Die Ellbogen zeigen schräg nach hinten.',
    'Wird es leicht, nimm eine niedrigere Unterlage.',
  ],
});
