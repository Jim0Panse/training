// Eine Kurbelumdrehung. Beschrieben wird das linke Bein, das rechte ist eine halbe Umdrehung versetzt.
import { bewegung } from '../sport.js';
import { fahrrad } from '../rad.js';

const r = fahrrad(), alt = (q) => ({ done: () => q });
export default bewegung({
  T: 1, pose: (t) => r.pose(Math.max(0, t)), bewegt: r.bewegt, tempo: 1.4, zeitlupe: 0.3, name: 'Runder Tritt', ausruestung: 'Rennrad und Helm',
  geraet: (m) => { m.done = () => r.geraet().fest; }, teile: () => r.geraet().teile.map(alt), ruhe: { hueft: 50, knie: 70, heb: 45, flach: false, helm: true }, kamera: { ...r.KAMERA, az: 14 },
  phasen: [
    { id: 'druck', ab: 0.06, titel: 'Drücken', text: 'Das linke Bein tritt nach unten. Oberschenkel und Gesäß liefern hier fast die ganze Kraft.', last: { quadrizeps: [1, 0.15], gesaess: [0.95, 0.1], waden: [0.55, 0.3], beinbeuger: [0.35, 0.5], unterer_ruecken: 0.4, bauch_oben: 0.25, trizeps: 0.25, unterarme: 0.3 }, uebungen: ['kniebeuge', 'beinpresse', 'step-ups', 'bulgarian-split-squats', 'leg-extension'] },
    { id: 'unten', ab: 0.38, titel: 'Unten durchziehen', text: 'Zieh den Fuß nach hinten, als würdest du dir die Sohle abstreifen.', last: { waden: [0.95, 0.35], beinbeuger: [0.85, 0.2], gesaess: [0.45, 0.3], quadrizeps: [0.25, 0.6], unterer_ruecken: 0.35, unterarme: 0.3 }, uebungen: ['calf-raise', 'wadenheben-sitzend', 'rdl', 'leg-curl'] },
    { id: 'zug', ab: 0.56, titel: 'Hochziehen', text: 'Das linke Bein macht sich leicht und zieht mit nach oben, während rechts gedrückt wird.', last: { beinbeuger: [0.6, 0.35], bauch_unten: [0.6, 0.2], quadrizeps: [0.2, 1], gesaess: [0.1, 0.95], waden: [0.25, 0.6], unterer_ruecken: 0.4, trizeps: 0.25, unterarme: 0.3 }, uebungen: ['knieheben-haengend', 'leg-curl-liegend', 'beinheben-haengend', 'mountain-climbers'] },
    { id: 'oben', ab: 0.88, titel: 'Oben hinüberschieben', text: 'Schieb den Fuß über den höchsten Punkt nach vorn. So reißt der Druck nicht ab.', last: { quadrizeps: [0.8, 0.3], bauch_unten: [0.45, 0.1], waden: [0.3, 0.9], beinbeuger: [0.15, 0.8], gesaess: [0.4, 0.45], unterer_ruecken: 0.35, unterarme: 0.3 }, uebungen: ['leg-extension', 'ausfallschritte-gehend', 'indoor-cycling'] },
  ],
});
