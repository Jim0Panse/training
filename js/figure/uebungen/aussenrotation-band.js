import { uebung } from '../uebung.js';
import { rotationBand } from '../bandkraft.js';

export default uebung(rotationBand(), {
  haupt: ['schulter_hinten'], geraet: 'Widerstandsband, auf Höhe des Ellbogens befestigt',
  phasen: {
    hoch: ['Nach außen drehen', 'Ausatmen', 'Dreh den Unterarm nach außen, der Ellbogen bleibt an der Seite.'],
    ab: ['Zurück', 'Einatmen', 'Dreh langsam zurück, bis die Hand vor dem Bauch ist.'],
  },
  ausfuehrung: [
    'Befestige das Band auf Höhe des Ellbogens, zum Beispiel an einer Türklinke.',
    'Stell dich seitlich daneben und nimm das Ende in die Hand, die weiter weg ist.',
    'Beug den Ellbogen im rechten Winkel und leg ihn an die Seite.',
    'Atme aus und dreh den Unterarm nach außen.',
    'Atme ein und dreh langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Nimm ein leichtes Band: Hier arbeiten kleine Muskeln.',
    'Klemm ein gerolltes Handtuch zwischen Ellbogen und Körper, dann bleibt der Arm an der Seite.',
    'Dreh nur den Arm, nicht den Oberkörper.',
    'Prüf das Band vorher auf Risse.',
  ],
});
