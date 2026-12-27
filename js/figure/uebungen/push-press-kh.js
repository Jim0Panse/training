import { uebung } from '../uebung.js';
import { schwungKH } from '../schulter.js';

export default uebung(schwungKH(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps', 'quadrizeps'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Schwung und Drücken', 'Ausatmen', 'Geh kurz in die Knie, streck dich kräftig und drück die Hanteln mit dem Schwung über den Kopf.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hanteln kontrolliert zurück auf Schulterhöhe.'],
  },
  ausfuehrung: [
    'Halt die Kurzhanteln neben den Schultern, die Handflächen zeigen zueinander.',
    'Spann den Bauch an und beug die Knie ein kleines Stück.',
    'Streck die Beine explosiv und drück die Hanteln sofort weiter nach oben.',
    'Streck die Arme ganz, die Hanteln stehen über den Schultern.',
    'Lass sie langsam zurück und fang sie mit weichen Knien ab.',
  ],
  achten: [
    'Die Beine geben den Anstoß, die Arme beenden den Weg.',
    'Der Oberkörper bleibt beim Beugen aufrecht.',
    'Beug die Knie nur kurz und wenig, es ist keine Kniebeuge.',
    'Geh oben nicht ins Hohlkreuz.',
  ],
});
