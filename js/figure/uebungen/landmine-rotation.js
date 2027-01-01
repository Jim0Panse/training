import { uebung } from '../uebung.js';
import { landmineRotation } from '../landmine.js';

export default uebung(landmineRotation(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten', 'schulter_vorne'], geraet: 'Langhantel in der Landmine',
  phasen: {
    hoch: ['Drehen', 'Ausatmen', 'Bring die Stange explosiv im Bogen nach oben und zur anderen Seite.'],
    ab: ['Abbremsen', 'Einatmen', 'Brems die Stange neben der Hüfte ab und hol Schwung für die andere Richtung.'],
  },
  ausfuehrung: [
    'Stell dich breit hin und halt das Ende der Stange mit beiden Händen und fast gestreckten Armen vor dir.',
    'Lass die Stange neben eine Hüfte sinken, Becken und Schultern drehen mit.',
    'Dreh dich explosiv zurück und führ die Stange im Bogen vor dem Gesicht vorbei.',
    'Brems sie neben der anderen Hüfte ab und wechsle die Richtung.',
  ],
  achten: [
    'Die Kraft kommt aus Hüfte und Rumpf, die Arme führen nur.',
    'Der Fuß auf der Gegenseite dreht mit, damit das Knie sich nicht verdreht.',
    'Fang leicht an. Wird die Drehung langsam, ist das Gewicht zu hoch.',
  ],
});
