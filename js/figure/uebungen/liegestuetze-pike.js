import { uebung } from '../uebung.js';
import { pike } from '../schulter.js';

export default uebung(pike(), {
  haupt: ['schulter_vorne'], neben: ['trizeps', 'schulter_seite', 'brust'], geraet: 'Matte, eigenes Gewicht',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk den Kopf schräg nach vorn zum Boden. Die Hüfte bleibt oben.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Vordere Schulter und Trizeps drücken dich zurück, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Geh in die Liegestützposition und lauf mit den Füßen Richtung Hände.',
    'Schieb die Hüfte hoch, bis der Körper ein umgedrehtes V bildet.',
    'Atme ein und senk den Kopf zwischen den Händen zum Boden.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Die Hüfte bleibt die ganze Zeit oben.',
    'Die Ellbogen zeigen schräg nach hinten, nicht zur Seite.',
    'Senk dich langsam, der Kopf berührt den Boden höchstens leicht.',
    'Schwerer wird es mit den Füßen auf einer Bank.',
  ],
});
