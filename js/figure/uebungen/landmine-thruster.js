import { uebung } from '../uebung.js';
import { landmineThruster } from '../landmine.js';

export default uebung(landmineThruster(), {
  haupt: ['quadrizeps', 'gesaess', 'schulter_vorne'], neben: ['trizeps', 'adduktoren'], geraet: 'Langhantel in der Landmine',
  phasen: {
    ab: ['Hocken', 'Einatmen', 'Geh in die Kniebeuge, die Stange bleibt vor der Brust.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Steh explosiv auf und drück die Stange mit dem Schwung nach vorn oben.'],
    zurueck: ['Zurück', 'Einatmen', 'Hol die Stange zur Brust und geh in die nächste Hocke.'],
  },
  ausfuehrung: [
    'Stell dich schulterbreit hin und halt das Ende der Stange mit beiden Händen vor der Brust.',
    'Atme ein und geh in die Kniebeuge.',
    'Atme aus, steh explosiv auf und drück die Stange dabei nach vorn oben.',
    'Hol sie mit dem Einatmen zurück vor die Brust.',
  ],
  achten: [
    'Der Schwung kommt aus den Beinen, nicht aus dem Rücken.',
    'Die Fersen bleiben in der Hocke am Boden.',
    'Lehn dich oben leicht in die Bewegung hinein.',
  ],
});
