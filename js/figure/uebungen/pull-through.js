import { uebung } from '../uebung.js';
import { pullThrough } from '../heben.js';

export default uebung(pullThrough(), {
  haupt: ['gesaess'], neben: ['beinbeuger', 'unterer_ruecken'], geraet: 'Kabelzug mit Seil, Rolle unten',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Das Gesäß schiebt die Hüfte nach vorn, bis du aufrecht stehst.'],
    ab: ['Vorbeugen', 'Einatmen', 'Schieb die Hüfte nach hinten, das Seil läuft zwischen den Beinen zurück.'],
  },
  ausfuehrung: [
    'Stell die Rolle nach unten und häng das Seil ein.',
    'Dreh dich mit dem Rücken zum Turm, das Seil geht zwischen den Beinen durch.',
    'Geh ein paar Schritte nach vorn und stell dich etwas breiter hin.',
    'Atme aus und schieb die Hüfte nach vorn.',
    'Atme ein und schieb die Hüfte wieder nach hinten.',
  ],
  achten: [
    'Die Arme bleiben lang und ziehen nicht mit.',
    'Der Rücken bleibt gerade.',
    'Lehn dich oben nicht nach hinten.',
    'Die Knie bleiben leicht gebeugt.',
  ],
});
