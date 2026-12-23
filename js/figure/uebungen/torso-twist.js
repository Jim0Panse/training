import { uebung } from '../uebung.js';
import { rumpfdrehen } from '../dehnung.js';

export default uebung(rumpfdrehen(), {
  haupt: ['seitl_bauch'], neben: ['unterer_ruecken'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Zur Seite drehen', 'Ausatmen', 'Dreh den Oberkörper ruhig zur Seite, der Kopf geht mit.'],
    ab: ['Zur Mitte', 'Einatmen', 'Komm zurück zur Mitte und richte dich auf.'],
  },
  ausfuehrung: [
    'Stell dich schulterbreit hin, die Knie sind weich.',
    'Heb die Hände vor die Brust, die Ellbogen zeigen zur Seite.',
    'Dreh den Oberkörper langsam zu einer Seite.',
    'Komm zur Mitte zurück und dreh dich zur anderen Seite.',
  ],
  achten: [
    'Die Drehung kommt aus der Brustwirbelsäule, das Becken geht nur wenig mit.',
    'Bleib aufrecht und beug dich nicht nach vorn.',
    'Dreh ruhig und ohne Schwung.',
    'Die Füße bleiben fest am Boden.',
  ],
});
