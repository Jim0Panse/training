import { uebung } from '../uebung.js';
import { thruster } from '../gewichtheben.js';

export default uebung(thruster(), {
  haupt: ['quadrizeps', 'gesaess', 'schulter_vorne'], neben: ['schulter_seite', 'trizeps', 'adduktoren'], geraet: 'Langhantel',
  phasen: {
    ab: ['Hocken', 'Einatmen', 'Geh in die Kniebeuge, die Stange liegt vorn auf den Schultern.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Drück dich kräftig aus den Beinen nach oben.'],
    druck: ['Über Kopf', 'Ausatmen', 'Nimm den Schwung mit und drück die Stange über den Kopf.'],
    zurueck: ['Zurück', 'Einatmen', 'Hol die Stange zu den Schultern und geh in die nächste Hocke.'],
  },
  ausfuehrung: [
    'Leg die Stange vorn auf die Schultern, die Ellbogen zeigen nach vorn.',
    'Atme ein und geh tief in die Kniebeuge.',
    'Atme aus, steh explosiv auf und drück die Stange dabei über den Kopf.',
    'Hol sie mit dem Einatmen zurück auf die Schultern.',
  ],
  achten: [
    'Der Oberkörper bleibt aufrecht.',
    'Der Schwung kommt aus den Beinen, nicht aus dem Rücken.',
    'Die Fersen bleiben in der Hocke am Boden.',
    'Oben steht die Stange über dem Kopf, nicht davor.',
  ],
});
