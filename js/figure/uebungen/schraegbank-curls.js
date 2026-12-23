import { uebung } from '../uebung.js';
import { curlSchraegbank } from '../arme.js';

export default uebung(curlSchraegbank(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Schrägbank und zwei Kurzhanteln',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Beug die Arme, während die Oberarme senkrecht hängen bleiben.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln langsam ganz ab. Der Bizeps wird dabei stark gedehnt.'],
  },
  ausfuehrung: [
    'Stell die Lehne schräg ein und leg dich mit dem ganzen Rücken daran.',
    'Lass die Arme gerade nach unten hängen, die Handflächen zeigen nach vorn.',
    'Atme aus und beug die Arme, bis die Hanteln vor den Schultern sind.',
    'Atme ein und lass sie langsam ganz ab.',
  ],
  achten: [
    'Die Oberarme bleiben hinter dem Körper und bewegen sich nicht nach vorn.',
    'Kopf und Schultern bleiben an der Lehne.',
    'Nimm weniger Gewicht als im Stehen.',
    'Ein steilerer Winkel ist leichter für die Schultern.',
  ],
});
