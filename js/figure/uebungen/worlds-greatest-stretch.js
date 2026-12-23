import { uebung } from '../uebung.js';
import { groesste } from '../boden.js';

export default uebung(groesste(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger', 'brust', 'seitl_bauch'], geraet: 'Matte',
  phasen: {
    hoch: ['Aufdrehen', 'Einatmen', 'Dreh die Brust auf und streck den Arm nach oben.'],
    halten: ['Halten', 'Weiteratmen', 'Schau zur Hand. Das hintere Bein bleibt lang.'],
    ab: ['Ellbogen senken', 'Ausatmen', 'Führ den Arm zurück und lass den Ellbogen neben den Fuß sinken.'],
  },
  ausfuehrung: [
    'Mach einen großen Ausfallschritt und stütz die Hand der anderen Seite auf.',
    'Lass den Ellbogen innen neben den vorderen Fuß sinken.',
    'Dreh die Brust auf und streck den Arm zur Decke.',
    'Komm zurück und wechsel nach ein paar Wiederholungen die Seite.',
  ],
  achten: [
    'Das hintere Knie bleibt möglichst gestreckt.',
    'Dreh aus der Brust, nicht nur mit dem Arm.',
    'Das vordere Knie bleibt über dem Fuß.',
    'Setz das hintere Knie ab, wenn es zu schwer ist.',
  ],
});
