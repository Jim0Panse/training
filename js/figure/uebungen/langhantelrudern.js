import { uebung } from '../uebung.js';
import { vorgebeugt } from '../rudern.js';

export default uebung(vorgebeugt('ober'), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps', 'unterer_ruecken'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange zum Bauch. Latissimus und oberer Rücken holen die Ellbogen nach hinten.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme gestreckt sind. Der Rücken bleibt gerade.'],
  },
  ausfuehrung: [
    'Greif die Stange von oben, etwas weiter als schulterbreit.',
    'Beug die Knie leicht und schieb die Hüfte nach hinten, bis der Oberkörper schräg nach vorn geneigt ist.',
    'Lass die Stange an gestreckten Armen vor den Schienbeinen hängen.',
    'Atme aus und zieh sie zum Bauch, die Ellbogen gehen nach hinten.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Der Rücken bleibt vom Becken bis zum Nacken gerade.',
    'Der Oberkörper bleibt in derselben Neigung, er wippt nicht mit.',
    'Zieh oben die Schulterblätter zusammen.',
    'Spann den Bauch an, bevor du ziehst.',
  ],
});
