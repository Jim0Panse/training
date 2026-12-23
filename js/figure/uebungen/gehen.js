import { uebung } from '../uebung.js';
import { gehen } from '../laufen.js';

export default uebung(gehen(), {
  haupt: ['waden'], neben: ['quadrizeps', 'gesaess', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz zuerst die Ferse auf und roll über den ganzen Fuß ab.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich mit dem hinteren Fuß über den Ballen ab.'],
  },
  ausfuehrung: [
    'Geh aufrecht und schau nach vorn.',
    'Setz die Ferse auf und roll bis zu den Zehen ab.',
    'Lass die Arme locker gegengleich mitschwingen.',
    'Geh so zügig, dass du etwas schneller atmest.',
  ],
  achten: [
    'Die Schultern bleiben locker und tief.',
    'Mach eher schnellere Schritte als sehr große.',
    'Trag Schuhe, in denen du gut abrollen kannst.',
    'Auch kurze Wege zählen, am besten jeden Tag.',
  ],
});
