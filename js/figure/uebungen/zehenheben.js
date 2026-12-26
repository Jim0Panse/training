import { uebung } from '../uebung.js';
import { zehenheben } from '../fusshebel.js';

export default uebung(zehenheben(), {
  haupt: ['schienbein'], geraet: 'Eine Wand',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Der Muskel vorn am Schienbein zieht die Fußspitzen hoch.'],
    ab: ['Senken', 'Einatmen', 'Lass die Fußspitzen langsam sinken, ohne sie ganz abzulegen.'],
  },
  ausfuehrung: [
    'Lehn dich mit Rücken und Gesäß an die Wand.',
    'Stell die Füße einen kleinen Schritt davor, die Beine sind gestreckt.',
    'Atme aus und zieh die Fußspitzen hoch. Der Körper rollt über die Fersen ein Stück mit nach oben.',
    'Atme ein und senk sie langsam wieder ab.',
  ],
  achten: [
    'Die Fersen bleiben am Boden.',
    'Die Beine bleiben gerade.',
    'Je weiter die Füße von der Wand weg sind, desto schwerer wird es.',
    'Arbeite langsam und ohne Schwung.',
  ],
});
