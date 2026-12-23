import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ art: 'dips' }), {
  haupt: ['brust', 'trizeps'], neben: ['schulter_vorne'], geraet: 'Dip-Barren',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Beug die Ellbogen und lehn dich leicht nach vorn, bis die Oberarme etwa waagerecht sind.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Brust und Trizeps drücken dich hoch, bis die Arme wieder fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stütz dich mit gestreckten Armen auf die Holme und beug die Knie.',
    'Zieh die Schultern nach unten, weg von den Ohren, und lehn den Oberkörper leicht nach vorn.',
    'Atme ein und senk dich langsam ab, bis die Oberarme etwa waagerecht sind.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Mehr Vorlage trainiert die Brust stärker, aufrecht arbeitet mehr der Trizeps.',
    'Geh nur so tief, wie es sich in der Schulter gut anfühlt.',
    'Die Ellbogen zeigen nach hinten und nur leicht nach außen.',
    'Nicht schwingen und unten nicht federn.',
  ],
});
