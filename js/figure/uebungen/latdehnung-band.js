import { uebung } from '../uebung.js';
import { latBand } from '../banddehnung.js';

export default uebung(latBand(), {
  haupt: ['latissimus'], neben: ['trizeps', 'schulter_hinten'], geraet: 'Widerstandsband, etwa auf Schulterhöhe befestigt',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Schieb die Hüfte nach hinten und lass den Arm vom Band lang ziehen.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig in die Seite und lass die Brust tiefer sinken.'],
    ab: ['Lösen', 'Einatmen', 'Komm langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Befestige das Band etwa auf Schulterhöhe und greif es mit einer Hand.',
    'Geh zurück, bis der Arm gestreckt ist, und beug die Knie leicht.',
    'Schieb die Hüfte nach hinten, bis der Oberkörper fast waagerecht ist.',
    'Neig dich etwas zur anderen Seite, bis es seitlich am Rücken zieht.',
    'Halt 20 bis 30 Sekunden und wechsle die Seite.',
  ],
  achten: [
    'Lass die Schulter locker, das Band zieht den Arm lang.',
    'Geh nicht ins Hohlkreuz.',
    'Zwickt es oben in der Schulter, befestige das Band tiefer.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
