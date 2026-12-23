import { uebung } from '../uebung.js';
import { beckenheben } from '../bruecke.js';

export default uebung(beckenheben(), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Matte',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Das Gesäß hebt das Becken, bis Rumpf und Oberschenkel eine Linie bilden.'],
    ab: ['Absenken', 'Einatmen', 'Senk das Becken langsam ab.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell die Füße hüftbreit auf.',
    'Die Arme liegen neben dem Körper.',
    'Atme aus und heb das Becken. Halt oben kurz.',
    'Atme ein und senk es langsam wieder ab.',
  ],
  achten: [
    'Drück durch die Fersen.',
    'Spann oben das Gesäß an und mach kein Hohlkreuz.',
    'Die Knie bleiben über den Füßen.',
    'Kopf und Schultern bleiben locker am Boden.',
  ],
});
