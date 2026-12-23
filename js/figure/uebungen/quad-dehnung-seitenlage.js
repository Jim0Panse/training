import { uebung } from '../uebung.js';
import { quadSeite } from '../beindehnung.js';

export default uebung(quadSeite(), {
  haupt: ['quadrizeps'], geraet: 'Matte',
  phasen: {
    hoch: ['Ferse zum Gesäß', 'Ausatmen', 'Zieh den oberen Fuß heran und schieb das Knie leicht zurück.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung vorn am Oberschenkel.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Fuß langsam wieder los.'],
  },
  ausfuehrung: [
    'Leg dich auf die Seite und beug das untere Bein leicht vor dir.',
    'Greif den Fuß des oberen Beins hinter dir.',
    'Zieh die Ferse zum Gesäß und schieb die Hüfte leicht vor.',
    'Halt die Dehnung und dreh dich dann auf die andere Seite.',
  ],
  achten: [
    'Das obere Knie bleibt auf Höhe der Hüfte und sinkt nicht ab.',
    'Das Becken kippt nicht nach hinten.',
    'Bauch und Gesäß sind leicht angespannt.',
    'Leg den Kopf auf den unteren Arm.',
  ],
});
