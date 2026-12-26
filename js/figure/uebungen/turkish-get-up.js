import { uebung } from '../uebung.js';
import { aufstehen } from '../tragen.js';

export default uebung(aufstehen(), {
  haupt: ['schulter_vorne', 'seitl_bauch'], neben: ['bauch_oben', 'bauch_unten', 'gesaess', 'quadrizeps', 'trizeps'], geraet: 'Kettlebell und Matte',
  phasen: {
    hoch: ['Auf den Ellbogen', 'Ausatmen', 'Drück dich über das aufgestellte Bein auf den freien Ellbogen.'],
    hand: ['Auf die Hand', 'Einatmen', 'Streck den freien Arm und setz dich auf.'],
    becken: ['Hüfte heben', 'Ausatmen', 'Heb die Hüfte, bis unter dir Platz für das Bein ist.'],
    knie: ['In den Kniestand', 'Weiteratmen', 'Zieh das gestreckte Bein unter dir durch und richte dich auf.'],
    stand: ['Aufstehen', 'Ausatmen', 'Drück dich aus dem vorderen Bein in den Stand.'],
    ab: ['Zurück zum Boden', 'Weiteratmen', 'Geh alle Schritte langsam in umgekehrter Reihenfolge.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und halt die Kettlebell mit gestrecktem Arm über der Schulter.',
    'Stell das Bein auf der Seite des Gewichts auf.',
    'Drück dich erst auf den Ellbogen, dann auf die Hand.',
    'Heb die Hüfte und zieh das andere Bein nach hinten in den Kniestand.',
    'Steh auf und geh dann denselben Weg zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Schau zur Kettlebell, bis du im Kniestand bist.',
    'Der Arm mit dem Gewicht bleibt immer senkrecht.',
    'Mach nach jedem Schritt eine kurze Pause.',
    'Übe erst ohne Gewicht, zum Beispiel mit einem Schuh auf der Faust.',
  ],
});
