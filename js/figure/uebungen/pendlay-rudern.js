import { uebung } from '../uebung.js';
import { vorgebeugt } from '../rudern.js';

export default uebung(vorgebeugt('pendlay'), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps', 'unterer_ruecken'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange kräftig vom Boden zur unteren Brust. Der Oberkörper bleibt fast waagerecht.'],
    ab: ['Ablassen', 'Einatmen', 'Leg die Stange kontrolliert auf den Boden zurück und bau die Spannung neu auf.'],
  },
  ausfuehrung: [
    'Stell dich mit den Füßen unter die Stange, sie liegt über der Mitte der Füße.',
    'Beug dich vor, bis der Oberkörper fast waagerecht ist, und greif etwas weiter als schulterbreit.',
    'Mach den Rücken gerade und spann den Bauch an.',
    'Atme aus und zieh die Stange kräftig zur unteren Brust.',
    'Leg sie nach jeder Wiederholung ganz am Boden ab und atme neu ein.',
  ],
  achten: [
    'Der Oberkörper richtet sich beim Ziehen nicht auf.',
    'Jede Wiederholung beginnt aus der Ruhe, ohne Abprallen.',
    'Der Rücken bleibt gerade, auch beim Ablegen.',
    'Nimm weniger Gewicht als beim normalen Langhantelrudern.',
  ],
});
