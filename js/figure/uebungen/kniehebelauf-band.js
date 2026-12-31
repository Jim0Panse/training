import { uebung } from '../uebung.js';
import { kniehebelaufBand } from '../bandsprung.js';

export default uebung(kniehebelaufBand(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'bauch_unten'], geraet: 'Schlaufenband um die Taille, hinter dir befestigt',
  phasen: {
    hoch: ['Lauf', 'Weiteratmen', 'Reiß die Knie abwechselnd bis auf Hüfthöhe und drück dich vom Boden ab.'],
    ab: ['Lauf', 'Weiteratmen', 'Die Arme schwingen schnell mit, der Oberkörper bleibt leicht vorgebeugt.'],
  },
  ausfuehrung: [
    'Befestige das Band auf Hüfthöhe hinter dir und leg es dir um die Taille.',
    'Geh nach vorn, bis es spannt, und lehn dich leicht dagegen.',
    'Lauf auf der Stelle, explosiv und auf den Fußballen.',
    'Zieh die Knie bis auf Hüfthöhe.',
    'Zähl jeden Schritt als eine Wiederholung, zum Beispiel 20 pro Satz.',
  ],
  achten: [
    'Lieber kurz und schnell als lang und müde.',
    'Lehn dich mit dem ganzen Körper vor, nicht nur mit dem Kopf.',
    'Bleib am Ende stehen und geh langsam zurück, bis das Band locker ist.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
