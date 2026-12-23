import { uebung } from '../uebung.js';
import { kind } from '../boden.js';

export default uebung(kind(), {
  haupt: ['latissimus', 'unterer_ruecken'], neben: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb das Gesäß zu den Fersen und lass die Brust sinken.'],
    halten: ['Halten', 'Weiteratmen', 'Atme tief in den Rücken. Die Arme bleiben lang.'],
    ab: ['Lösen', 'Einatmen', 'Komm langsam wieder in den Vierfüßlerstand.'],
  },
  ausfuehrung: [
    'Knie dich hin, die Knie sind etwas breiter als die Hüfte.',
    'Schieb das Gesäß nach hinten zu den Fersen.',
    'Leg die Stirn ab und streck die Arme nach vorn.',
    'Bleib 30 bis 60 Sekunden und atme ruhig.',
  ],
  achten: [
    'Leg ein Kissen unter das Gesäß, wenn die Knie ziehen.',
    'Mach die Hände lang, dann spürst du es seitlich im Rücken.',
    'Die Schultern bleiben locker.',
    'Lass den Bauch zwischen die Oberschenkel sinken.',
  ],
});
