import { uebung } from '../uebung.js';
import { quer } from '../dehnung.js';

export default uebung(quer(), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh den gestreckten Arm mit der anderen Hand zur Brust.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Schulter bleibt unten.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Arm langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Streck einen Arm auf Brusthöhe nach vorn.',
    'Fass ihn mit der anderen Hand knapp über dem Ellbogen.',
    'Zieh ihn vor dem Körper zur anderen Seite.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann den Arm.',
  ],
  achten: [
    'Zieh am Oberarm, nicht am Ellbogengelenk.',
    'Heb die Schulter nicht zum Ohr.',
    'Der Oberkörper dreht sich nicht mit.',
    'Du spürst es hinten in der Schulter, nicht vorn.',
  ],
});
