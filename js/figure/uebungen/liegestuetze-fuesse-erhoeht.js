import { uebung } from '../uebung.js';
import { stuetz } from '../stuetz.js';
import { BANK } from '../geraete.js';

export default uebung(stuetz({ fuesse: BANK, tief: 0.2, handX: 0.255, pol: [0.32, 0.25, -1], kamera: { ziel: [0, 0.45, -0.12], breite: 2.45, el: 8 } }), {
  haupt: ['brust'], neben: ['schulter_vorne', 'trizeps', 'bauch_oben', 'bauch_unten'], geraet: 'Flachbank, quer gestellt',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Senk den geraden Körper ab, bis das Gesicht knapp über dem Boden ist.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Vor allem obere Brust und vordere Schulter drücken dich hoch. Der Bauch hält die Hüfte oben.'],
  },
  ausfuehrung: [
    'Stell die Hände etwas weiter als schulterbreit auf den Boden.',
    'Stell die Zehen auf eine Bank, die nicht verrutscht.',
    'Spann Bauch und Gesäß an, bis Kopf, Rücken und Beine eine Linie bilden.',
    'Atme ein und senk dich langsam ab.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch. Hier passiert das besonders leicht.',
    'Der Nacken bleibt lang, der Blick geht zum Boden.',
    'Die Ellbogen bleiben nah am Körper.',
    'Je höher die Füße, desto schwerer. Fang mit einer niedrigen Unterlage an.',
  ],
});
