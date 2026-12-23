import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'boden', mit: 'kurzhantel' }), {
  haupt: ['brust', 'trizeps'], neben: ['schulter_vorne'], geraet: 'Matte und zwei Kurzhanteln',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Hanteln langsam, bis die Oberarme den Boden leicht berühren.'],
    hoch: ['Drücken', 'Ausatmen', 'Brust und Trizeps drücken die Hanteln vom Boden weg, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell die Füße auf, die Knie sind gebeugt.',
    'Bring die Hanteln über die Brust und zieh die Schulterblätter nach hinten unten.',
    'Atme ein und senk sie langsam ab, bis die Oberarme den Boden berühren.',
    'Bleib unten kurz, ohne die Spannung zu verlieren.',
    'Atme aus und drück die Hanteln wieder hoch.',
  ],
  achten: [
    'Leg die Oberarme sanft ab, nicht aufprallen lassen.',
    'Die Oberarme stehen etwa 45 Grad vom Körper ab.',
    'Die Unterarme bleiben senkrecht unter den Hanteln.',
    'Der Boden begrenzt den Weg. Das schont die Schultern.',
  ],
});
