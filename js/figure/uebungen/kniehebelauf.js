import { uebung } from '../uebung.js';
import { kniehebelauf } from '../laufen.js';

export default uebung(kniehebelauf(), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess', 'bauch_unten'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Weich aufsetzen', 'Einatmen', 'Setz auf dem Fußballen auf. Atme über mehrere Schritte ein.'],
    hoch: ['Knie hoch', 'Ausatmen', 'Zieh das Knie bis auf Höhe der Hüfte und schwing mit den Armen mit.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht und hüftbreit hin.',
    'Lauf auf der Stelle und zieh die Knie bis auf Höhe der Hüfte.',
    'Setz nur mit dem Fußballen auf und drück dich gleich wieder ab.',
    'Schwing die Arme gegengleich mit.',
  ],
  achten: [
    'Lehn dich nicht nach hinten.',
    'Der Bauch bleibt fest.',
    'Kurze, schnelle Bodenkontakte sind besser als hohe Sprünge.',
    'Heb die Knie lieber etwas weniger, wenn die Haltung leidet.',
  ],
});
