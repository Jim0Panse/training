import { uebung } from '../uebung.js';
import { wadeSitzend } from '../beinmaschine.js';

export default uebung(wadeSitzend(), {
  haupt: ['waden'], geraet: 'Wadenmaschine, sitzend, mit Gewichtsscheiben',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Die Waden drücken die Fersen so hoch wie möglich. Oben kurz halten.'],
    ab: ['Senken', 'Einatmen', 'Lass die Fersen langsam unter die Stufe sinken, bis die Waden gedehnt sind.'],
  },
  ausfuehrung: [
    'Setz dich hin und stell die Fußballen auf die Stufe.',
    'Leg das Polster knapp hinter den Knien auf die Oberschenkel.',
    'Atme aus und heb die Fersen so hoch wie möglich.',
    'Atme ein und senk sie langsam wieder ab.',
  ],
  achten: [
    'Nutz den ganzen Weg, unten und oben kurz halten.',
    'Wipp nicht mit den Füßen.',
    'Drück über den großen Zeh und kipp nicht nach außen.',
    'Zieh nicht mit den Armen mit.',
  ],
});
