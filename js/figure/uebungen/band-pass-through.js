import { uebung } from '../uebung.js';
import { bandUeberKopf } from '../dehnung.js';

export default uebung(bandUeberKopf(), {
  haupt: ['schulter_vorne', 'brust'], neben: ['schulter_hinten', 'latissimus'], geraet: 'Band',
  phasen: {
    hoch: ['Über den Kopf', 'Einatmen', 'Heb das Band mit gestreckten Armen nach vorn und über den Kopf.'],
    hinten: ['Nach hinten', 'Ausatmen', 'Führ das Band langsam bis hinter den Körper.'],
    ab: ['Zurück', 'Einatmen', 'Heb das Band wieder über den Kopf.'],
    vorn: ['Nach vorn', 'Ausatmen', 'Senk das Band vor dem Körper ab.'],
  },
  ausfuehrung: [
    'Fass ein Band oder einen Stab deutlich breiter als die Schultern.',
    'Heb es mit gestreckten Armen über den Kopf.',
    'Führ es so weit nach hinten, wie es ohne Schmerz geht.',
    'Komm auf demselben Weg zurück.',
  ],
  achten: [
    'Die Arme bleiben die ganze Zeit gestreckt.',
    'Ist es zu eng, fass weiter außen.',
    'Mach kein Hohlkreuz.',
    'Beweg dich langsam und ohne Schwung.',
  ],
});
