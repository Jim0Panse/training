import { uebung } from '../uebung.js';
import { hocke } from '../boden.js';

export default uebung(hocke(), {
  haupt: ['adduktoren', 'gesaess'], neben: ['waden', 'unterer_ruecken'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Sink tief in die Hocke und drück die Knie mit den Ellbogen nach außen.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Fersen bleiben am Boden.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Druck nach und komm etwas höher.'],
  },
  ausfuehrung: [
    'Stell dich etwas breiter als die Hüfte hin, die Fußspitzen zeigen leicht nach außen.',
    'Sink so tief in die Hocke, wie es geht.',
    'Leg die Hände aneinander und die Ellbogen innen an die Knie.',
    'Richte die Brust auf und halt die Position 30 bis 60 Sekunden.',
  ],
  achten: [
    'Die Fersen bleiben am Boden. Leg sonst etwas Flaches darunter.',
    'Die Knie zeigen in Richtung der Fußspitzen.',
    'Mach den Rücken so lang wie möglich.',
    'Halt dich am Anfang an einem Türrahmen fest.',
  ],
});
