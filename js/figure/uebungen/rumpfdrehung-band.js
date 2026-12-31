import { uebung } from '../uebung.js';
import { drehungBand } from '../bandsprung.js';

export default uebung(drehungBand(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Widerstandsband, auf Brusthöhe seitlich befestigt',
  phasen: {
    hoch: ['Drehen', 'Ausatmen', 'Dreh dich explosiv vom Band weg, die Hüfte beginnt und die Arme folgen.'],
    ab: ['Zurück', 'Einatmen', 'Dreh dich langsam und kontrolliert zurück.'],
  },
  ausfuehrung: [
    'Befestige das Band auf Brusthöhe und stell dich seitlich daneben.',
    'Nimm das Ende mit beiden Händen und streck die Arme vor der Brust.',
    'Atme aus und dreh dich explosiv vom Band weg.',
    'Lass den hinteren Fuß mitdrehen.',
    'Atme ein und dreh dich langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Kraft kommt aus Hüfte und Rumpf, die Arme bleiben fast gestreckt.',
    'Nimm ein leichtes Band, damit die Drehung schnell bleibt.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
