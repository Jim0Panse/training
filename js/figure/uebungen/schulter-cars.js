import { uebung } from '../uebung.js';
import { schulterCars } from '../dehnung.js';

export default uebung(schulterCars(), {
  haupt: ['schulter_vorne', 'schulter_seite', 'schulter_hinten'], neben: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Nach oben', 'Einatmen', 'Führ den Arm langsam nach vorn und so nah wie möglich am Ohr nach oben.'],
    ab: ['Nach hinten unten', 'Ausatmen', 'Führ den Arm im größten Kreis hinten herum nach unten.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht hin und spann den ganzen Körper leicht an.',
    'Heb einen gestreckten Arm langsam nach vorn oben.',
    'Führ ihn hinten herum im größtmöglichen Kreis nach unten.',
    'Mach denselben Weg zurück und wechsel dann den Arm.',
  ],
  achten: [
    'Nur die Schulter bewegt sich, der Rumpf dreht nicht mit.',
    'Je langsamer, desto besser.',
    'Bleib in dem Bereich, der nicht wehtut.',
    'Halt die Spannung im ganzen Kreis.',
  ],
});
