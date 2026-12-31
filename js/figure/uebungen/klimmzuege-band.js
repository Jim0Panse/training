import { uebung } from '../uebung.js';
import { klimmzugBand } from '../bandkraft.js';

export default uebung(klimmzugBand(), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], geraet: 'Klimmzugstange und Schlaufenband',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Zieh dich hoch, bis das Kinn über der Stange ist. Unten hilft das Band am meisten.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme lang sind.'],
  },
  ausfuehrung: [
    'Leg das Schlaufenband über die Stange und zieh es durch sich selbst fest.',
    'Greif die Stange etwas weiter als schulterbreit und stell einen Fuß in die Schlaufe.',
    'Lass die Arme lang werden, das andere Bein bleibt locker.',
    'Atme aus und zieh dich hoch, bis das Kinn über der Stange ist.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Je dicker das Band, desto mehr hilft es. Nimm mit der Zeit ein dünneres.',
    'Halt das Bein im Band gestreckt, statt mit ihm nachzudrücken.',
    'Steig mit einem Hocker ein und aus: Rutscht der Fuß ab, schnellt das Band hoch.',
    'Prüf das Band vorher auf Risse.',
  ],
});
