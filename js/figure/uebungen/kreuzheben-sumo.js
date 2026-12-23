import { uebung } from '../uebung.js';
import { kreuzheben } from '../heben.js';

export default uebung(kreuzheben('sumo'), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['adduktoren', 'beinbeuger', 'unterer_ruecken', 'trapez', 'unterarme'], geraet: 'Langhantel vom Boden, breiter Stand',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Drück die Knie nach außen und streck Beine und Hüfte.'],
    ab: ['Ablassen', 'Einatmen', 'Setz die Hüfte zwischen die Beine und lass die Stange langsam ab.'],
  },
  ausfuehrung: [
    'Stell dich sehr breit hin, die Zehen zeigen nach außen.',
    'Greif die Stange schulterbreit zwischen den Beinen.',
    'Senk die Hüfte, die Brust zeigt nach vorn.',
    'Atme aus und drück dich hoch, bis du aufrecht stehst.',
    'Atme ein und lass die Stange auf dem gleichen Weg ab.',
  ],
  achten: [
    'Die Knie zeigen in Richtung der Zehen.',
    'Der Rücken bleibt gerade.',
    'Die Stange bleibt dicht an den Beinen.',
    'Pass auf, dass die Zehen nicht unter den Scheiben stehen.',
  ],
});
