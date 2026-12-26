import { uebung } from '../uebung.js';
import { bulgarischSprung } from '../sprung.js';

export default uebung(bulgarischSprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'waden'], geraet: 'Zwei Kurzhanteln, Bank hinter dir',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Senk dich ab, bis der vordere Oberschenkel fast waagerecht ist.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich über den vorderen Fuß so schnell wie möglich nach oben ab.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich auf dem vorderen Fuß und fang dich mit Hüfte und Knie ab.'],
  },
  ausfuehrung: [
    'Stell dich einen großen Schritt vor die Bank und leg den Spann des hinteren Fußes darauf.',
    'Halt zwei leichte Kurzhanteln neben dem Körper.',
    'Senk dich ab und spring mit dem vorderen Bein explosiv nach oben.',
    'Lande weich, finde dein Gleichgewicht und geh in die nächste Wiederholung.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Nimm nicht zu viel Gewicht, der Sprung muss schnell bleiben.',
    'Der hintere Fuß bleibt auf der Bank und hilft nur beim Gleichgewicht.',
    'Das vordere Knie bleibt über dem Fuß und fällt nicht nach innen.',
    'Die Arme bleiben lang, die Hanteln schwingen nicht mit.',
  ],
});
