import { uebung } from '../uebung.js';
import { brustgestuetzt } from '../rudern.js';

export default uebung(brustgestuetzt(), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps'], geraet: 'Schrägbank und zwei Kurzhanteln',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Ellbogen nach hinten und die Schulterblätter zusammen. Die Brust bleibt auf dem Polster.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam ab, bis die Arme lang sind.'],
  },
  ausfuehrung: [
    'Stell die Lehne schräg ein und leg dich mit Brust und Bauch darauf.',
    'Stell die Füße seitlich fest auf den Boden.',
    'Lass die Kurzhanteln an gestreckten Armen hängen, die Handflächen zeigen zueinander.',
    'Atme aus und zieh die Hanteln neben den Körper.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Die Brust hebt nicht vom Polster ab.',
    'Halt den Nacken lang, der Blick geht schräg nach unten.',
    'Zieh oben die Schulterblätter kurz zusammen.',
    'Der Rücken ist hier entlastet: gut, wenn der untere Rücken müde ist.',
  ],
});
