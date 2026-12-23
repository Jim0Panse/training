import { uebung } from '../uebung.js';
import { hueftbeuger } from '../boden.js';

export default uebung(hueftbeuger(), {
  haupt: ['quadrizeps'], neben: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb die Hüfte nach vorn, bis es vorn in der Leiste zieht.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Das Gesäß bleibt angespannt.'],
    ab: ['Lösen', 'Einatmen', 'Schieb die Hüfte langsam wieder zurück.'],
  },
  ausfuehrung: [
    'Knie dich auf ein Bein und stell den anderen Fuß nach vorn.',
    'Spann das Gesäß auf der Seite des hinteren Beins an.',
    'Schieb die Hüfte gerade nach vorn.',
    'Halt die Dehnung 30 Sekunden und wechsel dann das Bein.',
  ],
  achten: [
    'Der Oberkörper bleibt aufrecht.',
    'Mach kein Hohlkreuz, sonst dehnst du am Muskel vorbei.',
    'Das vordere Knie bleibt etwa über dem Fuß.',
    'Leg etwas Weiches unter das hintere Knie.',
  ],
});
