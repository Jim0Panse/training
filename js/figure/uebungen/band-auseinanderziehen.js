import { uebung } from '../uebung.js';
import { auseinander } from '../band.js';

export default uebung(auseinander(), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Widerstandsband',
  phasen: {
    hoch: ['Auseinanderziehen', 'Ausatmen', 'Zieh das Band auseinander, bis die Arme zur Seite zeigen und es fast die Brust berührt.'],
    ab: ['Zurücklassen', 'Einatmen', 'Führ die Arme langsam wieder nach vorn, das Band bleibt gespannt.'],
  },
  ausfuehrung: [
    'Halt das Band mit gestreckten Armen auf Schulterhöhe vor dir, die Handflächen zeigen nach unten.',
    'Greif etwa schulterbreit, sodass das Band leicht spannt.',
    'Atme aus und zieh die Hände im Bogen nach außen.',
    'Zieh dabei die Schulterblätter zusammen und halt kurz.',
    'Atme ein und lass die Arme langsam wieder nach vorn.',
  ],
  achten: [
    'Die Ellbogen bleiben fast gestreckt.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Geh nicht ins Hohlkreuz.',
    'Zu schwer? Greif breiter.',
  ],
});
