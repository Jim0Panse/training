import { uebung } from '../uebung.js';
import { pressdownEinarmig } from '../trizeps.js';

export default uebung(pressdownEinarmig(), {
  haupt: ['trizeps'], geraet: 'Kabelzug mit Einhandgriff, Rolle oben',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt den Ellbogen und drückt den Griff nach unten.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass den Griff langsam hoch, bis der Unterarm knapp über der Waagerechten ist.'],
  },
  ausfuehrung: [
    'Stell die Rolle nach oben und häng den Einhandgriff ein.',
    'Stell dich davor, der Ellbogen liegt an der Seite, der freie Arm hängt locker.',
    'Atme aus und drück den Griff nach unten, bis der Arm gestreckt ist.',
    'Atme ein und lass ihn langsam wieder hoch.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Oberarm bleibt ruhig, nur der Unterarm bewegt sich.',
    'Dreh den Oberkörper nicht mit.',
    'Halt das Handgelenk gerade.',
  ],
});
