import { uebung } from '../uebung.js';
import { hipThrust } from '../bruecke.js';

export default uebung(hipThrust(), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Langhantel mit Polster, Flachbank',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Das Gesäß streckt die Hüfte, bis Rumpf und Oberschenkel eine Linie bilden.'],
    ab: ['Absenken', 'Einatmen', 'Senk die Hüfte langsam ab, ohne das Gewicht abzulegen.'],
  },
  ausfuehrung: [
    'Setz dich vor die Bank, der untere Rand der Schulterblätter liegt an der Kante.',
    'Roll die gepolsterte Stange auf die Hüfte und halt sie fest.',
    'Stell die Füße so, dass die Unterschenkel oben senkrecht stehen.',
    'Atme aus und drück die Hüfte nach oben. Halt kurz.',
    'Atme ein und senk sie langsam wieder ab.',
  ],
  achten: [
    'Oben ist das Kinn auf der Brust, der Blick geht nach vorn.',
    'Mach oben kein Hohlkreuz, spann das Gesäß an.',
    'Drück durch die Fersen.',
    'Die Knie bleiben über den Füßen und kippen nicht nach innen.',
  ],
});
