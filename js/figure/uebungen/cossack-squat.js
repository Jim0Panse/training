import { uebung } from '../uebung.js';
import { kosak } from '../beindehnung.js';

export default uebung(kosak(), {
  haupt: ['adduktoren', 'quadrizeps'], neben: ['gesaess', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Zur Seite wechseln', 'Ausatmen', 'Drück dich hoch zur Mitte und geh zur anderen Seite.'],
    ab: ['Tief sitzen', 'Einatmen', 'Setz dich tief auf ein Bein, das andere bleibt gestreckt.'],
  },
  ausfuehrung: [
    'Stell dich sehr breit hin, die Fußspitzen zeigen leicht nach außen.',
    'Verlagere das Gewicht auf ein Bein und geh so tief wie möglich.',
    'Das andere Bein bleibt gestreckt, seine Zehen zeigen nach oben.',
    'Drück dich zurück in die Mitte und wechsle die Seite.',
  ],
  achten: [
    'Die Ferse des gebeugten Beins bleibt am Boden.',
    'Das Knie zeigt in Richtung der Fußspitze.',
    'Die Brust bleibt oben, der Rücken lang.',
    'Geh nur so tief, wie es ohne Schmerzen im Knie geht.',
  ],
});
