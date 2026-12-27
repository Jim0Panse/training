import { uebung } from '../uebung.js';
import { crunchesKabel } from '../bauch.js';

export default uebung(crunchesKabel(), {
  haupt: ['bauch_oben'], neben: ['bauch_unten'], geraet: 'Kabelzug mit Seil, Rolle oben, Matte',
  phasen: {
    hoch: ['Einrollen', 'Ausatmen', 'Die Bauchmuskeln rollen den Rücken ein und ziehen die Ellbogen in Richtung Oberschenkel.'],
    ab: ['Aufrollen', 'Einatmen', 'Roll dich langsam auf, aber nur so weit, dass der Bauch angespannt bleibt.'],
  },
  ausfuehrung: [
    'Stell die Rolle nach oben und häng das Seil ein.',
    'Knie dich vor den Turm und halt die Seilenden neben dem Kopf.',
    'Atme aus und roll den Rücken ein, die Ellbogen gehen nach unten.',
    'Atme ein und roll dich langsam wieder auf, das Seil bleibt dabei gespannt.',
  ],
  achten: [
    'Der Rücken wird rund, die Hüfte bleibt an ihrem Platz.',
    'Zieh nicht mit den Armen, die Hände bleiben am Kopf.',
    'Setz dich nicht auf die Fersen.',
    'Nimm nur so viel Gewicht, dass du den Rücken gut einrollen kannst.',
  ],
});
