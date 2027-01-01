import { uebung } from '../uebung.js';
import { landmineDrehen } from '../landmine.js';

export default uebung(landmineDrehen(), {
  haupt: ['gesaess', 'schulter_vorne'], neben: ['quadrizeps', 'seitl_bauch', 'trizeps', 'trapez'], geraet: 'Langhantel in der Landmine',
  phasen: {
    zug: ['Anziehen', 'Einatmen', 'Streck die Beine schnell und zieh die Stange nah am Körper hoch.'],
    druck: ['Drehen und drücken', 'Ausatmen', 'Dreh dich auf den Fußballen zur Landmine und drück die Stange nach vorn oben.'],
    ab: ['Zurück', 'Einatmen', 'Nimm die Stange an die Brust, dreh dich zurück und lass sie vor den Oberschenkel sinken.'],
  },
  ausfuehrung: [
    'Stell dich seitlich zur Stange. Ihr Ende liegt vor dem Oberschenkel, der weiter von der Landmine weg ist.',
    'Fass das Ende mit beiden Händen und geh in die Knie, der Rücken bleibt gerade.',
    'Steh explosiv auf und zieh die Stange nah am Körper hoch.',
    'Dreh dich dabei zur Landmine und drück die Stange in einem Zug nach vorn oben.',
    'Atme ein und geh denselben Weg kontrolliert zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Beide Füße drehen mit, sonst verdreht sich das Knie.',
    'Die Drehung kommt aus der Hüfte, nicht aus dem unteren Rücken.',
    'Übe die Bewegung erst mit der leeren Stange.',
  ],
});
