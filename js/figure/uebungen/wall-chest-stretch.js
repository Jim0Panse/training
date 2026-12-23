import { uebung } from '../uebung.js';
import { wandBrust } from '../dehnung.js';

export default uebung(wandBrust(), {
  haupt: ['brust'], neben: ['schulter_vorne', 'bizeps'], geraet: 'Wand',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Dreh den Körper von der Wand weg, bis es vorn in der Brust zieht.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der Unterarm bleibt an der Wand.'],
    ab: ['Lösen', 'Einatmen', 'Dreh dich langsam wieder zur Wand zurück.'],
  },
  ausfuehrung: [
    'Stell dich seitlich neben eine Wand und leg den Unterarm an.',
    'Der Ellbogen ist auf Schulterhöhe, der Unterarm zeigt nach oben.',
    'Dreh den Körper langsam von der Wand weg.',
    'Halt die Dehnung 20 bis 30 Sekunden.',
    'Mach danach die andere Seite.',
  ],
  achten: [
    'Die Schulter bleibt unten und zieht nicht zum Ohr.',
    'Dreh den ganzen Körper mit, nicht nur den Kopf.',
    'Mach kein Hohlkreuz, spann den Bauch leicht an.',
    'Geh nur so weit, wie die Schulter vorn nicht drückt.',
  ],
});
