import { uebung } from '../uebung.js';
import { bergauf } from '../laufen.js';

export default uebung(bergauf(), {
  haupt: ['gesaess', 'waden'], neben: ['quadrizeps', 'beinbeuger'], geraet: 'Laufband mit Steigung',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz den Fuß auf und bring das Gewicht über das vordere Bein.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich mit dem Gesäß und der Wade kräftig nach oben ab.'],
  },
  ausfuehrung: [
    'Stell zuerst ein ruhiges Gehtempo ein.',
    'Erhöh dann die Steigung, zum Beispiel auf acht bis zwölf Prozent.',
    'Geh mit zügigen Schritten und schwing die Arme mit.',
    'Nimm zum Schluss Steigung und Tempo langsam heraus.',
  ],
  achten: [
    'Halt dich nicht an den Griffen fest, sonst fehlt der Trainingsreiz.',
    'Neig dich leicht aus den Fußgelenken vor, nicht aus der Hüfte.',
    'Setz den ganzen Fuß auf und roll über den Ballen ab.',
    'Nimm lieber weniger Steigung, als dich festzuhalten.',
  ],
});
