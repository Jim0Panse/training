import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ art: 'dips', trizeps: true }), {
  haupt: ['trizeps'], neben: ['brust', 'schulter_vorne'], geraet: 'Dip-Barren',
  phasen: {
    hoch: ['Hochdrücken', 'Ausatmen', 'Der Trizeps streckt die Arme und drückt dich nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Senk dich langsam ab, bis die Oberarme etwa waagerecht sind. Der Oberkörper bleibt aufrecht.'],
  },
  ausfuehrung: [
    'Stütz dich mit gestreckten Armen auf die Holme.',
    'Halt den Oberkörper aufrecht, die Ellbogen zeigen nach hinten.',
    'Atme ein und senk dich ab, bis die Oberarme etwa waagerecht sind.',
    'Atme aus und drück dich hoch, bis die Arme gestreckt sind.',
  ],
  achten: [
    'Je aufrechter du bleibst, desto mehr arbeitet der Trizeps.',
    'Die Ellbogen bleiben dicht am Körper.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Geh nur so tief, wie es für die Schultern angenehm ist.',
  ],
});
