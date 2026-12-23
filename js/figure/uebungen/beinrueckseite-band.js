import { uebung } from '../uebung.js';
import { bandBein } from '../beindehnung.js';

export default uebung(bandBein(), {
  haupt: ['beinbeuger'], neben: ['waden'], geraet: 'Widerstandsband und Matte',
  phasen: {
    hoch: ['Bein heranziehen', 'Ausatmen', 'Zieh das gestreckte Bein mit dem Band zu dir.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt das Band auf Zug und atme ruhig.'],
    ab: ['Lösen', 'Einatmen', 'Lass das Bein langsam wieder von dir weg.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und leg das Band um einen Fuß.',
    'Halt die Enden mit beiden Händen fest.',
    'Streck das Bein nach oben und zieh es mit dem Band heran.',
    'Halt die Dehnung und wechsle dann das Bein.',
  ],
  achten: [
    'Das andere Bein bleibt lang am Boden liegen.',
    'Das Becken bleibt auf der Matte.',
    'Schultern und Kopf bleiben locker liegen.',
    'Das Band darf nicht vom Fuß rutschen, leg es um die Mitte der Sohle.',
  ],
});
