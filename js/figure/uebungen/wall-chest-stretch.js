import { uebung } from '../uebung.js';
import { wandBrust } from '../dehnung.js';

export default uebung(wandBrust(), {
  haupt: ['brust'], neben: ['schulter_vorne', 'bizeps'], geraet: 'Wand',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Dreh den Körper von der Wand weg, bis es vorn in der Brust zieht.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der ganze Arm bleibt an der Wand.'],
    ab: ['Lösen', 'Einatmen', 'Dreh dich langsam wieder zur Wand zurück.'],
  },
  ausfuehrung: [
    'Stell dich dicht an eine Wand, das Gesicht zeigt zu ihr.',
    'Leg einen Arm gestreckt auf Schulterhöhe an die Wand, die Handfläche liegt an.',
    'Dreh den Körper langsam von der Wand weg und öffne die Brust.',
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
