import { uebung } from '../uebung.js';
import { kbRudern } from '../kettlebell.js';

export default uebung(kbRudern(), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh den Ellbogen dicht am Körper nach hinten, bis die Hand neben der Hüfte ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Kettlebell langsam ab, bis der Arm gestreckt ist.'],
  },
  ausfuehrung: [
    'Stell dich in einen Ausfallschritt, die Kettlebell ist auf der Seite des hinteren Beins.',
    'Beug dich mit geradem Rücken vor und stütz die freie Hand auf den vorderen Oberschenkel.',
    'Lass die Kettlebell mit gestrecktem Arm unter der Schulter hängen.',
    'Atme aus und zieh sie zur Hüfte.',
    'Atme ein und lass sie langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Zieh zur Hüfte, nicht zur Schulter.',
    'Dreh den Oberkörper nicht mit auf.',
    'Der Rücken bleibt gerade.',
  ],
});
