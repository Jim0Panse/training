import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ griff: 'ober', negativ: true }), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], geraet: 'Klimmzugstange und Kasten',
  phasen: {
    ab: ['Langsam ablassen', 'Einatmen', 'Lass dich so langsam wie möglich ab, am besten 3 bis 5 Sekunden. Der Latissimus bremst dein Gewicht.'],
    hoch: ['Hochsteigen', 'Ausatmen', 'Stell die Füße auf den Kasten und drück dich mit den Beinen wieder nach oben.'],
  },
  ausfuehrung: [
    'Stell einen festen Kasten unter die Stange und greif sie etwas weiter als schulterbreit.',
    'Steig oder spring hoch, bis das Kinn über der Stange ist.',
    'Nimm die Füße vom Kasten und halte dich kurz oben.',
    'Atme ein und lass dich in 3 bis 5 Sekunden ab, bis die Arme fast gestreckt sind.',
    'Stell die Füße auf den Kasten und steig für die nächste Wiederholung wieder hoch.',
  ],
  achten: [
    'Brems den ganzen Weg gleichmäßig, auch das letzte Stück.',
    'Hör auf, sobald du dich nur noch fallen lässt.',
    'Der Kasten muss fest stehen.',
    'Mach wenige Wiederholungen: Das Bremsen gibt viel Muskelkater.',
  ],
});
