import { uebung } from '../uebung.js';
import { latzug } from '../latzug.js';

export default uebung(latzug('eng'), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez'], geraet: 'Latzug mit engem Parallelgriff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Der Latissimus zieht die Ellbogen nah am Körper nach unten, bis der Griff an der oberen Brust ist.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass den Griff langsam nach oben, bis die Arme fast gestreckt sind und du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Häng den engen Griff ein und stell die Beinrolle fest auf die Oberschenkel.',
    'Fass den Griff, die Handflächen zeigen zueinander.',
    'Setz dich aufrecht hin und lehn dich ganz leicht zurück.',
    'Atme aus und zieh den Griff zur oberen Brust.',
    'Atme ein und lass ihn langsam wieder nach oben.',
  ],
  achten: [
    'Die Ellbogen bleiben nah am Körper.',
    'Kein Schwung aus dem Oberkörper.',
    'Heb die Brust dem Griff entgegen, statt die Schultern nach vorn zu rollen.',
    'Lass die Arme oben ganz lang werden.',
  ],
});
