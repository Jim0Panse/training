import { uebung } from '../uebung.js';
import { rolle } from '../boden.js';

export default uebung(rolle(), {
  haupt: ['trapez'], neben: ['brust', 'latissimus'], geraet: 'Faszienrolle und Matte',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Lass den oberen Rücken langsam über die Rolle sinken.'],
    ab: ['Zurück', 'Einatmen', 'Roll die Brust wieder leicht ein.'],
  },
  ausfuehrung: [
    'Leg die Rolle quer unter den oberen Rücken, etwa auf Höhe der Schulterblätter.',
    'Stütz den Kopf mit den Händen und stell die Füße auf.',
    'Lass den oberen Rücken nach hinten über die Rolle sinken.',
    'Komm zurück und schieb die Rolle nach ein paar Wiederholungen etwas höher oder tiefer.',
  ],
  achten: [
    'Das Gesäß bleibt am Boden.',
    'Die Bewegung kommt aus dem oberen Rücken, nicht aus dem unteren.',
    'Halt den Kopf nur, zieh nicht daran.',
    'Leg die Rolle nicht unter den unteren Rücken oder den Nacken.',
  ],
});
