import { uebung } from '../uebung.js';
import { ueberKopfKabel } from '../trizeps.js';

export default uebung(ueberKopfKabel(), {
  haupt: ['trizeps'], geraet: 'Kabelzug mit Seil, Rolle etwa auf Kopfhöhe',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt die Ellbogen und zieht das Seil über den Kopf nach vorn oben.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Hände langsam hinter den Kopf, bis du die Dehnung im Trizeps spürst.'],
  },
  ausfuehrung: [
    'Stell die Rolle etwa auf Kopfhöhe und häng das Seil ein.',
    'Dreh dich mit dem Rücken zum Turm, ein Fuß steht vorn, der Oberkörper ist leicht geneigt.',
    'Halt die Hände hinter dem Kopf, die Oberarme sind neben den Ohren.',
    'Atme aus und streck die Arme nach vorn oben.',
    'Atme ein und lass die Hände langsam wieder hinter den Kopf.',
  ],
  achten: [
    'Die Oberarme bleiben ruhig neben dem Kopf.',
    'Die Ellbogen zeigen nach vorn und kippen nicht weit nach außen.',
    'Spann den Bauch an, damit du kein Hohlkreuz machst.',
    'Nimm weniger Gewicht, wenn es in Ellbogen oder Schulter zieht.',
  ],
});
