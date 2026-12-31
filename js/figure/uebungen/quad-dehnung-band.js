import { uebung } from '../uebung.js';
import { quadBand } from '../banddehnung.js';

export default uebung(quadBand(), {
  haupt: ['quadrizeps'], geraet: 'Widerstandsband um den Fußrücken und eine Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh das Band über die Schulter nach vorn, die Ferse kommt zum Gesäß.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und drück das Becken in die Matte.'],
    ab: ['Lösen', 'Einatmen', 'Lass das Band langsam nach.'],
  },
  ausfuehrung: [
    'Leg das Band um einen Fußrücken und leg dich auf den Bauch.',
    'Führ das Band über die Schulter nach vorn und stütz den Ellbogen auf.',
    'Drück das Becken in die Matte.',
    'Zieh das Band nach vorn, bis es vorn im Oberschenkel zieht.',
    'Halt 20 bis 30 Sekunden und wechsle die Seite.',
  ],
  achten: [
    'Heb das Becken nicht ab, sonst geht die Dehnung verloren.',
    'Das Knie bleibt neben dem anderen und wandert nicht zur Seite.',
    'Zieht es im Knie, lass das Band etwas nach.',
  ],
});
