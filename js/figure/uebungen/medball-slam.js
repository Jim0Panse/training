import { uebung } from '../uebung.js';
import { slam } from '../wurf.js';

export default uebung(slam(), {
  haupt: ['latissimus', 'bauch_oben'], neben: ['trizeps', 'bauch_unten', 'gesaess'], geraet: 'Medizinball',
  phasen: {
    heben: ['Hochheben', 'Einatmen', 'Heb den Ball nah am Körper hoch und streck dich ganz.'],
    ab: ['Schmettern', 'Ausatmen', 'Zieh den Ball mit Bauch und Armen kräftig nach unten.'],
    fangen: ['Aufnehmen', 'Weiteratmen', 'Geh in die Knie und nimm den Ball wieder auf.'],
  },
  ausfuehrung: [
    'Stell dich etwas weiter als hüftbreit hin.',
    'Heb den Ball über den Kopf und geh auf die Zehenballen.',
    'Schmetter ihn explosiv vor deinen Füßen auf den Boden.',
    'Geh in die Knie, nimm den Ball auf und mach direkt weiter.',
  ],
  achten: [
    'Nimm einen Slam-Ball, der kaum zurückspringt.',
    'Halt das Gesicht nicht über den Ball, falls er hochspringt.',
    'Beug beim Aufnehmen Hüfte und Knie, nicht nur den Rücken.',
    'Wirf jedes Mal mit voller Kraft.',
  ],
});
