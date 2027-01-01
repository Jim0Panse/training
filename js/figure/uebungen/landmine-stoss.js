import { uebung } from '../uebung.js';
import { landmineStoss } from '../landmine.js';

export default uebung(landmineStoss(), {
  haupt: ['schulter_vorne'], neben: ['brust', 'trizeps', 'seitl_bauch', 'gesaess'], geraet: 'Langhantel in der Landmine',
  phasen: {
    aus: ['Ausholen', 'Einatmen', 'Dreh dich leicht zur arbeitenden Seite und geh etwas tiefer.'],
    hoch: ['Stoßen##Schlag', 'Ausatmen', 'Drück dich vom hinteren Fuß ab, dreh Hüfte und Schulter nach vorn und stoß die Stange weg.'],
    ab: ['Zurück', 'Einatmen', 'Nimm die Stange kontrolliert vor die Schulter zurück.'],
  },
  ausfuehrung: [
    'Stell dich in Schrittstellung hin, der Fuß der arbeitenden Seite steht hinten.',
    'Halt das Ende der Stange mit einer Hand vor der Schulter.',
    'Dreh dich leicht ein und geh etwas tiefer.',
    'Stoß die Stange explosiv nach vorn oben, wie bei einem Schlag. Die Kraft kommt aus dem hinteren Bein und der Hüfte.',
    'Lass die Stange nicht los und fang sie vor der Schulter weich ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Erst schiebt das Bein, dann dreht die Hüfte, zuletzt streckt sich der Arm.',
    'Die hintere Ferse hebt ab und dreht mit.',
    'Hör auf, sobald die Stöße langsamer werden.',
  ],
});
