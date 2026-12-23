import { uebung } from '../uebung.js';
import { klettermaschine } from '../treppe.js';

export default uebung(klettermaschine(), {
  haupt: ['quadrizeps', 'latissimus'], neben: ['gesaess', 'waden', 'schulter_vorne', 'bizeps'], geraet: 'Klettermaschine',
  phasen: {
    ab: ['Ziehen und drücken', 'Einatmen', 'Zieh einen Arm nach unten und drück das Bein der anderen Seite durch. Atme über mehrere Züge ein.'],
    hoch: ['Seite wechseln', 'Ausatmen', 'Greif mit der anderen Seite nach oben und klettere ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell die Griffe so ein, dass sie etwa auf Schulterhöhe laufen.',
    'Schnall die Füße fest und nimm die Griffe.',
    'Klettere mit kurzen Zügen los und werd langsam länger.',
    'Halt ein gleichmäßiges Tempo oder arbeite in Intervallen.',
  ],
  achten: [
    'Der Körper bleibt nah am Gerät und aufrecht.',
    'Die Kraft kommt aus Armen und Beinen zugleich.',
    'Streck die Knie nicht hart durch.',
    'Fang mit kurzen Einheiten an, die Übung ist sehr anstrengend.',
  ],
});
