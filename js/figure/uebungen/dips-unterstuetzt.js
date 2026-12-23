import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ art: 'dips', hilfe: true }), {
  haupt: ['brust', 'trizeps'], neben: ['schulter_vorne'], geraet: 'Maschine für Dips und Klimmzüge, mit Kniepolster und Gewichtsblock',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Beug die Ellbogen und senk dich langsam ab, bis die Oberarme etwa waagerecht sind.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Brust und Trizeps drücken dich hoch. Das Kniepolster nimmt dir einen Teil deines Gewichts ab.'],
  },
  ausfuehrung: [
    'Stell das Gewicht ein. Mehr Gewicht heißt hier mehr Hilfe.',
    'Stütz dich auf die Holme und knie dich nacheinander auf das Polster.',
    'Zieh die Schultern nach unten und lehn den Oberkörper leicht nach vorn.',
    'Atme ein und senk dich langsam ab, bis die Oberarme etwa waagerecht sind.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Drück mit den Armen, nicht mit den Knien.',
    'Halte dich beim Auf- und Absteigen gut fest, das Polster schnellt sonst hoch.',
    'Die Ellbogen zeigen nach hinten.',
    'Nimm nach und nach weniger Hilfe.',
  ],
});
