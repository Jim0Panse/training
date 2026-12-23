import { uebung } from '../uebung.js';
import { liegeergometer } from '../rad.js';

export default uebung(liegeergometer(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger'], geraet: 'Liegeergometer',
  phasen: {
    ab: ['Treten', 'Einatmen', 'Schieb das Pedal gleichmäßig von dir weg. Atme über mehrere Umdrehungen ein.'],
    hoch: ['Rund weitertreten', 'Ausatmen', 'Lass das andere Bein zurückkommen und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass das Knie vorn noch leicht gebeugt ist.',
    'Lehn dich an und halt dich an den Griffen neben dem Sitz fest.',
    'Fahr ein paar Minuten locker und erhöh dann den Widerstand.',
    'Tritt gleichmäßig weiter, bis die Zeit um ist.',
  ],
  achten: [
    'Der untere Rücken bleibt an der Lehne.',
    'Streck die Knie nie ganz durch.',
    'Die Knie bleiben auf einer Linie mit den Füßen.',
    'Gut geeignet, wenn dich aufrechtes Radfahren im Rücken stört.',
  ],
});
