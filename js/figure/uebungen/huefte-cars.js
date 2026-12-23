import { uebung } from '../uebung.js';
import { hueftkreis } from '../boden.js';

export default uebung(hueftkreis(), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['adduktoren'], geraet: 'Wand',
  phasen: {
    hoch: ['Heben und öffnen', 'Einatmen', 'Heb das Knie vorn hoch und führ es nach außen.'],
    ab: ['Nach hinten', 'Ausatmen', 'Dreh das Bein nach hinten und führ es wieder nach unten.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein und halt dich an der Wand fest.',
    'Heb das andere Knie vorn so hoch wie möglich.',
    'Führ es nach außen, dann nach hinten und wieder nach unten.',
    'Mach denselben Weg zurück und wechsel dann das Bein.',
  ],
  achten: [
    'Nur die Hüfte bewegt sich, der Rumpf bleibt still.',
    'Das Standbein bleibt gestreckt und fest.',
    'Je langsamer, desto besser.',
    'Mach den Kreis nur so groß, wie es ohne Ausweichen geht.',
  ],
});
