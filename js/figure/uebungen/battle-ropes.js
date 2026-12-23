import { uebung } from '../uebung.js';
import { battleRopes } from '../seilsprung.js';

export default uebung(battleRopes(), {
  haupt: ['schulter_vorne', 'schulter_seite'], neben: ['unterarme', 'bauch_oben', 'seitl_bauch', 'unterer_ruecken', 'latissimus'], geraet: 'Zwei Schwungseile',
  phasen: {
    ab: ['Wellen schlagen', 'Einatmen', 'Schwing die Arme schnell im Wechsel. Atme über mehrere Wellen ein.'],
    hoch: ['Tempo halten', 'Ausatmen', 'Halt die Wellen gleich hoch, bis sie am Ende des Seils ankommen.'],
  },
  ausfuehrung: [
    'Nimm je ein Seilende in die Hand und stell dich schulterbreit hin.',
    'Beug Knie und Hüfte leicht und spann den Bauch an.',
    'Schwing die Arme schnell abwechselnd auf und ab.',
    'Arbeite 20 bis 30 Sekunden und mach dann Pause.',
  ],
  achten: [
    'Der Rücken bleibt gerade, die Schultern sind tief.',
    'Die Bewegung kommt aus Schultern und Rumpf, nicht nur aus den Händen.',
    'Steh nah genug, dass das Seil etwas durchhängt.',
    'Atme weiter und halt nicht die Luft an.',
  ],
});
