import { uebung } from '../uebung.js';
import { seitlich } from '../ausfall.js';

export default uebung(seitlich(), {
  haupt: ['adduktoren', 'quadrizeps'], neben: ['gesaess'], geraet: 'Eine Kurzhantel vor der Brust',
  phasen: {
    hoch: ['Zurückdrücken', 'Ausatmen', 'Drück dich vom gebeugten Bein ab und komm zurück in den Stand.'],
    ab: ['Schritt zur Seite', 'Einatmen', 'Mach einen weiten Schritt zur Seite und schieb die Hüfte nach hinten. Das andere Bein bleibt gestreckt.'],
  },
  ausfuehrung: [
    'Stell dich schmal hin und halt die Hantel senkrecht vor der Brust, die obere Scheibe liegt in beiden Händen.',
    'Atme ein und mach einen weiten Schritt zur Seite.',
    'Beug dieses Bein und schieb die Hüfte nach hinten, das andere bleibt gestreckt.',
    'Atme aus und drück dich zurück in den Stand.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Beide Füße bleiben ganz am Boden.',
    'Das Knie zeigt in Richtung der Zehen.',
    'Der Rücken bleibt gerade.',
    'Geh nur so tief, wie es an der Innenseite des Oberschenkels angenehm ist.',
  ],
});
