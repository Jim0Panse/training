import { uebung } from '../uebung.js';
import { latzug } from '../latzug.js';

export default uebung(latzug('unter'), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez'], geraet: 'Latzug mit breiter Stange, schulterbreiter Untergriff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Der Latissimus zieht die Ellbogen nah am Körper nach unten. Der Bizeps hilft mit.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Stange langsam nach oben, bis die Arme fast gestreckt sind und du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Stell die Beinrolle so ein, dass sie fest auf den Oberschenkeln liegt.',
    'Greif die Stange schulterbreit, die Handflächen zeigen zu dir.',
    'Setz dich aufrecht hin und lehn dich ganz leicht zurück.',
    'Atme aus und zieh die Stange zur oberen Brust.',
    'Atme ein und lass sie langsam wieder nach oben.',
  ],
  achten: [
    'Die Ellbogen bleiben vor dem Körper und nah an den Rippen.',
    'Beug die Handgelenke nicht ab.',
    'Kein Schwung aus dem Oberkörper.',
    'Zieht es in den Handgelenken, nimm den engen Parallelgriff.',
  ],
});
