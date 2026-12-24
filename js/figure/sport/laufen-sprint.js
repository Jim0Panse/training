// Laufschritt im schnellen Tempo: ein Doppelschritt. Beschrieben wird das linke Bein, das rechte macht dasselbe einen Schritt spaeter.
import { bewegung } from '../sport.js';
import { sprintzyklus } from '../laufen.js';

const D = 0.27, s = sprintzyklus(D);
export default bewegung({
  T: 2 * D, pose: s.pose, bewegt: s.bewegt, tempo: 1, zeitlupe: 0.16, name: 'Laufschritt', ausruestung: 'Ohne Gerät',
  teile: () => s.geraet().teile.map((q) => ({ done: () => q })), ruhe: { hueft: 20, knie: 30, heb: 40 }, kamera: { az: 14, el: 5, ziel: [0, 0.95, 0], breite: 2.3, hoehe: 2.1 },
  phasen: [
    { id: 'landen', ab: 0, titel: 'Aufsetzen', text: 'Der linke Fuß landet unter dem Körper. Das Bein fängt mehr als das Doppelte deines Gewichts ab.', last: { quadrizeps: [1, 0.2], gesaess: [0.85, 0.3], waden: [0.8, 0.1], beinbeuger: [0.7, 0.35], adduktoren: [0.4, 0.3], unterer_ruecken: 0.45, seitl_bauch: 0.45 }, uebungen: ['bulgarian-split-squats', 'kniebeuge', 'drop-jumps', 'wadenheben-einbeinig'] },
    { id: 'abdruck', ab: 0.06, titel: 'Abdrücken', text: 'Wade und Gesäß drücken dich nach vorn. Hier entsteht dein Tempo.', last: { waden: [1, 0.05], gesaess: [0.95, 0.2], beinbeuger: [0.75, 0.2], quadrizeps: [0.65, 0.5], bauch_unten: [0.4, 0.65], unterer_ruecken: 0.4, seitl_bauch: 0.45 }, uebungen: ['calf-raise', 'wadenheben-einbeinig', 'hip-thrust', 'pogo-jumps', 'step-ups', 'sprunglauf'] },
    { id: 'schwung', ab: 0.12, titel: 'Bein nach vorn', text: 'Der Hüftbeuger zieht das linke Knie nach vorn, während rechts schon wieder Last trägt.', last: { bauch_unten: [0.7, 0.4], quadrizeps: [0.55, 0.9], adduktoren: [0.6, 0.4], beinbeuger: [0.45, 0.7], gesaess: [0.15, 0.85], waden: [0.1, 0.85], schulter_hinten: 0.35, schulter_vorne: 0.35, seitl_bauch: 0.5 }, uebungen: ['knieheben-haengend', 'kniehebelauf', 'hopserlauf', 'mountain-climbers'] },
    { id: 'bremsen', ab: 0.385, titel: 'Bein abbremsen', text: 'Kurz vor dem Boden bremst die Rückseite des Oberschenkels das Bein. Sie arbeitet dabei gedehnt und unter hoher Last.', last: { beinbeuger: [1, 0.4], gesaess: [0.8, 0.5], waden: [0.3, 0.7], quadrizeps: [0.35, 0.45], seitl_bauch: 0.5, unterer_ruecken: 0.45 }, uebungen: ['nordic-curls', 'rdl', 'rdl-einbeinig', 'leg-curl', 'kettlebell-swings'] },
  ],
});
