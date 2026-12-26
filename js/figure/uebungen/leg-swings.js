import { uebung } from '../uebung.js';
import { pendelVor } from '../beindehnung.js';

export default uebung(pendelVor(), {
  haupt: ['beinbeuger', 'quadrizeps'], neben: ['gesaess', 'adduktoren'], geraet: 'Wand zum Festhalten',
  phasen: {
    hoch: ['Nach vorn schwingen', 'Einatmen', 'Schwing das Bein locker nach vorn, bis es hinten leicht zieht.'],
    ab: ['Nach hinten schwingen', 'Ausatmen', 'Lass das Bein nach hinten pendeln, die Hüfte öffnet sich vorn.'],
  },
  ausfuehrung: [
    'Stell dich seitlich an eine Wand und halt dich mit einer Hand fest.',
    'Schwing das Bein an der Wandseite locker vor und zurück.',
    'Fang klein an und lass die Schwünge langsam größer werden.',
    'Dreh dich um und wechsle das Bein.',
  ],
  achten: [
    'Der Oberkörper bleibt aufrecht und ruhig.',
    'Das Standbein ist ganz leicht gebeugt.',
    'Der Schwung kommt aus der Hüfte, nicht aus dem Rücken.',
    'Es zieht nur leicht, reiß das Bein nicht hoch.',
  ],
});
