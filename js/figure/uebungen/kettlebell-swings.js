import { uebung } from '../uebung.js';
import { swing } from '../heben.js';

export default uebung(swing(), {
  haupt: ['gesaess', 'beinbeuger'], neben: ['unterer_ruecken', 'bauch_oben', 'bauch_unten'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Schwingen', 'Ausatmen', 'Streck die Hüfte schnell. Der Schwung trägt die Kettlebell bis auf Brusthöhe.'],
    ab: ['Zurückschwingen', 'Einatmen', 'Lass die Kettlebell zwischen die Beine schwingen und schieb die Hüfte nach hinten.'],
  },
  ausfuehrung: [
    'Stell dich etwas breiter als schulterbreit hin, die Kettlebell steht vor dir.',
    'Greif sie mit beiden Händen und schwing sie zwischen die Beine zurück.',
    'Atme aus und streck die Hüfte schnell und kräftig.',
    'Lass die Kettlebell bis auf Brusthöhe schwingen.',
    'Atme ein und lass sie wieder zurückschwingen.',
  ],
  achten: [
    'Der Schwung kommt aus der Hüfte, nicht aus den Armen.',
    'Der Rücken bleibt gerade.',
    'Steh oben ganz aufrecht und lehn dich nicht zurück.',
    'Achte darauf, dass vor und hinter dir niemand steht.',
  ],
});
