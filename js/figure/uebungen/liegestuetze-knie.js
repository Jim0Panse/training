import { uebung } from '../uebung.js';
import { stuetz } from '../stuetz.js';

export default uebung(stuetz({ knie: true, kamera: { breite: 1.9 } }), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Ohne Gerät, auf der Matte',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Senk den Oberkörper ab, bis die Brust knapp über dem Boden ist. Von den Knien bis zum Kopf bleibt alles gerade.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Brust, Trizeps und vordere Schulter drücken dich hoch.'],
  },
  ausfuehrung: [
    'Geh auf die Knie und stell die Hände etwas weiter als schulterbreit auf.',
    'Schieb die Hüfte nach vorn, bis Knie, Hüfte und Schultern eine Linie bilden.',
    'Spann Bauch und Gesäß an.',
    'Atme ein und senk dich ab, bis die Brust knapp über dem Boden ist.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Das Gesäß bleibt nicht hinten oben stehen, die Hüfte geht mit nach unten.',
    'Leg etwas Weiches unter die Knie.',
    'Die Ellbogen zeigen schräg nach hinten.',
    'Der Nacken bleibt lang.',
  ],
});
