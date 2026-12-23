import { uebung } from '../uebung.js';
import { schulterblatt } from '../dehnung.js';

export default uebung(schulterblatt(), {
  haupt: ['trapez'], neben: ['brust', 'schulter_vorne'], geraet: 'Matte',
  phasen: {
    hoch: ['Hochschieben', 'Ausatmen', 'Schieb den Boden weg, die Schulterblätter gehen auseinander.'],
    ab: ['Sinken lassen', 'Einatmen', 'Lass die Brust sinken, die Schulterblätter kommen zusammen.'],
  },
  ausfuehrung: [
    'Geh in die Liegestützposition, die Hände sind unter den Schultern.',
    'Lass die Brust zwischen den Armen ein Stück sinken.',
    'Schieb den Boden weg, bis der obere Rücken leicht rund ist.',
    'Wiederhol das langsam.',
  ],
  achten: [
    'Die Arme bleiben gestreckt.',
    'Die Bewegung ist klein, nur ein paar Zentimeter.',
    'Der Körper bleibt eine gerade Linie.',
    'Zu schwer? Geh auf die Knie.',
  ],
});
