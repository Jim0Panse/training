import { uebung } from '../uebung.js';
import { burpeeWeit } from '../wurf.js';

export default uebung(burpeeWeit(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['brust', 'trizeps', 'schulter_vorne', 'waden'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['In den Stütz', 'Einatmen', 'Setz die Hände auf den Boden und spring mit den Füßen nach hinten.'],
    stuetz: ['Liegestütz', 'Weiteratmen', 'Senk die Brust ab und drück dich wieder hoch.'],
    hoch: ['Weit springen', 'Ausatmen', 'Spring mit den Füßen zu den Händen und gleich weiter nach vorn.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich, richte dich auf und beginn von vorn.'],
  },
  ausfuehrung: [
    'Geh aus dem Stand in die Hocke und setz die Hände auf den Boden.',
    'Spring mit den Füßen nach hinten in den Stütz und mach einen Liegestütz.',
    'Spring mit den Füßen wieder nach vorn und hol mit den Armen Schwung.',
    'Spring explosiv so weit wie möglich nach vorn und lande weich.',
  ],
  achten: [
    'Im Stütz hängt die Hüfte nicht durch.',
    'Die Knie bleiben bei Absprung und Landung über den Füßen.',
    'Jeder Sprung bleibt sauber, auch wenn du müde wirst.',
    'Teil dir das Tempo so ein, dass du gleichmäßig weiterkommst.',
  ],
});
