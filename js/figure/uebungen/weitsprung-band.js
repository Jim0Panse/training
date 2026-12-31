import { uebung } from '../uebung.js';
import { weitsprungBand } from '../bandsprung.js';

export default uebung(weitsprungBand(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Schlaufenband um die Taille, hinter dir befestigt',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und schwing die Arme nach hinten.'],
    hoch: ['Abspringen', 'Ausatmen', 'Spring explosiv nach vorn gegen das Band und streck dich ganz.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich in der Hocke und halt gegen den Zug nach hinten.'],
  },
  ausfuehrung: [
    'Befestige das Band auf Hüfthöhe an etwas, das sich nicht bewegt, und leg es dir um die Taille.',
    'Geh nach vorn, bis das Band leicht spannt.',
    'Hol mit Hüfte und Armen Schwung.',
    'Spring explosiv so weit nach vorn, wie du sicher landen kannst.',
    'Steh fest, geh langsam zurück und stell dich neu auf.',
  ],
  achten: [
    'Nimm ein leichtes Band: Du sollst schnell bleiben, nicht kämpfen.',
    'Mach nur 3 bis 6 Sprünge pro Satz und danach eine lange Pause.',
    'Spring danach ein paar Mal ohne Band, dann nimmst du die Kraft mit.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
