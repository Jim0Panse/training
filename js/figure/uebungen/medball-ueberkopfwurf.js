import { uebung } from '../uebung.js';
import { ueberkopfwurf } from '../wurf.js';

export default uebung(ueberkopfwurf(), {
  haupt: ['latissimus', 'bauch_oben'], neben: ['trizeps', 'bauch_unten'], geraet: 'Medizinball und Wand',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Führ den Ball über und leicht hinter den Kopf.'],
    hoch: ['Werfen', 'Ausatmen', 'Zieh Rumpf und Arme schnell nach vorn und wirf gegen die Wand.'],
    fangen: ['Fangen', 'Weiteratmen', 'Fang den Ball vor der Brust und führ ihn wieder nach oben.'],
  },
  ausfuehrung: [
    'Stell dich ein bis zwei Meter vor eine feste Wand, ein Fuß steht vorn.',
    'Führ den Ball mit beiden Händen über den Kopf nach hinten.',
    'Wirf ihn mit Schwung aus dem Rumpf nach vorn gegen die Wand.',
    'Fang den Ball und hol erneut aus.',
  ],
  achten: [
    'Spann den Bauch an, der untere Rücken geht nicht ins Hohlkreuz.',
    'Der Schwung kommt aus dem ganzen Körper, nicht nur aus den Armen.',
    'Nimm einen leichten Ball und schone so die Schultern.',
    'Wechsle nach jedem Satz den vorderen Fuß.',
  ],
});
