import { uebung } from '../uebung.js';
import { druecken } from '../schulter.js';

export default uebung(druecken(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Vordere Schulter und Trizeps drücken die Stange über den Kopf, bis die Arme gestreckt sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam vor dem Gesicht bis zum Schlüsselbein ab.'],
  },
  ausfuehrung: [
    'Nimm die Stange etwas weiter als schulterbreit auf Höhe des Schlüsselbeins, am besten aus einem Ständer.',
    'Stell dich hüftbreit hin und spann Bauch und Gesäß an.',
    'Atme aus und drück die Stange dicht am Gesicht vorbei nach oben.',
    'Schieb den Kopf leicht nach vorn, sobald die Stange vorbei ist.',
    'Atme ein und lass sie langsam zum Schlüsselbein zurück.',
  ],
  achten: [
    'Geh nicht ins Hohlkreuz, die Rippen bleiben unten.',
    'Die Unterarme stehen unten senkrecht unter der Stange.',
    'Die Knie bleiben gestreckt, sonst wird es ein Push Press.',
    'Oben steht die Stange über der Mitte der Füße.',
  ],
});
