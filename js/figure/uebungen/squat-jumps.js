import { uebung } from '../uebung.js';
import { hockenStrecksprung } from '../sprung.js';

export default uebung(hockenStrecksprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['In die Hocke', 'Einatmen', 'Geh in die Hocke und bleib unten zwei Sekunden still.'],
    hoch: ['Abspringen', 'Ausatmen', 'Spring ohne neuen Schwung gerade nach oben.'],
    landen: ['Landen', 'Weiteratmen', 'Lande auf dem Vorfuß und fang dich weich ab.'],
  },
  ausfuehrung: [
    'Stell dich hüft- bis schulterbreit hin.',
    'Geh in die Hocke, bis die Oberschenkel etwa waagerecht sind.',
    'Bleib kurz unten und spring dann explosiv so hoch wie möglich.',
    'Lande weich und richte dich auf.',
  ],
  achten: [
    'Wipp unten nicht nach, der Sprung kommt aus dem Stillstand.',
    'Die Fersen bleiben in der Hocke am Boden.',
    'Die Knie zeigen in Richtung der Zehen.',
    'Der Rücken bleibt gerade.',
  ],
});
