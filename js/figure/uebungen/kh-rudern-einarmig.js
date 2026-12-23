import { uebung } from '../uebung.js';
import { einarmig } from '../rudern.js';

export default uebung(einarmig(), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Kurzhantel und flache Bank',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh den Ellbogen nach hinten zur Hüfte. Der Latissimus macht die Arbeit.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hantel langsam ab, bis der Arm lang ist und du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Stütz ein Knie und die Hand derselben Seite auf die Bank, der andere Fuß steht am Boden.',
    'Nimm die Kurzhantel in die freie Hand, der Arm hängt gestreckt.',
    'Atme aus und zieh den Ellbogen dicht am Körper zur Hüfte.',
    'Atme ein und lass die Hantel langsam ab.',
    'Mach alle Wiederholungen, dann wechsle die Seite.',
  ],
  achten: [
    'Der Rücken bleibt gerade und fast waagerecht.',
    'Dreh den Oberkörper nicht auf, um höher zu kommen.',
    'Zieh Richtung Hüfte, nicht senkrecht zur Schulter.',
    'Beginne mit der schwächeren Seite.',
  ],
});
