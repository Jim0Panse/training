import { uebung } from '../uebung.js';
import { brustpass } from '../wurf.js';

export default uebung(brustpass(), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Medizinball und Wand',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Halt den Ball vor der Brust und verlager das Gewicht leicht nach hinten.'],
    hoch: ['Werfen', 'Ausatmen', 'Streck die Arme schnell und wirf den Ball gerade gegen die Wand.'],
    fangen: ['Fangen', 'Weiteratmen', 'Fang den Ball mit weichen Armen vor der Brust.'],
  },
  ausfuehrung: [
    'Stell dich ein bis zwei Meter vor eine feste Wand, ein Fuß steht vorn.',
    'Halt den Ball mit beiden Händen vor der Brust.',
    'Wirf ihn so kräftig wie möglich gegen die Wand.',
    'Fang den Ball und stell dich für den nächsten Wurf neu auf.',
  ],
  achten: [
    'Die Kraft kommt auch aus den Beinen und dem Rumpf.',
    'Nimm einen leichten Ball, damit der Wurf schnell bleibt.',
    'Rechne damit, dass der Ball schnell zurückkommt.',
    'Wechsle nach jedem Satz den vorderen Fuß.',
  ],
});
