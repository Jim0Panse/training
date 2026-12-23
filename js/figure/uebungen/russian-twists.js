import { uebung } from '../uebung.js';
import { russisch } from '../rumpf.js';

export default uebung(russisch(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Zur Seite drehen', 'Ausatmen', 'Die seitlichen Bauchmuskeln drehen den Brustkorb zur Seite.'],
    ab: ['Zur Mitte', 'Einatmen', 'Dreh dich langsam zurück zur Mitte, dann zur anderen Seite.'],
  },
  ausfuehrung: [
    'Setz dich hin, beug die Knie und stell die Fersen auf.',
    'Lehn den Oberkörper zurück, bis der Bauch arbeitet.',
    'Halt die Hände vor der Brust zusammen.',
    'Atme aus und dreh den Brustkorb zu einer Seite.',
    'Atme ein, komm zur Mitte und wechsel die Seite.',
  ],
  achten: [
    'Dreh den ganzen Brustkorb, nicht nur die Arme.',
    'Der Rücken bleibt lang und sackt nicht zusammen.',
    'Die Knie bleiben ruhig.',
    'Zu leicht? Halt ein Gewicht in den Händen.',
  ],
});
