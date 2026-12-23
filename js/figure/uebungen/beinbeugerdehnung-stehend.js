import { uebung } from '../uebung.js';
import { fersenDehnung } from '../beindehnung.js';

export default uebung(fersenDehnung(), {
  haupt: ['beinbeuger'], neben: ['waden'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Hüfte zurückschieben', 'Ausatmen', 'Schieb das Gesäß nach hinten und neig den geraden Oberkörper vor.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung hinten am gestreckten Bein.'],
    ab: ['Aufrichten', 'Einatmen', 'Komm mit geradem Rücken wieder hoch.'],
  },
  ausfuehrung: [
    'Stell eine Ferse vor dich und zieh die Zehen hoch.',
    'Beug das hintere Bein leicht und stütz die Hände auf diesen Oberschenkel.',
    'Schieb das Gesäß zurück, bis es hinten am vorderen Bein zieht.',
    'Halt die Dehnung und wechsle dann das Bein.',
  ],
  achten: [
    'Der Rücken bleibt gerade.',
    'Das vordere Knie ist gestreckt, aber nicht durchgedrückt.',
    'Stütz dich nicht auf das gestreckte Knie.',
    'Es zieht in der Mitte des Oberschenkels, nicht in der Kniekehle.',
  ],
});
