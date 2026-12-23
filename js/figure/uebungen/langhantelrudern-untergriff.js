import { uebung } from '../uebung.js';
import { vorgebeugt } from '../rudern.js';

export default uebung(vorgebeugt('unter'), {
  haupt: ['latissimus', 'trapez'], neben: ['bizeps', 'schulter_hinten', 'unterer_ruecken'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange zum unteren Bauch. Die Ellbogen bleiben eng, der Bizeps hilft stärker mit.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange schulterbreit von unten, die Handflächen zeigen nach vorn.',
    'Schieb die Hüfte nach hinten, bis der Oberkörper schräg nach vorn geneigt ist.',
    'Lass die Stange an gestreckten Armen hängen.',
    'Atme aus und zieh sie eng am Körper zum unteren Bauch.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Führ die Ellbogen dicht an den Rippen vorbei.',
    'Halt die Handgelenke gerade.',
    'Der Rücken bleibt gerade und die Neigung gleich.',
    'Reiß nicht am Gewicht, das belastet die Bizepssehne.',
  ],
});
