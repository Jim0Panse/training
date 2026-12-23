import { uebung } from '../uebung.js';
import { shrugs } from '../ruecken.js';

export default uebung(shrugs('kh'), {
  haupt: ['trapez'], neben: ['unterarme'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Zieh die Schultern gerade nach oben Richtung Ohren. Der obere Rücken hebt das Gewicht.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Schultern langsam ganz nach unten sinken.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen seitlich am Körper.',
    'Streck die Arme und lass die Schultern sinken.',
    'Atme aus und zieh die Schultern so hoch wie möglich.',
    'Halt oben ein bis zwei Sekunden.',
    'Atme ein und lass die Schultern langsam wieder ab.',
  ],
  achten: [
    'Heb gerade nach oben, kreise die Schultern nicht.',
    'Die Arme bleiben gestreckt, sie sind nur Haken.',
    'Der Kopf bleibt gerade, das Kinn schiebt nicht vor.',
    'Lieber weniger Gewicht und dafür ganz nach oben.',
  ],
});
