import { uebung } from '../uebung.js';
import { curlStange } from '../arme.js';

export default uebung(curlStange('sz'), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'SZ-Stange',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps beugt die Ellbogen und hebt die Stange bis vor die Schultern.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die SZ-Stange von unten an den schrägen Stellen.',
    'Stell dich hüftbreit hin, die Ellbogen liegen an der Seite.',
    'Atme aus und beug die Arme, bis die Stange vor den Schultern ist.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Der schräge Griff schont die Handgelenke, greif so, dass es sich gut anfühlt.',
    'Die Ellbogen bleiben an der Seite.',
    'Der Oberkörper bleibt aufrecht und schwingt nicht mit.',
    'Streck die Arme unten fast ganz.',
  ],
});
