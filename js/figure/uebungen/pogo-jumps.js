import { uebung } from '../uebung.js';
import { pogo } from '../sprung.js';

export default uebung(pogo(), {
  haupt: ['waden'], neben: ['quadrizeps'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Federn', 'Weiteratmen', 'Spring locker aus den Fußgelenken, die Knie bleiben fast gestreckt.'],
    ab: ['Federn', 'Weiteratmen', 'Berühr den Boden nur kurz mit dem Vorfuß.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit und aufrecht hin.',
    'Spring in kleinen, schnellen Sprüngen auf der Stelle.',
    'Feder nur aus den Fußgelenken.',
    'Zieh die Zehen in der Luft leicht an.',
  ],
  achten: [
    'Der Bodenkontakt ist so kurz wie möglich.',
    'Die Fersen berühren den Boden nicht.',
    'Die Knie beugen sich kaum.',
    'Der Körper bleibt gespannt wie ein Stab.',
  ],
});
