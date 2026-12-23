import { uebung } from '../uebung.js';
import { vierKreis } from '../beindehnung.js';

export default uebung(vierKreis(), {
  haupt: ['gesaess'], neben: ['quadrizeps', 'adduktoren'], geraet: 'Matte',
  phasen: {
    hoch: ['Nach außen heben', 'Einatmen', 'Heb das gebeugte Knie nach außen, das Becken bleibt gerade.'],
    ab: ['Nach hinten und zurück', 'Ausatmen', 'Führ das Knie im Bogen nach hinten und wieder unter die Hüfte.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.',
    'Heb ein Knie gebeugt zur Seite an.',
    'Führ es in einem großen Kreis nach hinten und zurück.',
    'Kreis nach der Hälfte in die andere Richtung, dann wechsle das Bein.',
  ],
  achten: [
    'Der Rücken bleibt gerade, der Bauch ist angespannt.',
    'Kipp das Gewicht nicht auf die andere Seite.',
    'Mach den Kreis nur so groß, wie das Becken ruhig bleibt.',
    'Beweg dich langsam und ohne Schwung.',
  ],
});
