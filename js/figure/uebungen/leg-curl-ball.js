import { uebung } from '../uebung.js';
import { beugerBall } from '../bruecke.js';

export default uebung(beugerBall(), {
  haupt: ['beinbeuger'], neben: ['gesaess'], geraet: 'Gymnastikball, Matte',
  phasen: {
    hoch: ['Heranziehen', 'Ausatmen', 'Der Beinbeuger zieht den Ball mit den Fersen zum Körper. Das Becken steigt mit.'],
    ab: ['Wegrollen', 'Einatmen', 'Roll den Ball langsam weg, bis die Beine fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und leg die Fersen auf den Ball.',
    'Heb das Becken, die Arme liegen neben dem Körper.',
    'Atme aus und zieh den Ball mit den Fersen heran.',
    'Atme ein und roll ihn langsam wieder weg.',
  ],
  achten: [
    'Das Becken bleibt die ganze Zeit oben.',
    'Der Ball rollt gerade, nicht zur Seite.',
    'Halt die Schultern und den Kopf locker am Boden.',
    'Bekommst du Krämpfe, mach eine Pause und dehn den Beinbeuger.',
  ],
});
