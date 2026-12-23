import { uebung } from '../uebung.js';
import { tbar } from '../rudern.js';

export default uebung(tbar(), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps', 'unterer_ruecken'], geraet: 'T-Bar-Maschine mit engem Griff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Griffe zum Bauch. Latissimus und oberer Rücken ziehen die Ellbogen nach hinten.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell dich über die Stange auf die Fußplatte.',
    'Beug die Knie leicht und schieb die Hüfte nach hinten, der Rücken ist gerade.',
    'Greif die Griffe und heb die Stange an, bis die Arme gestreckt sind.',
    'Atme aus und zieh die Griffe zum Bauch.',
    'Atme ein und lass die Stange langsam wieder ab.',
  ],
  achten: [
    'Der Oberkörper bleibt in derselben Neigung.',
    'Der Rücken bleibt gerade, der Bauch angespannt.',
    'Nimm die Beine nicht als Schwung.',
    'Setz das Gewicht zwischen den Wiederholungen nicht ab.',
  ],
});
