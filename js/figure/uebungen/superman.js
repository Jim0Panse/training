import { uebung } from '../uebung.js';
import { superman } from '../ruecken.js';

export default uebung(superman(), {
  haupt: ['unterer_ruecken'], neben: ['gesaess', 'beinbeuger'], geraet: 'Matte, eigenes Gewicht',
  phasen: {
    hoch: ['Anheben', 'Ausatmen', 'Heb Arme, Brust und Beine gleichzeitig an. Unterer Rücken und Gesäß halten dich oben.'],
    ab: ['Ablegen', 'Einatmen', 'Senk Arme und Beine langsam wieder ab.'],
  },
  ausfuehrung: [
    'Leg dich auf den Bauch, Arme und Beine sind lang ausgestreckt.',
    'Der Blick geht zum Boden.',
    'Atme aus und heb Arme, Brust und Beine wenige Zentimeter an.',
    'Halt oben zwei bis drei Sekunden.',
    'Atme ein und leg dich langsam wieder ab.',
  ],
  achten: [
    'Mach dich lang, statt möglichst hoch zu kommen.',
    'Der Nacken bleibt lang, zieh den Kopf nicht in den Nacken.',
    'Spann das Gesäß an, das entlastet den unteren Rücken.',
    'Hör auf, wenn es im unteren Rücken sticht.',
  ],
});
