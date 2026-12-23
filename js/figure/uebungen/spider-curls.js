import { uebung } from '../uebung.js';
import { curlSpider } from '../arme.js';

export default uebung(curlSpider(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Schrägbank und zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Beug die Arme, während die Oberarme senkrecht nach unten hängen.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell die Lehne schräg ein und leg dich mit Brust und Bauch darauf.',
    'Lass die Arme gerade nach unten hängen, die Handflächen zeigen nach vorn.',
    'Atme aus und beug die Arme so weit wie möglich.',
    'Halt oben kurz, dort ist die Übung am schwersten.',
    'Atme ein und lass die Hanteln langsam ab.',
  ],
  achten: [
    'Die Oberarme bleiben senkrecht und schwingen nicht.',
    'Die Brust bleibt auf dem Polster.',
    'Nimm weniger Gewicht als im Stehen.',
    'Halt den Nacken lang.',
  ],
});
