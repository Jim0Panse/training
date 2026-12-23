import { uebung } from '../uebung.js';
import { facePull } from '../schulter.js';

export default uebung(facePull(), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Kabelzug mit Seil, Rolle über Schulterhöhe',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh das Seil zum Gesicht und die Enden auseinander, bis die Hände neben den Ohren sind.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass das Seil langsam nach vorn, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell die Rolle etwas über Schulterhöhe und häng das Seil ein.',
    'Greif die Enden so, dass die Daumen zu dir zeigen, und geh einen Schritt zurück.',
    'Stell dich in einen leichten Ausfallschritt.',
    'Atme aus und zieh das Seil zum Gesicht, die Ellbogen gehen nach außen.',
    'Atme ein und lass es langsam nach vorn.',
  ],
  achten: [
    'Die Ellbogen bleiben auf Höhe der Schultern.',
    'Zieh die Enden am Schluss auseinander.',
    'Lehn dich nicht zurück.',
    'Nimm ein Gewicht, mit dem du hinten kurz halten kannst.',
  ],
});
