import { uebung } from '../uebung.js';
import { abheben } from '../stuetz.js';

export default uebung(abheben(), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Ohne Gerät, auf der Matte',
  phasen: {
    hoch: ['Explosiv hochdrücken', 'Ausatmen', 'Drück dich so schnell hoch, dass sich die Hände kurz vom Boden lösen.'],
    ab: ['Landen und absenken', 'Einatmen', 'Fang dich mit gebeugten Armen ab und senk dich wieder ab.'],
  },
  ausfuehrung: [
    'Geh in den Liegestütz, die Hände stehen etwas weiter als schulterbreit.',
    'Senk dich kontrolliert ab, bis die Brust knapp über dem Boden ist.',
    'Drück dich so schnell wie möglich hoch, bis die Hände abheben.',
    'Lande mit leicht gebeugten Armen und geh in die nächste Wiederholung.',
  ],
  achten: [
    'Der Körper bleibt vom Kopf bis zu den Füßen gerade.',
    'Lande weich und nie mit gestreckten Armen.',
    'Jede Wiederholung ist gleich schnell, sonst mach eine Pause.',
    'Zu schwer? Stell die Hände auf eine Bank oder einen Kasten.',
  ],
});
