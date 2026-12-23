import { uebung } from '../uebung.js';
import { hohl } from '../rumpf.js';

export default uebung(hohl(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['seitl_bauch'], geraet: 'Matte',
  phasen: {
    hoch: ['Halten', 'Ausatmen', 'Atme ruhig aus und drück den unteren Rücken in den Boden.'],
    ab: ['Halten', 'Einatmen', 'Atme flach weiter. Arme und Beine bleiben oben.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und drück den unteren Rücken in den Boden.',
    'Heb Kopf und Schultern an und streck die Arme nach hinten.',
    'Heb die gestreckten Beine ein Stück vom Boden.',
    'Halt die Position und atme ruhig weiter.',
  ],
  achten: [
    'Der untere Rücken hebt nie ab.',
    'Je höher Arme und Beine sind, desto leichter wird es.',
    'Mach die Beine lang und halt sie zusammen.',
    'Hör auf, sobald der Rücken hohl wird.',
  ],
});
