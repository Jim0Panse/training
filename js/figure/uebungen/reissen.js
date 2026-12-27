import { uebung } from '../uebung.js';
import { reissen } from '../gewichtheben.js';

export default uebung(reissen(), {
  haupt: ['quadrizeps', 'gesaess', 'trapez'], neben: ['schulter_vorne', 'schulter_seite', 'beinbeuger', 'unterer_ruecken', 'unterarme'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Anziehen', 'Luft halten', 'Zieh die Stange nah am Körper hoch und streck Hüfte, Knie und Fersen schnell.'],
    fang: ['Abfangen', 'Luft halten', 'Tauch unter die Stange und fang sie mit gestreckten Armen über Kopf.'],
    stand: ['Aufstehen', 'Ausatmen', 'Steh auf, die Stange bleibt über dem Hinterkopf.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange nah am Körper zur Hüfte und dann zum Boden.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit an die Stange und greif sie sehr breit.',
    'Hol Luft, spann den Rumpf an und zieh die Stange bis über die Knie.',
    'Streck den ganzen Körper explosiv, sobald die Stange an der Hüfte ist.',
    'Zieh dich unter die Stange und fang sie mit gestreckten Armen.',
    'Steh auf und lass die Stange dann ab.',
  ],
  achten: [
    'Die Stange läuft nah am Körper nach oben.',
    'Zieh nicht zu früh mit den Armen.',
    'Der Rücken bleibt gerade und fest.',
    'Fang mit einem Stab oder der leeren Stange an, am besten mit Trainer.',
  ],
});
