import { uebung } from '../uebung.js';
import { airBike } from '../rad.js';

export default uebung(airBike(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'schulter_vorne', 'trizeps', 'latissimus'], geraet: 'Air Bike',
  phasen: {
    ab: ['Treten und ziehen', 'Einatmen', 'Tritt kräftig und zieh einen Griff zu dir. Atme über mehrere Umdrehungen ein.'],
    hoch: ['Treten und schieben', 'Ausatmen', 'Schieb den anderen Griff nach vorn und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sattel etwa auf Höhe der Hüfte ein.',
    'Setz dich aufrecht hin und nimm die Griffe in die Hände.',
    'Arbeite mit Armen und Beinen gleichzeitig.',
    'Fahr gleichmäßig oder in kurzen, harten Intervallen.',
  ],
  achten: [
    'Je schneller du trittst, desto schwerer wird es. Teil dir die Kraft ein.',
    'Der Rumpf bleibt fest und schaukelt nicht.',
    'Zieh und schieb mit den Armen, halt dich nicht nur fest.',
    'Roll nach harten Intervallen locker aus.',
  ],
});
