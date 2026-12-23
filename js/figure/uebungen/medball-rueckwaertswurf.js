import { uebung } from '../uebung.js';
import { rueckwaertswurf } from '../wurf.js';

export default uebung(rueckwaertswurf(), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['beinbeuger', 'unterer_ruecken', 'schulter_vorne'], geraet: 'Medizinball',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und führ den Ball zwischen die Beine.'],
    hoch: ['Werfen', 'Ausatmen', 'Streck Beine und Hüfte schnell und wirf den Ball über den Kopf nach hinten.'],
    landen: ['Auslaufen', 'Weiteratmen', 'Lande weich, dreh dich um und hol den Ball.'],
  },
  ausfuehrung: [
    'Stell dich schulterbreit mit dem Rücken zur Wurfrichtung.',
    'Führ den Ball mit langen Armen zwischen die Beine.',
    'Streck dich schnell und wirf den Ball hoch und weit nach hinten.',
    'Hol den Ball und stell dich neu auf.',
  ],
  achten: [
    'Die Kraft kommt aus Beinen und Hüfte, die Arme führen nur.',
    'Der Rücken bleibt beim Ausholen gerade.',
    'Schau vorher, dass hinter dir niemand steht.',
    'Wirf im Freien oder in einer hohen Halle.',
  ],
});
