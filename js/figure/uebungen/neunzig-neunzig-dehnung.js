import { uebung } from '../uebung.js';
import { neunzig } from '../boden.js';

export default uebung(neunzig(), {
  haupt: ['gesaess'], neben: ['adduktoren'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Neig dich mit langem Rücken über das vordere Schienbein.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und sink mit jedem Ausatmen etwas tiefer.'],
    ab: ['Lösen', 'Einatmen', 'Richte dich langsam wieder auf.'],
  },
  ausfuehrung: [
    'Setz dich hin, ein Bein liegt vorn, das andere seitlich. Beide Knie sind rechtwinklig.',
    'Richte dich auf und dreh die Brust zum vorderen Schienbein.',
    'Neig dich aus der Hüfte nach vorn.',
    'Halt die Dehnung 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Der Rücken bleibt lang, statt rund zu werden.',
    'Leg ein Kissen unter das Gesäß, wenn du zur Seite kippst.',
    'Zieh den vorderen Fuß an, das schützt das Knie.',
    'Du spürst es außen im Gesäß des vorderen Beins.',
  ],
});
