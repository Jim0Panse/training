import { uebung } from '../uebung.js';
import { adduktorenBand } from '../banddehnung.js';

export default uebung(adduktorenBand(), {
  haupt: ['adduktoren'], neben: ['beinbeuger'], geraet: 'Widerstandsband um den Fuß und eine Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass das gestreckte Bein im Band langsam zur Seite sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und lass das Bein schwer werden.'],
    ab: ['Lösen', 'Einatmen', 'Zieh das Bein mit dem Band wieder nach oben.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und leg das Band um eine Fußsohle.',
    'Nimm beide Enden in die Hand auf derselben Seite und streck das Bein nach oben.',
    'Lass das Bein langsam zur Seite sinken, bis es innen am Oberschenkel zieht.',
    'Halt 20 bis 30 Sekunden und wechsle die Seite.',
  ],
  achten: [
    'Das Becken bleibt liegen und kippt nicht mit.',
    'Das Band trägt das Bein, du musst es nicht halten.',
    'Beug das Knie leicht, wenn es in der Kniekehle zieht.',
  ],
});
