import { uebung } from '../uebung.js';
import { latzug } from '../latzug.js';

export default uebung(latzug('weit'), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez'], geraet: 'Latzug mit breiter Stange',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Der Latissimus zieht die Ellbogen nach unten, bis die Stange an der oberen Brust ist.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Stange langsam nach oben, bis die Arme fast gestreckt sind und du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Stell die Beinrolle so ein, dass sie fest auf den Oberschenkeln liegt.',
    'Greif die Stange weiter als schulterbreit, die Handflächen zeigen nach vorn.',
    'Setz dich aufrecht hin und lehn dich ganz leicht zurück.',
    'Atme aus und zieh die Stange zur oberen Brust.',
    'Atme ein und lass sie langsam wieder nach oben.',
  ],
  achten: [
    'Zieh mit den Ellbogen, nicht mit den Händen.',
    'Kein Schwung aus dem Oberkörper.',
    'Zieh die Stange vor den Kopf, nicht in den Nacken.',
    'Die Schultern bleiben unten, weg von den Ohren.',
  ],
});
