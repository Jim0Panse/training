import { uebung } from '../uebung.js';
import { seitstuetz } from '../bauch.js';

export default uebung(seitstuetz(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Halten', 'Ausatmen', 'Atme ruhig aus. Die seitlichen Bauchmuskeln halten die Hüfte oben.'],
    ab: ['Halten', 'Einatmen', 'Atme ruhig ein. Der Körper bleibt eine gerade Linie.'],
  },
  ausfuehrung: [
    'Leg dich auf die Seite und stütz dich auf den Unterarm, der Ellbogen ist unter der Schulter.',
    'Leg die Füße aufeinander, die Beine sind gestreckt.',
    'Heb die Hüfte, bis der Körper gerade ist.',
    'Halt die Position und atme ruhig weiter.',
    'Beginne mit der schwächeren Seite und halt die andere genauso lange.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch.',
    'Dreh die obere Schulter nicht nach vorn.',
    'Der Kopf bleibt in einer Linie mit dem Rücken.',
    'Auf den Knien wird die Übung leichter.',
  ],
});
