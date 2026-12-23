import { uebung } from '../uebung.js';
import { hipThrust } from '../bruecke.js';

export default uebung(hipThrust(true), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Hip-Thrust-Maschine mit Gewichtsblock',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Das Gesäß streckt die Hüfte und drückt die Rolle nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Senk die Hüfte langsam ab, ohne das Gewicht ganz abzusetzen.'],
  },
  ausfuehrung: [
    'Leg den oberen Rücken an das Polster und die Rolle auf die Hüfte.',
    'Stell die Füße hüftbreit auf die Platte.',
    'Halte dich an den Griffen fest.',
    'Atme aus und drück die Hüfte nach oben. Halt kurz.',
    'Atme ein und senk sie langsam wieder ab.',
  ],
  achten: [
    'Oben bilden Rumpf und Oberschenkel eine Linie.',
    'Mach oben kein Hohlkreuz.',
    'Drück durch die Fersen.',
    'Der Blick geht nach vorn, nicht zur Decke.',
  ],
});
