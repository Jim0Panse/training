import { uebung } from '../uebung.js';
import { bergsprints } from '../laufen.js';

export default uebung(bergsprints(), {
  haupt: ['gesaess', 'waden'], neben: ['beinbeuger', 'quadrizeps'], geraet: 'Kurzer, steiler Weg',
  phasen: {
    ab: ['Knie nach vorn', 'Einatmen', 'Zieh das Knie hoch und nach vorn. Atme kräftig über mehrere Schritte ein.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich über den Fußballen den Berg hinauf und streck die Hüfte.'],
  },
  ausfuehrung: [
    'Such dir einen gleichmäßigen Anstieg und lauf dich gut ein.',
    'Sprinte 8 bis 20 Sekunden bergauf.',
    'Geh langsam zurück und erhol dich vollständig.',
    'Fang mit vier Sprints an und steigere dich auf acht bis zehn.',
  ],
  achten: [
    'Lehn dich aus dem ganzen Körper nach vorn, nicht aus der Hüfte.',
    'Setz mit dem Ballen auf und mach kurze, schnelle Schritte.',
    'Die Arme schwingen kräftig mit.',
    'Lauf nicht auf nassem oder rutschigem Boden.',
  ],
});
