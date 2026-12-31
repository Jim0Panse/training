import { uebung } from '../uebung.js';
import { kbKopfueber } from '../kettlebell.js';

export default uebung(kbKopfueber(), {
  haupt: ['unterarme'], geraet: 'Kettlebell, auf Zeit',
  phasen: {
    ab: ['Halten und einatmen', 'Einatmen', 'Drück den Griff fest zusammen und atme ruhig ein. Die Kugel bleibt genau über der Hand.'],
    hoch: ['Halten und ausatmen', 'Ausatmen', 'Atme langsam aus und lass den Griff nicht locker.'],
  },
  ausfuehrung: [
    'Heb die Kettlebell mit beiden Händen vor die Schulter und dreh sie um, die Kugel zeigt nach oben.',
    'Greif den Griff mit einer Hand fest in der Mitte.',
    'Der Unterarm steht senkrecht, das Handgelenk ist gerade.',
    'Halt sie ruhig, solange der Griff sicher ist.',
    'Nimm die zweite Hand dazu, bevor du sie absetzt.',
    'Beginne mit der schwächeren Seite und halt auf der anderen gleich lang.',
  ],
  achten: [
    'Beginne sehr leicht, die Kugel kippt schnell.',
    'Halt Abstand zum Kopf und halt die freie Hand bereit.',
    'Kippt sie, lass sie nach außen fallen und geh einen Schritt weg.',
  ],
});
