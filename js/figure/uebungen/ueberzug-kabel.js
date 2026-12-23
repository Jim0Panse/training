import { uebung } from '../uebung.js';
import { ueberzugKabel } from '../ruecken.js';

export default uebung(ueberzugKabel(), {
  haupt: ['latissimus'], neben: ['trizeps', 'schulter_hinten'], geraet: 'Kabelzug mit gerader Stange, Rolle oben',
  phasen: {
    hoch: ['Herunterziehen', 'Ausatmen', 'Der Latissimus zieht die fast gestreckten Arme im Bogen nach unten, bis die Stange an den Oberschenkeln ist.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Stange langsam im selben Bogen nach oben, bis du die Dehnung an den Seiten spürst.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach oben und häng die gerade Stange ein.',
    'Greif schulterbreit von oben und geh einen großen Schritt zurück.',
    'Beug den Oberkörper leicht nach vorn, die Knie sind locker.',
    'Atme aus und zieh die Stange mit fast gestreckten Armen zu den Oberschenkeln.',
    'Atme ein und lass sie langsam bis über Kopfhöhe zurück.',
  ],
  achten: [
    'Die Ellbogen bleiben die ganze Zeit gleich leicht gebeugt.',
    'Der Oberkörper bleibt ruhig, der Schwung kommt nicht aus der Hüfte.',
    'Zieh die Schultern nach unten, weg von den Ohren.',
    'Nimm weniger Gewicht als beim Latzug.',
  ],
});
