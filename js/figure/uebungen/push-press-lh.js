import { uebung } from '../uebung.js';
import { druecken } from '../schulter.js';

export default uebung(druecken({ schwung: true }), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps', 'quadrizeps'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Schwung und Drücken', 'Ausatmen', 'Geh kurz in die Knie, streck dich kräftig und drück die Stange mit dem Schwung über den Kopf.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange kontrolliert zurück und fang sie mit leicht gebeugten Knien ab.'],
  },
  ausfuehrung: [
    'Leg die Stange auf Höhe des Schlüsselbeins ab, etwas weiter als schulterbreit gegriffen.',
    'Spann den Bauch an und beug die Knie ein kleines Stück.',
    'Streck die Beine explosiv und drück die Stange sofort weiter nach oben.',
    'Streck die Arme ganz, die Stange steht über der Mitte der Füße.',
    'Lass sie langsam zurück und fang sie mit weichen Knien ab.',
  ],
  achten: [
    'Der Oberkörper bleibt beim Beugen aufrecht.',
    'Die Beine geben den Anstoß, die Arme beenden den Weg.',
    'Beug die Knie nur kurz und wenig, es ist keine Kniebeuge.',
    'Geh oben nicht ins Hohlkreuz.',
  ],
});
