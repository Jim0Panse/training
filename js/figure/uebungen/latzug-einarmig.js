import { uebung } from '../uebung.js';
import { latzug } from '../latzug.js';

export default uebung(latzug('einarmig'), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez'], geraet: 'Latzug mit Einhandgriff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Der Latissimus zieht den Ellbogen nach unten an die Seite, bis der Griff neben der oberen Brust ist.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass den Arm langsam nach oben, bis du die Dehnung an der Seite spürst.'],
  },
  ausfuehrung: [
    'Häng den Einhandgriff ein und klemm die Oberschenkel unter die Beinrolle.',
    'Greif mit einer Hand, die andere liegt auf dem Oberschenkel.',
    'Atme aus und zieh den Ellbogen nach unten an die Rippen.',
    'Atme ein und lass den Griff langsam wieder nach oben.',
    'Mach alle Wiederholungen, dann wechsle die Seite.',
  ],
  achten: [
    'Der Oberkörper bleibt gerade und dreht sich nicht mit.',
    'Denk an den Ellbogen, nicht an die Hand.',
    'Beginne mit der schwächeren Seite und mach auf der anderen genauso viele.',
    'Lass oben die Schulter ein Stück mitgehen, ohne den Zug zu verlieren.',
  ],
});
