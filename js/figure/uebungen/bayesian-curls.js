import { uebung } from '../uebung.js';
import { curlBayesian } from '../arme.js';

export default uebung(curlBayesian(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Kabelzug mit Einhandgriff, Rolle unten',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Zieh den Griff nach vorn oben. Der Ellbogen bleibt hinter dem Körper.'],
    ab: ['Ablassen', 'Einatmen', 'Lass den Arm langsam nach hinten zurück, bis der Bizeps gedehnt ist.'],
  },
  ausfuehrung: [
    'Stell die Rolle tief ein und häng den Einhandgriff ein.',
    'Dreh dem Turm den Rücken zu und geh einen Schritt nach vorn.',
    'Lass den Arm vom Kabel leicht nach hinten ziehen, die Handfläche zeigt nach vorn.',
    'Atme aus und beug den Arm.',
    'Atme ein und lass ihn langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Ellbogen bleibt hinter dem Körper.',
    'Der Oberkörper bleibt ruhig, leicht nach vorn geneigt.',
    'Geh langsam in die Dehnung.',
    'Nimm weniger Gewicht als bei normalen Curls.',
  ],
});
