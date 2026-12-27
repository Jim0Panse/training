import { uebung } from '../uebung.js';
import { drehsprung } from '../sprung.js';

export default uebung(drehsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'seitl_bauch'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Geh leicht in die Knie und dreh die Arme gegen die Sprungrichtung.'],
    hoch: ['Drehen', 'Ausatmen', 'Spring hoch und dreh dich in der Luft um eine halbe Drehung.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich mit beiden Füßen und bleib stehen.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin.',
    'Hol Schwung und spring explosiv gerade nach oben.',
    'Dreh dich in der Luft um eine halbe Drehung.',
    'Lande sicher und spring dann in die andere Richtung zurück.',
  ],
  achten: [
    'Die Drehung kommt aus Hüfte und Armen, nicht aus den Knien.',
    'Die Füße setzen gleichzeitig auf und drehen am Boden nicht nach.',
    'Spring erst hoch, dann dreh dich.',
    'Dreh dich gleich oft in beide Richtungen.',
  ],
});
