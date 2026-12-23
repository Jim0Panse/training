import { uebung } from '../uebung.js';
import { fusssohle } from '../beindehnung.js';

export default uebung(fusssohle(), {
  haupt: ['waden'], geraet: 'Matte',
  phasen: {
    hoch: ['Auf die Fersen setzen', 'Ausatmen', 'Setz das Gesäß langsam auf die Fersen.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung in den Fußsohlen.'],
    ab: ['Entlasten', 'Einatmen', 'Heb das Gesäß wieder an und entlaste die Zehen.'],
  },
  ausfuehrung: [
    'Knie dich auf eine Matte und stell die Zehen auf.',
    'Setz das Gesäß langsam Richtung Fersen.',
    'Richte den Oberkörper auf und leg die Hände auf die Oberschenkel.',
    'Halt die Dehnung, dann entlaste die Füße wieder.',
  ],
  achten: [
    'Alle Zehen zeigen nach vorn, auch die kleinen.',
    'Geh mit dem Gewicht nur so weit zurück, wie es auszuhalten ist.',
    'Stütz dich vorn mit den Händen ab, wenn es zu stark zieht.',
    'Bei Schmerzen in Zehen oder Knien lass die Übung aus.',
  ],
});
