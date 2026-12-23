import { uebung } from '../uebung.js';
import { kaefer } from '../rumpf.js';

export default uebung(kaefer(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['seitl_bauch'], geraet: 'Matte',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Streck einen Arm und das Bein der anderen Seite. Der Rücken bleibt am Boden.'],
    ab: ['Zurück', 'Einatmen', 'Hol Arm und Bein zurück, dann ist die andere Seite dran.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und streck die Arme zur Decke.',
    'Heb die Beine, Hüfte und Knie sind rechtwinklig gebeugt.',
    'Drück den unteren Rücken in den Boden.',
    'Atme aus und streck einen Arm nach hinten und das Bein der anderen Seite nach vorn.',
    'Atme ein, komm zurück und wechsel die Seite.',
  ],
  achten: [
    'Der untere Rücken bleibt die ganze Zeit am Boden.',
    'Streck dich nur so weit, wie das gelingt.',
    'Beweg dich langsam.',
    'Der ruhende Arm und das ruhende Bein bleiben still.',
  ],
});
