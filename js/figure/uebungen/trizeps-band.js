import { uebung } from '../uebung.js';
import { trizepsBand } from '../bandkraft.js';

export default uebung(trizepsBand(), {
  haupt: ['trizeps'], geraet: 'Widerstandsband, hoch oben befestigt',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Drück die Hände nach unten und außen, bis die Arme gestreckt sind.'],
    ab: ['Zurück', 'Einatmen', 'Lass nur die Unterarme langsam wieder hochkommen.'],
  },
  ausfuehrung: [
    'Befestige das Band über Kopfhöhe, zum Beispiel mit einem Türanker oben an einer geschlossenen Tür.',
    'Nimm in jede Hand ein Ende und beug dich leicht vor.',
    'Leg die Oberarme an den Körper.',
    'Atme aus und streck die Arme nach unten durch.',
    'Atme ein und lass die Unterarme langsam wieder hoch.',
  ],
  achten: [
    'Die Ellbogen bleiben am Körper und bewegen sich nicht mit.',
    'Unten spannt das Band am stärksten: Halt dort kurz.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
