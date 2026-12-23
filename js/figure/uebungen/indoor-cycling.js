import { uebung } from '../uebung.js';
import { indoorBike } from '../rad.js';

export default uebung(indoorBike(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'waden'], geraet: 'Indoor Bike',
  phasen: {
    ab: ['Treten', 'Einatmen', 'Drück das Pedal kräftig nach unten. Atme über mehrere Umdrehungen ein.'],
    hoch: ['Rund weitertreten', 'Ausatmen', 'Zieh den Fuß hinten mit hoch und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sattel auf Höhe der Hüfte und den Lenker etwa gleich hoch ein.',
    'Beug dich aus der Hüfte nach vorn und leg die Hände locker auf den Lenker.',
    'Fahr dich fünf Minuten warm.',
    'Wechsle zwischen schnellem Treten und schwerem Widerstand.',
  ],
  achten: [
    'Der Rücken bleibt lang, die Schultern sind tief.',
    'Stütz dich nicht schwer auf den Lenker.',
    'Nimm immer so viel Widerstand, dass du nicht im Sattel hüpfst.',
    'Das Schwungrad läuft nach, brems es vor dem Absteigen ab.',
  ],
});
