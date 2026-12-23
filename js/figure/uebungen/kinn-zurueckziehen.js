import { uebung } from '../uebung.js';
import { kinnZurueck } from '../dehnung.js';

export default uebung(kinnZurueck(), {
  haupt: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Zurückziehen', 'Ausatmen', 'Schieb den Kopf gerade nach hinten, als würdest du ein Doppelkinn machen.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Kopf langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Stell oder setz dich aufrecht hin und schau geradeaus.',
    'Schieb das Kinn waagerecht nach hinten.',
    'Halt kurz, der Nacken wird dabei lang.',
    'Lass locker und wiederhol die Bewegung.',
  ],
  achten: [
    'Der Blick bleibt geradeaus, der Kopf kippt nicht.',
    'Die Bewegung ist klein, nur ein paar Zentimeter.',
    'Die Schultern bleiben locker.',
    'Drück nicht mit Kraft, es soll sich lang anfühlen.',
  ],
});
