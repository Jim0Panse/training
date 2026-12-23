import { uebung } from '../uebung.js';
import { tuer } from '../dehnung.js';

export default uebung(tuer(), {
  haupt: ['brust'], neben: ['schulter_vorne', 'bizeps'], geraet: 'Türrahmen',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb den Körper durch die Tür, bis es vorn in der Brust zieht.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Unterarme bleiben am Rahmen.'],
    ab: ['Lösen', 'Einatmen', 'Geh mit dem Körper wieder zurück.'],
  },
  ausfuehrung: [
    'Stell dich in eine offene Tür und leg beide Unterarme an den Rahmen.',
    'Die Ellbogen sind etwa auf Schulterhöhe.',
    'Mach einen Schritt nach vorn und schieb die Brust durch die Tür.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
  ],
  achten: [
    'Mach kein Hohlkreuz, spann den Bauch leicht an.',
    'Die Schultern bleiben unten.',
    'Geh nur so weit, wie die Schulter vorn nicht drückt.',
    'Mit höheren Ellbogen wandert die Dehnung nach unten in die Brust.',
  ],
});
