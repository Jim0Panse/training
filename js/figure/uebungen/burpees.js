import { uebung } from '../uebung.js';
import { burpee } from '../wurf.js';

export default uebung(burpee(), {
  haupt: ['quadrizeps', 'brust'], neben: ['gesaess', 'trizeps', 'schulter_vorne', 'waden', 'bauch_oben', 'bauch_unten'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['In den Stütz', 'Einatmen', 'Setz die Hände auf den Boden und spring mit den Füßen nach hinten.'],
    stuetz: ['Liegestütz', 'Weiteratmen', 'Senk die Brust ab und drück dich wieder hoch.'],
    hoch: ['Hochspringen', 'Ausatmen', 'Spring mit den Füßen zu den Händen und gleich weiter in die Luft.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich, richte dich auf und beginn von vorn.'],
  },
  ausfuehrung: [
    'Geh aus dem Stand in die Hocke und setz die Hände auf den Boden.',
    'Spring mit den Füßen nach hinten in den Stütz und mach einen Liegestütz.',
    'Spring mit den Füßen wieder nach vorn zu den Händen.',
    'Spring explosiv aus der Hocke hoch und streck die Arme nach oben.',
  ],
  achten: [
    'Im Stütz hängt die Hüfte nicht durch.',
    'Lande weich mit gebeugten Knien.',
    'Wird es zu schwer, geh zurück, statt zu springen, und lass den Liegestütz weg.',
    'Saubere Wiederholungen sind wichtiger als viele.',
  ],
});
