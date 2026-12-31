import { uebung } from '../uebung.js';
import { seitschritte } from '../bandkraft.js';

export default uebung(seitschritte(), {
  haupt: ['gesaess'], neben: ['quadrizeps'], geraet: 'Schlaufenband um die Knöchel',
  phasen: {
    hoch: ['Schritt zur Seite', 'Ausatmen', 'Drück das vordere Bein gegen das Band zur Seite.'],
    ab: ['Nachsetzen', 'Einatmen', 'Setz den anderen Fuß langsam nach, das Band bleibt gespannt.'],
  },
  ausfuehrung: [
    'Leg das Schlaufenband um die Knöchel und stell die Füße hüftbreit.',
    'Geh in eine halbe Hocke, der Rücken bleibt gerade.',
    'Mach einen Schritt zur Seite und setz den anderen Fuß langsam nach.',
    'Geh alle Schritte in eine Richtung, danach gleich viele zurück.',
  ],
  achten: [
    'Bleib tief: In der halben Hocke arbeitet das Gesäß mehr.',
    'Die Füße kommen nie ganz zusammen, sonst verliert das Band die Spannung.',
    'Halt Becken und Oberkörper ruhig, statt zur Seite zu schaukeln.',
    'Zu schwer? Leg das Band über die Knie statt um die Knöchel.',
  ],
});
