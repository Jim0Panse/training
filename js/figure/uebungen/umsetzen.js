import { uebung } from '../uebung.js';
import { umsetzen } from '../gewichtheben.js';

export default uebung(umsetzen(), {
  haupt: ['quadrizeps', 'gesaess', 'trapez'], neben: ['beinbeuger', 'unterer_ruecken', 'unterarme'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Anziehen', 'Luft halten', 'Zieh die Stange nah am Körper hoch und streck dann Hüfte, Knie und Fersen schnell.'],
    fang: ['Umsetzen', 'Luft halten', 'Tauch unter die Stange und fang sie auf den Schultern.'],
    stand: ['Aufstehen', 'Ausatmen', 'Drück dich in den Stand, die Ellbogen bleiben vorn.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange kontrolliert über die Hüfte zum Boden.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit an die Stange und greif sie etwas breiter als die Schultern.',
    'Hol Luft, spann den Rumpf an und zieh die Stange bis über die Knie.',
    'Streck Hüfte, Knie und Fersen explosiv und zieh die Schultern hoch.',
    'Dreh die Ellbogen unter der Stange nach vorn und fang sie auf den Schultern.',
    'Steh auf und lass die Stange dann kontrolliert ab.',
  ],
  achten: [
    'Die Stange bleibt immer nah am Körper.',
    'Zieh erst mit den Beinen, die Arme kommen spät dazu.',
    'Der Rücken bleibt gerade.',
    'Übe zuerst mit der leeren Stange, am besten mit Trainer.',
  ],
});
