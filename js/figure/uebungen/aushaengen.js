import { uebung } from '../uebung.js';
import { aushaengen } from '../arme.js';

export default uebung(aushaengen(), {
  haupt: ['unterarme'], geraet: 'Klimmzugstange, auf Zeit',
  phasen: {
    ab: ['Hängen und einatmen', 'Einatmen', 'Halt die Stange fest und atme ruhig in den Bauch. Die Unterarme halten dein ganzes Gewicht.'],
    hoch: ['Hängen und ausatmen', 'Ausatmen', 'Atme langsam aus und lass Rücken und Schultern lang werden.'],
  },
  ausfuehrung: [
    'Greif die Stange etwa schulterbreit von oben, die Daumen liegen darum.',
    'Nimm die Füße vom Boden und lass dich mit gestreckten Armen hängen.',
    'Halt Bauch und Beine ruhig und atme gleichmäßig weiter.',
    'Stell dich ab, bevor die Finger aufgehen.',
  ],
  achten: [
    'Steig von einem Kasten auf und wieder ab, spring nicht.',
    'Zieh die Schultern leicht nach unten, wenn das Hängen dort zieht.',
    'Halt nicht die Luft an.',
    'Steigere die Zeit in kleinen Schritten, zum Beispiel um fünf Sekunden.',
  ],
});
