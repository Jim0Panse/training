import { uebung } from '../uebung.js';
import { vorbeugeStand } from '../beindehnung.js';

export default uebung(vorbeugeStand(), {
  haupt: ['beinbeuger'], neben: ['waden', 'unterer_ruecken'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb die Hüfte zurück und lass den Oberkörper nach unten sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Lass Kopf und Arme locker hängen und atme ruhig weiter.'],
    ab: ['Aufrichten', 'Einatmen', 'Beug die Knie leicht und richte dich langsam wieder auf.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Knie sind weich.',
    'Beug dich aus der Hüfte nach vorn und lass den Oberkörper sinken.',
    'Führ die Hände zu den Füßen, so weit es ohne Ruck geht.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
  ],
  achten: [
    'Du musst den Boden nicht berühren, das Ziehen hinten im Bein zählt.',
    'Beug die Knie mehr, wenn es im Rücken zieht.',
    'Feder nicht nach.',
    'Komm langsam hoch, sonst kann dir schwindelig werden.',
  ],
});
