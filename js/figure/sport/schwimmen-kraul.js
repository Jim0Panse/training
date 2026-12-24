// Ein Armzug im Kraul. Beschrieben wird der linke Arm, der rechte ist einen halben Zug versetzt.
import { bewegung } from '../sport.js';
import { kraulen } from '../schwimmen.js';

const s = kraulen(), T = 2.4, g = s.geraet();
export default bewegung({
  T, pose: s.pose, bewegt: s.bewegt, tempo: 1.4, zeitlupe: 0.45, name: 'Kraulzug', ausruestung: 'Schwimmbecken', wasser: s.WASSER,
  teile: () => g.teile.map((q) => ({ done: () => q })), ruhe: { hueft: 0, knie: 12, heb: 110 }, kamera: { ...s.KAMERA, az: 22, el: 3, ziel: [0, 0.52, -0.05], hoehe: 1.5 },
  phasen: [
    { id: 'strecken', ab: 0, titel: 'Strecken', text: 'Der linke Arm gleitet lang nach vorn, der Körper dreht sich mit. Rechts drückt der Arm noch.', last: { latissimus: [0.45, 0.9], schulter_vorne: [0.5, 0.2], trapez: [0.55, 0.35], trizeps: [0.4, 1], seitl_bauch: [0.6, 0.6], bauch_oben: 0.45, unterer_ruecken: 0.45, gesaess: 0.45, quadrizeps: 0.4, beinbeuger: 0.35, waden: 0.3 }, uebungen: ['ueberzug-kabel', 'hollow-hold', 'latissimusdehnung-bank', 'superman'] },
    { id: 'fassen', ab: 0.36, titel: 'Wasser fassen', text: 'Der Ellbogen bleibt hoch, Hand und Unterarm stellen sich senkrecht. Jetzt hast du Halt im Wasser.', last: { latissimus: [0.8, 0.1], brust: [0.75, 0.05], unterarme: [0.8, 0.2], schulter_hinten: [0.35, 0.7], schulter_seite: [0.4, 0.75], trapez: [0.4, 0.6], seitl_bauch: 0.6, bauch_oben: 0.45, gesaess: 0.45, quadrizeps: 0.4, waden: 0.3 }, uebungen: ['ueberzug-kabel', 'innenrotation-kabel', 'handgelenkcurls', 'latzug'] },
    { id: 'ziehen', ab: 0.74, titel: 'Ziehen', text: 'Zieh unter dem Körper durch. Der breite Rückenmuskel und die Brust schieben dich nach vorn.', last: { latissimus: [1, 0.2], brust: [0.95, 0.1], bizeps: [0.6, 0.1], schulter_hinten: [0.6, 0.3], unterarme: [0.75, 0.2], schulter_vorne: [0.1, 0.65], trapez: [0.4, 0.4], seitl_bauch: 0.75, bauch_oben: 0.55, gesaess: 0.45, quadrizeps: 0.4, waden: 0.3 }, uebungen: ['latzug', 'klimmzuege', 'latzug-einarmig', 'kh-rudern-einarmig', 'medball-slam'] },
    { id: 'druecken', ab: 1.08, titel: 'Nach hinten drücken', text: 'Der Arm streckt sich bis zur Hüfte. Das letzte Stück macht der Trizeps.', last: { trizeps: [1, 0.4], latissimus: [0.9, 0.45], schulter_hinten: [0.8, 0.2], unterarme: [0.6, 0.3], schulter_vorne: [0.1, 0.5], trapez: [0.4, 0.5], seitl_bauch: 0.65, bauch_oben: 0.45, gesaess: 0.45, quadrizeps: 0.4, waden: 0.3 }, uebungen: ['trizeps-pressdown', 'trizeps-kickback', 'dips', 'ueberzug-kabel'] },
    { id: 'rueckholen', ab: 1.44, titel: 'Arm zurückholen', text: 'Der Ellbogen hebt den Arm locker aus dem Wasser. Rechts beginnt der nächste Zug.', last: { schulter_seite: [0.85, 0.3], schulter_hinten: [0.75, 0.5], trapez: [0.75, 0.4], latissimus: [0.1, 0.95], brust: [0.05, 0.85], bizeps: [0.2, 0.5], unterarme: [0.2, 0.75], seitl_bauch: 0.7, bauch_oben: 0.5, gesaess: 0.45, quadrizeps: 0.4, waden: 0.3 }, uebungen: ['seitheben', 'face-pulls', 'reverse-butterfly', 'aussenrotation-kabel'] },
  ],
});
