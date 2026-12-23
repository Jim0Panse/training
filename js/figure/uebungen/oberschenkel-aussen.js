import { uebung } from '../uebung.js';
import { aussenseite } from '../beindehnung.js';

export default uebung(aussenseite(), {
  haupt: ['gesaess'], neben: ['seitl_bauch'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Zur Seite neigen', 'Ausatmen', 'Schieb die Hüfte nach außen und neig dich zur anderen Seite.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung außen an der Hüfte.'],
    ab: ['Aufrichten', 'Einatmen', 'Komm langsam zurück in die Mitte.'],
  },
  ausfuehrung: [
    'Stell das Bein, das du dehnst, hinter das andere.',
    'Heb den Arm auf dieser Seite über den Kopf.',
    'Schieb die Hüfte nach außen und neig dich zur anderen Seite.',
    'Halt die Dehnung und wechsle dann die Seite.',
  ],
  achten: [
    'Beide Füße bleiben flach am Boden.',
    'Beug dich nicht nach vorn, sondern nur zur Seite.',
    'Es zieht außen an der Hüfte, nicht am Knie.',
    'Halt dich an einer Wand fest, wenn du wackelst.',
  ],
});
