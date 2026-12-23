import { uebung } from '../uebung.js';
import { armkreisen } from '../dehnung.js';

export default uebung(armkreisen(), {
  haupt: ['schulter_seite', 'schulter_vorne'], neben: ['schulter_hinten', 'trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Nach oben', 'Einatmen', 'Führ die gestreckten Arme nach vorn und über den Kopf.'],
    ab: ['Nach unten', 'Ausatmen', 'Führ die Arme hinten herum wieder nach unten.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht hin, die Arme hängen locker.',
    'Führ beide Arme in einem großen Kreis nach vorn oben.',
    'Lass sie hinten herum wieder nach unten laufen.',
    'Wechsel nach der Hälfte die Richtung.',
  ],
  achten: [
    'Fang klein an und mach die Kreise nach und nach größer.',
    'Der Rumpf bleibt ruhig.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Kreis gleichmäßig und ohne Schwung.',
  ],
});
