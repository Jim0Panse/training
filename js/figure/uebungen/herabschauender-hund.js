import { uebung } from '../uebung.js';
import { hund } from '../beindehnung.js';

export default uebung(hund(), {
  haupt: ['beinbeuger', 'waden'], neben: ['latissimus', 'schulter_vorne'], geraet: 'Matte',
  phasen: {
    hoch: ['Fersen senken', 'Ausatmen', 'Schieb das Gesäß nach oben und lass die Fersen sinken.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Schieb die Brust Richtung Oberschenkel und atme ruhig.'],
    ab: ['Lösen', 'Einatmen', 'Beug die Knie leicht und nimm den Zug heraus.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand und stell die Zehen auf.',
    'Heb die Knie und schieb das Gesäß nach hinten oben.',
    'Streck die Arme und lass die Fersen Richtung Boden sinken.',
    'Halt die Dehnung und atme ruhig weiter.',
  ],
  achten: [
    'Der Rücken bleibt lang, dafür dürfen die Knie gebeugt sein.',
    'Drück die ganze Hand in die Matte.',
    'Der Kopf hängt locker zwischen den Armen.',
    'Die Fersen müssen den Boden nicht berühren.',
  ],
});
