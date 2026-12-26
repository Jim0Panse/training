import { uebung } from '../uebung.js';
import { kabeldrehung } from '../rumpf.js';

export default uebung(kabeldrehung(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Kabelzug mit Einhandgriff, auf Brusthöhe',
  phasen: {
    hoch: ['Wegdrehen', 'Ausatmen', 'Dreh den Rumpf vom Turm weg, die Arme bleiben auf Brusthöhe lang.'],
    ab: ['Zurückdrehen', 'Einatmen', 'Lass dich langsam wieder zum Turm drehen und brems das Gewicht.'],
  },
  ausfuehrung: [
    'Stell die Rolle auf Brusthöhe und dich seitlich zum Turm.',
    'Nimm den Griff mit beiden Händen und streck die Arme vor der Brust.',
    'Atme aus und dreh den Oberkörper vom Turm weg.',
    'Atme ein und dreh dich langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Die Kraft kommt aus dem Rumpf, die Arme halten nur.',
    'Die Hände bleiben vor der Brustmitte.',
    'Das Becken dreht nur wenig mit, der Rücken bleibt lang.',
    'Halt den Bauch die ganze Zeit fest.',
  ],
});
