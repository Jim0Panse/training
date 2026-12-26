import { uebung } from '../uebung.js';
import { pogo } from '../sprung.js';

export default uebung(pogo(true), {
  haupt: ['waden'], neben: ['quadrizeps'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Federn', 'Weiteratmen', 'Spring auf einem Bein locker aus dem Fußgelenk.'],
    ab: ['Federn', 'Weiteratmen', 'Berühr den Boden nur kurz mit dem Vorfuß.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht auf ein Bein.',
    'Spring in kleinen, schnellen Sprüngen auf der Stelle.',
    'Feder nur aus dem Fußgelenk.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Becken bleibt gerade.',
    'Die Ferse berührt den Boden nicht.',
    'Das Knie bleibt über dem Fuß.',
    'Übe zuerst sicher die beidbeinigen Pogo-Sprünge.',
  ],
});
