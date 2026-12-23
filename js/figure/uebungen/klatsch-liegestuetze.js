import { uebung } from '../uebung.js';
import { klatschen } from '../stuetz.js';

export default uebung(klatschen(), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Ohne Gerät, auf der Matte',
  phasen: {
    hoch: ['Abdrücken und klatschen', 'Ausatmen', 'Drück dich so kräftig hoch, dass die Hände abheben, und klatsch einmal.'],
    ab: ['Landen und absenken', 'Einatmen', 'Fang dich mit gebeugten Armen ab und geh direkt wieder tief.'],
  },
  ausfuehrung: [
    'Geh in den Liegestütz, der Körper ist gerade.',
    'Senk dich ab und drück dich so schnell wie möglich hoch.',
    'Klatsch in der Luft vor der Brust.',
    'Setz die Hände wieder schulterbreit auf und fang dich weich ab.',
  ],
  achten: [
    'Lande nie mit gestreckten Armen.',
    'Bauch und Gesäß bleiben fest, die Hüfte hängt nicht durch.',
    'Hör auf, wenn du nicht mehr hoch genug abhebst.',
    'Übe zuerst schnelle Liegestütze ohne Klatschen.',
  ],
});
