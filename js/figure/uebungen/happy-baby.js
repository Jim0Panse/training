import { uebung } from '../uebung.js';
import { baby } from '../boden.js';

export default uebung(baby(), {
  haupt: ['adduktoren', 'gesaess'], neben: ['beinbeuger', 'unterer_ruecken'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh die Knie neben den Brustkorb nach unten.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der untere Rücken bleibt liegen.'],
    ab: ['Lösen', 'Einatmen', 'Lass die Knie langsam wieder etwas hoch.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und zieh die Knie an.',
    'Heb die Unterschenkel senkrecht und fass die Füße von außen.',
    'Zieh die Knie sanft neben den Brustkorb.',
    'Halt die Dehnung 30 Sekunden.',
  ],
  achten: [
    'Das Gesäß bleibt möglichst am Boden.',
    'Kopf und Schultern bleiben locker liegen.',
    'Kommst du nicht an die Füße, halt die Schienbeine.',
    'Leichtes Schaukeln zur Seite ist erlaubt.',
  ],
});
