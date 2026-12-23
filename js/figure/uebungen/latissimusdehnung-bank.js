import { uebung } from '../uebung.js';
import { latBank } from '../dehnung.js';

export default uebung(latBank(), {
  haupt: ['latissimus'], neben: ['trizeps'], geraet: 'Flachbank und Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass die Brust zwischen den Armen nach unten sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und sink mit jedem Ausatmen etwas tiefer.'],
    ab: ['Lösen', 'Einatmen', 'Komm mit der Brust langsam wieder hoch.'],
  },
  ausfuehrung: [
    'Knie dich vor eine Bank und leg beide Ellbogen darauf.',
    'Beug die Arme, die Hände zeigen zum Nacken.',
    'Schieb die Hüfte etwas zurück und lass die Brust sinken.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
  ],
  achten: [
    'Spann den Bauch leicht an, damit der untere Rücken nicht durchhängt.',
    'Die Ellbogen bleiben schulterbreit.',
    'Lass den Kopf locker zwischen den Armen.',
    'Geh nur so tief, wie die Schultern es ohne Schmerz zulassen.',
  ],
});
