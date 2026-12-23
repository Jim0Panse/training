import { uebung } from '../uebung.js';
import { reverseCrunches } from '../bauch.js';

export default uebung(reverseCrunches(), {
  haupt: ['bauch_unten'], neben: ['bauch_oben'], geraet: 'Matte',
  phasen: {
    hoch: ['Einrollen', 'Ausatmen', 'Die unteren Bauchmuskeln rollen das Becken vom Boden, die Knie kommen zur Brust.'],
    ab: ['Abrollen', 'Einatmen', 'Roll das Becken langsam wieder ab, bis die Oberschenkel senkrecht stehen.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken, die Arme liegen neben dem Körper.',
    'Heb die Beine, bis Hüfte und Knie im rechten Winkel sind.',
    'Atme aus und roll das Becken vom Boden, die Knie gehen zur Brust.',
    'Atme ein und roll es langsam wieder ab.',
  ],
  achten: [
    'Hol keinen Schwung mit den Beinen.',
    'Das Becken rollt sich ein, die Beine schwingen nicht nur.',
    'Drück unten den unteren Rücken an den Boden.',
    'Kopf und Schultern bleiben locker liegen.',
  ],
});
