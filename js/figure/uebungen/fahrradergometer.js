import { uebung } from '../uebung.js';
import { ergometer } from '../rad.js';

export default uebung(ergometer(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'waden'], geraet: 'Fahrradergometer',
  phasen: {
    ab: ['Treten', 'Einatmen', 'Drück das Pedal gleichmäßig nach vorn und unten. Atme über mehrere Umdrehungen ein.'],
    hoch: ['Rund weitertreten', 'Ausatmen', 'Nimm das andere Bein mit hoch und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sattel so ein, dass das Knie unten noch leicht gebeugt ist.',
    'Setz den Fußballen mitten auf das Pedal.',
    'Fahr fünf Minuten locker und erhöh dann den Widerstand.',
    'Tritt rund und gleichmäßig, etwa 70 bis 90 Umdrehungen in der Minute.',
  ],
  achten: [
    'Das Becken bleibt ruhig auf dem Sattel.',
    'Die Knie zeigen nach vorn und fallen nicht nach innen.',
    'Halt die Griffe locker und die Schultern tief.',
    'Kippt das Becken hin und her, ist der Sattel zu hoch.',
  ],
});
