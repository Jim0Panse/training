import { uebung } from '../uebung.js';
import { strecksprung } from '../sprung.js';

export default uebung(strecksprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und schwing die Arme nach hinten.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck dich schnell und schwing die Arme nach oben.'],
    landen: ['Landen', 'Weiteratmen', 'Lande auf dem Vorfuß und fang dich weich ab.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin.',
    'Hol schnell mit Hüfte, Knien und Armen Schwung.',
    'Spring ohne Pause explosiv so hoch wie möglich.',
    'Lande weich und stell dich für den nächsten Sprung neu auf.',
  ],
  achten: [
    'Aus dem Ausholen geht es ohne Pause in den Sprung.',
    'Die Knie bleiben über den Füßen.',
    'In der Luft ist der Körper lang gestreckt.',
    'Mach jeden Sprung mit voller Kraft, lieber wenige als viele.',
  ],
});
