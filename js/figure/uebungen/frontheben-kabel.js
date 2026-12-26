import { uebung } from '../uebung.js';
import { fronthebenKabel } from '../schulter.js';

export default uebung(fronthebenKabel(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite'], geraet: 'Kabelzug mit Einhandgriff, Rolle unten',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Zieh den fast gestreckten Arm nach vorn, bis er auf Schulterhöhe ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass den Arm langsam zurück, bis er neben dem Körper ist.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach unten und häng den Einhandgriff ein.',
    'Stell dich mit dem Rücken zum Turm, das Seil läuft neben dem Bein.',
    'Geh einen Schritt nach vorn, bis das Seil gespannt ist.',
    'Atme aus und heb den Arm nach vorn bis auf Schulterhöhe.',
    'Atme ein und lass ihn langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Ellbogen bleibt leicht gebeugt.',
    'Der Oberkörper bleibt aufrecht und lehnt sich nicht vor.',
    'Das Seil soll nicht am Bein reiben, stell dich etwas daneben.',
    'Die Spannung bleibt auch unten erhalten.',
  ],
});
