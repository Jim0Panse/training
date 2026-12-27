import { uebung } from '../uebung.js';
import { curlKonzentration } from '../arme.js';

export default uebung(curlKonzentration(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Bank und eine Kurzhantel',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Beug den Arm, bis die Hantel vor der Schulter ist. Der Oberarm bleibt am Bein.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hantel langsam ab, bis der Arm fast gestreckt ist.'],
  },
  ausfuehrung: [
    'Setz dich auf die Bank und stell die Füße weit auseinander.',
    'Beug dich vor und leg den Oberarm kurz über dem Ellbogen innen auf den Oberschenkel.',
    'Stütz die andere Hand auf dem anderen Bein ab.',
    'Atme aus und beug den Arm.',
    'Atme ein und lass die Hantel langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Oberarm bleibt ruhig am Bein.',
    'Der Oberkörper bewegt sich nicht mit.',
    'Halt oben kurz und spann den Bizeps fest an.',
  ],
});
