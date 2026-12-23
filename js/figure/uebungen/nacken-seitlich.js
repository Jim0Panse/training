import { uebung } from '../uebung.js';
import { nackenSeite } from '../dehnung.js';

export default uebung(nackenSeite(), {
  haupt: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass das Ohr zur Schulter sinken. Die Hand liegt nur locker auf dem Kopf.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die andere Schulter bleibt unten.'],
    ab: ['Lösen', 'Einatmen', 'Heb den Kopf langsam wieder zur Mitte.'],
  },
  ausfuehrung: [
    'Stell oder setz dich aufrecht hin.',
    'Lass das Ohr langsam zu einer Schulter sinken.',
    'Leg die Hand dieser Seite locker auf den Kopf.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Zieh nicht am Kopf, das Gewicht der Hand reicht.',
    'Die Schulter der gedehnten Seite bleibt unten.',
    'Schau geradeaus und dreh den Kopf nicht mit.',
    'Hör auf, wenn es in den Arm zieht oder kribbelt.',
  ],
});
