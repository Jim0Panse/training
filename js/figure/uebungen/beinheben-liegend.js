import { uebung } from '../uebung.js';
import { beinhebenLiegend } from '../rumpf.js';

export default uebung(beinhebenLiegend(), {
  haupt: ['bauch_unten'], neben: ['bauch_oben'], geraet: 'Matte',
  phasen: {
    hoch: ['Anheben', 'Ausatmen', 'Heb die gestreckten Beine, bis sie senkrecht stehen.'],
    ab: ['Senken', 'Einatmen', 'Senk die Beine langsam. Der untere Rücken bleibt am Boden.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken, die Arme liegen neben dem Körper.',
    'Drück den unteren Rücken in den Boden.',
    'Atme aus und heb die gestreckten Beine, bis sie senkrecht stehen.',
    'Atme ein und senk sie langsam, bis kurz über den Boden.',
  ],
  achten: [
    'Senk die Beine nur so tief, wie der Rücken am Boden bleibt.',
    'Halt die Beine zusammen.',
    'Arbeite ohne Schwung.',
    'Mit leicht gebeugten Knien wird es leichter.',
  ],
});
