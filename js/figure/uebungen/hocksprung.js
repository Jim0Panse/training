import { uebung } from '../uebung.js';
import { hocksprung } from '../sprung.js';

export default uebung(hocksprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'bauch_unten'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und schwing die Arme nach hinten.'],
    hoch: ['Knie anziehen', 'Ausatmen', 'Spring hoch und zieh oben beide Knie zur Brust.'],
    landen: ['Landen', 'Weiteratmen', 'Streck die Beine rechtzeitig und lande weich.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin.',
    'Hol Schwung und spring explosiv so hoch wie möglich.',
    'Zieh im höchsten Punkt die Knie zur Brust.',
    'Streck die Beine wieder und lande weich auf dem Vorfuß.',
  ],
  achten: [
    'Spring erst hoch, dann zieh die Knie an.',
    'Zieh die Knie zur Brust, nicht die Brust zu den Knien.',
    'Lande mit beiden Füßen gleichzeitig.',
    'Hör auf, wenn du nicht mehr leise landest.',
  ],
});
