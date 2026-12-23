import { uebung } from '../uebung.js';
import { brustschwimmen } from '../schwimmen.js';

export default uebung(brustschwimmen(), {
  haupt: ['brust', 'adduktoren'], neben: ['latissimus', 'quadrizeps', 'gesaess', 'schulter_vorne', 'trizeps'], geraet: 'Schwimmbecken',
  phasen: {
    ab: ['Armzug', 'Einatmen', 'Zieh die Arme nach außen und vor der Brust zusammen. Der Kopf kommt hoch.'],
    hoch: ['Beinschlag', 'Ins Wasser ausatmen', 'Zieh die Fersen zum Gesäß und schließ die Beine in einem kräftigen Bogen.'],
    gleiten: ['Gleiten', 'Ins Wasser ausatmen', 'Bleib lang gestreckt und nutz den Schwung.'],
  },
  ausfuehrung: [
    'Lieg gestreckt im Wasser, die Arme sind vorn.',
    'Zieh die Hände nach außen und dann vor der Brust zusammen. Atme dabei ein.',
    'Zieh die Fersen zum Gesäß und dreh die Füße nach außen.',
    'Streck die Arme nach vorn, schließ die Beine kräftig und gleite.',
  ],
  achten: [
    'Erst der Armzug, dann der Beinschlag, dann gleiten.',
    'Der Kopf geht beim Gleiten wieder ins Wasser, das schont den Nacken.',
    'Die Ellbogen bleiben beim Zug vor den Schultern.',
    'Bei Knieproblemen mach den Beinschlag kleiner oder kraul stattdessen.',
  ],
});
