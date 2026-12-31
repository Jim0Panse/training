import { uebung } from '../uebung.js';
import { facePullBand } from '../band.js';

export default uebung(facePullBand(), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Widerstandsband, auf Augenhöhe befestigt',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh das Band zum Gesicht und die Enden auseinander, bis die Hände neben den Ohren sind.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass das Band langsam nach vorn, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Leg das Band auf Augenhöhe um einen festen Pfosten oder häng es in einen Türanker.',
    'Nimm in jede Hand ein Ende, die Daumen zeigen zu dir, und geh zurück, bis das Band spannt.',
    'Stell dich in einen leichten Ausfallschritt.',
    'Atme aus und zieh das Band zum Gesicht, die Ellbogen gehen nach außen.',
    'Atme ein und lass es langsam nach vorn.',
  ],
  achten: [
    'Zieh vorher kräftig am Band und prüf, ob es fest sitzt.',
    'Die Ellbogen bleiben auf Höhe der Schultern.',
    'Zieh die Enden am Schluss auseinander.',
    'Lehn dich nicht zurück.',
  ],
});
