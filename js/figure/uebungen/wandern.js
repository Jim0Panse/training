import { uebung } from '../uebung.js';
import { wandern } from '../laufen.js';

export default uebung(wandern(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Draußen, am besten mit festen Schuhen',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz den ganzen Fuß auf und bring dein Gewicht darüber. Atme ruhig ein.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Drück dich über das vordere Bein den Weg hinauf.'],
  },
  ausfuehrung: [
    'Geh ruhig los und finde ein Tempo, bei dem du noch reden kannst.',
    'Setz bergauf den ganzen Fuß auf und lehn dich leicht nach vorn.',
    'Mach bergab kleinere Schritte und lass die Knie leicht gebeugt.',
    'Leg alle ein bis zwei Stunden eine kurze Pause ein.',
  ],
  achten: [
    'Nimm genug Wasser und etwas zu essen mit.',
    'Steigere erst die Strecke, dann die Höhenmeter.',
    'Beim Bergabgehen arbeitet der Quadrizeps besonders stark, das gibt schnell Muskelkater.',
    'Schau ein paar Schritte voraus, nicht direkt auf die Füße.',
  ],
});
