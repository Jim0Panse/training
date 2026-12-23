import { uebung } from '../uebung.js';
import { stuetz } from '../stuetz.js';

export default uebung(stuetz({}), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne', 'bauch_oben', 'bauch_unten'], geraet: 'Ohne Gerät, auf der Matte',
  phasen: {
    ab: ['Absenken', 'Einatmen', 'Senk den ganzen Körper wie ein Brett ab, bis die Brust knapp über dem Boden ist.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Brust, Trizeps und vordere Schulter drücken dich hoch. Der Bauch hält den Körper gerade.'],
  },
  ausfuehrung: [
    'Stell die Hände etwas weiter als schulterbreit auf, unter den Schultern.',
    'Streck die Beine nach hinten. Kopf, Rücken und Beine bilden eine Linie.',
    'Spann Bauch und Gesäß an.',
    'Atme ein und senk dich ab, bis die Brust knapp über dem Boden ist.',
    'Atme aus und drück dich wieder hoch, bis die Arme fast gestreckt sind.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch und steht nicht nach oben.',
    'Die Ellbogen zeigen schräg nach hinten, nicht gerade zur Seite.',
    'Der Blick geht zum Boden, der Nacken bleibt lang.',
    'Geh lieber auf die Knie, als mit durchhängendem Rücken weiterzumachen.',
  ],
});
