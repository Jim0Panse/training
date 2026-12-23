import { uebung } from '../uebung.js';
import { kreuzheben } from '../heben.js';

export default uebung(kreuzheben('trap'), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['beinbeuger', 'unterer_ruecken', 'trapez', 'unterarme'], geraet: 'Trap-Bar',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Drück die Füße in den Boden und streck Knie und Hüfte gleichzeitig.'],
    ab: ['Ablassen', 'Einatmen', 'Beug Hüfte und Knie und setz die Stange kontrolliert ab.'],
  },
  ausfuehrung: [
    'Stell dich in die Mitte der Trap-Bar, die Füße stehen hüftbreit.',
    'Geh in die Knie und greif beide Griffe in der Mitte.',
    'Spann Bauch und Rücken an, die Arme sind lang.',
    'Atme aus und steh auf, bis du aufrecht bist.',
    'Atme ein und lass die Stange wieder ab.',
  ],
  achten: [
    'Der Rücken bleibt gerade.',
    'Greif genau in der Mitte, sonst kippt die Stange.',
    'Die Knie kippen nicht nach innen.',
    'Reiß nicht am Gewicht, bau die Spannung langsam auf.',
  ],
});
