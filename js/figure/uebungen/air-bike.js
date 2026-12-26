import { uebung } from '../uebung.js';
import { airBike } from '../rad.js';

export default uebung(airBike(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'schulter_vorne', 'trizeps', 'latissimus'], geraet: 'Air Bike',
  phasen: {
    ab: ['Treten und ziehen', 'Einatmen', 'Tritt kräftig und zieh einen Griff zu dir.'],
    hoch: ['Treten und schieben', 'Ausatmen', 'Schieb den anderen Griff nach vorn und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sattel etwa auf Höhe der Hüfte ein.',
    'Setz dich aufrecht hin und nimm die Griffe in die Hände.',
    'Arbeite mit Armen und Beinen gleichzeitig.',
  ],
  achten: [
    'Je schneller du trittst, desto schwerer wird es. Teil dir die Kraft ein.',
  ],
});
