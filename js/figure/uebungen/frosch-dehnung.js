import { uebung } from '../uebung.js';
import { frosch } from '../boden.js';

export default uebung(frosch(), {
  haupt: ['adduktoren'], neben: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb die Hüfte langsam nach hinten.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und lass die Hüfte schwer werden.'],
    ab: ['Lösen', 'Einatmen', 'Schieb die Hüfte wieder nach vorn.'],
  },
  ausfuehrung: [
    'Geh auf Knie und Unterarme.',
    'Schieb die Knie so weit nach außen, wie es angenehm ist.',
    'Die Füße zeigen gerade nach hinten, die Knie sind rechtwinklig.',
    'Schieb die Hüfte nach hinten und halt die Dehnung 30 Sekunden.',
  ],
  achten: [
    'Lass den unteren Rücken nicht durchhängen.',
    'Leg etwas Weiches unter die Knie.',
    'Geh langsam hinein, die Innenseiten sind empfindlich.',
    'Drückt es innen im Knie, stell die Knie enger.',
  ],
});
