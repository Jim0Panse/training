import { uebung } from '../uebung.js';
import { kopfDrehen } from '../dehnung.js';

export default uebung(kopfDrehen(), {
  haupt: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Drehen', 'Ausatmen', 'Dreh den Kopf langsam zur Seite und schau über die Schulter.'],
    ab: ['Zur Mitte', 'Einatmen', 'Komm langsam zur Mitte, dann ist die andere Seite dran.'],
  },
  ausfuehrung: [
    'Stell oder setz dich aufrecht hin.',
    'Atme aus und dreh den Kopf langsam zu einer Seite.',
    'Atme ein und komm zurück zur Mitte.',
    'Wechsel nach jeder Wiederholung die Seite.',
  ],
  achten: [
    'Dreh nur so weit, wie es angenehm ist.',
    'Das Kinn bleibt auf einer Höhe.',
    'Die Schultern bleiben ruhig.',
    'Hör auf, wenn dir schwindelig wird.',
  ],
});
