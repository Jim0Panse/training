import { uebung } from '../uebung.js';
import { bizepsWand } from '../dehnung.js';

export default uebung(bizepsWand(), {
  haupt: ['bizeps'], neben: ['brust', 'schulter_vorne'], geraet: 'Wand',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Dreh den Körper langsam von der Wand weg.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Der Arm bleibt gestreckt.'],
    ab: ['Lösen', 'Einatmen', 'Dreh dich langsam wieder zurück.'],
  },
  ausfuehrung: [
    'Stell dich seitlich an eine Wand.',
    'Leg die Hand auf Schulterhöhe hinter dir an die Wand, der Arm ist gestreckt.',
    'Dreh Füße und Brust langsam von der Wand weg.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann den Arm.',
  ],
  achten: [
    'Die Schulter bleibt unten und hinten.',
    'Dreh den ganzen Körper, nicht nur den Kopf.',
    'Der Ellbogen bleibt lang, aber nicht mit Druck durchgestreckt.',
    'Zieht es vorn im Schultergelenk, nimm die Hand etwas tiefer.',
  ],
});
