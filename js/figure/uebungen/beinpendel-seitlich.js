import { uebung } from '../uebung.js';
import { pendelSeit } from '../beindehnung.js';

export default uebung(pendelSeit(), {
  haupt: ['adduktoren'], neben: ['gesaess'], geraet: 'Wand zum Festhalten',
  phasen: {
    hoch: ['Nach außen schwingen', 'Einatmen', 'Schwing das Bein locker zur Seite.'],
    ab: ['Nach innen schwingen', 'Ausatmen', 'Lass das Bein vor dem Standbein vorbeipendeln.'],
  },
  ausfuehrung: [
    'Stell dich neben eine Wand und halt dich mit einer Hand fest.',
    'Schwing das freie Bein locker zur Seite.',
    'Lass es vor dem Standbein zur anderen Seite pendeln.',
    'Mach die Schwünge langsam größer, dann wechsle das Bein.',
  ],
  achten: [
    'Die Fußspitze zeigt nach vorn.',
    'Das Becken bleibt gerade und dreht nicht mit.',
    'Der Oberkörper schaukelt möglichst wenig.',
    'Bleib locker, statt das Bein hochzureißen.',
  ],
});
